import { $, FONT, mk } from "../engine/base.js";
import { sfx } from "../audio/voices.js";
import { CHARS } from "../game/characters.js";
import { baseBody, cx } from "../game/state.js";
import { drawTeacher } from "../graphics/characters.js";
import { show } from "./menu.js";
import { toast } from "./fullscreen.js";
import { selOK, unlocked } from "../story/unlocks.js";
import { LOCAL } from "../network/config.js";
import { ME, esc, sbInit } from "../network/account.js";
import { updAcct } from "../network/presence.js";
import {
  COS,
  SHOP_CATS,
  SHOP_DEMO,
  SHOP_ITEMS,
  applyCos,
  cosSaveDemo,
  drawEmote,
  drawUltFx,
  emoteText,
  itemById,
  myCos,
  nameCol,
} from "../game/cosmetics.js";
import { openLogin } from "./bindings.js";
// ---------- 商店畫面 ----------
let SHOP;

function shopOpen() {
  if (!SHOP_DEMO && !ME) {
    toast("登入後才能使用商店");
    openLogin && openLogin();
    return;
  }
  if (!SHOP_DEMO && ME) COS.coins = ME.coins;
  SHOP.ci = Math.max(
    0,
    CHARS.findIndex((c, i) => i === selOK()),
  );
  show("shop");
  shopRender();
  cancelAnimationFrame(SHOP.raf);
  let last = performance.now();
  const loop = (now) => {
    if (!$("#shop").classList.contains("show")) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    SHOP.fxT = Math.max(0, SHOP.fxT - dt);
    SHOP.emoT = Math.max(0, SHOP.emoT - dt);
    shopStage(now / 1000);
    SHOP.raf = requestAnimationFrame(loop);
  };
  SHOP.raf = requestAnimationFrame(loop);
}

function shopStage(t) {
  const cv = $("#shopCv"),
    rc = cv.getBoundingClientRect(),
    dpr = Math.min(3, window.devicePixelRatio || 1),
    BW = Math.max(140, Math.round(rc.width * dpr)),
    BH = Math.max(102, Math.round(rc.height * dpr));
  if (cv.width !== BW || cv.height !== BH) {
    cv.width = BW;
    cv.height = BH;
  }
  const SW = 140,
    SH = 102;
  if (!SHOP.off) SHOP.off = mk(SW, SH);
  const [oc, g] = SHOP.off;
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, SW, SH);
  const grd = g.createLinearGradient(0, 0, 0, SH);
  grd.addColorStop(0, "#2a2f6a");
  grd.addColorStop(1, "#5a3a7a");
  g.fillStyle = grd;
  g.fillRect(0, 0, SW, SH);
  g.fillStyle = "#14121f";
  g.fillRect(0, SH - 12, SW, 12);
  g.fillStyle = "#3b3360";
  g.fillRect(0, SH - 12, SW, 2);
  const c = CHARS[SHOP.ci],
    cos = shopPreviewCos(),
    e = baseBody({
      kind: "teacher",
      char: c,
      name: "",
      x: SW / 2 - 7,
      y: SH - 12 - 34,
      w: 14,
      h: 34,
      pal: c.pal,
      face: 1,
      onGround: true,
    });
  applyCos(e, cos);
  e.ufxT = SHOP.fxT;
  e.emoT = SHOP.emoT;
  e.walkT = t;
  if (e.emoT > 0 && e.emoId === "dance") {
    e.y -= Math.round(Math.abs(Math.sin(t * 9)) * 6);
    e.face = Math.floor(t * 3) % 2 ? 1 : -1;
  }
  drawTeacher(g, e, 0, t);
  if (e.ufxT > 0) drawUltFx(g, e, 0, t);
  if (e.emoT > 0) drawEmote(g, Object.assign({}, e, { name: "x", ttl: cos.title }), 0, t, true);
  const G2 = cv.getContext("2d");
  G2.imageSmoothingEnabled = false;
  G2.drawImage(oc, 0, 0, BW, BH);
  const k = BW / SW,
    F = (n) => Math.round(n * k) + "px " + FONT,
    X = cx(e) * k,
    T = (s0, x, y, col, sz, al) => {
      G2.font = F(sz);
      G2.textAlign = al || "center";
      G2.textBaseline = "bottom";
      G2.lineWidth = Math.max(2, k * 0.9);
      G2.strokeStyle = "#14121f";
      G2.lineJoin = "round";
      G2.strokeText(s0, x, y);
      G2.fillStyle = col;
      G2.fillText(s0, x, y);
    };
  const nm = SHOP_DEMO ? "你的名字" : ME ? ME.name : "玩家",
    ny = (e.y - 3) * k;
  T(nm, X, ny, nameCol({ ncol: cos.ncol }, t), 7);
  let topY = ny - 7.5 * k;
  if (cos.title) {
    T("「" + cos.title + "」", X, topY, "#ffcf73", 6);
    topY -= 6.5 * k;
  }
  if (e.emoT > 0) {
    const et = emoteText(e.emoId, t);
    if (et) {
      G2.font = F(7);
      const w = G2.measureText(et[0]).width + 6 * k,
        h = 10 * k,
        bx = X - w / 2,
        by = topY - h - 3 * k;
      G2.fillStyle = "#14121f";
      G2.fillRect(bx - k, by - k, w + 2 * k, h + 2 * k);
      G2.fillStyle = "#fff";
      G2.fillRect(bx, by, w, h);
      G2.fillRect(X - 1.5 * k, by + h, 3 * k, 2 * k);
      G2.fillStyle = et[1];
      G2.textAlign = "center";
      G2.textBaseline = "middle";
      G2.fillText(et[0], X, by + h / 2 + k * 0.3);
    }
  }
  T(c.name, 4 * k, 13 * k, "#ffd23f", 8, "left");
}

function shopPreviewCos() {
  const c = myCos();
  if (SHOP.try) {
    const [cat, v] = SHOP.try.split(":");
    c[cat === "ncol" ? "ncol" : cat] = v;
  }
  return c;
}

function shopRender() {
  $("#shopCoins").textContent = COS.coins;
  $("#shopTabs").innerHTML = SHOP_CATS.map(
    ([k, n]) =>
      '<button class="chip' + (SHOP.cat === k ? " on" : "") + '" data-c="' + k + '">' + n + "</button>",
  ).join("");
  const eq = COS.eq || {};
  $("#shopList").innerHTML = SHOP_ITEMS.filter((i) => i.cat === SHOP.cat)
    .map((i) => {
      const own = COS.owned.has(i.id),
        v = i.id.split(":").slice(1).join(":"),
        on = own && eq[i.cat] === v;
      const sw =
        i.cat === "ncol"
          ? '<em class="sw' +
            (i.col === "rainbow" ? " rb" : "") +
            '" style="background:' +
            (i.col === "rainbow" ? "" : i.col) +
            '"></em>'
          : i.cat === "title"
            ? '<em class="tt">「' + esc(i.name) + "」</em>"
            : "";
      return (
        '<div class="si' +
        (on ? " on" : "") +
        (own ? " own" : "") +
        '" data-id="' +
        esc(i.id) +
        '">' +
        sw +
        "<b>" +
        esc(i.name) +
        "</b>" +
        (i.desc ? "<span>" + esc(i.desc) + "</span>" : "") +
        '<div class="sb"><button class="chip try" data-a="try">試看</button>' +
        (own
          ? '<button class="chip ' +
            (on ? "" : "on") +
            '" data-a="eq">' +
            (on ? "卸下" : "裝備") +
            "</button>"
          : '<button class="chip buy" data-a="buy">🪙 ' + i.price + "</button>") +
        "</div></div>"
      );
    })
    .join("");
  $("#shopCats").textContent = "";
  $("#shopHint").textContent = LOCAL
    ? "本機練習只提供試看"
    : SHOP_DEMO
      ? "預覽版：送你 800 枚測試金幣"
      : "金幣靠連線對戰贏得（每勝 +5）";
}

function shopTry(id) {
  const it = itemById(id);
  SHOP.try = id;
  if (it.cat === "fx") SHOP.fxT = 1.8;
  if (it.cat === "emote") SHOP.emoT = 2.4;
  clearTimeout(SHOP.tt);
  SHOP.tt = setTimeout(
    () => {
      SHOP.try = null;
    },
    it.cat === "fx" || it.cat === "emote" ? 2400 : 3500,
  );
}

async function shopBuy(id) {
  if (LOCAL) {
    toast("本機練習只提供試看");
    return;
  }
  const it = itemById(id);
  if (!it || COS.owned.has(id)) return;
  if (COS.coins < it.price) {
    toast("金幣不夠（還差 " + (it.price - COS.coins) + "）");
    sfx("ui");
    return;
  }
  if (SHOP_DEMO) {
    COS.coins -= it.price;
    COS.owned.add(id);
    cosSaveDemo();
  } else {
    try {
      const sb = await sbInit();
      const { data, error } = await sb.rpc("xfb_buy", { p_item: id });
      if (error) throw error;
      COS.coins = data;
      ME.coins = data;
      COS.owned.add(id);
      updAcct();
    } catch (e) {
      toast("購買失敗：" + ((e && e.message) || ""));
      return;
    }
  }
  sfx("bell");
  toast("買到了「" + it.name + "」！");
  await shopEquip(id, true);
  shopRender();
}

async function shopEquip(id, force) {
  const it = itemById(id);
  const v = id.split(":").slice(1).join(":"),
    eq = Object.assign({}, COS.eq);
  if (eq[it.cat] === v && !force) delete eq[it.cat];
  else eq[it.cat] = v;
  if (SHOP_DEMO) {
    COS.eq = eq;
    cosSaveDemo();
  } else {
    try {
      const sb = await sbInit();
      const { error } = await sb.rpc("xfb_equip", { p_equip: eq });
      if (error) throw error;
      COS.eq = eq;
    } catch (e) {
      toast("裝備失敗：" + ((e && e.message) || ""));
      return;
    }
  }
  sfx("ui");
  shopRender();
}

const SHOP_ON = true;
export function initScreensShop() {
  SHOP = { cat: "skin", ci: 1, fxT: 0, emoT: 0, raf: 0 };

  $("#shopTabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-c]");
    if (!b) return;
    sfx("ui");
    SHOP.cat = b.dataset.c;
    shopRender();
  });

  $("#shopList").addEventListener("click", (e) => {
    const b = e.target.closest("[data-a]"),
      row = e.target.closest(".si");
    if (!b || !row) return;
    const id = row.dataset.id;
    if (b.dataset.a === "try") {
      sfx("ui");
      shopTry(id);
    } else if (b.dataset.a === "buy") shopBuy(id);
    else shopEquip(id);
  });

  $("#shopPrev").onclick = () => {
    sfx("ui");
    do {
      SHOP.ci = (SHOP.ci - 1 + CHARS.length) % CHARS.length;
    } while (!unlocked(CHARS[SHOP.ci]));
  };

  $("#shopNext").onclick = () => {
    sfx("ui");
    do {
      SHOP.ci = (SHOP.ci + 1) % CHARS.length;
    } while (!unlocked(CHARS[SHOP.ci]));
  };

  $("#shopUlt").onclick = () => {
    sfx("cutIn");
    SHOP.fxT = 1.8;
  };

  $("#shopEmo").onclick = () => {
    sfx("ui");
    SHOP.emoT = 2.4;
  };

  $("#bShop").onclick = () => {
    sfx("ui");
    shopOpen();
  };

  if (!SHOP_ON && !SHOP_DEMO) $("#bShop").style.display = "none";

  $("#bShopBack").onclick = () => {
    sfx("ui");
    show("menu");
  };
}
