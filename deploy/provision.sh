#!/usr/bin/env bash
# Idempotently create the Hi-Lite Lightsail resources (by exact name), then run
# remote-setup.sh on the box. Never modifies anything not named yih-hi-lite*.
#   deploy/provision.sh            # nano bundle
#   BUNDLE=micro_3_0 deploy/provision.sh   # only for a brand-new instance
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
. "$DIR/lib.sh"
BUNDLE="${BUNDLE:-nano_3_0}"
AZ="${AZ:-ap-southeast-1a}"
TAGS="key=$TAG_KEY,value=$TAG_VALUE"

# 1. Key pair: generated locally, public half imported. Private key never leaves this Mac.
guard "$KEY_NAME"
if ! aws lightsail get-key-pair --key-pair-name "$KEY_NAME" >/dev/null 2>&1; then
  if [ ! -f "$SSH_KEY" ]; then
    log "generating $SSH_KEY"
    ssh-keygen -q -t rsa -b 4096 -m PEM -N '' -C "$KEY_NAME" -f "$SSH_KEY"
  fi
  chmod 600 "$SSH_KEY"
  [ -f "$SSH_KEY.pub" ] || ssh-keygen -y -f "$SSH_KEY" > "$SSH_KEY.pub"
  log "importing key pair $KEY_NAME"
  aws lightsail import-key-pair --key-pair-name "$KEY_NAME" --public-key-base64 "$(cat "$SSH_KEY.pub")" >/dev/null
  aws lightsail tag-resource --resource-name "$KEY_NAME" --tags "$TAGS" >/dev/null 2>&1 || log "(key pair not taggable; skipped)"
else
  [ -f "$SSH_KEY" ] || die "key pair $KEY_NAME exists in Lightsail but $SSH_KEY is missing"
  log "key pair $KEY_NAME exists"
fi

# 2. Instance.
guard "$NAME"
if ! aws lightsail get-instance --instance-name "$NAME" >/dev/null 2>&1; then
  log "creating instance $NAME ($BUNDLE, ubuntu_24_04, $AZ)"
  aws lightsail create-instances --instance-names "$NAME" --availability-zone "$AZ" \
    --blueprint-id ubuntu_24_04 --bundle-id "$BUNDLE" --key-pair-name "$KEY_NAME" \
    --tags "$TAGS" >/dev/null
else
  log "instance $NAME exists"
fi
for _ in $(seq 60); do
  state=$(aws lightsail get-instance --instance-name "$NAME" --query instance.state.name --output text)
  [ "$state" = running ] && break
  sleep 5
done
[ "$state" = running ] || die "instance $NAME not running (state=$state)"

# 3. Static IP, attached to our instance only.
guard "$STATIC_IP_NAME"
if ! aws lightsail get-static-ip --static-ip-name "$STATIC_IP_NAME" >/dev/null 2>&1; then
  log "allocating static IP $STATIC_IP_NAME"
  aws lightsail allocate-static-ip --static-ip-name "$STATIC_IP_NAME" >/dev/null
  aws lightsail tag-resource --resource-name "$STATIC_IP_NAME" --tags "$TAGS" >/dev/null 2>&1 || log "(static IP not taggable; skipped)"
fi
attached_to=$(aws lightsail get-static-ip --static-ip-name "$STATIC_IP_NAME" --query 'staticIp.attachedTo' --output text)
if [ "$attached_to" != "$NAME" ]; then
  [ "$attached_to" = None ] || [ -z "$attached_to" ] || die "$STATIC_IP_NAME is attached to '$attached_to', not $NAME"
  log "attaching $STATIC_IP_NAME to $NAME"
  aws lightsail attach-static-ip --static-ip-name "$STATIC_IP_NAME" --instance-name "$NAME" >/dev/null
fi
IP=$(static_ip)

# 4. Firewall: exactly 22, 80, 443 on this instance.
guard "$NAME"
log "setting ports 22/80/443 on $NAME"
aws lightsail put-instance-public-ports --instance-name "$NAME" --port-infos \
  fromPort=22,toPort=22,protocol=tcp fromPort=80,toPort=80,protocol=tcp fromPort=443,toPort=443,protocol=tcp >/dev/null

# 5. Wait for SSH, then install node/caddy/swap/systemd unit.
log "waiting for ssh on $IP"
for _ in $(seq 60); do rssh "$IP" true 2>/dev/null && break; sleep 5; done
rssh "$IP" true || die "ssh to $IP failed"
DOMAIN=$(domain_for "$IP")
log "running remote-setup.sh for $DOMAIN"
rssh "$IP" "sudo bash -s -- '$DOMAIN'" < "$DIR/remote-setup.sh"
log "provisioned: $NAME at $IP -> https://$DOMAIN/"
