# UniFi Farm connector

A small, **read-only** connector that brings the farm's UniFi system into the
Vixapine Farms dashboard: internet health, UniFi devices, connected clients,
UniFi Protect cameras (with snapshots), sensors and lights.

It runs free on Cloudflare Workers and talks only to Ubiquiti's cloud
(`api.ui.com`). Ubiquiti's cloud connector reaches the console's own Network
and Protect APIs, so nothing has to be installed at the farm and no ports are
opened. It never changes a UniFi setting.

```
dashboard (iPad / phone / Mac / TV, signed in to Claude)
   └─ your "UniFi Farm" connector in claude.ai
        └─ this Worker  (holds the UniFi key as a Cloudflare secret)
             └─ api.ui.com  →  your console's Network + Protect
```

## What you need

- The UniFi console on firmware 5.0.3 or later, signed in to your UI account.
- A free Cloudflare account (<https://dash.cloudflare.com/sign-up>).
- A Mac with Node.js 20+ (`node -v`), only for the one-time deploy.

## One-time setup (about 15 minutes)

1. **Make the UniFi key.** Go to <https://unifi.ui.com>, open **API** (or
   **Settings → API Keys**), choose **Create API Key**, and copy it. It is
   shown once. Don't paste it into chats, email or code.

2. **Deploy the Worker** from Terminal on the Mac:

   ```sh
   cd Vixapine-Farms/unifi-connector
   npm install
   npx wrangler login                       # opens Cloudflare in the browser
   npx wrangler secret put UNIFI_API_KEY     # paste the UniFi key when asked
   TOKEN=$(openssl rand -hex 24)
   echo "$TOKEN" | npx wrangler secret put ACCESS_TOKEN
   npx wrangler deploy                       # prints https://vixapine-unifi.<you>.workers.dev
   echo "Connector URL: https://vixapine-unifi.<you>.workers.dev/mcp/$TOKEN"
   ```

   Replace `<you>` with the subdomain `wrangler deploy` printed. Keep the
   connector URL private: the token in it is the password.

3. **Add it to Claude.** In claude.ai open **Settings → Connectors → Add custom
   connector**. Name it exactly **`UniFi Farm`** (the dashboard looks for that
   name) and paste the connector URL. Leave the OAuth fields empty.

4. **Open the dashboard** and tap the network chip at the top of the map.
   Allow the connector when Claude asks. That's it.

Check it any time with `npx wrangler tail` (live logs) or by opening
`https://vixapine-unifi.<you>.workers.dev/health` (should say `ok`).

## Tools

| Tool | What it returns |
| --- | --- |
| `farm_status` | Console, internet (ISP, latency, speed, uptime and a 24 h history), devices (state, CPU, memory, uplink, updates), client counts, cameras, sensors, lights, alarm mode, and a `problems` list. Reused for 45 s so the dashboard stays well under UniFi's 100 requests a minute. |
| `camera_snapshot` | `{cameraId, mimeType, data (base64), at}` for one Protect camera. `highQuality: true` asks for Full HD. |

Both are marked read-only.

## Changing or removing it

- New UniFi key: `npx wrangler secret put UNIFI_API_KEY`, then delete the old
  key at unifi.ui.com.
- New connector URL (if it was shared by mistake): set a new `ACCESS_TOKEN`
  the same way, then update the URL in claude.ai Connectors.
- Turn it off: `npx wrangler delete`, delete the API key at unifi.ui.com, and
  remove the connector in claude.ai.
- More than one console on the account: set `CONSOLE_ID` in `wrangler.toml`.

## Tests

```sh
npm test   # runs against a mocked UniFi API, no network
```
