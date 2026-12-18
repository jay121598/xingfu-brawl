import test from "node:test";
import assert from "node:assert/strict";
import { remainingSeconds, resumeClock, silenceSeconds, startClock } from "../network/clock.js";
import { reportResult } from "../network/report.js";
import { ser, unpackFighter } from "../network/snapshot.js";
import { baseBody, enemiesOf, fixOverlap, initGameState, solids } from "../game/state.js";
import { session } from "../session.js";

test("the online clock follows real elapsed time regardless of physics steps", () => {
  const clock = startClock(500, 3, 180);
  assert.equal(remainingSeconds(clock, 2000), 180);
  assert.equal(remainingSeconds(clock, 5700), 177.8);
  assert.equal(remainingSeconds(clock, 184000), 0);
});

test("a deliberate host pause shifts both deadlines exactly once", () => {
  const clock = startClock(0, 3, 180);
  clock.hiddenAt = 1000;
  resumeClock(clock, 6000, true);
  resumeClock(clock, 7000, true);
  assert.equal(clock.startAt, 8000);
  assert.equal(remainingSeconds(clock, 9000), 179);
});

test("silence begins after countdown, resets on a packet, and times out after 15 seconds", () => {
  const clock = startClock(0, 3, 180);
  assert.equal(silenceSeconds(clock, 0, 5999), null);
  assert.equal(silenceSeconds(clock, 0, 6000), 12);
  assert.equal(silenceSeconds(clock, 6800, 7000), null);
  assert.equal(silenceSeconds(clock, 6800, 21799), 1);
  assert.equal(silenceSeconds(clock, 6800, 21800), 0);
  clock.hiddenAt = 7000;
  resumeClock(clock, 23000, false);
  assert.equal(silenceSeconds(clock, 6800, 23001), null);
  assert.equal(clock.endAt, 183000);
});

test("denied, invalid and ambiguous results do not trigger a second report", async () => {
  for (const reply of [
    { error: { code: "42501" } },
    { error: { code: "429" } },
    { error: { message: "network failure" } },
    { data: { coins: 5 } },
    { data: null },
  ]) {
    let calls = 0;
    const sb = {
      rpc: async () => {
        calls++;
        return reply;
      },
    };
    assert.equal(await reportResult(sb, true, ["tim"]), null);
    assert.equal(calls, 1);
  }
});

test("only an unavailable RPC signature permits the legacy write", async () => {
  const calls = [];
  const data = { wins: 0, coins: 0, games: 1 };
  const sb = {
    rpc: async (...args) => {
      calls.push(args);
      return calls.length === 1 ? { error: { code: "PGRST202" } } : { data };
    },
  };
  assert.deepEqual(await reportResult(sb, false, ["tim"]), data);
  assert.deepEqual(calls, [
    ["xfb_report2", { won: false, chars: ["tim"] }],
    ["xfb_report", { won: false }],
  ]);
});

test("the current RPC preserves a confirmed zero coin balance", async () => {
  const data = { wins: 1, coins: 0, games: 2 };
  const sb = {
    rpc: async (name) => {
      assert.equal(name, "xfb_report2");
      return { data };
    },
  };
  assert.deepEqual(await reportResult(sb, true, []), data);
});

test("compact snapshots restore the full fighter without any previous packet", () => {
  initGameState();
  const player = baseBody({ kind: "teacher", team: 1, x: 2.337, onGround: true, hitSet: new Set() });
  const opponent = baseBody({ kind: "teacher", team: 2 });
  for (const state of [
    {},
    { stun: 0.72, combo: 2, essay: { owner: opponent }, special: [1, 2] },
    { isClone: true, alive: false, onGround: false, vx: -0.5, dash: { t: 0.5 } },
  ]) {
    const fighter = { ...player, ...state };
    const full = ser(fighter, true);
    const compact = JSON.stringify(ser(fighter, true, true));
    assert.equal(full._base, undefined);
    assert.ok(compact.length < JSON.stringify(full).length);
    assert.deepEqual(unpackFighter(JSON.parse(compact)), full);
  }
});

test("legacy and partial fighters are unchanged", () => {
  const f = { id: 3, hp: 1, x: 0 };
  assert.deepEqual(ser(f, true, true), f);
  assert.equal(unpackFighter(f), f);
});

test("changing terrain during a tick immediately invalidates collision surfaces", () => {
  initGameState();
  session.G = { terrains: [] };
  const ground = solids();
  assert.equal(ground, solids());
  const wall = { solid: true, h: 10, x: 100, y: 100, w: 40 };
  session.G.terrains.push(wall);
  const before = solids();
  assert.equal(before, solids());
  assert.equal(before.at(-1), wall);
  const e = { x: 101, y: 98, h: 5, w: 3 };
  fixOverlap(e);
  assert.equal(e.y, 95);
  wall.h = 1;
  assert.equal(solids(), ground);
  session.G.terrains[0] = { ...wall, h: 8 };
  assert.notEqual(solids(), before);
  assert.equal(before.at(-1), wall);
});

test("KO, clone replacement and team changes preserve in-progress enemy iteration", () => {
  const a = { alive: true, team: 1 },
    b = { alive: true, team: 2 };
  session.G = { fighters: [a, b] };
  const before = enemiesOf(a);
  assert.equal(enemiesOf(a), before);
  assert.deepEqual(enemiesOf(b), [a]);
  b.alive = false;
  assert.deepEqual(enemiesOf(a), []);
  const clone = { ...b, alive: true };
  session.G.fighters.push(clone);
  assert.equal(enemiesOf(a)[0], clone);
  assert.equal(before[0], b);
  clone.team = 1;
  assert.deepEqual(enemiesOf(a), []);
});
