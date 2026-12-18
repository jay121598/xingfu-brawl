import { session } from "../session.js";
import { NET } from "./session.js";
import { LOCAL } from "./config.js";
import { ME } from "./account.js";
import { joinChannel } from "./channels.js";
import { roomMsg } from "./lobby.js";
import { applySnap } from "./match.js";
export { inChClose, inChOpen, p2pOpenTo, p2pRetry, p2pSend, p2pSignal, p2pStart, p2pStatus };
// 每位玩家自己的輸入頻道：輸入只送給房主，不再廣播給所有人
function inChOpen(players) {
  inChClose();
  const code = NET.code;
  if (!code) return;
  NET.inStart = performance.now();
  if (NET.role === "host") {
    for (const p of players)
      if (p.uid !== ME.uid)
        NET.inChs.push(
          joinChannel("xfb-in-" + code + "-" + p.uid, "h" + ME.uid, {
            onMsg: (e, d) => {
              if (e === "in") roomMsg("in", d);
            },
          }),
        );
  } else
    NET.inCh = joinChannel("xfb-in-" + code + "-" + ME.uid, "c" + ME.uid, {
      onReady: () => {
        NET.inReady = true;
      },
    });
}
// ===== 手機直連（WebRTC）：對戰資料直接在玩家之間傳，連不上才走 Supabase =====
let RTC_CFG;

function p2pSupported() {
  return !LOCAL && typeof RTCPeerConnection === "function";
}

function p2pRecv(fromUid, raw) {
  const go = () => {
    let m;
    try {
      m = JSON.parse(raw);
    } catch (_) {
      return;
    }
    if (m.e === "snap" && NET.role === "client") {
      NET.p2pSnapAt = performance.now();
      applySnap(m.d);
    } else if (m.e === "in" && NET.role === "host") roomMsg("in", m.d);
  };
  if (LOCAL && window.__loss && Math.random() < window.__loss) return;
  const L = LOCAL ? (window.__lag || 0) + (window.__jit ? Math.random() * window.__jit : 0) : 0;
  if (L) setTimeout(go, L);
  else go();
}

function p2pPeer(uid) {
  const P = {
    uid,
    pc: new RTCPeerConnection(RTC_CFG),
    dc: null,
    open: false,
    qIce: [],
    t0: performance.now(),
  };
  NET.peers[uid] = P;
  P.pc.onicecandidate = (ev) => {
    if (ev.candidate && NET.room)
      NET.room.send("rtc", { to: uid, from: ME.uid, k: "ice", c: ev.candidate.toJSON() });
  };
  P.pc.onconnectionstatechange = () => {
    const st = P.pc.connectionState;
    if (st === "failed" || st === "closed") {
      P.open = false;
      p2pStatus();
    }
  };
  return P;
}

function p2pBindDc(P, dc) {
  P.dc = dc;
  dc.onopen = () => {
    P.open = true;
    P.was = true;
    p2pStatus();
  };
  dc.onclose = () => {
    P.open = false;
    p2pStatus();
  };
  dc.onmessage = (ev) => p2pRecv(P.uid, ev.data);
}

function p2pStart(players) {
  if (NET.role !== "host" || !p2pSupported()) return;
  p2pClose();
  NET.peers = {};
  NET.p2pTry = {};
  for (const pl of players) if (pl.uid !== ME.uid) p2pOffer(pl);
}

// 直連逾時或斷線時房主重新發起，每位玩家最多重試 3 次
function p2pRetry() {
  if (NET.role !== "host" || !p2pSupported() || !NET.p2pTry) return;
  const now = performance.now();
  for (const pl of NET.players) {
    if (pl.uid === ME.uid || p2pOpenTo(pl.uid) || !NET.members.some((m) => m.uid === pl.uid)) continue;
    const P = NET.peers[pl.uid];
    if (P && now - P.t0 < 8000 && !P.was) continue;
    const n = NET.p2pTry[pl.uid] || 0;
    if (n >= 3) continue;
    NET.p2pTry[pl.uid] = n + 1;
    if (P) {
      try {
        P.dc && P.dc.close();
      } catch (_) {}
      try {
        P.pc.close();
      } catch (_) {}
    }
    p2pOffer(pl);
  }
}

async function p2pOffer(pl) {
  try {
    const P = p2pPeer(pl.uid);
    p2pBindDc(P, P.pc.createDataChannel("g", { ordered: false, maxRetransmits: 0 }));
    const off = await P.pc.createOffer();
    await P.pc.setLocalDescription(off);
    NET.room &&
      NET.room.send("rtc", {
        to: pl.uid,
        from: ME.uid,
        k: "offer",
        sdp: P.pc.localDescription.toJSON(),
      });
  } catch (e) {}
}

async function p2pSignal(d) {
  if (!d || d.to !== ME.uid || !NET.peers) return;
  try {
    if (d.k === "offer" && NET.role === "client") {
      if (NET.peers[d.from])
        try {
          NET.peers[d.from].pc.close();
        } catch (_) {}
      const P = p2pPeer(d.from);
      P.pc.ondatachannel = (ev) => p2pBindDc(P, ev.channel);
      await P.pc.setRemoteDescription(d.sdp);
      for (const c of P.qIce)
        try {
          await P.pc.addIceCandidate(c);
        } catch (_) {}
      P.qIce = [];
      const ans = await P.pc.createAnswer();
      await P.pc.setLocalDescription(ans);
      NET.room &&
        NET.room.send("rtc", {
          to: d.from,
          from: ME.uid,
          k: "answer",
          sdp: P.pc.localDescription.toJSON(),
        });
    } else if (d.k === "answer") {
      const P = NET.peers[d.from];
      if (P && !P.pc.currentRemoteDescription) {
        await P.pc.setRemoteDescription(d.sdp);
        for (const c of P.qIce)
          try {
            await P.pc.addIceCandidate(c);
          } catch (_) {}
        P.qIce = [];
      }
    } else if (d.k === "ice") {
      const P = NET.peers[d.from];
      if (!P) return;
      if (P.pc.remoteDescription) await P.pc.addIceCandidate(d.c);
      else P.qIce.push(d.c);
    }
  } catch (e) {}
}

function p2pClose() {
  for (const k in NET.peers || {}) {
    const P = NET.peers[k];
    try {
      P.dc && P.dc.close();
    } catch (_) {}
    try {
      P.pc.close();
    } catch (_) {}
  }
  NET.peers = {};
}

function p2pOpenTo(uid) {
  const P = NET.peers && NET.peers[uid];
  return !!(P && P.open && P.dc && P.dc.readyState === "open");
}

function p2pSend(uid, e, d, raw) {
  const P = NET.peers[uid];
  try {
    if (e === "snap" && P.dc.bufferedAmount > 65536) return true;
    P.dc.send(raw || JSON.stringify({ e, d }));
    return true;
  } catch (_) {
    P.open = false;
    return false;
  }
}

function p2pStatus() {
  if (!session.G || !session.G.online) return;
  const others = NET.players.filter((p) => p.uid !== ME.uid);
  const n =
      NET.role === "host"
        ? others.filter((p) => p2pOpenTo(p.uid)).length
        : Object.keys(NET.peers).some((k) => p2pOpenTo(k))
          ? 1
          : 0,
    tot = NET.role === "host" ? others.length : 1;
  NET.p2pN = n;
  NET.p2pTot = tot;
}

function inChClose() {
  p2pClose();
  for (const c of NET.inChs || [])
    try {
      c.leave();
    } catch (_) {}
  NET.inChs = [];
  if (NET.inCh)
    try {
      NET.inCh.leave();
    } catch (_) {}
  NET.inCh = null;
  NET.inReady = false;
}
export function initNetworkTransport() {
  RTC_CFG = {
    iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }, { urls: "stun:stun.l.google.com:19302" }],
  };
}
