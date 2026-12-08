#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ChannelIdentity {
    pub id: &'static str,
    pub service_slug: &'static str,
    pub windows_service_name: &'static str,
    pub service_display_name: &'static str,
    pub macos_app_bundle_id: &'static str,
    pub macos_service_id: &'static str,
}

// Claude Route installs beside Clash Verge Rev, so no name, path, pipe or lock may match upstream's.
#[cfg(not(feature = "development-channel"))]
pub const CHANNEL_IDENTITY: ChannelIdentity = ChannelIdentity {
    id: "claude-route",
    service_slug: "claude-route-service",
    windows_service_name: "claude_route_service",
    service_display_name: "Claude Route Service",
    macos_app_bundle_id: "io.github.jiangwanyutao.claude-verge",
    macos_service_id: "io.github.jiangwanyutao.claude-verge.service",
};

#[cfg(feature = "development-channel")]
pub const CHANNEL_IDENTITY: ChannelIdentity = ChannelIdentity {
    id: "claude-route-dev",
    service_slug: "claude-route-service-dev",
    windows_service_name: "claude_route_service_dev",
    service_display_name: "Claude Route Development Service",
    macos_app_bundle_id: "io.github.jiangwanyutao.claude-verge.dev",
    macos_service_id: "io.github.jiangwanyutao.claude-verge.dev.service",
};

pub const SERVICE_SLUG: &str = CHANNEL_IDENTITY.service_slug;
pub const WINDOWS_SERVICE_NAME: &str = CHANNEL_IDENTITY.windows_service_name;
pub const SERVICE_DISPLAY_NAME: &str = CHANNEL_IDENTITY.service_display_name;
pub const MACOS_APP_BUNDLE_ID: &str = CHANNEL_IDENTITY.macos_app_bundle_id;
pub const MACOS_SERVICE_ID: &str = CHANNEL_IDENTITY.macos_service_id;

/// File stem shared by the service executable of both channels.
pub const SERVICE_BINARY: &str = "claude-route-service";
/// Cores the service will run; Claude Route bundles Mihomo under these stems.
pub const CORE_NAMES: [&str; 2] = ["claude-mihomo", "claude-mihomo-alpha"];

#[cfg(test)]
mod tests {
    use super::{CHANNEL_IDENTITY, CORE_NAMES, SERVICE_BINARY};

    #[test]
    fn compiled_channel_has_a_self_consistent_identity() {
        assert!(!CHANNEL_IDENTITY.id.is_empty());
        assert!(CHANNEL_IDENTITY.service_slug.starts_with("claude-route-service"));
        assert!(
            CHANNEL_IDENTITY
                .windows_service_name
                .starts_with("claude_route_service")
        );
        assert!(
            CHANNEL_IDENTITY
                .macos_service_id
                .starts_with(CHANNEL_IDENTITY.macos_app_bundle_id)
        );
    }

    #[test]
    fn no_identity_overlaps_clash_verge_rev() {
        let identity = CHANNEL_IDENTITY;
        for name in [
            identity.id,
            identity.service_slug,
            identity.windows_service_name,
            identity.service_display_name,
            identity.macos_app_bundle_id,
            identity.macos_service_id,
            SERVICE_BINARY,
            crate::IPC_PATH,
        ]
        .into_iter()
        .chain(CORE_NAMES)
        {
            let lower = name.to_ascii_lowercase();
            assert!(
                !lower.contains("clash-verge") && !lower.contains("clash_verge") && !lower.contains("verge-mihomo"),
                "{name} collides with Clash Verge Rev"
            );
        }
        // Upstream's channel id names the shared Windows core pipes.
        assert!(!matches!(identity.id, "production" | "development"));
    }
}
