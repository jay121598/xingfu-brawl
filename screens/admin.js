import { $ } from "../engine/base.js";
import { LOCAL, NET_CFG } from "../network/config.js";
import { esc, lsGet, lsSet, sbInit } from "../network/account.js";
import { PRES } from "../network/presence.js";
import { CHAT } from "../network/chat.js";
export { AD, adLoadVisits, adRenderStats, fmtT };
// ---------- 管理員 ----------
let AD;

function fmtT(t) {
  if (!t) return "—";
  const d = new Date(t);
  return (
    d.getMonth() +
    1 +
    "/" +
    d.getDate() +
    " " +
    String(d.getHours()).padStart(2, "0") +
    ":" +
    String(d.getMinutes()).padStart(2, "0")
  );
}

function adRenderStats() {
  const st = AD.stats || {};
  $("#adStats").innerHTML =
    [
      ["註冊人數", st.users ?? "—"],
      ["今天新註冊", st.today ?? "—"],
      ["目前在線", PRES.n || 0],
      ["登入中的玩家", new Set(PRES.list.filter((m) => m.uid).map((m) => m.uid)).size],
      ["在線訪客（未登入）", PRES.list.filter((m) => !m.uid).length],
      ["總對戰場數", st.games ?? "—"],
      ["全服金幣", st.coins ?? "—"],
    ]
      .map(([k, v]) => "<div>" + k + "<b>" + v + "</b></div>")
      .join("") + adVisitHtml();
}

function adVisitHtml() {
  const v = AD.visits;
  if (v === undefined) return "";
  if (v && v.err)
    return '<div class="vs">網頁造訪<b style="font-size:12px">' + esc(v.err) + "</b></div>";
  const f = (x) => (x == null ? "—" : Number(x).toLocaleString());
  return [
    ["網頁總造訪", v && v.total],
    ["今天造訪", v && v.today],
    ["近 7 天造訪", v && v.week],
    ["不重複裝置", v && v.devices],
    ["今天不重複裝置", v && v.today_devices],
  ]
    .map(([k, x]) => '<div class="vs">' + k + "<b>" + f(x) + "</b></div>")
    .join("");
}

async function adLoadVisits() {
  if (LOCAL) {
    const v = lsGet("xfb_local_visits", []),
      t0 = new Date();
    t0.setHours(0, 0, 0, 0);
    AD.visits = {
      total: v.length,
      today: v.filter((t) => t >= +t0).length,
      week: v.filter((t) => Date.now() - t < 6048e5).length,
      devices: 1,
      today_devices: v.some((t) => t >= +t0) ? 1 : 0,
    };
    adRenderStats();
    return;
  }
  try {
    const sb = await sbInit();
    const { data, error } = await sb.rpc("xfb_visit_stats");
    if (error) throw error;
    AD.visits = data;
  } catch (e) {
    AD.visits = {
      err: /function|schema/i.test((e && e.message) || "")
        ? "請先在 Supabase 執行 xfb_visits.sql"
        : "讀取失敗",
    };
  }
  adRenderStats();
}

function trackVisit() {
  try {
    if (sessionStorage.getItem("xfb_vis")) return;
    sessionStorage.setItem("xfb_vis", "1");
  } catch (_) {}
  if (LOCAL) {
    const v = lsGet("xfb_local_visits", []);
    v.push(Date.now());
    lsSet("xfb_local_visits", v.slice(-5000));
    return;
  }
  if (!(NET_CFG.url && NET_CFG.key)) return;
  sbInit()
    .then((sb) => sb.rpc("xfb_visit", { p_dkey: CHAT.gkey }))
    .catch(() => {});
}
export function initScreensAdmin() {
  AD = { list: [], stats: null };

  setTimeout(trackVisit, 1500);
}
