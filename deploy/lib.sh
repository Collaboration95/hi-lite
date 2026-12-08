# shellcheck shell=bash disable=SC2034,SC2046
# Shared settings for the deploy/*.sh scripts. Sourced, not run.
# Only ever touches Lightsail resources whose names start with "yih-hi-lite".
NAME=yih-hi-lite
STATIC_IP_NAME=yih-hi-lite-ip
KEY_NAME=yih-hi-lite-key
TAG_KEY=project
TAG_VALUE=yih-2026
export AWS_PROFILE=rewind-terraform-apply
export AWS_REGION=ap-southeast-1 AWS_DEFAULT_REGION=ap-southeast-1
SSH_KEY="${SSH_KEY:-$HOME/.ssh/yih-hi-lite.pem}"
KNOWN_HOSTS="$HOME/.ssh/known_hosts_yih_hi_lite"
# Where the OPENAI_API_KEY line is copied from (gitignored; never committed).
ENV_SRC="${ENV_SRC:-/Users/speedpowermac/Documents/projects/CODE_MAIN/personal/hi-lite/.env.local}"

die() { echo "error: $*" >&2; exit 1; }
log() { echo "==> $*" >&2; }

# Refuse to act on anything not ours.
guard() { case "$1" in yih-hi-lite*) ;; *) die "refusing to touch non-yih-hi-lite resource '$1'";; esac; }

static_ip() {
  aws lightsail get-static-ip --static-ip-name "$STATIC_IP_NAME" --query staticIp.ipAddress --output text
}
domain_for() { echo "$(echo "$1" | tr . -).sslip.io"; }

ssh_opts() { echo "-i $SSH_KEY -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o UserKnownHostsFile=$KNOWN_HOSTS -o ConnectTimeout=10 -o ServerAliveInterval=30"; }
rssh() { local ip="$1"; shift; ssh $(ssh_opts) "ubuntu@$ip" "$@"; }
