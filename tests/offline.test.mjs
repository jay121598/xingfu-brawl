import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";

const scope = "https://example.org/game/";
const worker = readFileSync(new URL("../sw.js", import.meta.url), "utf8");

function loadWorker() {
  const handlers = {};
  const stored = new Map();
  const cache = {
    match: async (key) => stored.get(key)?.clone(),
    put: async (key, response) => stored.set(key, response),
  };
  const self = {
    registration: { scope },
    location: new URL("sw.js", scope),
    addEventListener: (event, handler) => (handlers[event] = handler),
  };
  const context = {
    self,
    caches: { open: async () => cache },
    URL,
    setTimeout,
    clearTimeout,
    AbortController,
  };
  runInNewContext(worker, context);
  function request(path, options = {}) {
    let result;
    const url = new URL(path, scope).href;
    handlers.fetch({
      request: { url, method: "GET", headers: new Headers(), ...options },
      respondWith: (response) => (result = response),
    });
    return result;
  }
  return { context, request, stored, handlers };
}

test("online navigations and code replace old offline copies even at the same cache version", async () => {
  const { context, stored, request } = loadWorker();
  for (const [path, key] of [
    ["./", "index.html"],
    ["main.js", "main.js"],
    ["app.css", "app.css"],
  ]) {
    const options = path === "./" ? { mode: "navigate" } : {};
    stored.set(scope + key, new Response("old"));
    context.fetch = async () => new Response("fresh");
    assert.equal(await (await request(path, options)).text(), "fresh");
    context.fetch = async () => {
      throw new Error("offline");
    };
    assert.equal(await (await request(path, options)).text(), "fresh");
    context.fetch = async () => new Response("unavailable", { status: 503 });
    assert.equal(await (await request(path, options)).text(), "fresh");
  }
});

test("only allowlisted static requests are intercepted", () => {
  const { request } = loadWorker();
  assert.equal(request("main.js", { method: "POST" }), undefined);
  assert.equal(request("main.js", { headers: new Headers({ Authorization: "test" }) }), undefined);
  assert.equal(request("main.js", { headers: new Headers({ Range: "bytes=0-10" }) }), undefined);
  assert.equal(request("https://other.example/main.js"), undefined);
  assert.equal(request("api/leaderboard"), undefined);
  assert.equal(request("tests/offline.test.mjs"), undefined);
});

test("a second game window prevents activation of the waiting worker", async () => {
  const { handlers, context } = loadWorker();
  const source = { url: scope, id: "menu" };
  const windows = [source, { url: scope + "#local", id: "playing" }];
  const replies = [];
  let activations = 0;
  context.self.clients = { matchAll: async () => windows };
  context.self.skipWaiting = () => activations++;
  const attempt = () =>
    new Promise((resolve) => {
      handlers.message({
        source,
        data: { type: "APPLY_UPDATE" },
        ports: [{ postMessage: (msg) => replies.push(msg) }],
        waitUntil: resolve,
      });
    });
  await attempt();
  assert.deepEqual(replies, ["busy"]);
  assert.equal(activations, 0);
  windows.pop();
  await attempt();
  assert.equal(activations, 1);
});
