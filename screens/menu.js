import { GCS, GCS_T, cstatHTML, gcsLoad } from "../network/friends.js";
import { RELAY } from "../network/lobby.js";
import { toast } from "./fullscreen.js";
import { session } from "../session.js";
import { $, FONT, mk } from "../engine/base.js";
import { auInit } from "../audio/effects.js";
import { sfx } from "../audio/voices.js";
import { MUS, musSetVol, playMusic } from "../audio/music.js";
import { CHARS } from "../game/characters.js";
import { inputReset } from "../engine/input.js";
import { baseBody, newGame } from "../game/state.js";
import { drawTeacher } from "../graphics/characters.js";
import { wakeLoop } from "../engine/loop.js";
import { unlocked } from "../story/unlocks.js";
import { STORY } from "../story/chapters.js";
import { cdStart } from "./results.js";
import { CHAT, dockLayout, dockMove } from "../network/chat.js";
import { applyCos, myCos } from "../game/cosmetics.js";
export { buildCards, setPause, show, startGame };
// ================= 選單 =================
function fitScr() {
  const sc = document.querySelector(".scr.show");
  if (!sc || sc.id === "menu") return;
  sc.classList.toggle("ovf", sc.scrollHeight > sc.clientHeight + 1);
}

function show(id) {
  wakeLoop();
  $("#ctrl").classList.toggle("match", !!session.G?.online);
  document.body.dataset.screen = id || "battle";
  document.querySelectorAll(".scr").forEach((s) => {
    if (s.id !== "rot") s.classList.toggle("show", s.id === id);
  });
  try {
    if (id !== "chat") CHAT.open = false;
    if (id === "menu" || id === "room") {
      dockMove(id);
      requestAnimationFrame(() => {
        try {
          dockLayout();
        } catch (_) {}
      });
    }
  } catch (_) {}
  requestAnimationFrame(() => {
    try {
      fitScr();
      if (id === "menu") dockLayout();
    } catch (_) {}
  });
}

function buildCards() {
  if (Date.now() - GCS_T > 60000)
    gcsLoad().then(() => {
      if ($("#sel").classList.contains("show")) buildCards();
    });
  $("#bDAtk").style.display = session.selMode === "solo" ? "" : "none";
  $("#bGo").textContent =
    session.selMode === "solo"
      ? "開始戰鬥"
      : session.selMode === "relay"
        ? "選好了（" + RELAY.length + "/3）"
        : "選好了";
  const box = $("#cards");
  const st0 = box.scrollTop;
  box.innerHTML = "";
  CHARS.forEach((c, i) => {
    if (c.id === "maoniang") return;
    const d = document.createElement("div");
    const lk = c.ok && !unlocked(c);
    d.className =
      "card" +
      (c.ok ? "" : " lock") +
      (lk ? " lk" : "") +
      (session.selMode !== "relay" && i === session.selChar ? " sel" : "");
    const [pc, pg] = mk(24, 40);
    if (c.ok) {
      drawTeacher(
        pg,
        baseBody({
          kind: "teacher",
          char: c,
          name: "",
          x: 5,
          y: 4,
          w: 14,
          h: 34,
          pal: c.pal,
          face: 1,
          onGround: true,
        }),
        0,
        0,
      );
      if (lk) {
        pg.globalCompositeOperation = "source-atop";
        pg.fillStyle = "rgba(20,18,31,.82)";
        pg.fillRect(0, 0, 24, 40);
      }
    } else {
      pg.fillStyle = "#3b3360";
      pg.fillRect(6, 8, 12, 28);
      pg.fillStyle = "#8a83b8";
      pg.font = "14px " + FONT;
      pg.textAlign = "center";
      pg.textBaseline = "middle";
      pg.fillText("?", 12, 22);
    }
    d.appendChild(pc);
    d.insertAdjacentHTML(
      "beforeend",
      "<b>" +
        (c.ok ? c.name : "？？？") +
        "</b><i>" +
        (lk ? "🔒 故事解鎖" : c.ok ? c.sub : "敬請期待") +
        "</i>",
    );
    if (session.selMode === "relay") {
      const k = RELAY.indexOf(i);
      if (k >= 0) {
        d.classList.add("sel");
        d.insertAdjacentHTML("beforeend", '<em class="rlyN">' + (k + 1) + "</em>");
      }
    }
    if (c.ok) {
      d.tabIndex = 0;
      d.setAttribute("role", "button");
      d.setAttribute("aria-pressed", d.classList.contains("sel"));
      d.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          const index = Array.prototype.indexOf.call(box.children, d);
          d.click();
          box.children[index]?.focus();
        }
      };
    }
    if (c.ok)
      d.onclick = () => {
        session.selChar = i;
        if (session.selMode === "relay" && unlocked(c)) {
          const k = RELAY.indexOf(i);
          if (k >= 0) RELAY.splice(k, 1);
          else if (RELAY.length < 3) RELAY.push(i);
          else toast("最多選 3 位，先點掉一位再換");
        }
        buildCards();
      };
    box.appendChild(d);
  });
  box.scrollTop = st0;
  const sc = CHARS[session.selChar],
    lk = !unlocked(sc),
    si = STORY.findIndex((S) => S.id === sc.id);
  $("#cinfo").innerHTML =
    (GCS[sc.id] && GCS[sc.id].g
      ? '<div class="cst" style="justify-content:flex-start;margin:0 0 4px"><span>全服勝率</span>' +
        cstatHTML(sc.id) +
        "</div>"
      : "") +
    (lk
      ? "<b>🔒 尚未解鎖</b>：在故事模式" +
        (si >= 0 ? "「" + STORY[si].ch + "」" : "") +
        "打敗他就能使用。<br>"
      : "") +
    sc.info;
  $("#bGo").classList.toggle("dim", session.selMode === "relay" ? RELAY.length < 3 : lk);
}

function startGame() {
  newGame();
  applyCos(session.G.player, myCos());
  cdStart();
  playMusic("battle");
  const b = CHARS[session.selChar].btn;
  $("#s1t").textContent = b[0];
  $("#s3t").textContent = b[2];
  $("#s4t").textContent = b[3];
  session.state = "play";
  show(null);
  $("#ctrl").classList.add("show");
  session.last = performance.now();
  session.acc = 0;
}

function setPause(v) {
  if (!session.G) return;
  if (v) inputReset();
  if (session.G.online) {
    sfx("pause");
    show(v ? "pause" : null);
    $("#bDAtk2").style.display = $("#bResetD").style.display = "none";
    $("#bResume").textContent = "繼續（對戰不會暫停）";
    return;
  }
  $("#bDAtk2").style.display = $("#bResetD").style.display = session.G.story ? "none" : "";
  $("#bResume").textContent = "繼續";
  sfx("pause");
  session.G.paused = v;
  show(v ? "pause" : null);
  musSetVol();
}

function dLabel() {
  const t = "人機：" + (session.dummyAtk ? "會攻擊" : "不動");
  $("#bDAtk").textContent = t;
  $("#bDAtk2").textContent = t;
}

const togD = () => {
  session.dummyAtk = !session.dummyAtk;
  try {
    localStorage.setItem("xfb_datk", session.dummyAtk ? "1" : "0");
  } catch (_) {}
  dLabel();
};

function musLabel() {
  const t = '<span>音樂</span><i class="sw' + (MUS.on ? " on" : "") + '"></i>';
  $("#bMus").innerHTML = t;
  $("#bMus2").innerHTML = t;
}

const togMus = () => {
  MUS.on = !MUS.on;
  try {
    localStorage.setItem("xfb_mus", MUS.on ? "1" : "0");
  } catch (_) {}
  musLabel();
  musSetVol();
};
export function initScreensMenu() {
  addEventListener("arena:resize", () => {
    fitScr();
    dockLayout();
  });

  document.fonts?.ready.then(fitScr);

  dLabel();

  $("#bDAtk").onclick = togD;

  $("#bDAtk2").onclick = togD;

  musLabel();

  $("#bMus").onclick = togMus;

  $("#bMus2").onclick = togMus;

  playMusic("menu");

  {
    const tap = $("#tap");
    const go = () => {
      if (!tap.classList.contains("show")) return;
      auInit();
      playMusic("menu", true);
      sfx("ui");
      show("menu");
    };
    tap.addEventListener("click", go);
    tap.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        go();
      }
    });
  }
}
