import { PARTY, partyRender, partySend } from "./friends.js";
import { session } from "../session.js";
import { $ } from "../engine/base.js";
import { sfx } from "../audio/voices.js";
import { NET } from "./session.js";
import { CHARS } from "../game/characters.js";
import { baseBody, cx } from "../game/state.js";
import { floatT } from "../game/combat.js";
import { drawTeacher } from "../graphics/characters.js";
import { buildCards, show } from "../screens/menu.js";
import { toast } from "../screens/fullscreen.js";
import { selOK, unlocked } from "../story/unlocks.js";
import { GAME_VER, LOCAL, MODES, TEAMCOL } from "./config.js";
import { inChClose, p2pSignal } from "./transport.js";
import { ME, esc, sbInit } from "./account.js";
import { joinChannel } from "./channels.js";
import { applySnap, beginOnline } from "./match.js";
import { netAbort, showResult } from "../screens/results.js";
import { invClose, invOpen, invRender } from "./presence.js";
import { applyCos, myCos, skinPal } from "../game/cosmetics.js";
import { openLogin } from "../screens/bindings.js";
export {
  RELAY,
  assignTeams,
  cancelQueue,
  createRoom,
  drawPorts,
  enterLobby,
  hostLobby,
  joinRoom,
  leaveLobby,
  leaveRoom,
  lmode,
  lmodeSet,
  lobbyMeta,
  lobbyOpen,
  readyCheck,
  relaySwap,
  renderOnline,
  renderRoom,
  roomMeta,
  roomMsg,
  startQueue,
};

function randCode() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 5; i++) s += A[Math.floor(Math.random() * A.length)];
  return s;
}

function lobbyMeta(extra) {
  return Object.assign(
    { uid: ME.uid, name: ME.name, st: "idle", t: NET.myT || (NET.myT = Date.now()) },
    extra || {},
  );
}

async function enterLobby() {
  if (!ME) {
    openLogin();
    return;
  }
  if (!LOCAL) {
    try {
      await sbInit();
    } catch (e) {
      onMsg("連線元件載入失敗，請確認網路");
      return;
    }
  }
  show("online");
  renderOnline();
  lobbyOpen();
}

function lobbyOpen() {
  if (NET.lobby || !ME) return;
  NET.lobby = joinChannel("xfb-lobby", ME.uid, {
    dedupe: true,
    onPresence: (l) => {
      NET.lobbyList = l;
      renderRooms();
      if (NET.queueMode) tryMatch();
    },
    onMsg: (e, d) => {
      if (e === "match" && d.uids.includes(ME.uid) && !NET.room && NET.queueMode === d.mode) {
        joinRoom(d.code, false, true, d.mode, null, d.teams);
      }
    },
    onError: () => onMsg("連線伺服器失敗"),
  });
  NET.lobby.track(lobbyMeta());
}

function leaveLobby() {
  if (NET.lobby) {
    NET.lobby.leave();
    NET.lobby = null;
  }
  NET.lobbyList = [];
}

function onMsg(t) {
  const m = $("#onMsg");
  if (m) m.textContent = t || "";
}

function drawPorts(root) {
  root.querySelectorAll("canvas[data-ci]").forEach((cv) => {
    const c = CHARS[+cv.dataset.ci];
    if (!c) return;
    const g2 = cv.getContext("2d");
    g2.clearRect(0, 0, cv.width, cv.height);
    const e = baseBody({
      kind: "teacher",
      char: c,
      name: "",
      x: 5,
      y: 4,
      w: 14,
      h: 34,
      pal: cv.dataset.sk ? skinPal(c, cv.dataset.sk) : c.pal,
      face: +(cv.dataset.f || 1),
      onGround: true,
    });
    drawTeacher(g2, e, 0, 0);
  });
}

let MODE_SUB;

function lmode() {
  if (!NET.lmode || !MODES[NET.lmode]) {
    let v = null;
    try {
      v = localStorage.getItem("xfb_lmode");
    } catch (_) {}
    NET.lmode = MODES[v] ? v : "1v1";
  }
  return NET.lmode;
}

function renderOnline() {
  partyRender();
  $("#onWho").innerHTML =
    (LOCAL ? "<i>本機測試</i>" : "") +
    (ME
      ? "<b>" +
        esc(ME.name) +
        "</b><span>" +
        esc(CHARS[selOK()].name) +
        "</span><span>◎ " +
        ME.coins +
        "</span>"
      : "");
  const cur = lmode(),
    box = $("#lmModes");
  box.innerHTML = Object.keys(MODES)
    .map((m) => {
      const M = MODES[m];
      return (
        '<button class="mcard' +
        (m === cur ? " on" : "") +
        '" data-m="' +
        m +
        '"><b>' +
        M.label +
        '</b><span class="dots">' +
        M.teams.map((t) => '<i style="background:' + (TEAMCOL[t] || "#fff") + '"></i>').join("") +
        '</span><small data-q="' +
        m +
        '">' +
        MODE_SUB[m] +
        "</small></button>"
      );
    })
    .join("");
  box.querySelectorAll(".mcard").forEach(
    (b) =>
      (b.onclick = () => {
        sfx("ui");
        NET.lmode = b.dataset.m;
        try {
          localStorage.setItem("xfb_lmode", b.dataset.m);
        } catch (_) {}
        renderOnline();
      }),
  );
  const L = MODES[cur].label;
  $("#qkSub").textContent = L + "・跟陌生人對戰";
  $("#crSub").textContent = L + "・邀請好友來打";
  renderRooms();
}

function modeCounts() {
  const box = $("#lmModes");
  if (!box) return;
  box.querySelectorAll("[data-q]").forEach((el) => {
    const m = el.dataset.q,
      n = NET.lobbyList.filter((x) => x.st === "queue" && x.mode === m).length;
    el.textContent = MODE_SUB[m] + (n ? "・" + n + " 人排隊" : "");
  });
}

function renderRooms() {
  const box = $("#roomList");
  if (!box) return;
  modeCounts();
  const rs = NET.lobbyList.filter((m) => m.st === "host" && m.room && m.room.count < m.room.max);
  const html = rs.length
    ? rs
        .map(
          (m) =>
            '<div class="rm2"><span class="md">' +
            esc((MODES[m.room.mode] || {}).label || m.room.mode) +
            '</span><span class="tx">' +
            esc(m.name) +
            " 的房間<i>" +
            m.room.count +
            " / " +
            m.room.max +
            " 人・代碼 " +
            esc(m.room.code) +
            '</i></span><button class="chip on" data-c="' +
            esc(m.room.code) +
            '" data-m="' +
            esc(m.room.mode) +
            '">加入</button></div>',
        )
        .join("")
    : '<div class="empty">目前沒有公開的房間<br>建立一個勾選「公開」，別人就看得到</div>';
  if (box._h !== html) {
    box._h = html;
    box.innerHTML = html;
  }
  if (!box._bound) {
    box._bound = 1;
    box.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-c]");
      if (!b || NET.room) return;
      sfx("ui");
      joinRoom(b.dataset.c, false, false, b.dataset.m);
    });
  }
}

let Q_TIPS;

function startQueue(mode, pt) {
  if (NET.room) return;
  NET.queueMode = mode;
  NET.matching = false;
  NET.myT = pt || Date.now();
  NET.lobby.track(
    lobbyMeta({
      st: "queue",
      mode,
      t: NET.myT,
      party: PARTY && mode === "2v2" ? { id: PARTY.id, m: PARTY.members.slice() } : null,
    }),
  );
  $("#qTitle").textContent = "尋找對手中…";
  $("#qInfo").textContent = MODES[mode].label + "・隨機配對";
  {
    const ci = mode === "relay" && RELAY.length === 3 ? RELAY[0] : selOK(),
      cv = $("#qMe");
    cv.dataset.ci = ci;
    const pc = myCos();
    cv.dataset.sk = pc.skin || "";
    drawPorts($("#queue"));
    $("#qName").textContent = ME ? ME.name : "";
    $("#qChar").textContent = CHARS[ci].name + "・" + CHARS[ci].sub + (ME ? "・勝 " + ME.wins : "");
  }
  $("#qTip").textContent = Q_TIPS[(Math.random() * Q_TIPS.length) | 0];
  const t0 = Date.now();
  clearInterval(NET.qTimer);
  const tk = () => {
    if (!$("#queue").classList.contains("show")) {
      clearInterval(NET.qTimer);
      return;
    }
    const sec = ((Date.now() - t0) / 1000) | 0;
    $("#qTime").textContent = ((sec / 60) | 0) + ":" + String(sec % 60).padStart(2, "0");
  };
  $("#qTime").textContent = "0:00";
  NET.qTimer = setInterval(tk, 500);
  show("queue");
  tryMatch();
}

function cancelQueue(fromParty) {
  if (!fromParty && PARTY && NET.queueMode === "2v2") partySend("pqc", {});
  NET.queueMode = null;
  if (NET.lobby) NET.lobby.track(lobbyMeta({ st: "idle" }));
  if (NET.room) leaveRoom(true);
  show("online");
  renderOnline();
}

function tryMatch() {
  const mode = NET.queueMode;
  if (!mode || NET.room) return;
  const n = MODES[mode].n;
  const q = NET.lobbyList
    .filter((m) => m.st === "queue" && m.mode === mode)
    .sort((a, b) => a.t - b.t || (a.uid < b.uid ? -1 : 1));
  $("#qInfo").textContent = "目前 " + Math.min(q.length, n) + " / " + n + " 人";
  if (q.length >= n && q[0].uid === ME.uid && !NET.matching) {
    NET.matching = true;
    setTimeout(() => {
      const q2 = NET.lobbyList
        .filter((m) => m.st === "queue" && m.mode === mode)
        .sort((a, b) => a.t - b.t || (a.uid < b.uid ? -1 : 1));
      if (NET.queueMode !== mode || NET.room || q2.length < n || q2[0].uid !== ME.uid) {
        NET.matching = false;
        return;
      }
      const pk = pickUnits(q2, n);
      if (!pk || !pk.uids.includes(ME.uid)) {
        NET.matching = false;
        return;
      }
      const code = randCode();
      NET.lobby.send("match", { code, mode, uids: pk.uids, teams: pk.teams });
      joinRoom(code, true, true, mode, pk.uids, pk.teams);
    }, 700);
  }
}

function createRoom(mode) {
  if (NET.room) return;
  NET.pub = !!$("#pubRoom").checked;
  joinRoom(randCode(), true, false, mode);
}

function hostLobby() {
  if (!NET.lobby || !NET.host || NET.auto) return;
  NET.lobby.track(
    lobbyMeta(
      NET.pub
        ? {
            st: "host",
            room: {
              code: NET.code,
              mode: NET.mode,
              count: Math.max(1, NET.members.length),
              max: MODES[NET.mode].n,
            },
          }
        : { st: "room" },
    ),
  );
}

function roomMeta() {
  return {
    compact: 1,
    v: GAME_VER,
    uid: ME.uid,
    name: ME.name,
    char: NET.mode === "relay" && RELAY.length === 3 ? RELAY[0] : selOK(),
    relay: NET.mode === "relay" && RELAY.length === 3 ? RELAY.slice() : null,
    cos: myCos(),
    ready: !!NET.ready,
    team: NET.myTeam || 0,
    t: NET.joinT,
    host: NET.host,
    mode: NET.host ? NET.mode : undefined,
    auto: NET.auto,
  };
}

function joinRoom(code, host, auto, mode, uids, teams) {
  code = (code || "").toUpperCase().trim();
  if (!/^[A-Z0-9]{5}$/.test(code)) {
    onMsg("房間代碼是 5 個英數字");
    return;
  }
  NET.code = code;
  NET.host = host;
  NET.auto = auto;
  NET.ready = false;
  NET.mode = mode || "1v1";
  NET.expect = uids || null;
  NET.myTeam = (teams && teams[ME.uid]) || 0;
  NET.joinT = Date.now();
  NET.members = [];
  NET.started = false;
  NET.queueMode = auto ? NET.queueMode : null;
  NET.hostSeen = 0;
  NET.verWarn = 0;
  clearInterval(NET.helloTimer);
  if (!host) NET.pub = false;
  if (NET.lobby) {
    if (host && !auto) hostLobby();
    else NET.lobby.track(lobbyMeta({ st: "room" }));
  }
  NET.room = joinChannel("xfb-room-" + code, ME.uid, {
    onPresence: roomPresence,
    onMsg: roomMsg,
    onError: () => {
      $("#rmMsg").textContent = "房間連線失敗";
    },
  });
  NET.room.track(roomMeta());
  if (auto) {
    $("#qInfo").textContent = "配對成功，準備開戰…";
    NET.autoTimer = setTimeout(() => {
      if (NET.room && !NET.started) {
        leaveRoom(true);
        NET.matching = false;
        if (NET.queueMode) startQueue(NET.queueMode);
      }
    }, 15000);
  } else {
    show("room");
    renderRoom();
    if (!host) {
      $("#rmMsg").textContent = "正在連線到房主…";
      let tries = 0;
      NET.helloTimer = setInterval(() => {
        if (!NET.room || NET.started) {
          clearInterval(NET.helloTimer);
          return;
        }
        if (NET.hostSeen || NET.members.some((m) => m.host)) {
          NET.hostSeen = NET.hostSeen || Date.now();
          $("#rmMsg").textContent = "";
          if (tries > 12) clearInterval(NET.helloTimer);
        } else {
          NET.room.send("hello", { u: ME.uid });
          if (++tries >= 12) {
            clearInterval(NET.helloTimer);
            leaveRoom();
            onMsg("找不到這個房間（可能已關閉）");
          }
        }
      }, 1000);
      setTimeout(() => NET.room && NET.room.send("hello", { u: ME.uid }), 400);
    }
  }
}

function leaveRoom(silent) {
  try {
    invClose();
  } catch (_) {}
  clearTimeout(NET.autoTimer);
  inChClose();
  clearInterval(NET.helloTimer);
  if (NET.room) {
    if (NET.host) NET.room.send("close", {});
    NET.room.leave();
    NET.room = null;
  }
  NET.members = [];
  NET.code = null;
  NET.host = false;
  NET.started = false;
  if (NET.lobby) NET.lobby.track(lobbyMeta({ st: "idle" }));
  if (!silent) {
    lobbyOpen();
    show("online");
    renderOnline();
  }
}

function hostMeta() {
  return NET.members.find((m) => m.host);
}

function roomPresence(list) {
  NET.members = list.slice().sort((a, b) => a.t - b.t || (a.uid < b.uid ? -1 : 1));
  const H = hostMeta();
  if (!NET.verWarn && NET.members.some((m) => m.v !== GAME_VER)) {
    NET.verWarn = 1;
    toast("有玩家的遊戲版本不同，請大家重新整理網頁再開打");
  }
  if (!NET.host && H) {
    NET.hostSeen = Date.now();
    if (H.mode) NET.mode = H.mode;
  }
  if (NET.started) {
    if (NET.role === "host" && session.G && session.G.online) {
      for (const f of session.G.fighters)
        if (f.netUid && !f.out && !NET.members.some((m) => m.uid === f.netUid)) {
          f.out = true;
          f.alive = false;
          floatT(cx(f), f.y - 20, f.name + " 離線", "#bbbbbb", 10, 1.5, -15);
        }
    } else if (NET.role === "client" && !H) {
      netAbort("房主離線，對戰中止");
    }
    return;
  }
  if (!NET.auto && NET.code) {
    const n = (MODES[NET.mode] || MODES["1v1"]).n;
    if (NET.members.length > n) {
      const i = NET.members.findIndex((m) => m.uid === ME.uid);
      if (!NET.host && i >= n && !NET.members[i].host) {
        leaveRoom();
        onMsg("房間已滿，無法加入");
        return;
      }
      NET.members = NET.members.filter((m, j) => j < n || m.host);
    }
  }
  hostLobby();
  if (
    NET.auto &&
    NET.host &&
    NET.expect &&
    NET.expect.every((u) => NET.members.some((m) => m.uid === u))
  )
    setTimeout(() => {
      if (!NET.started) hostStart();
    }, 400);
  if (!NET.auto) {
    renderRoom();
    readyCheck();
  }
}

function readyCheck() {
  if (!NET.host || NET.auto || NET.started) return;
  const n = MODES[NET.mode].n,
    ok = NET.members.length === n && NET.members.every((m) => m.ready);
  if (!ok) {
    if (NET.rdyT) {
      clearTimeout(NET.rdyT);
      NET.rdyT = 0;
      $("#rmMsg").textContent = "";
    }
    return;
  }
  if (NET.rdyT) return;
  $("#rmMsg").textContent = "全員準備完成！即將開始…";
  NET.room.send("rdygo", {});
  NET.rdyT = setTimeout(() => {
    NET.rdyT = 0;
    const ok2 = NET.members.length === MODES[NET.mode].n && NET.members.every((m) => m.ready);
    if (ok2 && !NET.started) hostStart();
    else $("#rmMsg").textContent = "";
  }, 1200);
}

function roomMsg(e, d) {
  if (e === "rdygo" && !NET.host) {
    $("#rmMsg").textContent = "全員準備完成！即將開始…";
    return;
  }
  if (e === "hello" && NET.host && NET.room) {
    NET.room.send("here", { mode: NET.mode });
    NET.room.track(roomMeta());
    return;
  }
  if (e === "here" && !NET.host) {
    NET.hostSeen = Date.now();
    if (d.mode) NET.mode = d.mode;
    $("#rmMsg").textContent = "";
    if (!NET.auto) renderRoom();
    return;
  }
  if (e === "start" && !NET.host && !NET.started) {
    if (d.matchId && d.matchId === NET.lastMatchId) return;
    NET.lastMatchId = d.matchId;
    beginOnline(d.players, d.mode, "client", d.matchId);
  } else if (e === "in" && NET.role === "host") {
    if (d.q && NET.ack && d.q <= (NET.ack[d.u] || 0)) return;
    NET.inputs[d.u] = d;
    NET.ack = NET.ack || {};
    NET.ack[d.u] = d.q || 0;
    NET.inAt = NET.inAt || {};
    NET.inAt[d.u] = performance.now();
    const P = NET.pend[d.u] || (NET.pend[d.u] = {});
    for (const [id, k] of Array.isArray(d.p) ? d.p : [])
      if (id > (NET.lastP[d.u] || 0)) {
        P[k] = 1;
        NET.lastP[d.u] = id;
      }
  } else if (e === "rtc") p2pSignal(d);
  else if (e === "snap" && NET.role === "client") {
    if (performance.now() - (NET.p2pSnapAt || 0) > 400) applySnap(d);
  } else if (e === "end" && NET.role === "client") {
    if (session.G?.online?.matchId && d.matchId !== session.G.online.matchId) return;
    showResult(d.win);
  } else if (e === "close" && !NET.host) {
    if (
      NET.started &&
      session.state === "play" &&
      !(session.G && session.G.online && session.G.online.over)
    )
      netAbort("房主離線，對戰中止");
    else if (!NET.started) {
      leaveRoom();
      onMsg("房主已關閉房間");
    }
  }
}

function renderRoom() {
  {
    const bi = $("#bRmInv");
    if (bi) bi.style.display = NET.auto ? "none" : "";
    if ($("#invBox").classList.contains("show")) setTimeout(invRender, 0);
  }
  const n = MODES[NET.mode].n;
  $("#rmCode").textContent = NET.code || "";
  $("#rmModes").innerHTML = NET.host
    ? Object.keys(MODES)
        .map(
          (m) =>
            '<button class="chip' +
            (m === NET.mode ? " on" : "") +
            '" data-m="' +
            m +
            '">' +
            MODES[m].label +
            "</button>",
        )
        .join("") +
      '<label class="chk" style="font-size:12px;margin-left:6px"><input type="checkbox" id="bPub"' +
      (NET.pub ? " checked" : "") +
      ">公開</label>"
    : '<div class="pxc"><b>' +
      MODES[NET.mode].label +
      "</b>" +
      (NET.auto ? "<i>隨機配對</i>" : "") +
      "</div>";
  $("#rmModes")
    .querySelectorAll("[data-m]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          sfx("ui");
          NET.mode = b.dataset.m;
          NET.room.track(roomMeta());
          hostLobby();
          renderRoom();
        }),
    );
  const bp = $("#bPub");
  if (bp)
    bp.onchange = () => {
      sfx("ui");
      NET.pub = bp.checked;
      hostLobby();
      renderRoom();
    };
  const teams = assignTeams(NET.members, NET.mode),
    T = MODES[NET.mode].teams;
  const card = (m, tm) => {
    if (!m)
      return NET.auto
        ? '<div class="seat empty" style="cursor:default"><big>…</big><span>等待玩家</span></div>'
        : '<button class="seat empty" data-inv="1"><big>＋</big><span>邀請在線玩家</span><i>或分享代碼 ' +
            esc(NET.code || "") +
            "</i></button>";
    const c = CHARS[m.char] || CHARS[1];
    return (
      '<div class="seat" style="--tc:' +
      (TEAMCOL[tm] || "#4a5cb0") +
      '">' +
      (m.host ? '<span class="hs">★ 房主</span>' : "") +
      (m.uid === ME.uid ? '<span class="me">你</span>' : "") +
      '<canvas width="24" height="40" data-ci="' +
      CHARS.indexOf(c) +
      '" data-sk="' +
      esc((m.cos && m.cos.skin) || "") +
      '"></canvas><div class="nm">' +
      esc(m.name) +
      '</div><div class="ch">' +
      esc(c.name) +
      "・" +
      esc(c.sub || "") +
      '</div><div class="st' +
      (m.ready ? " ok" : "") +
      '">' +
      (m.ready ? "✓ 準備完成" : "⌛ 未準備") +
      "</div></div>"
    );
  };
  let html = "";
  const box = $("#rmList");
  if (NET.mode === "2v2" || NET.mode === "1v1" || NET.mode === "relay") {
    const per = NET.mode === "2v2" ? 2 : 1,
      cols = [1, 2].map((t) => {
        const ms = NET.members.map((m, i) => [m, teams[i]]).filter((x) => x[1] === t);
        const cs = [];
        for (let k = 0; k < per; k++) cs.push(card(ms[k] && ms[k][0], t));
        return (
          '<div class="tcol">' +
          (per > 1
            ? '<em style="background:' +
              TEAMCOL[t] +
              ';color:#14121f;text-shadow:none">' +
              (t === 1 ? "黃隊" : "藍隊") +
              "</em>"
            : "") +
          "<div>" +
          cs.join("") +
          "</div></div>"
        );
      });
    html = cols[0] + '<div class="vs">VS</div>' + cols[1];
    box.classList.remove("many");
  } else {
    const cs = [];
    for (let k = 0; k < n; k++) {
      const m = NET.members[k];
      cs.push(card(m, m ? teams[k] : T[k]));
    }
    html = '<div class="tcol"><div>' + cs.join("") + "</div></div>";
    box.classList.toggle("many", n >= 4);
  }
  box.innerHTML = html;
  drawPorts(box);
  box.querySelectorAll("[data-inv]").forEach((b) => (b.onclick = () => invOpen()));
  $("#bRmTeam").style.display = NET.mode === "2v2" ? "" : "none";
  {
    const me = NET.members.find((m) => m.uid === ME.uid);
    $("#rmMyChar").textContent =
      NET.mode === "relay"
        ? RELAY.length === 3
          ? RELAY.map((i) => CHARS[i].name).join("→")
          : "請選 3 位"
        : "目前：" + (CHARS[me ? me.char : selOK()] || CHARS[1]).name;
  }
  const st = $("#bRmStart"),
    rc = NET.members.filter((m) => m.ready).length,
    lack = n - NET.members.length;
  st.style.display = "";
  st.disabled = false;
  st.innerHTML = NET.ready
    ? "取消準備<small>你已準備完成 ✓</small>"
    : "準備完成<small>按下表示可以開打</small>";
  st.classList.toggle("c-gr", !NET.ready);
  $("#rmMode").innerHTML =
    "<div><b>準備 " +
    rc +
    " / " +
    n +
    "</b>" +
    (lack > 0 ? "・等 " + lack + " 位玩家加入" : "") +
    "</div><i>人到齊、全員準備完成後自動開打</i>";
}

function assignTeams(ms, mode) {
  const T = MODES[mode].teams;
  if (mode !== "2v2") return ms.map((m, i) => T[i] || i + 1);
  const out = [],
    cnt = { 1: 0, 2: 0 };
  ms.forEach((m, i) => {
    if ((m.team === 1 || m.team === 2) && cnt[m.team] < 2) {
      out[i] = m.team;
      cnt[m.team]++;
    }
  });
  ms.forEach((m, i) => {
    if (!out[i]) {
      out[i] = cnt[1] <= cnt[2] && cnt[1] < 2 ? 1 : 2;
      cnt[out[i]]++;
    }
  });
  return out;
}

function hostStart() {
  const n = MODES[NET.mode].n;
  if (!NET.host || NET.members.length !== n || NET.started) return;
  let teams = assignTeams(NET.members, NET.mode);
  const chars = NET.members.map((m) => m.char | 0);
  if (teamDup(teams, chars)) {
    if (!NET.auto) {
      $("#rmMsg").textContent = "同一隊不能選同一位老師，請換角色";
      return;
    }
    if (NET.mode === "2v2" && !NET.members.some((m) => m.team)) {
      const alt = [
        [1, 1, 2, 2],
        [1, 2, 1, 2],
        [1, 2, 2, 1],
      ].find((t) => !teamDup(t, chars));
      if (alt) teams = alt;
    }
  }
  const players = NET.members.map((m, i) => ({
    uid: m.uid,
    name: m.name,
    char: chars[i],
    team: teams[i],
    cos: m.cos || null,
    relay: NET.mode === "relay" ? relayFix(m) : null,
  }));
  const matchId = Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) =>
    n.toString(16).padStart(8, "0"),
  ).join("");
  NET.room.send("start", { players, mode: NET.mode, matchId });
  beginOnline(
    players,
    NET.mode,
    "host",
    matchId,
    NET.members.every((m) => m.compact === 1),
  );
}
export function initNetworkLobby() {
  try {
    RELAY = [...new Set(JSON.parse(localStorage.getItem("xfb_relay") || "[]"))]
      .filter((i) => Number.isInteger(i) && unlocked(CHARS[i]))
      .slice(0, 3);
  } catch (_) {
    RELAY = [];
  }
  // ---------- 大廳、配對、房間 ----------
  Object.assign(NET, {
    lobby: null,
    lobbyList: [],
    room: null,
    code: null,
    members: [],
    host: false,
    auto: false,
    mode: "1v1",
    queueMode: null,
    matching: false,
    myT: 0,
    inputs: {},
    pend: {},
    fmap: new Map(),
    snapAt: 0,
    seq: 0,
    outPress: {},
    lastSend: 0,
    lastIn: "",
    started: false,
    tick: 0,
  });
  MODE_SUB = {
    relay: "選3位老師",
    "1v1": "單挑",
    "2v2": "組隊",
    "1v1v1": "亂鬥",
    "1v1v1v1": "亂鬥",
    "1v1v1v1v1": "亂鬥",
  };

  $("#bQuick").onclick = () => {
    sfx("ui");
    if (PARTY) {
      if (lmode() !== "2v2") {
        toast("組隊中只能玩 2v2 隨機配對（先在左邊選 2v2）");
        return;
      }
      if (PARTY.leader !== ME.uid) {
        toast("等隊長按「隨機配對」");
        return;
      }
      const t = Date.now();
      partySend("pq", { t });
      startQueue("2v2", t);
      return;
    }
    if (lmode() === "relay" && RELAY.length < 3) {
      toast("三角接力：先選好 3 位老師");
      session.selMode = "relay";
      NET.relayQueue = 1;
      buildCards();
      show("sel");
      return;
    }
    startQueue(lmode());
  };

  $("#bCreate").onclick = () => {
    sfx("ui");
    createRoom(lmode());
  };
  Q_TIPS = [
    "小技巧：廣順打桌球時有霸體，一般攻擊打不斷",
    "小技巧：被干涉命中後，左右方向會顛倒 2 秒",
    "小技巧：故事模式的 Boss 會定時露出弱點",
    "小技巧：蒼哥判你死刑後，被他打中就出局",
    "小技巧：小介丟出的鞋子，自己撿起來可以回血",
    "小技巧：大招能量要靠打中敵人才會集滿",
  ];

  $("#bRmCopy").onclick = async () => {
    sfx("ui");
    try {
      await navigator.clipboard.writeText(NET.code || "");
      toast("已複製代碼 " + (NET.code || ""));
    } catch (_) {
      toast("房間代碼：" + (NET.code || ""));
    }
  };
}

function lmodeSet(m) {
  NET.lmode = m;
  try {
    localStorage.setItem("xfb_lmode", m);
  } catch (_) {}
  renderOnline();
}

function pickUnits(q, n) {
  const seen = new Set(),
    units = [];
  for (const m of q) {
    if (seen.has(m.uid)) continue;
    if (m.party && m.party.id && Array.isArray(m.party.m) && m.party.m.length > 1) {
      const g = q.filter((x) => x.party && x.party.id === m.party.id);
      g.forEach((x) => seen.add(x.uid));
      if (g.length === m.party.m.length && g.length <= n) units.push(g.map((x) => x.uid));
    } else {
      seen.add(m.uid);
      units.push([m.uid]);
    }
  }
  const pick = [];
  let c = 0;
  for (const u of units) {
    if (c + u.length <= n) {
      pick.push(u);
      c += u.length;
    }
    if (c === n) break;
  }
  if (c !== n) return null;
  let teams = null;
  if (n === 4) {
    teams = {};
    const T = { 1: 0, 2: 0 };
    for (const u of pick.slice().sort((a, b) => b.length - a.length)) {
      const t = T[1] + u.length <= 2 ? 1 : 2;
      u.forEach((x) => (teams[x] = t));
      T[t] += u.length;
    }
  }
  return { uids: pick.flat(), teams };
}

let RELAY = [];

function relayFix(m) {
  let r = Array.isArray(m.relay)
    ? m.relay.map((x) => x | 0).filter((i) => CHARS[i] && unlocked(CHARS[i]))
    : [];
  r = [...new Set(r)];
  const pool = CHARS.map((c, k) => k).filter((k) => unlocked(CHARS[k]) && !r.includes(k));
  while (r.length < 3 && pool.length) r.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return r.slice(0, 3);
}

function relaySwap(e) {
  e.relayI = (e.relayI || 0) + 1;
  const ci = e.relay[Math.min(e.relayI, e.relay.length - 1)],
    c = CHARS[ci];
  if (!c) return;
  Object.assign(e, {
    char: c,
    maxHp: c.hp,
    hp: c.hp,
    pal: c.pal,
    skin: null,
    cd: [0, 0, 0, 0, 0],
    en: 0,
    pp: null,
    swimD: null,
    gdive: null,
    channel: null,
    smash: null,
    cling: null,
    pounce: null,
    dash: null,
    essay: null,
    soup: null,
    xjGrav: 0,
    revT: 0,
    gravT: 0,
    coupleAtk: 0,
    atkT: 0,
    cast: 0,
    combo: 0,
  });
  applyCos(e, e.cosSave);
  session.G.banner = { text: e.name + " 換上 " + c.name + "！", t: 1.6 };
  sfx("cutIn");
}

function teamDup(teams, chars) {
  for (let i = 0; i < teams.length; i++)
    for (let j = i + 1; j < teams.length; j++)
      if (teams[i] === teams[j] && chars[i] === chars[j]) return true;
  return false;
}
