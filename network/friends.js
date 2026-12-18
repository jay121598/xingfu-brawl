import { INV, PRES, invSend } from "./presence.js";
import { AUTH, ME, esc } from "./account.js";
import { CHARS } from "../game/characters.js";
import { unlocked } from "../story/unlocks.js";
import { $ } from "../engine/base.js";
import { openLogin } from "../screens/bindings.js";
import { sfx } from "../audio/voices.js";
import { NET } from "./session.js";
import { toast } from "../screens/fullscreen.js";
import { session } from "../session.js";
import {
  cancelQueue,
  createRoom,
  enterLobby,
  lmode,
  lmodeSet,
  renderOnline,
  startQueue,
} from "./lobby.js";
import { show } from "../screens/menu.js";
export { FR, GCS, GCS_T, PARTY, cstatHTML, gcsLoad, partyAccept, partyRecv, partyRender, partySend };

const FR = { list: [], busy: false, t: 0 };

let PARTY = null;

export function clearFriends() {
  partyLeave();
  PINV = null;
  Object.assign(FR, { list: [], busy: false, t: 0, err: "" });
  $("#frList").replaceChildren();
  $("#frName").value = "";
  $("#invPop").classList.remove("show");
  frDot();
}

function onSt(uid) {
  const ms = PRES.list.filter((m) => m && m.uid === uid);
  if (!ms.length) return null;
  return ms.some((m) => m.st === "idle") ? "idle" : ms[0].st;
}

let GCS = {};

let GCS_T = 0;

async function gcsLoad(force) {
  if (!force && Date.now() - GCS_T < 60000) return GCS;
  try {
    GCS = await AUTH.charStats();
  } catch (error) {
    // The leaderboard needs a visible error. Character selection can use cached stats.
    if (force) throw error;
  }
  GCS_T = Date.now();
  return GCS;
}

function cstatHTML(only) {
  const S = GCS || {};
  const ids = only ? [only] : CHARS.filter((c) => unlocked(c)).map((c) => c.id);
  const it = ids
    .map((id) => {
      const c = CHARS.find((x) => x.id === id),
        o = S[id];
      if (!c) return "";
      return (
        "<span>" +
        esc(c.name) +
        " " +
        (o && o.g ? "<b>" + Math.round((o.w / o.g) * 100) + "%</b> " + o.w + "勝/" + o.g + "場" : "—") +
        "</span>"
      );
    })
    .join("");
  return it;
}

async function frLoad() {
  if (!ME || FR.busy) return;
  FR.busy = true;
  const account = ME;
  try {
    const list = await AUTH.friends();
    if (ME !== account) return;
    FR.list = list;
    FR.err = "";
  } catch (e) {
    if (ME !== account) return;
    FR.err = e.message;
  }
  FR.busy = false;
  FR.t = Date.now();
  frDot();
  if ($("#frBox").classList.contains("show")) frRender();
}

function frDot() {
  const n = FR.list.filter((f) => f.incoming).length;
  const d = $("#frDot");
  if (d) d.classList.toggle("on", n > 0);
}

function frOpen() {
  if (!ME) {
    openLogin();
    return;
  }
  sfx("ui");
  $("#frBox").classList.add("show");
  frRender();
  frLoad();
}

function frRender() {
  const box = $("#frList");
  if (!box) return;
  if (FR.err) {
    box.innerHTML = '<div class="empty">' + esc(FR.err) + "</div>";
    return;
  }
  const inc = FR.list.filter((f) => f.incoming),
    acc = FR.list.filter((f) => f.status === "accepted"),
    out = FR.list.filter((f) => f.status === "pending" && !f.incoming);
  acc.sort(
    (a, b) =>
      (onSt(a.id) ? 0 : 1) - (onSt(b.id) ? 0 : 1) ||
      String(a.username).localeCompare(String(b.username)),
  );
  const stT = { idle: "在線", room: "在房間", play: "遊戲中" };
  let h = "";
  if (PARTY)
    h +=
      '<h4>我的隊伍</h4><div class="rm"><span>' +
      PARTY.members
        .map((u) => esc(PARTY.names[u] || "玩家") + (u === PARTY.leader ? "（隊長）" : ""))
        .join("、") +
      '</span><div class="acts"><button class="chip" data-a="pl">離開隊伍</button></div></div>';
  if (inc.length)
    h +=
      "<h4>好友邀請</h4>" +
      inc
        .map(
          (f) =>
            '<div class="rm"><span>' +
            esc(f.username) +
            '</span><div class="acts"><button class="chip on" data-a="ok" data-u="' +
            esc(f.id) +
            '">接受</button><button class="chip" data-a="no" data-u="' +
            esc(f.id) +
            '">拒絕</button></div></div>',
        )
        .join("");
  h +=
    "<h4>好友（" +
    acc.length +
    "）</h4>" +
    (acc.length
      ? acc
          .map((f) => {
            const st = onSt(f.id),
              inP = PARTY && PARTY.members.includes(f.id);
            return (
              '<div class="rm"><span>' +
              esc(f.username) +
              '<i class="' +
              (st ? "on" : "") +
              '">' +
              (st ? stT[st] || "在線" : "離線") +
              '</i></span><div class="acts">' +
              (st
                ? '<button class="chip on" data-a="inv" data-u="' +
                  esc(f.id) +
                  '">邀請進房</button>' +
                  (inP
                    ? ""
                    : '<button class="chip on" data-a="pty" data-u="' + esc(f.id) + '">組隊2v2</button>')
                : "") +
              '<button class="chip" data-a="rm" data-u="' +
              esc(f.id) +
              '" data-n="' +
              esc(f.username) +
              '">刪除</button></div></div>'
            );
          })
          .join("")
      : '<div class="empty">還沒有好友，在上面輸入名稱加好友</div>');
  if (out.length)
    h +=
      "<h4>等待對方同意</h4>" +
      out
        .map(
          (f) =>
            '<div class="rm"><span>' +
            esc(f.username) +
            '</span><div class="acts"><button class="chip" data-a="rm" data-u="' +
            esc(f.id) +
            '">取消</button></div></div>',
        )
        .join("");
  box.innerHTML = h;
}

async function frInvite(uid) {
  if (NET.room && NET.auto) {
    toast("配對中不能邀請");
    return;
  }
  if (session.state === "play" && session.G) {
    toast("請先結束目前的遊戲");
    return;
  }
  if (!NET.room) {
    if (!NET.lobby) await enterLobby();
    if (!NET.room) createRoom(lmode());
  }
  setTimeout(() => {
    if (NET.room) invSend(uid);
    $("#frBox").classList.remove("show");
  }, 300);
}

function partyMsg(e, d) {
  if (!PRES.ch || !ME) return;
  PRES.ch.send(e, Object.assign({ from: ME.uid, name: ME.name }, d));
}

function partySend(e, d) {
  if (!PARTY) return;
  for (const u of PARTY.members)
    if (u !== ME.uid) partyMsg(e, Object.assign({ to: u, pid: PARTY.id }, d));
}

function partyRender() {
  const b = $("#partyBar");
  if (!b) return;
  if (!PARTY) {
    b.classList.remove("on");
    b.innerHTML = "";
    return;
  }
  b.classList.add("on");
  b.innerHTML =
    "<b>👥 組隊中</b><span>" +
    PARTY.members.map((u) => esc(PARTY.names[u] || "玩家")).join(" ＋ ") +
    "</span><i>" +
    (PARTY.members.length < 2
      ? "等待好友加入…"
      : PARTY.leader === ME.uid
        ? "選 2v2 按「隨機配對」"
        : "等隊長開始配對") +
    '</i><button class="chip" id="bPLeave">離開</button>';
  $("#bPLeave").onclick = () => {
    sfx("ui");
    partyLeave();
  };
}

function partyInvite(uid) {
  if (PARTY && PARTY.leader !== ME.uid) {
    toast("只有隊長能邀請");
    return;
  }
  if (PARTY && PARTY.members.length >= 2) {
    toast("2v2 隊伍已滿");
    return;
  }
  if (!PARTY)
    PARTY = {
      id: Math.random().toString(36).slice(2, 9),
      leader: ME.uid,
      members: [ME.uid],
      names: { [ME.uid]: ME.name },
    };
  partyMsg("pinv", { to: uid, pid: PARTY.id });
  toast("已送出組隊邀請");
  partyRender();
  frRender();
}

function partyLeave() {
  if (!PARTY) return;
  partySend("pleave", {});
  if (NET.queueMode === "2v2" && !NET.room) cancelQueue(true);
  PARTY = null;
  partyRender();
}

let PINV = null;

function partyRecv(e, d) {
  if (!d || !ME || d.to !== ME.uid || d.from === ME.uid) return;
  if (e === "pinv") {
    if (PARTY && PARTY.members.length > 1) return;
    PINV = d;
    $("#invTxt").innerHTML =
      "<b>" + esc(d.name || "玩家") + "</b> 邀請你組隊<br>一起 2v2 隨機配對（同一隊）";
    const el = $("#invPop");
    el.dataset.k = "party";
    el.classList.remove("show");
    void el.offsetWidth;
    el.classList.add("show");
    sfx("ui");
    clearTimeout(INV.popT);
    INV.popT = setTimeout(() => el.classList.remove("show"), 20000);
    return;
  }
  if (!PARTY && e !== "pacc") return;
  if (e === "pacc") {
    if (!PARTY || PARTY.id !== d.pid || PARTY.leader !== ME.uid) return;
    if (!PARTY.members.includes(d.from)) {
      if (PARTY.members.length >= 2) {
        partyMsg("pfull", { to: d.from, pid: d.pid });
        return;
      }
      PARTY.members.push(d.from);
    }
    PARTY.names[d.from] = d.name;
    partySend("pupd", { members: PARTY.members, names: PARTY.names, leader: PARTY.leader });
    toast(d.name + " 加入隊伍！");
    partyRender();
    frRender();
    return;
  }
  if (d.pid !== PARTY.id) return;
  if (e === "pupd") {
    PARTY.members = d.members;
    PARTY.names = d.names;
    PARTY.leader = d.leader;
    partyRender();
  } else if (e === "pfull") {
    toast("隊伍已滿");
    PARTY = null;
    partyRender();
  } else if (e === "pleave") {
    PARTY.members = PARTY.members.filter((u) => u !== d.from);
    toast((d.name || "隊友") + " 離開隊伍");
    if (NET.queueMode === "2v2" && !NET.room) cancelQueue(true);
    if (PARTY.members.length < 2 && PARTY.leader !== ME.uid) PARTY = null;
    else if (PARTY.leader === d.from) PARTY.leader = ME.uid;
    partyRender();
  } else if (e === "pq") {
    if (NET.room || (session.state === "play" && session.G)) return;
    (async () => {
      if (!NET.lobby) await enterLobby();
      show("online");
      lmodeSet("2v2");
      startQueue("2v2", d.t);
    })();
  } else if (e === "pqc") {
    if (NET.queueMode === "2v2" && !NET.room) {
      cancelQueue(true);
      toast("隊友取消了配對");
    }
  }
}

function partyAccept() {
  const d = PINV;
  PINV = null;
  if (!d) return;
  PARTY = {
    id: d.pid,
    leader: d.from,
    members: [d.from, ME.uid],
    names: { [d.from]: d.name, [ME.uid]: ME.name },
  };
  partyMsg("pacc", { to: d.from, pid: d.pid });
  toast("已加入 " + d.name + " 的隊伍");
  if (!NET.lobby) enterLobby();
  else {
    show("online");
    renderOnline();
  }
  partyRender();
}

export function initFriends() {
  $("#frList").addEventListener("click", async (e) => {
    const b = e.target.closest("button[data-a]");
    if (!b) return;
    const a = b.dataset.a,
      u = b.dataset.u;
    sfx("ui");
    try {
      if (a === "ok" || a === "no") {
        await AUTH.friendRespond(u, a === "ok");
        toast(a === "ok" ? "已成為好友！" : "已拒絕");
      } else if (a === "rm") {
        if (b.dataset.n && b.dataset.armed !== "1") {
          b.dataset.armed = "1";
          b.textContent = "確定？";
          return;
        }
        await AUTH.friendRemove(u);
      } else if (a === "inv") {
        frInvite(u);
        return;
      } else if (a === "pty") {
        partyInvite(u);
        return;
      } else if (a === "pl") {
        partyLeave();
        frRender();
        return;
      }
    } catch (err) {
      toast(err.message);
    }
    frLoad();
  });
  $("#bFrAdd").onclick = async () => {
    sfx("ui");
    try {
      const r = await AUTH.friendAdd($("#frName").value);
      toast(
        r === "accepted"
          ? "對方也邀請過你，已成為好友！"
          : r === "already"
            ? "你們已經是好友了"
            : "已送出好友邀請",
      );
      $("#frName").value = "";
      frLoad();
    } catch (e) {
      toast(e.message);
    }
  };
  $("#bFrClose").onclick = () => {
    sfx("ui");
    $("#frBox").classList.remove("show");
  };
  $("#bFriends").onclick = frOpen;
  setInterval(() => {
    if (ME && !(session.state === "play" && session.G) && Date.now() - FR.t > 60000) frLoad();
  }, 5000);
}
