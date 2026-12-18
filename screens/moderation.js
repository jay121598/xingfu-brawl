import { $ } from "../engine/base.js";
import { sfx } from "../audio/voices.js";
import { show } from "./menu.js";
import { AUTH, ME, esc } from "../network/account.js";
import { PRES, updAcct } from "../network/presence.js";
import { AD, adLoadVisits, adRenderStats, fmtT } from "./admin.js";
export { openAdmin };

function adRenderList() {
  const q = $("#adSearch").value.trim().toLowerCase(),
    on = new Set(PRES.list.filter((m) => m.uid).map((m) => m.uid));
  const rows = AD.list.filter((u) => !q || u.username.toLowerCase().includes(q));
  $("#adList").innerHTML = rows.length
    ? '<table class="ad"><tr><th>名稱</th><th>金幣</th><th>勝場</th><th>場數</th><th>註冊</th><th>最後登入</th><th></th></tr>' +
      rows
        .map(
          (u) =>
            '<tr data-id="' +
            esc(u.id) +
            '"><td>' +
            (on.has(u.id) ? '<i class="dot" title="在線"></i>' : "") +
            '<input class="nm" data-f="username" value="' +
            esc(u.username) +
            '" maxlength="12">' +
            (u.is_admin ? " ★" : "") +
            "</td>" +
            '<td><input type="number" data-f="coins" value="' +
            u.coins +
            '" min="0"></td><td><input type="number" data-f="wins" value="' +
            u.wins +
            '" min="0"></td><td><input type="number" data-f="games" value="' +
            u.games +
            '" min="0"></td>' +
            '<td class="tm">' +
            fmtT(u.created_at) +
            '</td><td class="tm">' +
            fmtT(u.last_sign_in_at) +
            "</td>" +
            '<td><button class="chip" data-a="save">儲存</button>' +
            (ME && u.id === ME.uid ? "" : '<button class="chip del" data-a="del">刪除</button>') +
            "</td></tr>",
        )
        .join("") +
      "</table>"
    : '<div class="empty">沒有符合的玩家</div>';
}

async function adLoad(keep) {
  const m = $("#adMsg");
  if (!keep) m.textContent = "讀取中…";
  adLoadVisits();
  try {
    AD.list = await AUTH.adminList();
    AD.stats = await AUTH.adminStats(AD.list);
    if (!keep) m.textContent = "";
    adRenderStats();
    adRenderList();
  } catch (e) {
    m.textContent = /admin|permission|not find|function/i.test(e.message)
      ? "沒有管理員權限，或還沒在 Supabase 執行管理員 SQL"
      : "讀取失敗：" + e.message;
  }
}

function openAdmin() {
  if (!ME || !ME.admin) return;
  show("admin");
  adRenderStats();
  adLoad();
}
export function initScreensModeration() {
  $("#bAdBack").onclick = () => {
    show("menu");
    updAcct();
  };

  $("#bAdRefresh").onclick = () => {
    sfx("ui");
    adLoad();
  };

  $("#adSearch").addEventListener("input", adRenderList);

  $("#adList").addEventListener("input", (e) => {
    const tr = e.target.closest("tr");
    if (tr) tr.classList.add("chg");
  });

  $("#adList").addEventListener("click", async (e) => {
    const b = e.target.closest("button[data-a]");
    if (!b) return;
    const tr = b.closest("tr"),
      id = tr.dataset.id,
      m = $("#adMsg");
    sfx("ui");
    if (b.dataset.a === "save") {
      const g = (f) => tr.querySelector('[data-f="' + f + '"]').value,
        v = {
          username: g("username").trim(),
          coins: Math.max(0, parseInt(g("coins")) || 0),
          wins: Math.max(0, parseInt(g("wins")) || 0),
          games: Math.max(0, parseInt(g("games")) || 0),
        };
      if (v.username.length < 2 || v.username.length > 12 || /[\s<>]/.test(v.username)) {
        m.textContent = "名稱要 2～12 字、不能有空白或 < >";
        return;
      }
      try {
        await AUTH.adminUpdate(id, v);
        tr.classList.remove("chg");
        m.textContent = "已儲存：" + v.username;
        if (ME && id === ME.uid)
          Object.assign(ME, {
            name: v.username,
            coins: v.coins,
            wins: v.wins,
            games: Math.max(v.games, v.wins),
          });
        const u = AD.list.find((x) => x.id === id);
        if (u) Object.assign(u, v);
        AD.stats = await AUTH.adminStats(AD.list).catch(() => AD.stats);
        adRenderStats();
      } catch (err) {
        m.textContent = "儲存失敗：" + err.message;
      }
    } else if (b.dataset.a === "del") {
      if (!b.classList.contains("sure")) {
        b.classList.add("sure");
        b.textContent = "確定刪除？";
        setTimeout(() => {
          b.classList.remove("sure");
          b.textContent = "刪除";
        }, 3000);
        return;
      }
      const nm = tr.querySelector('[data-f="username"]').value;
      try {
        await AUTH.adminDelete(id);
        m.textContent = "已刪除帳號：" + nm;
        adLoad(true);
      } catch (err) {
        m.textContent = "刪除失敗：" + err.message;
      }
    }
  });

  $("#bAdGive").onclick = async () => {
    const b = $("#bAdGive"),
      n = parseInt($("#adGive").value) || 0,
      m = $("#adMsg");
    if (!n) return;
    sfx("ui");
    if (!b.classList.contains("sure")) {
      b.classList.add("sure");
      b.textContent = "確定？";
      setTimeout(() => {
        b.classList.remove("sure");
        b.textContent = "發送";
      }, 3000);
      return;
    }
    b.classList.remove("sure");
    b.textContent = "發送";
    try {
      const c = await AUTH.adminGiveAll(n);
      m.textContent = (n > 0 ? "已發給 " : "已扣除 ") + c + " 位玩家各 " + Math.abs(n) + " 金幣";
      adLoad(true);
    } catch (err) {
      m.textContent = "發送失敗：" + err.message;
    }
  };
}
