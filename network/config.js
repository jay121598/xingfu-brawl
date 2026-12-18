import { NET } from "./session.js";
export { GAME_VER, IN_HEARTBEAT, IN_TIMEOUT, LOCAL, MATCH_TIME, MODES, NET_CFG, STOCKS, TEAMCOL, snapEvery };
// =====================================================================
// ================= 連線、登入、排行榜、金幣 =================
// =====================================================================
// 把 Supabase 專案的網址與 anon key 填進來就會使用線上伺服器；
// 留空時是「本機測試模式」：同一台電腦開兩個分頁就能互相對戰（帳號存在瀏覽器）。
let NET_CFG;

let LOCAL;

let MODES;

let TEAMCOL;

// 改版時記得加（sw.js 的 CACHE_VERSION 也要換），房間裡版本不同會提醒
const GAME_VER = "3.1-relay";

const STOCKS = 3;

const MATCH_TIME = 180;

const IN_HEARTBEAT = 200;

const IN_TIMEOUT = 700;

function snapEvery() {
  return NET.snapEvery || 4;
}
export function initNetworkConfig() {
  NET_CFG = {
    url: "https://fastixpasptbvyoexyzp.supabase.co",
    key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhc3RpeHBhc3B0YnZ5b2V4eXpwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5OTA4NTQsImV4cCI6MjExMjU2Njg1NH0.MezY6BTTMfLzYp1aID5nHpSHBaqN5Oi1cveEiIFrNsQ",
  };
  // 網址加上 #local 就進入本機測試模式
  LOCAL = !NET_CFG.url || location.hash === "#local";
  MODES = {
    "1v1": { n: 2, teams: [1, 2], label: "1v1" },
    "2v2": { n: 4, teams: [1, 1, 2, 2], label: "2v2" },
    "1v1v1": { n: 3, teams: [1, 2, 3], label: "3人亂鬥" },
    "1v1v1v1": { n: 4, teams: [1, 2, 3, 4], label: "4人亂鬥" },
    "1v1v1v1v1": { n: 5, teams: [1, 2, 3, 4, 5], label: "5人亂鬥" },
    relay: { n: 2, teams: [1, 2], label: "三角接力", relay: 1 },
  };
  TEAMCOL = { 1: "#ffd23f", 2: "#5fb8ff", 3: "#ff6a6a", 4: "#7aff9a", 5: "#d58aff" };
}
