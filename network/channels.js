import { LOCAL } from "./config.js";
import { SB } from "./account.js";
export { joinChannel };
// ---------- 頻道（Supabase Realtime／本機 BroadcastChannel） ----------
function joinChannel(name, key, h) {
  if (LOCAL) {
    const bc = new BroadcastChannel("xfb:" + name),
      mem = new Map();
    let mine = null,
      alive = true;
    const emit = () =>
      h.onPresence && h.onPresence([...mem.values()].map((m) => m.meta).concat(mine ? [mine] : []));
    bc.onmessage = (ev) => {
      if (window.__loss && ev.data.t === "m" && Math.random() < window.__loss) return;
      const L = (window.__lag || 0) + (window.__jit ? Math.random() * window.__jit : 0);
      if (L) setTimeout(() => hm(ev), L);
      else hm(ev);
    };
    const hm = (ev) => {
      const m = ev.data;
      if (!alive) return;
      if (m.t === "m") h.onMsg && h.onMsg(m.e, m.d);
      else if (m.t === "p") {
        const had = mem.has(m.k);
        mem.set(m.k, { meta: m.meta, at: Date.now() });
        if (!had || JSON.stringify(m.meta) !== m.js) emit();
        if (m.ask && mine) bc.postMessage({ t: "p", k: key, meta: mine });
      } else if (m.t === "bye") {
        mem.delete(m.k);
        emit();
      }
    };
    const hb = setInterval(() => {
      if (mine) bc.postMessage({ t: "p", k: key, meta: mine });
      let ch = false;
      for (const [k, v] of mem)
        if (Date.now() - v.at > 3500) {
          mem.delete(k);
          ch = true;
        }
      if (ch) emit();
    }, 1000);
    setTimeout(() => h.onReady && h.onReady(), 30);
    return {
      send: (e, d) => {
        if (alive) bc.postMessage({ t: "m", e, d });
      },
      track: (o) => {
        mine = o;
        bc.postMessage({ t: "p", k: key, meta: o, ask: 1 });
        emit();
      },
      leave: () => {
        alive = false;
        clearInterval(hb);
        try {
          bc.postMessage({ t: "bye", k: key });
          bc.close();
        } catch (_) {}
      },
    };
  }
  const ch = SB.channel(name, { config: { broadcast: { self: false, ack: false }, presence: { key } } });
  let ready = false,
    pend = null,
    lastJ = "";
  ch.on("broadcast", { event: "m" }, ({ payload }) => h.onMsg && h.onMsg(payload.e, payload.d));
  ch.on("presence", { event: "sync" }, () => {
    const st = ch.presenceState();
    h.onPresence && h.onPresence(Object.values(st).map((a) => a[0]));
  });
  ch.subscribe((s) => {
    if (s === "SUBSCRIBED") {
      ready = true;
      if (pend) ch.track(pend);
      h.onReady && h.onReady();
    } else if ((s === "CHANNEL_ERROR" || s === "TIMED_OUT") && h.onError) h.onError(s);
  });
  return {
    send: (e, d) => {
      if (ready) ch.send({ type: "broadcast", event: "m", payload: { e, d } });
    },
    track: (o) => {
      if (h.dedupe) {
        const j = JSON.stringify(o);
        if (j === lastJ) return;
        lastJ = j;
      }
      pend = o;
      if (ready) ch.track(o);
    },
    leave: () => {
      try {
        SB.removeChannel(ch);
      } catch (_) {}
    },
  };
}
