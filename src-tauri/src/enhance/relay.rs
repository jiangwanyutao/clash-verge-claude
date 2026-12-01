use anyhow::{Context as _, Result, ensure};
use serde_yaml_ng::{Mapping, Value};
use std::collections::HashSet;

pub const RELAY_PREFIX: &str = "Relay·";

fn name(node: &Mapping) -> Option<&str> {
    node.get("name").and_then(Value::as_str)
}

/// Makes every subscription node dial through the relay snapshot.
/// Nodes that already declare a dialer, built-in outbounds and dedicated-routing nodes keep their own path.
pub fn apply(mut config: Mapping, snapshot: &str) -> Result<Mapping> {
    #[derive(serde::Deserialize)]
    struct Snapshot {
        proxies: Vec<Mapping>,
    }
    // Parser diagnostics can contain node credentials.
    let snapshot: Snapshot =
        serde_yaml_ng::from_str(snapshot).map_err(|_| anyhow::anyhow!("Invalid relay snapshot"))?;
    let chain: HashSet<String> = snapshot.proxies.iter().filter_map(name).map(str::to_owned).collect();
    let relays: Vec<Mapping> = snapshot
        .proxies
        .into_iter()
        .map(|mut node| {
            let renamed = format!("{RELAY_PREFIX}{}", name(&node).unwrap_or_default());
            node.insert("name".into(), renamed.into());
            if let Some(dialer) = node.get("dialer-proxy").and_then(Value::as_str)
                && chain.contains(dialer)
            {
                let dialer = format!("{RELAY_PREFIX}{dialer}");
                node.insert("dialer-proxy".into(), dialer.into());
            }
            node
        })
        .collect();
    let entry = relays
        .first()
        .and_then(name)
        .context("Empty relay snapshot")?
        .to_owned();

    let mut nodes = config
        .get("proxies")
        .and_then(Value::as_sequence)
        .cloned()
        .unwrap_or_default();
    let relay_names: HashSet<&str> = relays.iter().filter_map(name).collect();
    ensure!(
        !nodes
            .iter()
            .filter_map(Value::as_mapping)
            .filter_map(name)
            .any(|existing| relay_names.contains(existing)),
        "A subscription node already uses the relay name"
    );
    for node in nodes.iter_mut().filter_map(Value::as_mapping_mut) {
        let kind = node.get("type").and_then(Value::as_str).unwrap_or_default();
        let dedicated = name(node).is_some_and(|n| n.starts_with("Claude-Verge:") || n.starts_with("Codex-Verge:"));
        if node.contains_key("dialer-proxy") || matches!(kind, "direct" | "reject") || dedicated {
            continue;
        }
        node.insert("dialer-proxy".into(), entry.clone().into());
    }
    nodes.extend(relays.into_iter().map(Value::Mapping));
    config.insert("proxies".into(), Value::Sequence(nodes));
    Ok(config)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn dialer<'a>(config: &'a Mapping, name: &str) -> Option<&'a str> {
        config["proxies"]
            .as_sequence()?
            .iter()
            .find(|node| node["name"].as_str() == Some(name))?
            .get("dialer-proxy")?
            .as_str()
    }

    #[test]
    fn every_plain_node_dials_through_the_copied_relay() -> Result<()> {
        let config: Mapping = serde_yaml_ng::from_str(
            "proxies:\n  - {name: US, type: vless, server: vps.example, port: 443}\n  - {name: Chained, type: vless, server: a.example, port: 1, dialer-proxy: US}\n  - {name: Out, type: direct}\n  - {name: Claude-Verge:US, type: vless, server: b.example, port: 1}\n",
        )?;
        let snapshot = "proxies:\n  - {name: HK, type: trojan, server: hk.example, port: 1, dialer-proxy: Entry}\n  - {name: Entry, type: ss, server: e.example, port: 2}\n";

        let relayed = apply(config, snapshot)?;

        assert_eq!(dialer(&relayed, "US"), Some("Relay·HK"));
        assert_eq!(dialer(&relayed, "Chained"), Some("US"));
        assert_eq!(dialer(&relayed, "Out"), None);
        assert_eq!(dialer(&relayed, "Claude-Verge:US"), None);
        assert_eq!(dialer(&relayed, "Relay·HK"), Some("Relay·Entry"));
        assert_eq!(dialer(&relayed, "Relay·Entry"), None);
        Ok(())
    }

    #[test]
    fn a_name_collision_with_the_relay_fails() -> Result<()> {
        let config: Mapping =
            serde_yaml_ng::from_str("proxies:\n  - {name: Relay·HK, type: ss, server: x, port: 1}\n")?;
        let snapshot = "proxies:\n  - {name: HK, type: trojan, server: hk.example, port: 1}\n";
        assert!(apply(config, snapshot).is_err());
        Ok(())
    }
}
