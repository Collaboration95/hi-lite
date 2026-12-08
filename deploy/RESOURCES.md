# AWS resources created for Hi-Lite

AWS profile `rewind-terraform-apply`, region `ap-southeast-1`. Everything here was
created by `deploy/provision.sh` on 2026-12-08. No pre-existing resources were
modified.

| Type | Name | Region / AZ | Tags | Details | Created (SGT, UTC+8) |
|---|---|---|---|---|---|
| Lightsail instance | `yih-hi-lite` | ap-southeast-1a | `project=yih-2026` | `nano_3_0` (512 MB, 2 vCPU burst, 20 GB, ~US$5/mo), `ubuntu_24_04`, firewall TCP 22/80/443 | 2026-12-08 21:23:41 |
| Lightsail static IP | `yih-hi-lite-ip` | ap-southeast-1 | none (Lightsail static IPs can't be tagged) | `54.251.104.130`, attached to `yih-hi-lite` | 2026-12-08 21:23:50 |
| Lightsail key pair | `yih-hi-lite-key` | ap-southeast-1 | `project=yih-2026` | public key imported; generated locally, private key only at `~/.ssh/yih-hi-lite.pem` on the deployer's Mac | 2026-12-08 21:23:39 |

Public URL: https://54-251-104-130.sslip.io/ (Let's Encrypt certificate issued by
Caddy on the instance; sslip.io is a wildcard DNS service, so there is no Route 53
record).

On the instance: `/opt/hi-lite` (repo, releases, `current` symlink, `shared/.env.local`),
`/swapfile` (2 GB), `hi-lite.service`, `caddy.service`, user `hilite`.

## Teardown (when the event is over)

```sh
export AWS_PROFILE=rewind-terraform-apply AWS_REGION=ap-southeast-1
aws lightsail detach-static-ip  --static-ip-name yih-hi-lite-ip
aws lightsail release-static-ip --static-ip-name yih-hi-lite-ip
aws lightsail delete-instance   --instance-name yih-hi-lite
aws lightsail delete-key-pair   --key-pair-name yih-hi-lite-key
```
