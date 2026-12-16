// Run: node test/worker.test.mjs   (no network; UniFi is mocked)
import assert from "node:assert/strict";
import worker from "../src/worker.js";

const CID = "HOST1:123";
const calls = [];
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);
globalThis.fetch = async (url, init) => {
  calls.push(url);
  assert.equal(init.headers["X-API-Key"], "k-test");
  const u = new URL(url), p = u.pathname;
  const J = o => new Response(JSON.stringify(o), { headers: { "content-type": "application/json" } });
  if (p === "/v1/hosts") return J({ data: [{ id: CID, type: "console", reportedState: { name: "Farm UDM", hardware: { shortname: "UDMPRO" }, version: "4.1", state: "connected" }, userData: { controllers: ["network", "protect"], email: "secret@example.com" } }] });
  if (p === "/v1/isp-metrics/5m") return J({ data: [{ hostId: CID, periods: [0, 1, 2].map(i => ({ metricTime: new Date(Date.UTC(2026, 11, 16, 20, i * 5)).toISOString(), data: { wan: { avgLatency: 20 + i, maxLatency: 40, download_kbps: 90000, upload_kbps: 12000, uptime: 100, packetLoss: 0, ispName: "Windstream", downtime: 0 } } })) }] });
  const base = `/v1/connector/consoles/${encodeURIComponent(CID)}`;
  if (p === base + "/network/integration/v1/sites") return J({ data: [{ id: "s1", name: "Default" }] });
  if (p === base + "/network/integration/v1/sites/s1/devices") return J({ data: [
    { id: "d1", name: "Gateway", model: "UDM Pro", features: ["gateway", "switching"], state: "ONLINE", firmwareUpdatable: true },
    { id: "d2", name: "Barn AP", model: "U7 Outdoor", features: ["accessPoint"], state: "OFFLINE" }] });
  if (p === base + "/network/integration/v1/sites/s1/devices/d1/statistics/latest") return J({ uptimeSec: 3600, cpuUtilizationPct: 12, memoryUtilizationPct: 40, uplink: { rxRateBps: 1000, txRateBps: 500 } });
  if (p === base + "/network/integration/v1/sites/s1/clients") return J({ totalCount: 3, data: [{ name: "iPad", type: "WIRELESS", connectedAt: "2026-12-16T20:00:00Z" }, { name: "TV", type: "WIRED" }, { name: "Phone", type: "WIRELESS", access: { type: "GUEST" } }] });
  if (p === base + "/protect/integration/v1/cameras") return J([{ id: "cam000001", name: "Goat pen", state: "CONNECTED", modelKey: "camera", type: "G5 Bullet", smartDetectSettings: { objectTypes: ["person", "animal"] }, featureFlags: {} }, { id: "cam000002", name: "Gate", state: "DISCONNECTED", modelKey: "camera" }]);
  if (p === base + "/protect/integration/v1/sensors") return J([{ id: "sen1", name: "Coop", state: "CONNECTED", stats: { temperature: { value: 3.5 }, humidity: { value: 80 } }, batteryStatus: { percentage: 9, isLow: true } }]);
  if (p === base + "/protect/integration/v1/lights") return J([]);
  if (p === base + "/protect/integration/v1/nvrs") return J({ armMode: { status: "disabled" } });
  if (p === base + "/protect/integration/v1/cameras/cam000001/snapshot") return new Response(jpeg, { headers: { "content-type": "image/jpeg" } });
  return new Response("nope", { status: 404 });
};

const env = { UNIFI_API_KEY: "k-test", ACCESS_TOKEN: "tok_abcdefghijklmnop" };
const ctx = { waitUntil() {} };
const rpc = async (body, path = "/mcp/" + env.ACCESS_TOKEN) => worker.fetch(new Request("https://w.example" + path, { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } }), env, ctx);

// wrong token is a plain 404
assert.equal((await rpc({ jsonrpc: "2.0", id: 1, method: "ping" }, "/mcp/wrong")).status, 404);
assert.equal((await worker.fetch(new Request("https://w.example/mcp/" + env.ACCESS_TOKEN), env, ctx)).status, 405);

const init = await (await rpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } })).json();
assert.equal(init.result.serverInfo.name, "vixapine-unifi");
assert.equal((await rpc({ jsonrpc: "2.0", method: "notifications/initialized" })).status, 202);

const tl = await (await rpc({ jsonrpc: "2.0", id: 2, method: "tools/list" })).json();
assert.deepEqual(tl.result.tools.map(t => t.name), ["farm_status", "camera_snapshot"]);
assert.ok(tl.result.tools.every(t => t.annotations.readOnlyHint));

const st = await (await rpc({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "farm_status", arguments: {} } })).json();
const s = JSON.parse(st.result.content[0].text);
assert.equal(st.result.isError, undefined, JSON.stringify(st));
assert.deepEqual(s.errors, []);
assert.equal(s.console.name, "Farm UDM");
assert.equal(s.console.online, true);
assert.ok(!JSON.stringify(s).includes("secret@example.com"), "account email must not leak");
assert.equal(s.internet.isp, "Windstream");
assert.equal(s.internet.now.latencyMs, 22);
assert.equal(s.network.devices.length, 2);
assert.equal(s.network.devices[0].kind, "gateway");
assert.equal(s.network.devices[0].cpu, 12);
assert.equal(s.network.clients.total, 3);
assert.equal(s.network.clients.wireless, 2);
assert.equal(s.network.clients.guests, 1);
assert.equal(s.cameras.length, 2);
assert.equal(s.sensors[0].tempC, 3.5);
const titles = s.problems.map(p => p.title);
assert.ok(titles.includes("Barn AP is offline"), titles);
assert.ok(titles.includes("Camera Gate is disconnected"), titles);
assert.ok(titles.includes("Sensor Coop battery is low"), titles);
assert.ok(titles.some(t => /update/.test(t)), titles);

// cached: a second call makes no new UniFi requests
const n = calls.length;
await rpc({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "farm_status", arguments: {} } });
assert.equal(calls.length, n);

const sn = await (await rpc({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "camera_snapshot", arguments: { cameraId: "cam000001" } } })).json();
const snap = JSON.parse(sn.result.content[0].text);
assert.equal(snap.mimeType, "image/jpeg");
assert.deepEqual([...Buffer.from(snap.data, "base64")], [...jpeg]);

const bad = await (await rpc({ jsonrpc: "2.0", id: 6, method: "tools/call", params: { name: "camera_snapshot", arguments: { cameraId: "../../x" } } })).json();
assert.equal(bad.result.isError, true);

// missing key gives a clear tool error
const nokey = await (await worker.fetch(new Request("https://w.example/mcp/" + env.ACCESS_TOKEN, { method: "POST", body: JSON.stringify({ jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "camera_snapshot", arguments: { cameraId: "cam000001" } } }) }), { ACCESS_TOKEN: env.ACCESS_TOKEN }, ctx)).json();
assert.match(nokey.result.content[0].text, /UNIFI_API_KEY/);

console.log("unifi-connector: all tests passed");
