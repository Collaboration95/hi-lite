#!/usr/bin/env bash
# Runs ON the server as root (piped by provision.sh). Idempotent.
#   remote-setup.sh <domain>
set -euo pipefail
DOMAIN="${1:?domain required}"
NODE_MAJOR="${NODE_MAJOR:-24}"
APT="apt-get -y -q -o DPkg::Lock::Timeout=600 -o Acquire::Retries=5"
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_SUSPEND=1

# Swap: nano has 512 MB RAM; the build needs headroom.
if ! swapon --show=NAME --noheadings | grep -q .; then
  echo "==> adding 2G swap"
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  sysctl -q vm.swappiness=10; echo 'vm.swappiness=10' > /etc/sysctl.d/99-swappiness.conf
fi

$APT update >/dev/null
$APT install git curl ca-certificates gnupg >/dev/null

# Node (NodeSource).
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt "$NODE_MAJOR" ]; then
  echo "==> installing node $NODE_MAJOR"
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash - >/dev/null
  $APT install nodejs >/dev/null
fi
echo "node $(node -v), npm $(npm -v)"

# Caddy (official apt repo).
if ! command -v caddy >/dev/null; then
  echo "==> installing caddy"
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --batch --yes --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  $APT update >/dev/null
  $APT install caddy >/dev/null
fi

# Service user + layout: /opt/hi-lite/{repo,releases/<sha>,current->release,shared/.env.local}
id hilite >/dev/null 2>&1 || useradd --system --create-home --home-dir /home/hilite --shell /usr/sbin/nologin hilite
install -d -o hilite -g hilite -m 755 /opt/hi-lite /opt/hi-lite/releases
install -d -o hilite -g hilite -m 700 /opt/hi-lite/shared

cat > /etc/systemd/system/hi-lite.service <<'UNIT'
[Unit]
Description=Hi-Lite (vite preview + /api/llm proxy)
After=network-online.target
Wants=network-online.target
ConditionPathExists=/opt/hi-lite/current/dist/index.html

[Service]
User=hilite
Group=hilite
WorkingDirectory=/opt/hi-lite/current
ExecStart=/usr/bin/node /opt/hi-lite/current/node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 5181 --strictPort
Restart=always
RestartSec=2
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable hi-lite.service >/dev/null 2>&1

# Caddy: automatic HTTPS for <ip-with-dashes>.sslip.io. Host is rewritten to the
# upstream so Vite's preview host check accepts the request.
cat > /etc/caddy/Caddyfile <<CADDY
$DOMAIN {
	encode zstd gzip
	reverse_proxy 127.0.0.1:5181 {
		header_up Host {upstream_hostport}
	}
}
CADDY
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 || { echo "Caddyfile invalid" >&2; exit 1; }
systemctl enable caddy >/dev/null 2>&1
systemctl reload-or-restart caddy
echo "==> remote setup done for $DOMAIN"
