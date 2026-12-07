use super::{
    CmdResult, StringifyErr as _,
    subscription_exit::{SubscriptionExitNode, current_profile, profile_nodes, snapshot},
};
use crate::{
    config::Config,
    core::{CoreManager, handle},
    utils::dirs,
};
use anyhow::{Context as _, Result, ensure};
use futures::StreamExt as _;
use serde_yaml_ng::{Mapping, Value};
use std::{
    collections::HashMap,
    path::PathBuf,
    sync::atomic::{AtomicU64, Ordering},
    time::Duration,
};
use tauri::ipc::Channel;
use tauri_plugin_shell::{ShellExt as _, process::CommandChild};

/// A newer probe or an explicit cancel retires the running one.
static GENERATION: AtomicU64 = AtomicU64::new(0);
const PARALLEL: usize = 8;

#[derive(Clone, serde::Serialize, specta::Type)]
pub struct RelayProbeResult {
    pub name: std::string::String,
    pub source: std::string::String,
    /// Milliseconds through the relay to the exit; 0 when the chain failed.
    pub delay: u32,
}

/// Exits may be a single-member select group; resolve to the node that dials.
fn exit_node(configuration: &str, exit: &str) -> Result<Mapping> {
    let document: Mapping =
        serde_yaml_ng::from_str(configuration).map_err(|_| anyhow::anyhow!("Invalid routing configuration"))?;
    let list = |key: &str| {
        document
            .get(key)
            .and_then(Value::as_sequence)
            .map(|items| items.iter().filter_map(Value::as_mapping).collect::<Vec<_>>())
            .unwrap_or_default()
    };
    let (proxies, groups) = (list("proxies"), list("proxy-groups"));
    let named = |items: &[&Mapping], name: &str| {
        items
            .iter()
            .find(|item| item.get("name").and_then(Value::as_str) == Some(name))
            .map(|item| (*item).clone())
    };
    let mut name = exit.to_owned();
    for _ in 0..8 {
        if let Some(mut node) = named(&proxies, &name) {
            node.remove("dialer-proxy");
            return Ok(node);
        }
        let members = named(&groups, &name)
            .and_then(|group| group.get("proxies").and_then(Value::as_sequence).cloned())
            .unwrap_or_default();
        ensure!(members.len() == 1, "The current exit is not a fixed node");
        name = members[0]
            .as_str()
            .context("The current exit is not a fixed node")?
            .to_owned();
    }
    anyhow::bail!("The current exit is not a fixed node")
}

/// Candidate `i` becomes `r{i}-{j}` (its own dialer chain kept) and the exit copy `x{i}` dials it.
fn probe_config(exit: &Mapping, chains: &[Vec<Mapping>], port: u16, secret: &str) -> Mapping {
    let mut proxies = Vec::new();
    for (i, chain) in chains.iter().enumerate() {
        let renamed: HashMap<&str, std::string::String> = chain
            .iter()
            .enumerate()
            .filter_map(|(j, node)| Some((node.get("name")?.as_str()?, format!("r{i}-{j}"))))
            .collect();
        for node in chain {
            let mut node = node.clone();
            for key in ["name", "dialer-proxy"] {
                if let Some(new) = node.get(key).and_then(Value::as_str).and_then(|old| renamed.get(old)) {
                    node.insert(key.into(), new.as_str().into());
                }
            }
            proxies.push(Value::Mapping(node));
        }
        let mut copy = exit.clone();
        copy.insert("name".into(), format!("x{i}").into());
        copy.insert("dialer-proxy".into(), format!("r{i}-0").into());
        proxies.push(Value::Mapping(copy));
    }
    let mut config = Mapping::new();
    config.insert("external-controller".into(), format!("127.0.0.1:{port}").into());
    config.insert("secret".into(), secret.into());
    config.insert("log-level".into(), "silent".into());
    config.insert("mode".into(), "rule".into());
    config.insert("proxies".into(), Value::Sequence(proxies));
    config.insert("rules".into(), Value::Sequence(vec!["MATCH,DIRECT".into()]));
    config
}

/// Kills the probe core and removes its credential-bearing config on every exit path.
struct ProbeCore {
    child: Option<CommandChild>,
    dir: PathBuf,
}

impl Drop for ProbeCore {
    fn drop(&mut self) {
        if let Some(child) = self.child.take() {
            let _ = child.kill();
        }
        let _ = std::fs::remove_dir_all(&self.dir);
    }
}

async fn start_core(config: &Mapping) -> Result<ProbeCore> {
    let dir = dirs::app_home_dir()?.join(format!("relay-probe-{}", nanoid::nanoid!()));
    std::fs::create_dir_all(&dir)?;
    let mut core = ProbeCore { child: None, dir };
    let file = core.dir.join("config.yaml");
    std::fs::write(&file, serde_yaml_ng::to_string(config)?)?;
    let clash_core = Config::verge().await.latest_arc().get_valid_clash_core();
    let (_events, child) = handle::Handle::app_handle()
        .shell()
        .sidecar(clash_core.replacen("verge-mihomo", "claude-mihomo", 1))?
        .args(["-d", dirs::path_to_str(&core.dir)?, "-f", dirs::path_to_str(&file)?])
        .spawn()?;
    core.child = Some(child);
    Ok(core)
}

async fn read_chains(profile_uid: &str) -> Result<Vec<(SubscriptionExitNode, Vec<Mapping>)>> {
    let lock = Config::try_lock_config_write()?;
    let manager = CoreManager::global();
    let update = manager.claim_config_update(&lock)?;
    let current = current_profile(None).await?;
    let all = profile_nodes(profile_uid, &current).await?.0;
    current_profile(Some(&current)).await?;
    drop(update);
    drop(lock);
    // Nodes that cannot be relays (unsupported type, DIRECT dependency) are left out.
    Ok(all
        .iter()
        .filter_map(|(node, _)| {
            let yaml = snapshot(&all, &node.name, &node.source).ok()?;
            let document: Mapping = serde_yaml_ng::from_str(&yaml).ok()?;
            let chain = document
                .get("proxies")?
                .as_sequence()?
                .iter()
                .filter_map(|item| item.as_mapping().cloned())
                .collect();
            Some((node.clone(), chain))
        })
        .collect())
}

#[tauri::command]
#[specta::specta]
pub async fn probe_relay_candidates(
    service: std::string::String,
    profile_uid: std::string::String,
    test_url: std::string::String,
    timeout: u32,
    on_result: Channel<RelayProbeResult>,
) -> CmdResult {
    let generation = GENERATION.fetch_add(1, Ordering::SeqCst) + 1;
    let routing = {
        let verge = Config::verge().await.latest_arc();
        match service.as_str() {
            "Codex" => verge.codex_routing.clone(),
            "Antigravity" => verge.antigravity_routing.clone(),
            _ => verge.claude_routing.clone(),
        }
    }
    .unwrap_or_default();
    let exit = exit_node(&routing.configuration, &routing.selected_exit).stringify_err()?;
    run_probe(generation, exit, &profile_uid, test_url, timeout, on_result).await
}

/// The node a subscription relay is measured against: the subscription's saved selection when it is a node,
/// otherwise its first node.
fn subscription_exit(nodes: &[(SubscriptionExitNode, Mapping)], selected: &[std::string::String]) -> Result<Mapping> {
    let mut node = selected
        .iter()
        .find_map(|name| nodes.iter().find(|(node, _)| &node.name == name))
        .or_else(|| nodes.first())
        .map(|(_, node)| node.clone())
        .context("The subscription has no nodes")?;
    node.remove("dialer-proxy");
    Ok(node)
}

#[tauri::command]
#[specta::specta]
pub async fn probe_subscription_relay_candidates(
    target_profile_uid: std::string::String,
    profile_uid: std::string::String,
    test_url: std::string::String,
    timeout: u32,
    on_result: Channel<RelayProbeResult>,
) -> CmdResult {
    let generation = GENERATION.fetch_add(1, Ordering::SeqCst) + 1;
    let selected: Vec<std::string::String> = {
        let profiles = Config::profiles().await;
        let latest = profiles.latest_arc();
        latest
            .get_item(&target_profile_uid)
            .stringify_err()?
            .selected
            .iter()
            .flatten()
            .filter_map(|choice| choice.now.as_deref().map(str::to_owned))
            .collect()
    };
    let current = current_profile(None).await.stringify_err()?;
    let nodes = profile_nodes(&target_profile_uid, &current).await.stringify_err()?.0;
    let exit = subscription_exit(&nodes, &selected).stringify_err()?;
    run_probe(generation, exit, &profile_uid, test_url, timeout, on_result).await
}

async fn run_probe(
    generation: u64,
    exit: Mapping,
    profile_uid: &str,
    test_url: std::string::String,
    timeout: u32,
    on_result: Channel<RelayProbeResult>,
) -> CmdResult {
    let candidates = read_chains(profile_uid).await.stringify_err()?;
    let chains: Vec<_> = candidates.iter().map(|(_, chain)| chain.clone()).collect();
    let port = std::net::TcpListener::bind("127.0.0.1:0")
        .and_then(|listener| listener.local_addr())
        .stringify_err()?
        .port();
    let secret = nanoid::nanoid!();
    let _core = start_core(&probe_config(&exit, &chains, port, &secret))
        .await
        .stringify_err()?;

    let client = reqwest::Client::builder().no_proxy().build().stringify_err()?;
    let api = format!("http://127.0.0.1:{port}");
    let mut ready = false;
    for _ in 0..50 {
        tokio::time::sleep(Duration::from_millis(100)).await;
        if client
            .get(format!("{api}/version"))
            .bearer_auth(&secret)
            .send()
            .await
            .is_ok_and(|r| r.status().is_success())
        {
            ready = true;
            break;
        }
    }
    if !ready {
        return Err(super::CommandFailure::plain("The probe core did not start"));
    }

    let tasks: Vec<_> = candidates
        .into_iter()
        .enumerate()
        .map(|(i, (node, _))| {
            let request = client
                .get(format!("{api}/proxies/x{i}/delay"))
                .bearer_auth(&secret)
                .query(&[("url", test_url.as_str()), ("timeout", &timeout.to_string())])
                .timeout(Duration::from_millis(u64::from(timeout) + 5000));
            let on_result = on_result.clone();
            async move {
                if GENERATION.load(Ordering::SeqCst) != generation {
                    return;
                }
                let delay = measure(request).await;
                if GENERATION.load(Ordering::SeqCst) == generation {
                    let _ = on_result.send(RelayProbeResult {
                        name: node.name,
                        source: node.source,
                        delay,
                    });
                }
            }
        })
        .collect();
    futures::stream::iter(tasks)
        .buffer_unordered(PARALLEL)
        .collect::<Vec<()>>()
        .await;
    Ok(())
}

/// mihomo answers a failed chain with an error status; any failure counts as 0.
async fn measure(request: reqwest::RequestBuilder) -> u32 {
    let Ok(response) = request.send().await else { return 0 };
    if !response.status().is_success() {
        return 0;
    }
    response
        .json::<serde_json::Value>()
        .await
        .ok()
        .and_then(|body| body.get("delay")?.as_u64())
        .and_then(|delay| u32::try_from(delay).ok())
        .unwrap_or(0)
}

#[tauri::command]
#[specta::specta]
pub fn cancel_relay_probe() {
    GENERATION.fetch_add(1, Ordering::SeqCst);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn each_candidate_gets_its_own_exit_copy_and_keeps_its_dialer_chain() -> Result<()> {
        let exit = exit_node(
            "proxies:\n  - {name: US, type: vless, server: vps, port: 1, dialer-proxy: Relay·Old}\nproxy-groups:\n  - {name: Home, type: select, proxies: [US]}\n",
            "Home",
        )?;
        assert!(exit.get("dialer-proxy").is_none());
        let chain: Vec<Mapping> = serde_yaml_ng::from_str(
            "- {name: HK, type: ss, server: hk, port: 1, dialer-proxy: Entry}\n- {name: Entry, type: ss, server: e, port: 2}\n",
        )?;
        let config = probe_config(&exit, &[chain], 9090, "s");
        let proxies = config["proxies"].as_sequence().context("proxies")?;
        let names: Vec<_> = proxies.iter().map(|p| p["name"].as_str()).collect();
        assert_eq!(names, [Some("r0-0"), Some("r0-1"), Some("x0")]);
        assert_eq!(proxies[0]["dialer-proxy"].as_str(), Some("r0-1"));
        assert_eq!(proxies[2]["dialer-proxy"].as_str(), Some("r0-0"));
        assert!(
            exit_node(
                "proxies: []\nproxy-groups:\n  - {name: G, type: select, proxies: [A, B]}\n",
                "G"
            )
            .is_err()
        );
        Ok(())
    }
}
