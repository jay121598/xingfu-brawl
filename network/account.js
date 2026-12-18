import { reportResult } from "./report.js";
import { censor } from "./chat.js";
import { unlSync } from "../story/unlocks.js";
import { LOCAL, NET_CFG } from "./config.js";
import { cosFromProfile } from "../game/cosmetics.js";
export { AUTH, ME, SB, esc, lsGet, lsSet, sbInit };

let SB;

let ME;

function esc(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}

let sbScript;

function loadScript(src) {
  return new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = ok;
    s.onerror = () => no(new Error("無法載入連線元件"));
    document.head.appendChild(s);
  });
}

async function sbInit() {
  if (LOCAL) throw Error("本機模式不連接雲端");
  if (SB) return SB;
  if (!window.supabase)
    await (sbScript ??= loadScript(
      "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js",
    ).catch((e) => {
      sbScript = null;
      throw e;
    }));
  if (SB) return SB;
  SB = window.supabase.createClient(NET_CFG.url, NET_CFG.key, {
    realtime: { params: { eventsPerSecond: 60 } },
  });
  return SB;
}

function emailOf(name) {
  const b = new TextEncoder().encode(name.trim().toLowerCase());
  let h = "";
  for (const x of b) h += x.toString(16).padStart(2, "0");
  return "u" + h + "@xfb.game";
}

function lsGet(k, d) {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : d;
  } catch (_) {
    return d;
  }
}

function lsSet(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (_) {}
}
// ---------- 帳號 ----------
const LOCAL_ADMIN = (n) => /^jayvan$/i.test(n);

let AUTH;
export function initNetworkAccount() {
  SB = null;
  ME = null;
  sbScript = null;
  AUTH = {
    async restore() {
      if (LOCAL) {
        const s = lsGet("xfb_practice_session", null);
        if (s) {
          const u = lsGet("xfb_practice_users", {})[s];
          if (u)
            ME = {
              uid: u.uid,
              name: s,
              coins: u.coins,
              wins: u.wins,
              games: u.games,
              admin: LOCAL_ADMIN(s),
              cstats: u.cstats || {},
            };
        }
        return ME;
      }
      try {
        const sb = await sbInit();
        const { data } = await sb.auth.getSession();
        if (data && data.session) await AUTH.loadProfile(data.session.user);
      } catch (_) {}
      return ME;
    },
    async loadProfile(user) {
      const sb = await sbInit();
      let { data: p } = await sb.from("xfb_profiles").select("*").eq("id", user.id).maybeSingle();
      if (!p) {
        const name = (user.user_metadata && user.user_metadata.username) || "玩家";
        const r = await sb
          .from("xfb_profiles")
          .insert({ id: user.id, username: name })
          .select()
          .single();
        if (r.error)
          throw new Error(r.error.message.includes("duplicate") ? "這個名稱已被使用" : r.error.message);
        p = r.data;
      }
      ME = {
        uid: user.id,
        name: p.username,
        coins: p.coins,
        wins: p.wins,
        games: p.games,
        admin: false,
        cstats: p.cstats || {},
      };
      try {
        unlSync(p.unlocks);
      } catch (_) {}
      try {
        cosFromProfile(p);
      } catch (_) {}
      try {
        const { data: ad } = await sb.rpc("xfb_is_admin");
        ME.admin = ad === true;
      } catch (_) {}
      return ME;
    },
    check(name, pw) {
      name = (name || "").trim();
      if (name.length < 2 || name.length > 12) throw new Error("帳號名稱要 2～12 個字");
      if (/[\s<>]/.test(name)) throw new Error("名稱不能有空白或 < >");
      if ((pw || "").length < 6) throw new Error("密碼至少 6 碼");
      return name;
    },
    async signUp(name, pw) {
      name = AUTH.check(name, LOCAL ? "offline" : pw);
      if (LOCAL) {
        const us = lsGet("xfb_practice_users", {});
        if (us[name]) throw new Error("這個名稱已被使用");
        us[name] = {
          testOnly: true,
          uid: "L" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          coins: 0,
          wins: 0,
          games: 0,
        };
        lsSet("xfb_practice_users", us);
        return AUTH.signIn(name, pw);
      }
      const sb = await sbInit();
      const { data: dup } = await sb
        .from("xfb_profiles")
        .select("id")
        .eq("username", name)
        .maybeSingle();
      if (dup) throw new Error("這個名稱已被使用");
      const { data, error } = await sb.auth.signUp({
        email: emailOf(name),
        password: pw,
        options: { data: { username: name } },
      });
      if (error)
        throw new Error(error.message.includes("registered") ? "這個名稱已被使用" : error.message);
      if (!data.session)
        throw new Error("註冊成功，但伺服器要求信箱驗證：請到 Supabase 關閉「Confirm email」後再登入");
      return AUTH.loadProfile(data.user);
    },
    async signIn(name, pw) {
      name = AUTH.check(name, LOCAL ? "offline" : pw);
      if (LOCAL) {
        const u = lsGet("xfb_practice_users", {})[name];
        if (!u || !u.testOnly) throw new Error("帳號或密碼錯誤");
        lsSet("xfb_practice_session", name);
        ME = {
          uid: u.uid,
          name,
          coins: u.coins,
          wins: u.wins,
          games: u.games,
          admin: LOCAL_ADMIN(name),
          cstats: u.cstats || {},
        };
        return ME;
      }
      const sb = await sbInit();
      const { data, error } = await sb.auth.signInWithPassword({ email: emailOf(name), password: pw });
      if (error) throw new Error("帳號或密碼錯誤");
      return AUTH.loadProfile(data.user);
    },
    async signOut() {
      if (LOCAL) lsSet("xfb_practice_session", null);
      else {
        try {
          (await sbInit()).auth.signOut();
        } catch (_) {}
      }
      ME = null;
    },
    async report(won, chars) {
      if (!ME) return false;
      chars = (chars || []).filter((c) => c && c !== "maoniang").slice(0, 3);
      if (LOCAL) {
        const us = lsGet("xfb_practice_users", {});
        const u = us[ME.name];
        if (!u) return false;
        u.games++;
        if (won) {
          u.wins++;
          u.coins += 5;
        }
        const gs = lsGet("xfb_practice_cstats", {});
        for (const c of chars) {
          const o = gs[c] || (gs[c] = { g: 0, w: 0 });
          o.g++;
          if (won) o.w++;
        }
        lsSet("xfb_practice_cstats", gs);
        lsSet("xfb_practice_users", us);
        Object.assign(ME, { coins: u.coins, wins: u.wins, games: u.games, cstats: u.cstats });
        return true;
      }
      const player = ME;
      try {
        const sb = await sbInit();
        if (player !== ME) return false;
        const data = await reportResult(sb, won, chars);
        if (!data || player !== ME) return false;
        Object.assign(player, {
          coins: data.coins,
          wins: data.wins,
          games: data.games,
          cstats: data.cstats || player.cstats || {},
        });
        return true;
      } catch {
        return false;
      }
    },
    async rename(n) {
      n = AUTH.check(n, "xxxxxx");
      if (censor(n) !== n) throw new Error("名稱含有不雅字詞");
      if (n === ME.name) throw new Error("跟原本的名稱一樣");
      if (LOCAL) {
        const us = lsGet("xfb_practice_users", {}),
          u = us[ME.name];
        if (!u) throw new Error("找不到帳號");
        if (u.renamedAt && Date.now() - u.renamedAt < 7 * 864e5)
          throw new Error(
            "7 天只能改一次，下次可改：" +
              new Date(u.renamedAt + 7 * 864e5).toLocaleString("zh-TW", {
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              }),
          );
        if (us[n]) throw new Error("這個名稱已被使用");
        u.renamedAt = Date.now();
        us[n] = u;
        delete us[ME.name];
        lsSet("xfb_practice_users", us);
        lsSet("xfb_practice_session", n);
        ME.name = n;
        return n;
      }
      const sb = await sbInit();
      const { data, error } = await sb.rpc("xfb_rename", { p_name: n });
      if (error) {
        const m = error.message || "";
        if (/too soon:(.*)/.test(m))
          throw new Error("7 天只能改一次，下次可改：" + m.match(/too soon:(.*)/)[1]);
        if (/duplicate/.test(m)) throw new Error("這個名稱已被使用");
        if (/function|schema/.test(m)) throw new Error("改名功能還沒在 Supabase 設定好");
        throw new Error(m);
      }
      ME.name = data || n;
      return ME.name;
    },
    async charStats() {
      if (LOCAL) return lsGet("xfb_practice_cstats", {});
      const sb = await sbInit();
      const { data, error } = await sb.from("xfb_char_stats").select("cid,g,w");
      if (error) throw new Error(error.message);
      const o = {};
      for (const r of data || []) o[r.cid] = { g: r.g, w: r.w };
      return o;
    },
    async friends() {
      if (LOCAL) {
        const F = lsGet("xfb_practice_friends", []),
          us = lsGet("xfb_practice_users", {}),
          nm = (id) => Object.keys(us).find((k) => us[k].uid === id);
        return F.filter((f) => f.a === ME.uid || f.b === ME.uid).map((f) => {
          const id = f.a === ME.uid ? f.b : f.a;
          return {
            id,
            username: nm(id) || "?",
            status: f.status,
            incoming: f.b === ME.uid && f.status === "pending",
          };
        });
      }
      const sb = await sbInit();
      const { data, error } = await sb.rpc("xfb_friend_list");
      if (error)
        throw new Error(
          /function|schema/.test(error.message) ? "好友功能還沒在 Supabase 設定好" : error.message,
        );
      return data || [];
    },
    async friendAdd(n) {
      n = (n || "").trim();
      if (!n) throw new Error("輸入玩家名稱");
      if (LOCAL) {
        const us = lsGet("xfb_practice_users", {});
        const t = us[n];
        if (!t) throw new Error("找不到這位玩家");
        if (t.uid === ME.uid) throw new Error("不能加自己");
        const F = lsGet("xfb_practice_friends", []);
        const a = F.find((f) => f.a === ME.uid && f.b === t.uid),
          b = F.find((f) => f.a === t.uid && f.b === ME.uid);
        if (a) return a.status === "accepted" ? "already" : "sent";
        if (b) {
          if (b.status === "accepted") return "already";
          b.status = "accepted";
          lsSet("xfb_practice_friends", F);
          return "accepted";
        }
        F.push({ a: ME.uid, b: t.uid, status: "pending" });
        lsSet("xfb_practice_friends", F);
        return "sent";
      }
      const sb = await sbInit();
      const { data, error } = await sb.rpc("xfb_friend_add", { p_name: n });
      if (error) {
        const m = error.message || "";
        throw new Error(
          /no user/.test(m)
            ? "找不到這位玩家"
            : /self/.test(m)
              ? "不能加自己"
              : /too many/.test(m)
                ? "好友已達上限"
                : /function|schema/.test(m)
                  ? "好友功能還沒在 Supabase 設定好"
                  : m,
        );
      }
      return data;
    },
    async friendRespond(id, ok) {
      if (LOCAL) {
        let F = lsGet("xfb_practice_friends", []);
        const f = F.find((x) => x.a === id && x.b === ME.uid && x.status === "pending");
        if (f) {
          if (ok) f.status = "accepted";
          else F = F.filter((x) => x !== f);
        }
        lsSet("xfb_practice_friends", F);
        return;
      }
      const sb = await sbInit();
      const { error } = await sb.rpc("xfb_friend_respond", { p_id: id, p_ok: !!ok });
      if (error) throw new Error(error.message);
    },
    async friendRemove(id) {
      if (LOCAL) {
        lsSet(
          "xfb_practice_friends",
          lsGet("xfb_practice_friends", []).filter(
            (f) => !((f.a === ME.uid && f.b === id) || (f.a === id && f.b === ME.uid)),
          ),
        );
        return;
      }
      const sb = await sbInit();
      const { error } = await sb.rpc("xfb_friend_remove", { p_id: id });
      if (error) throw new Error(error.message);
    },
    async adminList() {
      if (LOCAL) {
        const us = lsGet("xfb_practice_users", {});
        return Object.entries(us).map(([n, u]) => ({
          id: u.uid,
          username: n,
          coins: u.coins,
          wins: u.wins,
          games: u.games,
          created_at: new Date(parseInt(u.uid.slice(1, 9), 36) || Date.now()).toISOString(),
          last_sign_in_at: null,
          is_admin: LOCAL_ADMIN(n),
        }));
      }
      const sb = await sbInit();
      const { data, error } = await sb.rpc("xfb_admin_list");
      if (error) throw new Error(error.message);
      return data || [];
    },
    async adminStats(list) {
      if (LOCAL) {
        return {
          users: list.length,
          today: list.filter((u) => Date.now() - Date.parse(u.created_at) < 864e5).length,
          games: list.reduce((a, u) => a + u.games, 0),
          coins: list.reduce((a, u) => a + u.coins, 0),
        };
      }
      const sb = await sbInit();
      const { data, error } = await sb.rpc("xfb_admin_stats");
      if (error) throw new Error(error.message);
      return data;
    },
    async adminUpdate(id, v) {
      if (LOCAL) {
        const us = lsGet("xfb_practice_users", {});
        const old = Object.keys(us).find((n) => us[n].uid === id);
        if (!old) throw new Error("找不到玩家");
        if (v.username !== old) {
          if (us[v.username]) throw new Error("這個名稱已被使用");
          us[v.username] = us[old];
          delete us[old];
        }
        Object.assign(us[v.username], {
          coins: v.coins,
          wins: v.wins,
          games: Math.max(v.games, v.wins),
        });
        lsSet("xfb_practice_users", us);
        return;
      }
      const sb = await sbInit();
      const { error } = await sb.rpc("xfb_admin_update", {
        p_id: id,
        p_username: v.username,
        p_coins: v.coins,
        p_wins: v.wins,
        p_games: v.games,
      });
      if (error)
        throw new Error(error.message.includes("duplicate") ? "這個名稱已被使用" : error.message);
    },
    async adminGiveAll(n) {
      if (LOCAL) {
        const us = lsGet("xfb_practice_users", {});
        for (const k in us) us[k].coins = Math.max(0, us[k].coins + n);
        lsSet("xfb_practice_users", us);
        return Object.keys(us).length;
      }
      const sb = await sbInit();
      const { data, error } = await sb.rpc("xfb_admin_give_all", { p_amount: n });
      if (error) throw new Error(error.message);
      return data;
    },
    async adminDelete(id) {
      if (LOCAL) {
        const us = lsGet("xfb_practice_users", {});
        const k = Object.keys(us).find((n) => us[n].uid === id);
        if (k) delete us[k];
        lsSet("xfb_practice_users", us);
        return;
      }
      const sb = await sbInit();
      const { error } = await sb.rpc("xfb_admin_delete", { p_id: id });
      if (error) throw new Error(error.message.includes("self") ? "不能刪除自己" : error.message);
    },
    async board() {
      if (LOCAL) {
        const us = lsGet("xfb_practice_users", {});
        return Object.entries(us)
          .map(([n, u]) => ({ username: n, wins: u.wins, games: u.games, coins: u.coins }))
          .sort((a, b) => b.wins - a.wins || b.coins - a.coins)
          .slice(0, 50);
      }
      const sb = await sbInit();
      const { data, error } = await sb
        .from("xfb_profiles")
        .select("username,wins,games,coins")
        .order("wins", { ascending: false })
        .order("coins", { ascending: false })
        .limit(50);
      if (error) throw new Error(error.message);
      return data;
    },
  };
}
