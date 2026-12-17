use serde_yaml_ng::{Mapping, Value};

const FOREIGN_DOH: [&str; 2] = ["https://1.1.1.1/dns-query", "https://8.8.8.8/dns-query"];
const DOMESTIC_DOH: [&str; 2] = ["https://223.5.5.5/dns-query", "https://1.12.12.12/dns-query"];
const BOOTSTRAP: [&str; 2] = ["223.5.5.5", "119.29.29.29"];

fn list(items: &[&str]) -> Value {
    Value::Sequence(items.iter().map(|item| Value::from(*item)).collect())
}

fn non_empty(dns: &Mapping, key: &str) -> Option<Value> {
    dns.get(key)
        .filter(|value| match value {
            Value::Sequence(items) => !items.is_empty(),
            Value::Mapping(items) => !items.is_empty(),
            Value::String(text) => !text.trim().is_empty(),
            _ => false,
        })
        .cloned()
}

/// Keeps mainland resolvers away from everything except proxy node and CN domains.
pub fn harden(mut config: Mapping) -> Mapping {
    let mut dns = config
        .remove("dns")
        .and_then(|value| value.as_mapping().cloned())
        .unwrap_or_default();
    let original_nameserver = non_empty(&dns, "nameserver").unwrap_or_else(|| list(&DOMESTIC_DOH));
    let original_policy = non_empty(&dns, "nameserver-policy");

    // 节点域名沿用订阅原来的解析方式，避免节点因解析变化而连不上
    if non_empty(&dns, "proxy-server-nameserver").is_none() {
        dns.insert("proxy-server-nameserver".into(), original_nameserver);
        match &original_policy {
            Some(policy) => dns.insert("proxy-server-nameserver-policy".into(), policy.clone()),
            None => dns.remove("proxy-server-nameserver-policy"),
        };
    }

    let mut policy = original_policy
        .and_then(|value| value.as_mapping().cloned())
        .unwrap_or_default();
    policy.insert("geosite:cn".into(), list(&DOMESTIC_DOH));
    dns.insert("nameserver-policy".into(), Value::Mapping(policy));
    dns.insert("nameserver".into(), list(&FOREIGN_DOH));
    dns.remove("fallback");
    dns.remove("fallback-filter");
    dns.insert("respect-rules".into(), true.into());
    dns.insert("prefer-h3".into(), false.into());
    dns.insert("enable".into(), true.into());
    if !dns.contains_key("enhanced-mode") {
        dns.insert("enhanced-mode".into(), "fake-ip".into());
    }
    if non_empty(&dns, "default-nameserver").is_none() {
        dns.insert("default-nameserver".into(), list(&BOOTSTRAP));
    }
    config.insert("dns".into(), Value::Mapping(dns));
    config
}

#[cfg(test)]
#[allow(clippy::expect_used, clippy::panic, reason = "tests assert by panicking")]
mod tests {
    use super::*;

    fn dns_of(yaml: &str) -> Mapping {
        let config: Mapping = serde_yaml_ng::from_str(yaml).expect("valid yaml");
        harden(config)
            .get("dns")
            .and_then(Value::as_mapping)
            .cloned()
            .expect("dns section")
    }

    fn strings(dns: &Mapping, key: &str) -> Vec<String> {
        dns.get(key)
            .and_then(Value::as_sequence)
            .map_or_else(Vec::new, |items| {
                items.iter().filter_map(|v| v.as_str().map(str::to_owned)).collect()
            })
    }

    #[test]
    fn mainland_resolvers_only_resolve_nodes_and_cn_domains() {
        let dns = dns_of(
            "dns:\n  enable: true\n  enhanced-mode: fake-ip\n  prefer-h3: true\n  default-nameserver: [119.29.29.29]\n  nameserver: [223.5.5.5, 'https://doh.pub/dns-query']\n  fallback: [114.114.114.114]\n  fallback-filter: {geoip: true}\n  nameserver-policy: {'*.node.example': ['https://resolver.example/q']}\n",
        );
        assert_eq!(
            strings(&dns, "nameserver"),
            ["https://1.1.1.1/dns-query", "https://8.8.8.8/dns-query"]
        );
        assert_eq!(dns["respect-rules"].as_bool(), Some(true));
        assert_eq!(dns["prefer-h3"].as_bool(), Some(false));
        assert!(!dns.contains_key("fallback") && !dns.contains_key("fallback-filter"));
        // 节点域名仍按订阅原有方式解析
        assert_eq!(
            strings(&dns, "proxy-server-nameserver"),
            ["223.5.5.5", "https://doh.pub/dns-query"]
        );
        assert_eq!(
            dns["proxy-server-nameserver-policy"]["*.node.example"][0].as_str(),
            Some("https://resolver.example/q")
        );
        let policy = dns["nameserver-policy"].as_mapping().expect("policy");
        assert!(policy.contains_key("*.node.example"));
        assert_eq!(policy["geosite:cn"][0].as_str(), Some("https://223.5.5.5/dns-query"));
        assert_eq!(strings(&dns, "default-nameserver"), ["119.29.29.29"]);
        assert_eq!(dns["enhanced-mode"].as_str(), Some("fake-ip"));
    }

    #[test]
    fn subscription_node_resolver_is_kept() {
        let dns = dns_of(
            "dns:\n  nameserver: [223.5.5.5]\n  proxy-server-nameserver: ['https://node-dns.example/q']\n  proxy-server-nameserver-policy: {'a.example': 1.2.3.4}\n",
        );
        assert_eq!(strings(&dns, "proxy-server-nameserver"), ["https://node-dns.example/q"]);
        assert_eq!(
            dns["proxy-server-nameserver-policy"]["a.example"].as_str(),
            Some("1.2.3.4")
        );
    }

    #[test]
    fn missing_dns_section_never_falls_back_to_system_dns() {
        let dns = dns_of("mode: rule\n");
        assert_eq!(dns["enable"].as_bool(), Some(true));
        assert_eq!(dns["enhanced-mode"].as_str(), Some("fake-ip"));
        assert_eq!(dns["respect-rules"].as_bool(), Some(true));
        assert_eq!(
            strings(&dns, "proxy-server-nameserver"),
            ["https://223.5.5.5/dns-query", "https://1.12.12.12/dns-query"]
        );
        assert!(!strings(&dns, "default-nameserver").is_empty());
        assert!(!dns.contains_key("proxy-server-nameserver-policy"));
    }
}
