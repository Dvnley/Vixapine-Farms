// Vixapine Farms UniFi connector: a small, read-only MCP server for Cloudflare Workers.
//
// It holds the UniFi Site Manager API key (a Worker secret) and answers two tools:
//   farm_status      one summary of internet, UniFi devices, clients, cameras, sensors and lights
//   camera_snapshot  a current JPEG from one UniFi Protect camera
// Everything goes through Ubiquiti's cloud (api.ui.com), including the console's own
// Network and Protect APIs via the Site Manager connector, so nothing runs at the farm.
//
// Secrets (set with `npx wrangler secret put NAME`, never in this file):
//   UNIFI_API_KEY  key from unifi.ui.com > Settings > API Keys
//   ACCESS_TOKEN   long random string; the connector URL is https://<worker>/mcp/<ACCESS_TOKEN>
// Optional plain var: CONSOLE_ID (host id of the console, when the account has several).

const API = "https://api.ui.com";
const PROTOCOL = "2025-06-18";
const STATUS_TTL = 45; // seconds the summary is reused, to stay well under UniFi's 100 requests/minute

const TOOLS = [
  {
    name: "farm_status",
    title: "Farm network and cameras",
    description: "Read-only summary of the farm's UniFi system: internet health (ISP, latency, speed, uptime over 24 h), UniFi devices with online state and load, connected client counts, UniFi Protect cameras, sensors and lights, and a list of problems. Takes no arguments.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "camera_snapshot",
    title: "Camera snapshot",
    description: "Read-only: a current JPEG snapshot from one UniFi Protect camera. Answers JSON {cameraId, mimeType, data (base64), at}.",
    inputSchema: {
      type: "object",
      properties: {
        cameraId: { type: "string", description: "Camera id from farm_status cameras[].id" },
        highQuality: { type: "boolean", description: "Full HD instead of the smaller default. Larger and slower." },
      },
      required: ["cameraId"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/" || url.pathname === "/health") return new Response("ok\n", { headers: { "content-type": "text/plain" } });
    const m = /^\/mcp\/([^/]+)\/?$/.exec(url.pathname);
    if (!m || !env.ACCESS_TOKEN || !safeEqual(decodeURIComponent(m[1]), env.ACCESS_TOKEN)) return new Response("Not found\n", { status: 404 });
    if (request.method === "GET" || request.method === "DELETE") return new Response(null, { status: 405, headers: { allow: "POST" } });
    if (request.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });
    let msg;
    try { msg = await request.json(); } catch { return json(rpcError(null, -32700, "Parse error"), 400); }
    if (Array.isArray(msg)) {
      const out = (await Promise.all(msg.map(x => handle(x, env, ctx)))).filter(Boolean);
      return out.length ? json(out) : new Response(null, { status: 202 });
    }
    const res = await handle(msg, env, ctx);
    return res ? json(res) : new Response(null, { status: 202 });
  },
};

async function handle(msg, env, ctx) {
  if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return rpcError(msg?.id ?? null, -32600, "Invalid request");
  const isNote = msg.id === undefined || msg.id === null;
  const ok = result => (isNote ? null : { jsonrpc: "2.0", id: msg.id, result });
  switch (msg.method) {
    case "initialize":
      return ok({
        protocolVersion: typeof msg.params?.protocolVersion === "string" ? msg.params.protocolVersion : PROTOCOL,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "vixapine-unifi", title: "UniFi Farm", version: "1.0.0" },
        instructions: "Read-only view of the Vixapine Farms UniFi network and cameras. Nothing here changes UniFi settings.",
      });
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS });
    case "tools/call": {
      const name = msg.params?.name, args = msg.params?.arguments || {};
      try {
        if (!env.UNIFI_API_KEY) throw new Error("UNIFI_API_KEY is not set on the Worker. Run: npx wrangler secret put UNIFI_API_KEY");
        if (name === "farm_status") {
          const s = await cached(ctx, "status", STATUS_TTL, () => farmStatus(env));
          return ok({ content: [{ type: "text", text: JSON.stringify(s) }], structuredContent: s });
        }
        if (name === "camera_snapshot") {
          const snap = await cameraSnapshot(env, args);
          return ok({ content: [{ type: "text", text: JSON.stringify(snap) }] });
        }
        return isNote ? null : rpcError(msg.id, -32602, "Unknown tool: " + name);
      } catch (e) {
        return ok({ isError: true, content: [{ type: "text", text: String(e?.message || e) }] });
      }
    }
    default:
      if (msg.method.startsWith("notifications/")) return null;
      return isNote ? null : rpcError(msg.id, -32601, "Method not found");
  }
}

/* ---------------- UniFi calls ---------------- */

async function ui(env, path, { raw = false } = {}) {
  const r = await fetch(API + path, { headers: { "X-API-Key": env.UNIFI_API_KEY, accept: raw ? "image/jpeg" : "application/json" } });
  if (!r.ok) {
    const body = await r.text().catch(() => "");
    const why = r.status === 401 ? "the API key was refused" : r.status === 403 ? "the key isn't allowed to do this" : r.status === 429 ? "UniFi rate limit, try again in a minute" : "HTTP " + r.status;
    const err = new Error(`UniFi ${path.split("?")[0]}: ${why}${body ? " (" + body.slice(0, 160) + ")" : ""}`);
    err.status = r.status;
    throw err;
  }
  return raw ? r : r.json();
}
const list = x => (Array.isArray(x) ? x : Array.isArray(x?.data) ? x.data : []);

async function pickConsole(env) {
  const hosts = list(await ui(env, "/v1/hosts?pageSize=50"));
  const consoles = hosts.map(h => {
    const rs = h.reportedState || {}, ud = h.userData || {};
    const member = (ud.consoleGroupMembers || [])[0]?.roleAttributes?.connectedState;
    const state = rs.state || member || "";
    return {
      id: h.id,
      name: rs.name || rs.hostname || "UniFi console",
      model: rs.hardware?.shortname || rs.hardware?.name || "",
      version: rs.version || rs.firmwareVersion || "",
      online: state ? /^connected$/i.test(state) : null,
      apps: Array.isArray(ud.controllers) ? ud.controllers : Array.isArray(ud.apps) ? ud.apps : [],
      type: h.type || "",
    };
  });
  let chosen = env.CONSOLE_ID ? consoles.find(c => c.id === env.CONSOLE_ID) : null;
  chosen ||= consoles.find(c => c.apps.includes("network") || c.apps.includes("protect")) || consoles[0] || null;
  return { consoles, chosen };
}

const conn = (id, app, path) => `/v1/connector/consoles/${encodeURIComponent(id)}/${app}/integration${path}`;

async function farmStatus(env) {
  const errors = [], at = new Date().toISOString();
  const tryit = async (label, fn, fallback) => { try { return await fn(); } catch (e) { errors.push(label + ": " + (e?.message || e)); return fallback; } };

  const { consoles, chosen } = await pickConsole(env);
  if (!chosen) throw new Error("No UniFi console found on this account. Check the key belongs to the account that owns the farm console.");
  const cid = chosen.id;

  const hasProtect = !chosen.apps.length || chosen.apps.includes("protect");
  const protect = (label, path, fb) => hasProtect ? tryit(label, async () => ui(env, conn(cid, "protect", path)), fb) : Promise.resolve(fb);
  const [isp, net, cameras, sensors, lights, nvr] = await Promise.all([
    tryit("Internet", () => ispMetrics(env, cid), null),
    tryit("Network", () => network(env, cid), null),
    protect("Cameras", "/v1/cameras", null).then(x => x && list(x)),
    protect("Sensors", "/v1/sensors", []).then(list),
    protect("Lights", "/v1/lights", []).then(list),
    protect("Recorder", "/v1/nvrs", null),
  ]);

  const cams = (cameras || []).map(c => ({
    id: c.id, name: c.name || c.modelKey || "Camera", model: c.type || c.modelKey || "", state: c.state,
    online: c.state === "CONNECTED", smart: c.smartDetectSettings?.objectTypes || [], hasMic: !!c.featureFlags?.hasMic,
    fullHd: !!c.featureFlags?.supportFullHdSnapshot,
  }));
  const sens = (sensors || []).map(s => ({
    id: s.id, name: s.name || "Sensor", state: s.state, online: s.state === "CONNECTED", mount: s.mountType,
    tempC: s.stats?.temperature?.value ?? null, humidity: s.stats?.humidity?.value ?? null, light: s.stats?.light?.value ?? null,
    battery: s.batteryStatus?.percentage ?? null, batteryLow: !!s.batteryStatus?.isLow, isOpened: s.isOpened ?? null,
    motionAt: s.motionDetectedAt ?? null, leakAt: s.leakDetectedAt ?? s.externalLeakDetectedAt ?? null, alarmAt: s.alarmTriggeredAt ?? null,
  }));
  const lts = (lights || []).map(l => ({ id: l.id, name: l.name || "Light", state: l.state, online: l.state === "CONNECTED", on: !!l.isLightOn, dark: !!l.isDark, lastMotion: l.lastMotion ?? null }));

  const problems = [];
  if (chosen.online === false) problems.push({ level: "alert", title: `${chosen.name} is offline in UniFi`, detail: "The console isn't reaching Ubiquiti's cloud." });
  if (isp?.now && isp.now.uptime != null && isp.now.uptime < 100) problems.push({ level: isp.now.uptime < 50 ? "alert" : "warn", title: "Internet dropped in the last 5 minutes", detail: `Uptime ${isp.now.uptime}%` });
  if (isp?.now && isp.now.packetLoss > 2) problems.push({ level: "warn", title: "Internet is losing packets", detail: `${isp.now.packetLoss}% loss` });
  for (const d of net?.devices || []) if (!d.online) problems.push({ level: "alert", title: `${d.name} is ${String(d.state).toLowerCase().replace(/_/g, " ")}`, detail: d.model });
  for (const c of cams) if (!c.online) problems.push({ level: "alert", title: `Camera ${c.name} is ${String(c.state).toLowerCase()}`, detail: c.model });
  for (const s of sens) {
    if (!s.online) problems.push({ level: "warn", title: `Sensor ${s.name} is offline`, detail: "" });
    if (s.batteryLow) problems.push({ level: "warn", title: `Sensor ${s.name} battery is low`, detail: s.battery != null ? s.battery + "%" : "" });
    if (s.leakAt && Date.now() - s.leakAt < 864e5) problems.push({ level: "alert", title: `Leak at ${s.name}`, detail: new Date(s.leakAt).toISOString() });
  }
  const upd = (net?.devices || []).filter(d => d.fwUpdate).length;
  if (upd) problems.push({ level: "info", title: `${upd} UniFi update${upd > 1 ? "s" : ""} available`, detail: "Install from the UniFi app when convenient." });

  return {
    at, console: chosen, protect: hasProtect, consoles: consoles.length > 1 ? consoles : undefined,
    internet: isp, network: net, cameras: cameras ? cams : null, sensors: sens, lights: lts,
    alarm: nvr?.armMode?.status ?? null, problems, errors,
  };
}

async function ispMetrics(env, cid) {
  const r = await ui(env, "/v1/isp-metrics/5m?duration=24h");
  const rows = list(r);
  const row = rows.find(x => x.hostId === cid) || rows[0];
  const periods = (row?.periods || []).map(p => ({ t: Date.parse(p.metricTime), ...(p.data?.wan || {}) })).filter(p => p.t).sort((a, b) => a.t - b.t);
  if (!periods.length) return null;
  const last = periods[periods.length - 1];
  const avg = k => Math.round(periods.reduce((n, p) => n + (+p[k] || 0), 0) / periods.length * 10) / 10;
  // about 48 points for the 24 hour sparkline
  const step = Math.max(1, Math.floor(periods.length / 48));
  const history = periods.filter((_, i) => i % step === 0 || i === periods.length - 1).map(p => ({ t: p.t, lat: p.avgLatency ?? null, down: p.download_kbps ?? null, up: p.upload_kbps ?? null, uptime: p.uptime ?? null, loss: p.packetLoss ?? null }));
  return {
    isp: last.ispName || "", asn: last.ispAsn || "",
    now: { t: last.t, latencyMs: last.avgLatency ?? null, maxLatencyMs: last.maxLatency ?? null, downKbps: last.download_kbps ?? null, upKbps: last.upload_kbps ?? null, uptime: last.uptime ?? null, packetLoss: last.packetLoss ?? null },
    day: { uptime: avg("uptime"), latencyMs: avg("avgLatency"), downtimeMin: Math.round(periods.reduce((n, p) => n + (+p.downtime || 0), 0) / 60) },
    history,
  };
}

async function network(env, cid) {
  const sites = list(await ui(env, conn(cid, "network", "/v1/sites")));
  const site = sites[0];
  if (!site) return { sites: 0, devices: [], clients: null };
  const sid = encodeURIComponent(site.id);
  const [devs, clients] = await Promise.all([
    ui(env, conn(cid, "network", `/v1/sites/${sid}/devices?limit=200`)),
    allClients(env, cid, sid),
  ]);
  const devices = list(devs).slice(0, 60);
  // live stats for the first 20 devices (one request each)
  const stats = await Promise.all(devices.slice(0, 20).map(d =>
    d.state === "ONLINE" ? ui(env, conn(cid, "network", `/v1/sites/${sid}/devices/${encodeURIComponent(d.id)}/statistics/latest`)).catch(() => null) : null));
  const kind = f => (f || []).includes("gateway") ? "gateway" : (f || []).includes("switching") ? "switch" : (f || []).includes("accessPoint") ? "ap" : "other";
  return {
    site: site.name || "Default", sites: sites.length,
    devices: devices.map((d, i) => {
      const s = stats[i];
      return {
        id: d.id, name: d.name || d.model, model: d.model, kind: kind(d.features), state: d.state, online: d.state === "ONLINE",
        ip: d.ipAddress, fw: d.firmwareVersion, fwUpdate: !!d.firmwareUpdatable,
        uptimeSec: s?.uptimeSec ?? null, cpu: s?.cpuUtilizationPct ?? null, mem: s?.memoryUtilizationPct ?? null,
        rxBps: s?.uplink?.rxRateBps ?? null, txBps: s?.uplink?.txRateBps ?? null,
      };
    }),
    clients,
  };
}

async function allClients(env, cid, sid) {
  const out = [];
  for (let off = 0; off < 1000; off += 200) {
    const r = await ui(env, conn(cid, "network", `/v1/sites/${sid}/clients?limit=200&offset=${off}`));
    const d = list(r);
    out.push(...d);
    if (d.length < 200 || out.length >= (r.totalCount || 0)) break;
  }
  const t = c => String(c.type || "").toUpperCase();
  const guest = c => /guest/i.test(JSON.stringify(c.access || ""));
  return {
    total: out.length,
    wired: out.filter(c => t(c) === "WIRED").length,
    wireless: out.filter(c => t(c) === "WIRELESS").length,
    vpn: out.filter(c => t(c) === "VPN").length,
    guests: out.filter(guest).length,
    recent: out.filter(c => c.connectedAt).sort((a, b) => Date.parse(b.connectedAt) - Date.parse(a.connectedAt)).slice(0, 12)
      .map(c => ({ name: c.name || "Unnamed device", type: t(c).toLowerCase(), connectedAt: c.connectedAt })),
  };
}

async function cameraSnapshot(env, args) {
  const id = String(args?.cameraId || "");
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(id)) throw new Error("cameraId is missing or not valid");
  const { chosen } = await cached(null, "console", 300, () => pickConsole(env));
  if (!chosen) throw new Error("No UniFi console found on this account.");
  const q = args?.highQuality ? "?highQuality=true" : "";
  const r = await ui(env, conn(chosen.id, "protect", `/v1/cameras/${encodeURIComponent(id)}/snapshot${q}`), { raw: true });
  const buf = await r.arrayBuffer();
  return { cameraId: id, mimeType: r.headers.get("content-type") || "image/jpeg", data: b64(buf), bytes: buf.byteLength, at: new Date().toISOString() };
}

/* ---------------- helpers ---------------- */

const memo = new Map();
async function cached(ctx, key, ttl, fn) {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.t < ttl * 1000) return hit.v;
  const v = await fn();
  memo.set(key, { t: Date.now(), v });
  return v;
}
function b64(buf) {
  const u = new Uint8Array(buf); let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const rpcError = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });

export const _test = { handle, farmStatus, ispMetrics, safeEqual, b64, memo };
