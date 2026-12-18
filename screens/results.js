import { session } from "../session.js";
import { $ } from "../engine/base.js";
import { sfx, voicePlay } from "../audio/voices.js";
import { playMusic } from "../audio/music.js";
import { NET } from "../network/session.js";
import { CHARS } from "../game/characters.js";
import { inputReset, kb, latch } from "../engine/input.js";
import { baseBody } from "../game/state.js";
import { drawTeacher } from "../graphics/characters.js";
import { show } from "./menu.js";
import { TEAMCOL } from "../network/config.js";
import { inChClose } from "../network/transport.js";
import { AUTH, ME, esc } from "../network/account.js";
import {
  drawPorts,
  hostLobby,
  leaveRoom,
  lobbyMeta,
  lobbyOpen,
  renderRoom,
  roomMeta,
} from "../network/lobby.js";
import { updAcct } from "../network/presence.js";
import { skinPal } from "../game/cosmetics.js";
export { cdShow, cdStart, cdTick, netAbort, netQuit, showResult };

function clearMatchUI() {
  $("#hostNotice").hidden = true;
  $("#cdOv").classList.remove("show");
  clearTimeout(cdShow.t);
  inputReset();
}

async function showResult(win) {
  if (!session.G || !session.G.online || session.G.online.done) return;
  session.G.online.done = true;
  clearMatchUI();
  const me = NET.players.find((p) => p.uid === ME.uid),
    won = win != null && me && me.team === win;
  session.state = "menu";
  $("#ctrl").classList.remove("show");
  playMusic("menu");
  const rows = session.G.fighters
    .filter((f) => f.netUid)
    .map((f) => ({
      uid: f.netUid,
      name: f.name,
      team: f.team,
      ci: CHARS.indexOf(f.char),
      skin: f.skin,
      dd: Math.round(f.dd || 0),
      kos: f.kos || 0,
      st: f.out ? 0 : Math.max(0, f.stocks | 0),
      win: win != null && f.team === win,
    }));
  rows.sort((a, b) => b.win - a.win || b.st - a.st || b.dd - a.dd);
  const box = $("#result");
  box.classList.toggle("won", won);
  box.classList.toggle("lost", !won && win != null);
  $("#rsTitle").textContent = win == null ? "平手" : won ? "勝利！" : "落敗";
  $("#rsTitle").style.color = won ? "#ffd23f" : win == null ? "#cfd2f5" : "#9aa3d6";
  $("#rsInfo").textContent = "結算中…";
  $("#rsBoard").innerHTML =
    '<div class="rh"><span></span><span>玩家</span><span>傷害</span><span>擊倒</span><span>剩餘命</span></div>' +
    rows
      .map(
        (r, i) =>
          '<div class="rr' +
          (r.uid === ME.uid ? " me" : "") +
          (r.win ? " w" : "") +
          '" style="animation-delay:' +
          (0.35 + i * 0.18) +
          's"><span class="rk">' +
          (r.win ? "👑" : i + 1) +
          '</span><span class="pn"><canvas width="24" height="40" data-ci="' +
          r.ci +
          '" data-sk="' +
          (r.skin || "") +
          '"></canvas><b style="color:' +
          (TEAMCOL[r.team] || "#fff") +
          '">' +
          esc(r.name) +
          "</b><i>" +
          esc((CHARS[r.ci] || CHARS[1]).name) +
          '</i></span><span class="nm" data-n="' +
          r.dd +
          '">0</span><span>' +
          r.kos +
          '</span><span class="hp">' +
          ("♥".repeat(r.st) || "—") +
          "</span></div>",
      )
      .join("");
  $("#rsBoard")
    .querySelectorAll("canvas")
    .forEach((cv) => {
      const c = CHARS[+cv.dataset.ci];
      if (!c) return;
      const g2 = cv.getContext("2d");
      const e = baseBody({
        kind: "teacher",
        char: c,
        name: "",
        x: 5,
        y: 4,
        w: 14,
        h: 34,
        pal: cv.dataset.sk ? skinPal(c, cv.dataset.sk) : c.pal,
        face: 1,
        onGround: true,
      });
      drawTeacher(g2, e, 0, 0);
    });
  {
    const top = rows.slice(0, 3),
      ord = top.length >= 3 ? [1, 0, 2] : top.length === 2 ? [1, 0] : [0];
    $("#rsPod").innerHTML = ord
      .map((i) => {
        const r = top[i];
        if (!r) return "";
        return (
          '<div class="p' +
          (i + 1) +
          '">' +
          (i === 0 && r.win ? '<span class="cr">♛</span>' : "") +
          '<canvas width="24" height="40" data-ci="' +
          r.ci +
          '" data-sk="' +
          (r.skin || "") +
          '"></canvas><span class="pn">' +
          esc(r.name) +
          (r.uid === ME.uid ? "（你）" : "") +
          '</span><div class="blk">' +
          (i + 1) +
          "</div></div>"
        );
      })
      .join("");
    drawPorts($("#rsPod"));
  }
  $("#rsConf").innerHTML = won
    ? Array.from(
        { length: 40 },
        (_, i) =>
          '<i style="left:' +
          Math.random() * 100 +
          "%;animation-delay:" +
          Math.random() * 1.2 +
          "s;animation-duration:" +
          (1.8 + Math.random() * 1.6) +
          "s;background:" +
          ["#ffd23f", "#ff6a8a", "#5fe0ff", "#7aff9a", "#c08aff"][i % 5] +
          '"></i>',
      ).join("")
    : "";
  const friendly = !NET.auto && !!NET.room;
  $("#bRsRoom").style.display = friendly ? "" : "none";
  $("#bRsLobby").style.display = friendly ? "none" : "";
  show("result");
  sfx(won ? "bell" : "ui");
  setTimeout(() => {
    $("#rsBoard")
      .querySelectorAll(".nm")
      .forEach((el) => countUp(el, +el.dataset.n, 900));
  }, 700);
  const match = session.G.online;
  const c0 = ME?.coins ?? 0;
  $("#rsInfo").textContent = "確認戰績中…";
  const report = AUTH.report(!!won, session.G.used ? [...session.G.used] : []);
  if (friendly) {
    inChClose();
    NET.started = false;
    NET.role = null;
    NET.ready = false;
    try {
      NET.room.track(roomMeta());
    } catch (_) {}
    lobbyOpen();
    if (NET.host) hostLobby();
    else if (NET.lobby) NET.lobby.track(lobbyMeta({ st: "room" }));
    renderRoom();
  } else {
    leaveRoom(true);
    NET.role = null;
  }
  const confirmed = await report;
  if (session.G?.online !== match) return;
  if (!confirmed) {
    $("#rsInfo").textContent = "戰績未確認，請稍後查看排行榜";
    return;
  }
  const c1 = ME ? ME.coins : 0;
  $("#rsInfo").innerHTML =
    "<span>本場獎勵</span>" +
    (won
      ? '<span>◎ <b id="rsCoin">' + c0 + '</b>\u3000<span class="plus">＋' + (c1 - c0) + "</span></span>"
      : "<span>◎ <b>" + c1 + "</b></span><i>贏了才有金幣喔</i>") +
    (ME ? "<i>勝場 " + ME.wins + "</i>" : "");
  if (won) {
    const coin = $("#rsCoin");
    setTimeout(() => countUp(coin, c1, 700, c0), 900);
  }
  updAcct();
}

function cdStart() {
  session.G.cd = 3;
  cdShow(3);
  setTimeout(() => {
    if (!session.G) return;
    const yz =
      session.G.fighters.some((f) => f.char && f.char.id === "yingzhu" && !f.isClone) ||
      (session.G.online && (NET.players || []).some((p) => (CHARS[p.char] || {}).id === "yingzhu"));
    if (yz) voicePlay("yz_open");
  }, 300);
  try {
    inputReset();
  } catch (_) {}
}

function cdShow(n) {
  const o = $("#cdOv"),
    b = $("#cdNum");
  o.classList.add("show");
  b.textContent = n > 0 ? n : "開打！";
  b.classList.toggle("go", !(n > 0));
  b.style.animation = "none";
  void b.offsetWidth;
  b.style.animation = "";
  sfx(n > 0 ? "ui" : "cutIn");
  clearTimeout(cdShow.t);
  if (!(n > 0)) cdShow.t = setTimeout(() => o.classList.remove("show"), 800);
}

function cdTick(dt) {
  const p = Math.ceil(session.G.cd);
  session.G.cd -= dt;
  session.G.t += dt;
  const n = Math.ceil(session.G.cd);
  if (session.G.cd <= 0) {
    session.G.cd = 0;
    cdShow(0);
    for (const k in kb) kb[k] = 0;
    for (const k in latch) latch[k] = 0;
    session.last = performance.now();
    session.acc = 0;
    if (session.G.goBanner) {
      session.G.banner = session.G.goBanner;
      session.G.goBanner = null;
    }
    if (session.G.onGo) {
      const f = session.G.onGo;
      session.G.onGo = null;
      f();
    }
  } else if (n !== p) cdShow(n);
}

function countUp(el, to, ms, from) {
  if (!el) return;
  const f0 = from || 0,
    t0 = performance.now();
  const st = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    el.textContent = Math.round(f0 + (to - f0) * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(st);
  };
  requestAnimationFrame(st);
}

function netAbort(msg) {
  if (!session.G || !session.G.online || session.G.online.done) return;
  session.G.online.done = true;
  clearMatchUI();
  session.state = "menu";
  $("#ctrl").classList.remove("show");
  playMusic("menu");
  leaveRoom(true);
  NET.role = null;
  $("#result").classList.remove("won", "lost");
  $("#rsConf").replaceChildren();
  $("#rsTitle").textContent = "對戰中止";
  $("#rsTitle").style.color = "#cfd2f5";
  $("#rsInfo").textContent = msg + "（不計勝負）";
  $("#rsPod").innerHTML = "";
  $("#rsBoard").innerHTML = "";
  $("#bRsRoom").style.display = "none";
  $("#bRsLobby").style.display = "";
  show("result");
}

function netQuit() {
  if (session.G && session.G.online) {
    session.G.online.done = true;
    clearMatchUI();
    leaveRoom(true);
    NET.role = null;
  }
}
