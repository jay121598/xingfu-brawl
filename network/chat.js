import { session } from "../session.js";
import { $ } from "../engine/base.js";
import { sfx } from "../audio/voices.js";
import { NET } from "./session.js";
import { show } from "../screens/menu.js";
import { toast } from "../screens/fullscreen.js";
import { LOCAL, NET_CFG } from "./config.js";
import { ME, esc, lsGet, lsSet, sbInit } from "./account.js";
import { renderRoom } from "./lobby.js";
import { myCos, ncolOf } from "../game/cosmetics.js";
export { CHAT, censor, dockLayout, dockMove };
// ---------- 全服聊天室 ----------
let CHAT;

function chatSaveGuest(n) {
  CHAT.guest = n;
  if (LOCAL) {
    try {
      sessionStorage.setItem("xfb_guest", JSON.stringify(n));
    } catch (_) {}
  } else lsSet("xfb_guest", n);
}

async function chatEnsureGuest() {
  if (CHAT.guest) return CHAT.guest;
  if (LOCAL) {
    const n = (lsGet("xfb_local_gseq", 0) || 0) + 1;
    lsSet("xfb_local_gseq", n);
    chatSaveGuest(n);
    return n;
  }
  try {
    const sb = await sbInit();
    const { data, error } = await sb.rpc("xfb_guest_no");
    if (!error && data) chatSaveGuest(Number(data));
  } catch (_) {}
  return CHAT.guest;
}

function chatName() {
  return ME ? ME.name : CHAT.guest ? "訪客" + CHAT.guest : "訪客";
}

function chatAdd(m, fresh) {
  if (!m || m.id == null || typeof m.msg !== "string" || CHAT.list.some((x) => x.id === m.id)) return;
  if (m.kind !== "bc") m.msg = censor(m.msg);
  CHAT.list.push(m);
  CHAT.list.sort((a, b) => a.id - b.id);
  if (CHAT.list.length > 80) CHAT.list.splice(0, CHAT.list.length - 80);
  if (fresh) {
    if (m.kind === "bc") chatBanner(m);
    else if (!CHAT.open && !dockShown() && !chatMine(m)) {
      CHAT.unread++;
      chatBadge();
    }
  }
  chatRender();
}

function chatMine(m) {
  return ME ? m.uid === ME.uid : m.gkey && m.gkey === CHAT.gkey;
}

function chatDel(id) {
  const i = CHAT.list.findIndex((x) => x.id === id);
  if (i >= 0) {
    CHAT.list.splice(i, 1);
    chatRender();
  }
}

function chatBadge() {
  const b = $("#chatBadge");
  if (!b) return;
  b.textContent = CHAT.unread > 99 ? "99+" : CHAT.unread;
  b.style.display = CHAT.unread ? "" : "none";
}

function chatTime(t) {
  const d = new Date(t);
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}
// ---------- 聊天室打碼 ----------
let CEN_CN;
// [字, 是否只擋完整單字]
let CEN_EN;

let CEN_WL;

const CEN_SEP = "[^\\p{L}\\p{N}]*";

const cenEsc = (c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

let CEN_RE;

function censor(s) {
  if (typeof s !== "string" || !s || !CEN_RE) return s;
  // 比對用的副本：全形轉半形、轉小寫，長度與原文一一對應
  let n = "";
  for (const ch of s.split("")) {
    const c = ch.charCodeAt(0);
    n +=
      (c >= 0xff01 && c <= 0xff5e ? String.fromCharCode(c - 0xfee0) : ch).toLowerCase().slice(0, 1) ||
      ch;
  }
  for (const w of CEN_WL) {
    let i = n.indexOf(w);
    while (i >= 0) {
      n = n.slice(0, i) + "".repeat(w.length) + n.slice(i + w.length);
      i = n.indexOf(w, i + w.length);
    }
  }
  const mask = new Array(s.length).fill(false);
  let hit = false;
  const mark = (a, b) => {
    for (let k = a; k < b; k++) if (!/[\s]/.test(s[k])) mask[k] = true;
    hit = true;
  };
  CEN_RE.cn.lastIndex = 0;
  let m;
  while ((m = CEN_RE.cn.exec(n))) {
    if (!m[0].length) {
      CEN_RE.cn.lastIndex++;
      continue;
    }
    mark(m.index, m.index + m[0].length);
  }
  const isW = (c) => !!c && /[a-z0-9]/.test(c);
  for (const { re, b } of CEN_RE.en) {
    re.lastIndex = 0;
    while ((m = re.exec(n))) {
      const a = m.index,
        e = a + m[0].length;
      if (!m[0].length) {
        re.lastIndex++;
        continue;
      }
      if (b && (isW(n[a - 1]) || isW(n[e]))) continue;
      mark(a, e);
    }
  }
  if (!hit) return s;
  let out = "";
  for (let k = 0; k < s.length; k++) out += mask[k] ? "＊" : s[k];
  return out;
}

function chatRender() {
  const html = CHAT.list.length
    ? CHAT.list
        .map((m) =>
          m.kind === "bc"
            ? '<div class="cm bc"><b>📢 全服廣播</b><span>' +
              esc(m.msg) +
              "</span><i>" +
              chatTime(m.created_at) +
              "</i></div>"
            : '<div class="cm' +
              (chatMine(m) ? " me" : "") +
              (m.uid ? "" : " gs") +
              '">' +
              (m.title ? '<em class="ct">「' + esc(m.title) + "」</em>" : "") +
              "<b" +
              (m.ncol
                ? ncolOf(m.ncol) === "rainbow"
                  ? ' class="rb"'
                  : ' style="color:' + esc(ncolOf(m.ncol) || "") + '"'
                : "") +
              ">" +
              esc(m.name) +
              "</b><span>" +
              esc(m.msg) +
              "</span><i>" +
              chatTime(m.created_at) +
              "</i></div>",
        )
        .join("")
    : '<div class="empty">還沒有人說話，來打聲招呼吧！</div>';
  const html2 = CHAT.err
    ? '<div class="cm bc"><b>⚠️</b><span>' + esc(CHAT.err) + "</span></div>" + html
    : html;
  for (const box of [$("#chatList"), $("#dockList")]) {
    if (!box) continue;
    const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 40 || !box.dataset.init;
    box.innerHTML = html2;
    if (atBottom || CHAT.forceDown) {
      box.scrollTop = box.scrollHeight;
      box.dataset.init = 1;
    }
  }
  CHAT.forceDown = false;
  $("#chatMe").textContent = "你的名字：" + chatName();
  const ad = !!(ME && ME.admin);
  $("#chatAdm").style.display = ad ? "" : "none";
  $("#bChat").style.display = ad ? "" : "none";
}

let bcT;

function chatBanner(m) {
  const e = $("#bcast");
  e.querySelector("span").textContent = m.msg;
  e.classList.remove("show");
  void e.offsetWidth;
  e.classList.add("show");
  sfx("bell");
  clearTimeout(bcT);
  bcT = setTimeout(() => e.classList.remove("show"), Math.min(14000, 6000 + m.msg.length * 120));
}

async function chatStart() {
  if (CHAT.ch) return;
  if (!ME) chatEnsureGuest();
  if (LOCAL) {
    const bc = new BroadcastChannel("xfb:chat");
    CHAT.ch = bc;
    CHAT.ready = true;
    for (const m of lsGet("xfb_local_chat", [])) chatAdd(m, false);
    bc.onmessage = (ev) => {
      const d = ev.data;
      if (d.t === "ins") chatAdd(d.m, true);
      else if (d.t === "clr") {
        CHAT.list = [];
        chatRender();
      }
    };
    return;
  }
  if (!(NET_CFG.url && NET_CFG.key)) return;
  let sb;
  try {
    sb = await sbInit();
  } catch (_) {
    return;
  }
  try {
    const { data, error } = await sb
      .from("xfb_chat")
      .select("*")
      .order("id", { ascending: false })
      .limit(60);
    if (error) chatErr(error);
    else {
      CHAT.err = "";
      if (data) for (const m of data.reverse()) chatAdd(m, false);
    }
  } catch (e) {
    chatErr(e);
  }
  CHAT.ch = sb
    .channel("xfb-chat-db")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "xfb_chat" }, (p) => {
      const m = p && p.new;
      if (m && m.id != null && typeof m.msg === "string") chatAdd(m, true);
      else chatFetchNew();
    })
    .on("postgres_changes", { event: "DELETE", schema: "public", table: "xfb_chat" }, (p) => {
      if (p.old && p.old.id != null) chatDel(p.old.id);
    })
    .subscribe((s) => {
      CHAT.ready = s === "SUBSCRIBED";
    });
}

let chatFetching;

async function chatFetchNew() {
  if (LOCAL || chatFetching) return;
  chatFetching = true;
  try {
    const sb = await sbInit(),
      mx = CHAT.list.reduce((a, m) => Math.max(a, m.id), 0);
    const { data, error } = await sb
      .from("xfb_chat")
      .select("*")
      .gt("id", mx)
      .order("id", { ascending: true })
      .limit(60);
    if (error) chatErr(error);
    else {
      if (CHAT.err) {
        CHAT.err = "";
        chatRender();
      }
      if (data) for (const m of data) chatAdd(m, mx > 0);
    }
  } catch (e) {
    chatErr(e);
  }
  chatFetching = false;
}

function chatErr(e) {
  const t = (e && e.message) || String(e);
  CHAT.err = /permission|denied|42501/i.test(t)
    ? "讀不到聊天紀錄：資料表沒有開放讀取權限（請執行 xfb_chat_fix.sql）"
    : "讀取聊天失敗：" + t;
  chatRender();
}

async function chatSend(inp) {
  inp = inp || $("#chatIn");
  let msg = inp.value.trim(),
    bcMode = inp.id === "chatIn" && $("#chatBc").checked && ME && ME.admin;
  if (!msg) return;
  if (msg.length > (bcMode ? 200 : 100)) {
    toast("訊息太長了（最多 " + (bcMode ? 200 : 100) + " 字）");
    return;
  }
  if (Date.now() - CHAT.last < 1500) {
    toast("說慢一點～");
    return;
  }
  CHAT.last = Date.now();
  if (!ME) await chatEnsureGuest();
  if (!bcMode) msg = censor(msg);
  if (LOCAL) {
    const pc = myCos(),
      m = {
        id: Date.now(),
        created_at: new Date().toISOString(),
        uid: ME ? ME.uid : null,
        gkey: ME ? null : CHAT.gkey,
        name: bcMode ? ME.name : chatName(),
        msg,
        kind: bcMode ? "bc" : "chat",
        title: pc.title,
        ncol: pc.ncol,
      };
    const ls = lsGet("xfb_local_chat", []);
    ls.push(m);
    lsSet("xfb_local_chat", ls.slice(-60));
    CHAT.ch.postMessage({ t: "ins", m });
    inp.value = "";
    CHAT.forceDown = true;
    chatAdd(m, bcMode);
    return;
  }
  try {
    const sb = await sbInit();
    const r = bcMode
      ? await sb.rpc("xfb_chat_broadcast", { p_msg: msg })
      : await sb.rpc("xfb_chat_send", {
          p_msg: msg,
          p_guest: ME ? null : CHAT.guest,
          p_gkey: ME ? null : CHAT.gkey,
        });
    if (r.error) throw r.error;
    inp.value = "";
    CHAT.forceDown = true;
    setTimeout(chatFetchNew, 300);
    if (bcMode) {
      $("#chatBc").checked = false;
      chatBcUI();
    }
  } catch (e) {
    const t = (e && e.message) || "";
    toast(
      /too fast/.test(t)
        ? "說慢一點～"
        : /not admin/.test(t)
          ? "沒有管理員權限"
          : /function|schema|relation/.test(t)
            ? "聊天室還沒在 Supabase 設定好（請執行 xfb_chat.sql）"
            : "傳送失敗：" + t,
    );
  }
}

async function chatClear() {
  if (!(ME && ME.admin)) return;
  if (!confirmTap("#chatClr")) return;
  if (LOCAL) {
    lsSet("xfb_local_chat", []);
    CHAT.list = [];
    CHAT.ch.postMessage({ t: "clr" });
    chatRender();
    return;
  }
  try {
    const sb = await sbInit();
    const r = await sb.rpc("xfb_chat_clear");
    if (r.error) throw r.error;
    CHAT.list = [];
    chatRender();
    toast("聊天室已清空");
  } catch (e) {
    toast("清空失敗：" + ((e && e.message) || ""));
  }
}

function confirmTap(sel) {
  const b = $(sel);
  if (b.dataset.arm === "1") {
    b.dataset.arm = "";
    b.textContent = "清空聊天室";
    return true;
  }
  b.dataset.arm = "1";
  b.textContent = "再按一次確定清空";
  setTimeout(() => {
    b.dataset.arm = "";
    b.textContent = "清空聊天室";
  }, 3000);
  return false;
}

function chatBcUI() {
  const on = $("#chatBc").checked;
  $("#chatIn").placeholder = on
    ? "輸入全服廣播內容（所有人畫面上方都會跳出）"
    : "輸入訊息…（最多 100 字）";
  $("#chatIn").maxLength = on ? 200 : 100;
  $("#chatRow").classList.toggle("bcm", on);
}

function openChat() {
  CHAT.from = $("#room").classList.contains("show") ? "room" : "menu";
  CHAT.open = true;
  CHAT.unread = 0;
  chatBadge();
  CHAT.forceDown = true;
  show("chat");
  chatRender();
  if (!CHAT.ch) chatStart();
}

let DOCK;

function dockHost() {
  return $("#room").classList.contains("show") ? "room" : "menu";
}

function dockMove(id) {
  const sc = $("#" + id),
    d = $("#chatDock"),
    mi = $("#dockMini");
  if (!sc || !d) return;
  if (d.parentNode !== sc) {
    sc.appendChild(d);
    sc.appendChild(mi);
    CHAT.forceDown = true;
    if (typeof chatRender === "function") chatRender();
  }
}

function dockShown() {
  return $("#" + dockHost()).classList.contains("show") && !DOCK.min && !DOCK.tight;
}

function dockLayout() {
  if (!document.querySelector("#menu.show,#room.show")) return;
  if (matchMedia("(max-width:1000px), (max-height:620px)").matches) {
    DOCK.tight = true;
    $("#chatDock").classList.add("hid");
    $("#dockMini").classList.remove("hid");
    return;
  }
  const d = $("#chatDock"),
    mini = $("#dockMini"),
    host = dockHost(),
    win = host === "room" ? null : $("#menu .win");
  if (!d || (host === "menu" && !win)) return;
  d.style.width = "";
  d.classList.remove("hid");
  const L = d.getBoundingClientRect().left || 12;
  if (host === "room") {
    const tb = $("#room .tbar"),
      rb = $("#room .rbar");
    if (tb && rb) {
      d.style.top = Math.round(tb.getBoundingClientRect().bottom + 12) + "px";
      d.style.bottom = Math.round(innerHeight - rb.getBoundingClientRect().top + 14) + "px";
      mini.style.top = d.style.top;
    }
  } else {
    d.style.top = "";
    d.style.bottom = "";
    mini.style.top = "";
  }
  let wl;
  if (win) wl = win.getBoundingClientRect().left;
  else {
    wl = innerWidth;
    for (const c of $("#rmList").children) {
      const r = c.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) wl = Math.min(wl, r.left);
    }
  }
  const w = Math.floor(wl - L - 14);
  DOCK.tight = w < 150;
  if (!DOCK.tight) d.style.width = Math.min(280, w) + "px";
  const hide = DOCK.min || DOCK.tight;
  d.classList.toggle("hid", hide);
  mini.classList.toggle("hid", !hide);
  if (!hide && CHAT.unread) {
    CHAT.unread = 0;
    chatBadge();
  }
  const fb = host === "menu" ? $("#formBox") : null,
    ac = $("#acct");
  if (fb) {
    const wr = win.getBoundingClientRect().right,
      R0 = innerWidth - wr,
      ab = ac && ac.offsetParent ? ac.getBoundingClientRect().bottom : 50,
      sr = Math.max(
        12,
        innerWidth - (ac && ac.offsetParent ? ac.getBoundingClientRect().right : innerWidth - 12),
      ),
      fw = Math.floor(R0 - sr - 14);
    fb.style.right = sr + "px";
    fb.style.top = Math.round(ab + 22) + "px";
    fb.classList.toggle("sm", fw < 150);
    fb.style.width = fw >= 150 ? Math.min(230, fw) + "px" : "";
    fb.style.display = fw < 70 ? "none" : "";
    const ig = $("#igBox");
    if (ig) {
      ig.style.right = sr + "px";
      ig.style.bottom = "max(14px,env(safe-area-inset-bottom))";
      ig.style.top = "";
      ig.classList.toggle("sm", fw < 150);
      ig.style.width = fw >= 150 ? Math.min(230, fw) + "px" : "";
      ig.style.display = fw < 70 ? "none" : "";
      if (ig.style.display === "") {
        const fr = fb.style.display === "" ? fb.getBoundingClientRect().bottom : 0;
        if (ig.getBoundingClientRect().top < fr + 12) {
          ig.classList.add("sm");
          if (ig.getBoundingClientRect().top < fr + 8) ig.style.display = "none";
        }
      }
    }
  }
}
export function initNetworkChat() {
  CHAT = {
    list: [],
    unread: 0,
    open: false,
    ch: null,
    ready: false,
    last: 0,
    guest: LOCAL
      ? (() => {
          try {
            return JSON.parse(sessionStorage.getItem("xfb_guest") || "null");
          } catch (_) {
            return null;
          }
        })()
      : lsGet("xfb_guest", null),
    gkey: LOCAL
      ? "g" + Math.random().toString(36).slice(2, 10)
      : lsGet("xfb_gkey", null) ||
        (() => {
          const k = "g" + Math.random().toString(36).slice(2, 12);
          lsSet("xfb_gkey", k);
          return k;
        })(),
  };
  CEN_CN = [
    "幹你娘",
    "幹您娘",
    "幹林娘",
    "操你媽的",
    "操你媽",
    "他媽的",
    "媽的",
    "你媽",
    "你娘",
    "娘的",
    "幹",
    "婊子",
    "破麻",
    "母狗",
    "狗娘養的",
    "雜種",
    "去死",
    "死全家",
    "去吃屎",
    "吃屎",
    "滾",
    "閉嘴",
    "胖子",
    "肥豬",
    "醜八怪",
    "支那",
    "死同性戀",
    "娘炮",
    "娘砲",
    "人妖",
    "黑鬼",
    "人渣",
    "敗類",
    "賤人",
    "賤貨",
    "賤",
    "做愛",
    "打砲",
    "打炮",
    "約砲",
    "約炮",
    "上床",
    "性交",
    "口交",
    "肛交",
    "自慰",
    "打手槍",
    "尻槍",
    "雞雞",
    "屌",
    "陰莖",
    "陰道",
    "陰毛",
    "睪丸",
    "奶子",
    "巨乳",
    "色情",
    "a片",
    "謎片",
    "成人片",
    "黃片",
    "裸照",
    "脫光",
    "內褲",
    "處男",
    "處女",
    "強姦",
    "強暴",
    "性騷擾",
    "援交",
    "賣淫",
    "妓女",
  ];
  CEN_EN = [
    ["fuck", 0],
    ["fxxk", 0],
    ["fk", 1],
    ["shit", 0],
    ["bitch", 0],
    ["bastard", 1],
    ["asshole", 0],
    ["dick", 1],
    ["cock", 1],
    ["pussy", 1],
    ["cunt", 1],
    ["slut", 1],
    ["whore", 1],
    ["porn", 0],
    ["sex", 1],
    ["nigger", 0],
    ["nigga", 0],
    ["retard", 1],
    ["av", 1],
  ];
  CEN_WL = [
    "幹部",
    "幹嘛",
    "幹活",
    "能幹",
    "樹幹",
    "骨幹",
    "主幹",
    "才幹",
    "操場",
    "操作",
    "體操",
    "節操",
    "操心",
    "滾動",
    "垃圾桶",
    "上床睡覺",
    "上床睡",
    "早點上床",
    "你媽媽",
    "犯賤",
  ];
  CEN_RE = (() => {
    try {
      const mk = (w) => [...w].map(cenEsc).join(CEN_SEP);
      const cn = new RegExp(
        "(?:" +
          CEN_CN.slice()
            .sort((a, b) => b.length - a.length)
            .map(mk)
            .join("|") +
          ")",
        "gu",
      );
      const en = CEN_EN.map(([w, b]) => ({ re: new RegExp(mk(w), "gu"), b }));
      return { cn, en };
    } catch (_) {
      return null;
    }
  })();
  bcT = 0;
  chatFetching = false;

  // 即時頻道正常時只偶爾補抓；對戰中不抓，省流量
  let chatPollAt = 0;
  setInterval(() => {
    if (LOCAL || !CHAT.ch || document.hidden || session.state === "play") return;
    const now = Date.now();
    if (now - chatPollAt < (CHAT.ready ? 60000 : 8000)) return;
    chatPollAt = now;
    chatFetchNew();
  }, 4000);

  $("#bChat").onclick = () => {
    sfx("ui");
    openChat();
  };

  $("#bChatBack").onclick = () => {
    sfx("ui");
    CHAT.open = false;
    if (CHAT.from === "room" && NET.room && !NET.started) {
      show("room");
      renderRoom();
    } else show("menu");
  };

  $("#chatSend").onclick = () => {
    chatSend($("#chatIn"));
  };

  $("#dockSend").onclick = () => {
    chatSend($("#dockIn"));
  };

  $("#dockIn").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      chatSend($("#dockIn"));
    }
  });

  $("#chatIn").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      chatSend($("#chatIn"));
    }
  });

  $("#chatBc").onchange = chatBcUI;

  $("#chatClr").onclick = () => chatClear();

  $("#bcast").onclick = () => $("#bcast").classList.remove("show");
  DOCK = { min: lsGet("xfb_dock_min", false), tight: false };

  $("#bDockMin").onclick = () => {
    sfx("ui");
    DOCK.min = true;
    lsSet("xfb_dock_min", true);
    dockLayout();
  };

  $("#dockMini").onclick = () => {
    sfx("ui");
    DOCK.min = false;
    lsSet("xfb_dock_min", false);
    dockLayout();
    if (DOCK.tight) {
      openChat();
    } else {
      CHAT.forceDown = true;
      chatRender();
    }
  };

  if (document.fonts && document.fonts.ready)
    document.fonts.ready.then(() => dockLayout()).catch(() => {});

  setTimeout(() => {
    chatStart();
    chatRender();
    dockLayout();
  }, 600);
}
