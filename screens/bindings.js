import { toast } from "./fullscreen.js";
import { gcsLoad } from "../network/friends.js";
import { CHARS } from "../game/characters.js";
import { session } from "../session.js";
import { $ } from "../engine/base.js";
import { sfx } from "../audio/voices.js";
import { NET } from "../network/session.js";
import { buildCards, show } from "./menu.js";
import { LOCAL } from "../network/config.js";
import { AUTH, ME, esc } from "../network/account.js";
import {
  RELAY,
  assignTeams,
  cancelQueue,
  enterLobby,
  joinRoom,
  leaveLobby,
  leaveRoom,
  lmode,
  readyCheck,
  renderRoom,
  roomMeta,
} from "../network/lobby.js";
import { updAcct } from "../network/presence.js";
export { openLogin };

let afterLogin;

async function renderCharacterRanks() {
  const list = $("#bdCList");
  list.scrollTop = 0;
  list.innerHTML = '<div class="empty">讀取中…</div>';
  try {
    const stats = await gcsLoad(true);
    const rows = CHARS.filter((c) => c.ok && c.id && c.id !== "maoniang")
      .map((c) => {
        const games = Number(stats[c.id]?.g) || 0;
        const wins = Number(stats[c.id]?.w) || 0;
        return { c, games, wins, rate: games ? wins / games : -1 };
      })
      .sort((a, b) => b.rate - a.rate || b.games - a.games);
    list.innerHTML = rows
      .map(({ c, games, wins, rate }, i) => {
        const medal = games && i < 3 ? " top" + (i + 1) : "";
        const percent = (rate * 100).toFixed(1) + "%";
        const bar = games ? `<b>${percent}</b><em style="width:${percent}"></em>` : "—";
        return `<div class="bdr cr${medal}">
          <span>${games ? i + 1 : "—"}</span>
          <span>${esc(c.name)} <i>${esc(c.sub || "")}</i></span>
          <span>${bar}</span><span>${wins}</span><span>${games}</span>
        </div>`;
      })
      .join("");
  } catch (error) {
    list.innerHTML = '<div class="empty">讀取失敗：' + esc(error.message) + "</div>";
  }
}

function showBoardTab(tab) {
  for (const button of document.querySelectorAll(".bdtabs .chip")) {
    const active = button.dataset.bt === tab;
    button.classList.toggle("on", active);
    button.setAttribute("aria-pressed", String(active));
  }
  $("#bdPlayers").hidden = tab !== "p";
  $("#bdChar").hidden = tab !== "c";
  if (tab === "c") renderCharacterRanks();
}

function openLogin(next) {
  afterLogin = next || null;
  $("#lgPw").closest("label").hidden = LOCAL;
  $("#lgPw").disabled = LOCAL;
  $("#lgMsg").textContent = LOCAL ? "輸入練習名稱即可，不需要密碼。" : "";
  if (LOCAL) {
    $("#login h2").textContent = "本機練習";
    $("#login .lgL p").textContent = "建立本機角色，可在同一瀏覽器的分頁間練習。";
    $("#login .lgL .pxc")
      .parentElement.querySelectorAll(".pxc")
      .forEach((el) => (el.hidden = true));
    $("#login .form .sub2").textContent = "本機角色只保存在此裝置，無法同步線上戰績。";
    $("#bSignup").textContent = "建立角色";
    $("#bLogin").textContent = "使用角色";
  }
  show("login");
}

async function doAuth(up) {
  const m = $("#lgMsg");
  m.textContent = "處理中…";
  try {
    await (up ? AUTH.signUp : AUTH.signIn)($("#lgName").value, $("#lgPw").value);
    m.textContent = "";
    $("#lgPw").value = "";
    updAcct();
    if (afterLogin) {
      const f = afterLogin;
      afterLogin = null;
      f();
    } else show("menu");
  } catch (e) {
    m.textContent = e.message || "發生錯誤";
  }
}
export function initScreensBindings() {
  afterLogin = null;

  $("#bLogin").onclick = () => doAuth(false);

  $("#bSignup").onclick = () => doAuth(true);

  $("#bLgBack").onclick = () => show("menu");

  $("#lgPw").addEventListener("keydown", (e) => {
    if (e.key === "Enter") doAuth(false);
  });

  $("#bOnline").onclick = () => {
    if (!ME) openLogin(enterLobby);
    else enterLobby();
  };

  $("#bOnBack").onclick = () => {
    leaveLobby();
    show("menu");
  };

  $("#bOnChar").onclick = () => {
    session.selMode = lmode() === "relay" ? "relay" : "online";
    buildCards();
    show("sel");
  };

  $("#bJoin").onclick = () => {
    sfx("ui");
    joinRoom($("#joinCode").value, false, false);
  };

  $("#bQCancel").onclick = () => {
    sfx("ui");
    cancelQueue();
  };

  $("#bRmLeave").onclick = () => {
    sfx("ui");
    leaveRoom();
  };

  $("#bRmChar").onclick = () => {
    session.selMode = NET.mode === "relay" ? "relay" : "room";
    buildCards();
    show("sel");
  };

  $("#bRmTeam").onclick = () => {
    sfx("ui");
    const ts = assignTeams(NET.members, NET.mode),
      i = NET.members.findIndex((m) => m.uid === ME.uid);
    NET.myTeam = ts[i] === 1 ? 2 : 1;
    NET.room.track(roomMeta());
  };

  $("#bRmStart").onclick = () => {
    sfx("ui");
    if (NET.mode === "relay" && RELAY.length < 3 && !NET.ready) {
      toast("三角接力：先選好 3 位老師");
      session.selMode = "relay";
      buildCards();
      show("sel");
      return;
    }
    NET.ready = !NET.ready;
    if (NET.room) NET.room.track(roomMeta());
    renderRoom();
    if (NET.host) setTimeout(readyCheck, 150);
  };

  $("#bRsLobby").onclick = () => {
    if (NET.room) leaveRoom(true);
    enterLobby();
  };

  $("#bRsMenu").onclick = () => {
    if (NET.room) leaveRoom(true);
    leaveLobby();
    show("menu");
  };

  $("#bRsRoom").onclick = () => {
    sfx("ui");
    if (!NET.room) {
      enterLobby();
      return;
    }
    show("room");
    renderRoom();
  };

  for (const button of document.querySelectorAll(".bdtabs .chip")) {
    button.onclick = () => {
      sfx("ui");
      showBoardTab(button.dataset.bt);
    };
  }
  if (LOCAL) $("#bdChar .bdnote").textContent = "此裝置的本機練習戰績・場數少的勝率僅供參考";

  $("#bBoard").onclick = async () => {
    show("board");
    showBoardTab("p");
    const b = $("#bdList"),
      tp = $("#bdTop"),
      mb = $("#bdMe");
    b.innerHTML = '<div class="empty">讀取中…</div>';
    tp.innerHTML = "";
    mb.innerHTML = "";
    try {
      const rows = await AUTH.board();
      const nm = (r) => esc(r.username);
      const t = (i) =>
        rows[i]
          ? "<b>" + nm(rows[i]) + "</b><i>" + rows[i].wins + " 勝・" + rows[i].games + " 場</i>"
          : "<b>—</b><i>虛位以待</i>";
      tp.innerHTML =
        '<div class="bdc g1"><em>♛ 1</em>' +
        t(0) +
        '</div><div class="bdr2"><div class="bdc g2"><em>2</em>' +
        t(1) +
        '</div><div class="bdc g3"><em>3</em>' +
        t(2) +
        "</div></div>";
      const row = (r, i, me) =>
        '<div class="bdr' +
        (me ? " me" : "") +
        '"><span>' +
        (i + 1) +
        "</span><span>" +
        nm(r) +
        (me ? "（你）" : "") +
        "</span><span>" +
        r.wins +
        "</span><span>" +
        r.games +
        "</span><span>" +
        r.coins +
        "</span></div>";
      b.innerHTML =
        rows
          .slice(3)
          .map((r, i) => row(r, i + 3, ME && r.username === ME.name))
          .join("") ||
        (rows.length ? "" : '<div class="empty">還沒有人上榜，快去連線對戰拿下第一勝！</div>');
      if (ME) {
        const k = rows.findIndex((r) => r.username === ME.name);
        mb.innerHTML =
          k >= 0
            ? row(rows[k], k, true)
            : '<div class="bdr me"><span>—</span><span>' +
              esc(ME.name) +
              "（你）</span><span>" +
              ME.wins +
              "</span><span></span><span>" +
              ME.coins +
              "</span></div>";
      }
    } catch (e) {
      b.innerHTML = '<div class="empty">讀取失敗：' + esc(e.message) + "</div>";
    }
  };

  $("#bBdBack").onclick = () => show("menu");

  AUTH.restore().then(updAcct);

  updAcct();
}
