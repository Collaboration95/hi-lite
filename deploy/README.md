# Hi-Lite on AWS Lightsail

## Deploy

**Live:** https://54-251-104-130.sslip.io/

One Lightsail nano instance (`yih-hi-lite`, Ubuntu 24.04, ap-southeast-1) runs
`vite preview` on 127.0.0.1:5181 as the non-root user `hilite` (systemd unit
`hi-lite.service`, `Restart=always`). Caddy proxies to it and gets a Let's Encrypt
certificate for `54-251-104-130.sslip.io` automatically. `/api/llm` is served by
the Vite plugin in `server/llmPlugin.ts`, which reads `OPENAI_API_KEY` from the
app's `.env.local`.

Prerequisites on the Mac: AWS CLI with the `rewind-terraform-apply` profile (the
scripts set it and `ap-southeast-1` themselves), `~/.ssh/yih-hi-lite.pem`, and the
gitignored `.env.local` at the main checkout.

### Deploy or redeploy a ref

```sh
deploy/deploy.sh main      # or v2, a tag, or a commit SHA
```

The ref must be pushed to GitHub (`Collaboration95/hi-lite`), because the server
fetches from there. The script:

1. copies only the `OPENAI_API_KEY=` line to `/opt/hi-lite/shared/.env.local`
   (mode 600, owner `hilite`) if the server has no key yet. Use
   `deploy/deploy.sh <ref> --refresh-env` after rotating the key;
2. builds the ref into `/opt/hi-lite/releases/<sha>` (`npm ci && npm run build`).
   If the build fails, the live site is left as it was;
3. repoints `/opt/hi-lite/current` to the new release and restarts the service.
   If the app doesn't answer on :5181 within 30 s, it rolls back to the previous
   release automatically;
4. checks `https://…/` for a 200 response from this Mac.

A SHA that is already built on the box reuses that build, so redeploying takes
seconds.

### Roll back

Deploy the previous SHA again. The newest 4 releases stay on the box, so this is
instant:

```sh
deploy/deploy.sh <previous-sha>
# deploy history (UTC time, ref, sha):
ssh -i ~/.ssh/yih-hi-lite.pem ubuntu@54.251.104.130 cat /opt/hi-lite/deploys.log
```

### Provision from scratch

```sh
deploy/provision.sh
```

This is idempotent. It creates the key pair, instance, static IP and the
22/80/443 firewall only if they are missing (looked up by exact `yih-hi-lite*`
name), then runs `remote-setup.sh` on the box. That installs a 2 GB swapfile,
Node 24 (NodeSource), Caddy, the `hilite` user, the systemd unit and the
Caddyfile. It refuses to act on any resource whose name doesn't start with
`yih-hi-lite`.

### Debug

```sh
ssh -i ~/.ssh/yih-hi-lite.pem ubuntu@54.251.104.130
sudo journalctl -u hi-lite -f      # app
sudo journalctl -u caddy -f        # TLS / proxy
```

Note: Caddy rewrites `Host` to `127.0.0.1:5181`. Without that, Vite's preview host
check would reject the `*.sslip.io` host.

### Files

| File | Runs on | Purpose |
|---|---|---|
| `lib.sh` | Mac | shared names, AWS profile/region, ssh helper, name guard |
| `provision.sh` | Mac | create the Lightsail resources, then run `remote-setup.sh` over ssh |
| `remote-setup.sh <domain>` | server (root) | swap, node, caddy, user, systemd unit, Caddyfile |
| `deploy.sh <ref>` | Mac | upload the key line if missing, run `remote-deploy.sh`, verify |
| `remote-deploy.sh <ref>` | server (root) | fetch, build the release, switch, health check / roll back |
| `RESOURCES.md` | — | inventory of the AWS resources that were created |
