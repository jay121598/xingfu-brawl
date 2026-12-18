import { drawWolfMan } from "./chelsea-zhizhi.js";
import { drawTX } from "./tim-xiaoqi.js";
import { session } from "../session.js";
import { FONT, GROUND_Y, pcircle } from "../engine/base.js";
import { FLASH } from "../game/characters.js";
import { PLATS, cx } from "../game/state.js";
import { part } from "../game/combat.js";
import { EN_MAX, drawXJ } from "../game/skills.js";
import { drawMN } from "../story/hero.js";
import { redEyes } from "../story/dialogue.js";
import { drawTitleTag, nameCol } from "../game/cosmetics.js";
export {
  bar,
  drawBG,
  drawDummy,
  drawRoot,
  drawStars,
  drawStatus,
  drawSwimmer,
  drawTeacher,
  drawTerrain,
  enBar,
  hpBar,
  hpCol,
  pline,
  pxPanel,
  txt,
};
// ================= 繪圖 =================
function drawYZ(g, e, ox, t) {
  const fl = e.hurt > 0.08,
    PP = e.pal,
    P = new Proxy({}, { get: (_, k) => (fl ? "#ffffff" : PP[k] || "#ff00ff") }),
    f = e.face;
  const X = Math.round(e.x + e.w / 2 - ox),
    by = Math.round(e.y + e.h);
  const R = (dx, dy, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(f > 0 ? X + dx : X - dx - w, by + dy, w, h);
  };
  const moving = e.onGround && Math.abs(e.vx) > 15,
    air = !e.onGround,
    wf = moving ? Math.floor(e.walkT * 12) % 4 : 0;
  const u = !moving && !air && e.atkT <= 0 && e.cast <= 0 && Math.floor(t * 2.2) % 2 ? 1 : 0;
  let b1 = 0,
    b2 = 0,
    l1 = 0,
    l2 = 0;
  if (moving) {
    b1 = [-2, 0, 2, 0][wf];
    b2 = -b1;
    l1 = wf === 1 ? 1 : 0;
    l2 = wf === 3 ? 1 : 0;
  }
  if (air) {
    b1 = -2;
    b2 = 2;
    l2 = 2;
  }
  // 寬褲（後腳）＋鞋尖
  R(-5 + b1, -13, 6, 11 - l1, P.pantsD);
  R(-6 + b1, -3 - l1, 7, 2, P.pantsD);
  R(-1 + b1, -1 - l1, 3, 1, P.sole);
  R(-4 + b1, -10, 2, 2, P.pat);
  R(-3 + b1, -10, 1, 1, P.pantsD);
  R(-2 + b1, -6 - l1, 2, 2, P.pat);
  // 後手：寬袖＋前臂
  if (!e.swimPose) {
    R(-8, -24 + u, 3, 5, P.shirtD);
    R(-8, -20 + u, 3, 1, P.collar);
    R(-7, -19 + u, 2, 5, P.skinD);
  }
  // 寬鬆襯衫
  R(-6, -25 + u, 12, 13, P.shirt);
  R(-5, -12 + u, 10, 1, P.shirt);
  R(-6, -25 + u, 2, 13, P.shirtD);
  R(-5, -12 + u, 2, 1, P.shirtD);
  R(5, -24 + u, 1, 12, P.shirtD);
  for (const [a, b] of [
    [-2, -22],
    [2, -18],
    [-3, -16],
    [3, -14],
    [0, -13],
    [-1, -19],
  ])
    R(a, b + u, 1, 1, P.shirtL);
  R(1, -21 + u, 1, 8, P.shirtD);
  R(2, -21 + u, 1, 1, P.shirtD);
  // V 領＋大翻領＋項鍊
  R(0, -25 + u, 3, 1, P.skin);
  R(1, -24 + u, 2, 1, P.skin);
  R(1, -23 + u, 1, 1, P.skin);
  R(1, -23 + u, 1, 1, P.neck);
  R(-4, -25 + u, 4, 1, P.collar);
  R(-4, -24 + u, 2, 1, P.collar);
  R(3, -25 + u, 3, 1, P.collar);
  R(3, -24 + u, 2, 1, P.collar);
  R(5, -24 + u, 1, 1, P.shirtD);
  // 前腳
  R(0 + b2, -13, 6, 11 - l2, P.pants);
  R(0 + b2, -3 - l2, 7, 2, P.pants);
  R(4 + b2, -1 - l2, 3, 1, P.shoe);
  R(6 + b2, -1 - l2, 1, 1, P.sole);
  R(1 + b2, -11, 2, 2, P.pat);
  R(2 + b2, -11, 1, 1, P.pants);
  R(3 + b2, -7, 2, 2, P.pat);
  R(4 + b2, -7, 1, 1, P.pants);
  R(1 + b2, -4 - l2, 2, 1, P.pat);
  // 頭
  R(-2, -26 + u, 4, 1, P.skinD);
  R(-4, -34 + u, 9, 8, P.skin);
  R(-3, -26 + u, 7, 1, P.skin);
  R(-3, -26 + u, 7, 1, P.skinD);
  R(4, -29 + u, 1, 1, P.skinD);
  // 頭髮：往後梳、低髮髻、灰髮絲
  R(-5, -36 + u, 10, 2, P.hair);
  R(-4, -37 + u, 8, 1, P.hair);
  R(-2, -38 + u, 5, 1, P.hair);
  R(-5, -34 + u, 3, 6, P.hair);
  R(-4, -28 + u, 1, 1, P.hair);
  R(1, -34 + u, 4, 1, P.hair);
  R(4, -33 + u, 1, 1, P.hair);
  R(-1, -34 + u, 2, 1, P.hair);
  R(-8, -33 + u, 3, 4, P.hair);
  R(-7, -34 + u, 2, 1, P.hair);
  R(-7, -29 + u, 2, 1, P.hair);
  R(-8, -32 + u, 1, 1, P.hairH);
  R(-3, -36 + u, 1, 1, P.hairH);
  R(0, -36 + u, 1, 1, P.hairH);
  R(2, -35 + u, 1, 1, P.hairH);
  R(-2, -31 + u, 2, 3, P.skinD);
  // 五官
  R(0, -33 + u, 2, 1, P.brow);
  R(3, -33 + u, 1, 1, P.brow);
  if (e.stun > 0) {
    R(0, -30 + u, 1, 1, P.eye);
    R(1, -29 + u, 1, 1, P.eye);
    R(3, -29 + u, 1, 1, P.eye);
    R(4, -30 + u, 1, 1, P.eye);
  } else {
    R(1, -31 + u, 1, 2, P.eye);
    R(4, -31 + u, 1, 2, P.eye);
    R(2, -31 + u, 1, 1, P.eye);
    R(5, -31 + u, 1, 1, P.eye);
  }
  if (e.cast > 0 && e.castType === 1) R(2, -28 + u, 3, 2, P.mouth);
  else {
    R(2, -27 + u, 2, 1, P.mouth);
    R(4, -28 + u, 1, 1, P.mouth);
  }
  // 頭戴麥克風
  R(-3, -28 + u, 1, 2, P.mic);
  R(-2, -26 + u, 1, 1, P.mic);
  R(-1, -25 + u, 1, 1, P.mic);
  R(3, -23 + u, 1, 1, P.mic);
  R(3, -22 + u, 2, 2, P.mic);
  // 前手
  if (e.swimPose) {
  } else if (e.atkT > 0 || e.cast > 0) drawBookArm(g, R, e, u, P, { short: 1, watch: 1 });
  else {
    R(4, -24 + u, 3, 5, P.shirt);
    R(4, -20 + u, 3, 1, P.collar);
    R(3, -19 + u, 2, 4, P.skin);
    R(0, -15 + u, 5, 2, P.skin);
    R(-1, -15 + u, 1, 2, P.skinD);
    R(0, -15 + u, 1, 1, P.skinD);
    R(3, -16 + u, 2, 1, P.watch);
  }
  if (!e.name) return;
  g.font = "8px " + FONT;
  g.textAlign = "center";
  g.textBaseline = "bottom";
  const ny = by - 44 + u;
  g.fillStyle = "#000";
  g.fillText(e.name, X + 1, ny + 1);
  g.fillStyle = nameCol(e, t);
  g.fillText(e.name, X, ny);
  if (e.ttl) drawTitleTag(g, e.ttl, X, ny - 9);
}

function gavelH(R, hx, hy) {
  R(hx, hy, 9, 1, "#8a5a2b");
  R(hx + 9, hy - 4, 4, 9, "#5a3418");
  R(hx + 9, hy - 4, 4, 1, "#7a4a24");
  R(hx + 10, hy - 4, 1, 9, "#d9b44a");
}

function gavelV(R, hx, hy) {
  R(hx, hy - 9, 1, 9, "#8a5a2b");
  R(hx - 4, hy - 13, 9, 4, "#5a3418");
  R(hx - 4, hy - 13, 9, 1, "#7a4a24");
  R(hx - 1, hy - 13, 1, 4, "#d9b44a");
}

function scrollH(R, hx, hy) {
  R(hx, hy - 1, 10, 3, "#f2e6c4");
  R(hx, hy + 1, 10, 1, "#d8c79c");
  R(hx + 2, hy, 6, 1, "#8a6a4a");
  R(hx - 1, hy - 2, 2, 5, "#a0281e");
  R(hx + 9, hy - 2, 2, 5, "#a0281e");
}

function scrollV(R, hx, hy) {
  R(hx - 1, hy - 10, 3, 10, "#f2e6c4");
  R(hx + 1, hy - 10, 1, 10, "#d8c79c");
  R(hx, hy - 8, 1, 6, "#8a6a4a");
  R(hx - 2, hy - 11, 5, 2, "#a0281e");
  R(hx - 2, hy - 1, 5, 2, "#a0281e");
}

function drawSS(g, e, ox, t) {
  const fl = e.hurt > 0.08,
    PP = e.pal,
    P = new Proxy({}, { get: (_, k) => (fl ? "#ffffff" : PP[k] || "#ff00ff") }),
    f = e.face;
  const X = Math.round(e.x + e.w / 2 - ox),
    by = Math.round(e.y + e.h);
  const R = (dx, dy, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(f > 0 ? X + dx : X - dx - w, by + dy, w, h);
  };
  const moving = e.onGround && Math.abs(e.vx) > 15,
    air = !e.onGround,
    wf = moving ? Math.floor(e.walkT * 12) % 4 : 0;
  const act = e.atkT > 0 || e.cast > 0;
  const u =
    moving && !act ? (wf % 2 === 0 ? 1 : 0) : !moving && !air && !act && Math.floor(t * 2.2) % 2 ? 1 : 0;
  let b1 = 0,
    b2 = 0,
    l1 = 0,
    l2 = 0;
  if (moving) {
    b1 = [-2, 0, 2, 0][wf];
    b2 = -b1;
    l1 = wf === 1 ? 1 : 0;
    l2 = wf === 3 ? 1 : 0;
  }
  if (air) {
    b1 = -2;
    b2 = 2;
    l2 = 3;
  }
  const PD = new Proxy(
    {},
    { get: (_, k) => (k === "card" ? "#121216" : k === "skin" ? P.skinD : P[k]) },
  );
  // 後側長髮（在身體後面）
  R(-7, -35 + u, 4, 13, P.hair);
  R(-7, -23 + u, 3, 1, P.hairH);
  R(-6, -22 + u, 2, 1, P.hair);
  // 後腳（只露出鞋）
  R(-5 + b1, -2 - l1, 5, 2, P.shoeD);
  R(-5 + b1, -1 - l1, 5, 1, P.sole);
  // 遠側手
  const arm = (dx, dy, len, PX) => {
    R(dx, dy, 3, 3, PX.card);
    R(dx + 3, dy, len - 3, 3, PX.skin);
  };
  if (e.swimPose) {
  } else if (e.atkT > 0) {
    const p = 1 - e.atkT / e.atkDur;
    if (e.combo === 1) {
      if (p < 0.35) {
        R(1, -31 + u, 3, 8, PD.skin);
        R(1, -24 + u, 3, 3, PD.card);
        scrollV(R, 2, -30 + u);
      } else {
        arm(2, -22 + u, 7, PD);
        scrollH(R, 10, -22 + u);
      }
    } else if (e.combo === 2) {
      if (p < 0.35) {
        R(-3, -24 + u, 4, 3, PD.skin);
        scrollV(R, -4, -23 + u);
      } else {
        arm(2, -20 + u, 7, PD);
        scrollH(R, 10, -20 + u);
      }
    } else {
      if (p < 0.44) {
        R(0, -33 + u, 3, 9, PD.skin);
        R(0, -24 + u, 3, 3, PD.card);
        scrollV(R, 1, -33 + u);
      } else {
        arm(2, -21 + u, 7, PD);
        R(9, -19 + u, 2, 3, PD.skin);
        scrollV(R, 11, -9);
        if (p < 0.65) {
          g.globalAlpha = 0.6;
          R(2, -1, 24, 1, "#fff");
          R(6, -3, 16, 1, "#fff");
          g.globalAlpha = 1;
        }
      }
    }
  } else if (e.cast > 0 && e.castType === 6) {
    R(1, -34 + u, 3, 10, PD.skin);
    R(1, -24 + u, 3, 2, PD.card);
  } else if (e.cast > 0) {
    arm(2, -23 + u, 7, PD);
    R(9, -23 + u, 3, 2, PD.skin);
  } else if (moving) {
    const fw = [-2, 0, 2, 0][wf],
      fh = fw >> 1;
    R(2, -24 + u, 3, 3, PD.card);
    R(2 + fh, -21 + u, 3, 3, PD.skin);
    R(2 + fw, -18 + u, 3, 3, PD.skin);
    R(2 + fw, -15 + u, 3, 2, PD.skin);
  } else {
    R(2, -24 + u, 3, 3, PD.card);
    R(3, -21 + u, 2, 4, PD.skin);
    R(2, -17 + u, 3, 2, PD.skinD);
  }
  // 格紋洋裝（A 字裙）
  {
    const sw = moving ? [-1, 0, 1, 0][wf] : air ? -1 : 0;
    R(-6, -16 + u, 13, 5, P.dress);
    R(-7, -11 + u, 15, 4, P.dress);
    R(-8 + sw, -7, 16, 4, P.dress);
    R(-8 + sw, -3, 16, 1, P.dressD);
    R(-6, -14 + u, 13, 1, P.plaid);
    R(-7, -10 + u, 15, 1, P.plaid);
    R(-8 + sw, -6, 16, 1, P.plaid);
    R(-3, -16 + u, 1, 9, P.dressL);
    R(2, -16 + u, 1, 9, P.dressL);
    R(-3 + sw, -7, 1, 4, P.dressL);
    R(2 + sw, -7, 1, 4, P.dressL);
    R(-6, -16 + u, 1, 7, P.dressD);
    R(-8 + sw, -7, 1, 4, P.dressD);
  }
  // 上身：洋裝＋黑色短袖開襟外套
  R(-5, -25 + u, 11, 10, P.dress);
  R(-1, -24 + u, 3, 9, P.plaid);
  R(0, -25 + u, 1, 10, P.dressL);
  R(-5, -25 + u, 4, 10, P.card);
  R(3, -25 + u, 3, 10, P.card);
  R(-5, -25 + u, 1, 10, P.cardL);
  R(-5, -16 + u, 11, 1, P.card);
  R(3, -23 + u, 1, 1, P.btn);
  R(3, -20 + u, 1, 1, P.btn);
  R(3, -17 + u, 1, 1, P.btn);
  R(-1, -25 + u, 3, 1, P.skinD);
  // 前腳
  R(0 + b2, -2 - l2, 5, 2, P.shoe);
  R(0 + b2, -1 - l2, 5, 1, P.sole);
  R(1 + b2, -2 - l2, 2, 1, P.shoeD);
  const ln = moving && !act ? 1 : 0,
    RH = (dx, dy, w, h, c) => R(dx + ln, dy, w, h, c);
  // 頭：臉、瀏海、側髮
  RH(-4, -34 + u, 9, 8, P.skin);
  RH(-3, -26 + u, 7, 1, P.skinD);
  RH(5, -31 + u, 1, 3, P.skin);
  RH(-5, -37 + u, 10, 3, P.hair);
  RH(-4, -38 + u, 7, 1, P.hair);
  RH(-5, -34 + u, 2, 10, P.hair);
  RH(-3, -34 + u, 6, 1, P.hair);
  RH(1, -35 + u, 4, 1, P.hair);
  RH(3, -34 + u, 3, 1, P.hair);
  RH(-2, -37 + u, 1, 1, P.hairH);
  RH(2, -36 + u, 1, 1, P.hairH);
  RH(-3, -33 + u, 1, 4, P.hair);
  // 眼鏡
  RH(-1, -31 + u, 7, 1, P.glass);
  RH(-1, -30 + u, 1, 2, P.glass);
  RH(2, -30 + u, 1, 2, P.glass);
  RH(5, -30 + u, 1, 2, P.glass);
  RH(-1, -29 + u, 3, 0, P.glass);
  RH(-3, -31 + u, 2, 1, P.glass);
  if (e.stun > 0) {
    RH(0, -30 + u, 1, 1, P.eye);
    RH(4, -29 + u, 1, 1, P.eye);
  } else {
    RH(0, -30 + u, 1, 1, P.eye);
    RH(3, -30 + u, 1, 1, P.eye);
  }
  RH(4, -27 + u, 1, 1, P.skinD);
  if (e.hurt > 0 || e.stun > 0) RH(2, -27 + u, 2, 1, P.mouth);
  else {
    RH(2, -27 + u, 3, 1, P.mouth);
    RH(1, -28 + u, 1, 1, P.mouth);
    RH(5, -28 + u, 1, 1, P.mouth);
  }
  // 近側手（白色手錶）
  if (e.swimPose) {
  } else if (act && e.castType === 6 && e.cast > 0) {
    R(-7, -24 + u, 3, 3, P.card);
    R(-7, -33 + u, 3, 9, P.skin);
    R(-7, -29 + u, 3, 1, P.watch);
  } else if (act) {
    R(-7, -24 + u, 3, 3, P.card);
    R(-7, -21 + u, 3, 5, P.skin);
    R(-7, -18 + u, 3, 1, P.watch);
  } else if (moving) {
    const sw = [2, 0, -2, 0][wf],
      sh = sw >> 1;
    R(-7, -24 + u, 3, 3, P.card);
    R(-7 + sh, -21 + u, 3, 3, P.skin);
    R(-7 + sw, -18 + u, 3, 3, P.skin);
    R(-7 + sw, -17 + u, 3, 1, P.watch);
    R(-7 + sw, -15 + u, 3, 2, P.skin);
  } else {
    R(-7, -24 + u, 3, 3, P.card);
    R(-7, -21 + u, 2, 4, P.skin);
    R(-7, -19 + u, 2, 1, P.watch);
    R(-6, -17 + u, 2, 2, P.skin);
  }
  if (!e.name) return;
  g.font = "8px " + FONT;
  g.textAlign = "center";
  g.textBaseline = "bottom";
  const ny = by - 44 + u;
  g.fillStyle = "#000";
  g.fillText(e.name, X + 1, ny + 1);
  g.fillStyle = nameCol(e, t);
  g.fillText(e.name, X, ny);
  if (e.ttl) drawTitleTag(g, e.ttl, X, ny - 9);
}

function drawStatus(g, e, ox, t) {
  const X = Math.round(cx(e) - ox),
    Y = Math.round(e.y + e.h / 2);
  if (e.shieldHp > 0) {
    const a = 0.35 + 0.15 * Math.sin(t * 8);
    g.globalAlpha = a;
    g.strokeStyle = "#9fe8ff";
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(X, Y, 13, 22, 0, 0, Math.PI * 2);
    g.stroke();
    g.globalAlpha = a * 0.35;
    g.fillStyle = "#9fe8ff";
    g.fill();
    g.globalAlpha = 1;
  }
  if (e.shaveT > 0) {
    g.fillStyle = "#ffffff";
    for (let i = 0; i < 10; i++) {
      const an = t * 2 + i * 0.63,
        r = 14 + Math.sin(t * 5 + i) * 2;
      g.globalAlpha = 0.75;
      g.fillRect(Math.round(X + Math.cos(an) * r) - 1, Math.round(Y + Math.sin(an) * 20) - 1, 3, 3);
    }
    g.globalAlpha = 1;
  }
  if (e.slowT > 0) {
    g.globalAlpha = 0.6;
    g.fillStyle = "#9fd8ff";
    g.fillRect(X - 7, Math.round(e.y + e.h) - 2, 14, 2);
    g.globalAlpha = 1;
  }
  if (e.regenT > 0 && Math.floor(t * 6) % 3 === 0) {
    g.fillStyle = "#7dff9a";
    const px = X - 8 + ((Math.floor(t * 6) * 7) % 17),
      py = Math.round(e.y) + 4 - ((t * 30) % 14);
    g.fillRect(px, py, 3, 1);
    g.fillRect(px + 1, py - 1, 1, 3);
  }
  if (e.fieldReady) {
    g.fillStyle = "#8ff0c8";
    g.fillRect(X - 1, Math.round(e.y) - 18, 3, 3);
    g.fillStyle = "#14121f";
    g.fillRect(X, Math.round(e.y) - 17, 1, 1);
  }
}

function drawCG(g, e, ox, t) {
  const fl = e.hurt > 0.08,
    PP = e.pal,
    P = new Proxy({}, { get: (_, k) => (fl ? "#ffffff" : PP[k] || "#ff00ff") }),
    f = e.face;
  const X = Math.round(e.x + e.w / 2 - ox),
    by = Math.round(e.y + e.h);
  const R = (dx, dy, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(f > 0 ? X + dx : X - dx - w, by + dy, w, h);
  };
  const moving = e.onGround && Math.abs(e.vx) > 15,
    air = !e.onGround,
    wf = moving ? Math.floor(e.walkT * 12) % 4 : 0;
  const act = e.atkT > 0 || e.cast > 0 || e.channel;
  const u =
    moving && !act ? (wf % 2 === 0 ? 1 : 0) : !moving && !air && !act && Math.floor(t * 2.2) % 2 ? 1 : 0;
  let b1 = 0,
    b2 = 0,
    l1 = 0,
    l2 = 0;
  if (moving) {
    b1 = [-2, 0, 2, 0][wf];
    b2 = -b1;
    l1 = wf === 1 ? 1 : 0;
    l2 = wf === 3 ? 1 : 0;
  }
  if (air) {
    b1 = -2;
    b2 = 2;
    l2 = 3;
  }
  const arm = (dx, dy, len) => {
    R(dx, dy, 3, 3, P.shirt);
    R(dx + 3, dy, len - 3, 3, P.skin);
  };
  // 後腳（牛仔褲）
  R(-4 + b1, -12, 4, 10 - l1, P.pantsD);
  R(-3 + b1, -10, 2, 3, P.pants);
  R(-4 + b1, -2 - l1, 5, 2, P.shoe);
  R(-4 + b1, -1 - l1, 5, 1, P.sole);
  const PD = new Proxy(
    {},
    { get: (_, k) => (k === "shirt" ? P.shirtD : k === "skin" ? P.skinD : P[k]) },
  );
  // 遠側手（深色）
  if (e.swimPose) {
  } else if (e.atkT > 0) {
    const p = 1 - e.atkT / e.atkDur;
    if (e.combo === 1) {
      if (p < 0.35) {
        R(1, -31 + u, 3, 8, PD.skin);
        R(1, -24 + u, 3, 3, PD.shirt);
        gavelV(R, 2, -31 + u);
      } else {
        arm(2, -22 + u, 7);
        R(9, -22 + u, 2, 3, PD.skin);
        gavelH(R, 11, -21 + u);
      }
    } else if (e.combo === 2) {
      if (p < 0.35) {
        R(-3, -24 + u, 4, 3, PD.skin);
        gavelV(R, -4, -24 + u);
      } else {
        arm(2, -20 + u, 7);
        R(9, -20 + u, 2, 3, PD.skin);
        gavelH(R, 11, -19 + u);
      }
    } else {
      if (p < 0.44) {
        R(0, -33 + u, 3, 9, PD.skin);
        R(0, -24 + u, 3, 3, PD.shirt);
        gavelV(R, 1, -33 + u);
      } else {
        arm(2, -21 + u, 7);
        R(9, -19 + u, 2, 3, PD.skin);
        R(10, -17, 1, 8, "#8a5a2b");
        R(6, -9, 9, 4, "#5a3418");
        R(6, -9, 9, 1, "#7a4a24");
        R(9, -9, 1, 4, "#d9b44a");
        if (p < 0.65) {
          g.globalAlpha = 0.6;
          R(2, -1, 24, 1, "#fff");
          R(6, -3, 16, 1, "#fff");
          g.globalAlpha = 1;
        }
      }
    }
  } else if (e.channel) {
    R(2, -24 + u, 3, 3, PD.shirt);
    R(4, -25 + u, 2, 4, PD.skin);
    R(5, -28 + u, 2, 3, PD.skin);
    R(6, -27 + u, 1, 1, PD.skinD);
  } else if (e.cast > 0 && e.castType === 4) {
    R(1, -31 + u, 3, 8, PD.skin);
    R(1, -24 + u, 3, 3, PD.shirt);
    gavelV(R, 2, -31 + u);
  } else if (e.cast > 0 && e.castType === 5) {
    arm(2, -21 + u, 7);
    R(9, -21 + u, 2, 3, PD.skin);
    gavelH(R, 11, -17 + u);
  } else if (e.cast > 0) {
    arm(2, -23 + u, 7);
    R(9, -23 + u, 3, 2, PD.skin);
    R(12, -23 + u, 2, 1, PD.skin);
  } else if (moving) {
    const fw = [-2, 0, 2, 0][wf],
      fh = fw >> 1;
    R(2, -24 + u, 3, 3, PD.shirt);
    R(2 + fh, -21 + u, 3, 3, PD.skin);
    R(2 + fw, -18 + u, 3, 3, PD.skin);
    R(2 + fw, -17 + u, 3, 1, PD.watch);
    R(2 + fw, -15 + u, 3, 2, PD.skin);
  } else {
    R(2, -24 + u, 3, 3, PD.shirt);
    R(3, -21 + u, 2, 4, PD.skin);
    R(3, -19 + u, 2, 1, PD.watch);
    R(2, -17 + u, 3, 2, PD.skinD);
    R(1, -15 + u, 4, 1, PD.pantsD);
  }
  // 深灰 T 恤
  R(-5, -25 + u, 11, 12, P.shirt);
  R(-5, -25 + u, 2, 12, P.shirtD);
  R(5, -24 + u, 1, 11, P.shirtD);
  R(-5, -13 + u, 11, 1, P.shirtD);
  R(-1, -25 + u, 4, 1, P.shirtL);
  R(0, -26 + u, 2, 1, P.skinD);
  R(2, -21 + u, 2, 1, P.logo);
  R(4, -21 + u, 1, 1, "#9a9a9a");
  for (const [a, b] of [
    [-2, -20],
    [1, -16],
    [-3, -15],
  ])
    R(a, b + u, 1, 1, P.shirtL);
  // 前腳
  R(0 + b2, -12, 4, 10 - l2, P.pants);
  R(1 + b2, -11, 2, 4, P.pantsL);
  R(0 + b2, -2 - l2, 6, 2, P.shoe);
  R(0 + b2, -1 - l2, 6, 1, P.sole);
  const ln = moving && !act ? 1 : 0,
    RH = (dx, dy, w, h, c) => R(dx + ln, dy, w, h, c);
  // 頭
  RH(-4, -34 + u, 9, 8, P.skin);
  RH(-3, -26 + u, 7, 1, P.skin);
  RH(-3, -26 + u, 7, 1, P.skinD);
  RH(5, -30 + u, 1, 2, P.skin);
  RH(4, -28 + u, 1, 1, P.skinD);
  RH(-5, -36 + u, 10, 2, P.hair);
  RH(-4, -37 + u, 7, 1, P.hair);
  RH(-5, -34 + u, 3, 5, P.hair);
  RH(-2, -38 + u, 2, 1, P.hair);
  RH(2, -38 + u, 1, 1, P.hair);
  RH(1, -34 + u, 3, 1, P.hair);
  RH(4, -35 + u, 2, 2, P.hair);
  RH(5, -34 + u, 1, 1, P.hair);
  RH(-1, -35 + u, 1, 1, P.hairH);
  RH(3, -36 + u, 1, 1, P.hairH);
  RH(-3, -31 + u, 2, 3, P.skinD);
  RH(0, -32 + u, 2, 1, P.hair);
  RH(3, -32 + u, 2, 1, P.hair);
  if (e.stun > 0) {
    RH(0, -30 + u, 1, 1, P.eye);
    RH(1, -29 + u, 1, 1, P.eye);
    RH(3, -29 + u, 1, 1, P.eye);
    RH(4, -30 + u, 1, 1, P.eye);
  } else {
    RH(0, -30 + u, 2, 1, P.eye);
    RH(3, -30 + u, 2, 1, P.eye);
  }
  if (e.channel) {
    RH(1, -28 + u, 4, 3, P.mouth);
    RH(1, -28 + u, 4, 1, P.teeth);
  } else if (e.hurt > 0 || e.stun > 0) RH(2, -27 + u, 2, 1, P.mouth);
  else {
    RH(1, -28 + u, 1, 1, P.mouth);
    RH(2, -28 + u, 3, 1, P.teeth);
    RH(2, -27 + u, 3, 1, P.mouth);
    RH(5, -28 + u, 1, 1, P.mouth);
    RH(0, -28 + u, 1, 1, P.skinD);
  }
  // 近側手（亮色、最上層）
  if (e.swimPose) {
  } else if (act) {
    R(-7, -24 + u, 3, 3, P.shirt);
    R(-7, -21 + u, 3, 5, P.skin);
    R(-7, -16 + u, 3, 2, P.skin);
  } else if (moving) {
    const sw = [2, 0, -2, 0][wf],
      sh = sw >> 1;
    R(-7, -24 + u, 3, 3, P.shirt);
    R(-7 + sh, -21 + u, 3, 3, P.skin);
    R(-7 + sw, -18 + u, 3, 3, P.skin);
    R(-7 + sw, -15 + u, 3, 2, P.skin);
  } else {
    R(-7, -24 + u, 3, 3, P.shirt);
    R(-7, -21 + u, 2, 4, P.skin);
    R(-6, -17 + u, 2, 2, P.skin);
  }
  if (!e.name) return;
  g.font = "8px " + FONT;
  g.textAlign = "center";
  g.textBaseline = "bottom";
  const ny = by - 44 + u;
  g.fillStyle = "#000";
  g.fillText(e.name, X + 1, ny + 1);
  g.fillStyle = nameCol(e, t);
  g.fillText(e.name, X, ny);
  if (e.ttl) drawTitleTag(g, e.ttl, X, ny - 9);
}

function racket(R, hx, hy, up) {
  if (up) {
    R(hx, hy - 6, 1, 6, "#222");
    R(hx - 3, hy - 15, 7, 9, "#d22b2b");
    R(hx - 2, hy - 14, 5, 7, "#e8e8e8");
    for (let i = 0; i < 3; i++) {
      R(hx - 2, hy - 13 + i * 2, 5, 1, "#b0b0b0");
    }
    R(hx, hy - 14, 1, 7, "#b0b0b0");
  } else {
    R(hx, hy, 6, 1, "#222");
    R(hx + 6, hy - 4, 9, 7, "#d22b2b");
    R(hx + 7, hy - 3, 7, 5, "#e8e8e8");
    for (let i = 0; i < 3; i++) R(hx + 8 + i * 2, hy - 3, 1, 5, "#b0b0b0");
    R(hx + 7, hy - 1, 7, 1, "#b0b0b0");
  }
}

function paddle(R, hx, hy, sw) {
  if (sw) {
    R(hx, hy - 3, 2, 3, "#c08040");
    R(hx - 1, hy - 9, 5, 6, "#d22b2b");
    R(hx - 1, hy - 9, 5, 1, "#f05050");
  } else {
    R(hx, hy, 3, 2, "#c08040");
    R(hx + 3, hy - 2, 5, 6, "#d22b2b");
    R(hx + 3, hy - 2, 1, 6, "#811");
  }
}

function drawGS(g, e, ox, t) {
  const fl = e.hurt > 0.08,
    PP = e.pal,
    P = new Proxy({}, { get: (_, k) => (fl ? "#ffffff" : PP[k] || "#ff00ff") }),
    f = e.face;
  const PD = new Proxy(
    {},
    { get: (_, k) => (k === "shirt" ? P.shirtD : k === "skin" ? P.skinD : P[k]) },
  );
  const X = Math.round(e.x + e.w / 2 - ox),
    by = Math.round(e.y + e.h);
  const R = (dx, dy, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(f > 0 ? X + dx : X - dx - w, by + dy, w, h);
  };
  const moving = e.onGround && Math.abs(e.vx) > 15,
    air = !e.onGround,
    wf = moving ? Math.floor(e.walkT * 12) % 4 : 0;
  const act = e.atkT > 0 || e.cast > 0 || e.pp || e.swimD;
  const u =
    moving && !act ? (wf % 2 === 0 ? 1 : 0) : !moving && !air && !act && Math.floor(t * 2.2) % 2 ? 1 : 0;
  let b1 = 0,
    b2 = 0,
    l1 = 0,
    l2 = 0;
  if (moving) {
    b1 = [-2, 0, 2, 0][wf];
    b2 = -b1;
    l1 = wf === 1 ? 1 : 0;
    l2 = wf === 3 ? 1 : 0;
  }
  if (air) {
    b1 = -2;
    b2 = 2;
    l2 = 3;
  }
  // 後腳：球褲＋小腿＋襪＋跑鞋
  R(-5 + b1, -13, 5, 6, P.shortsD);
  R(-5 + b1, -8, 5, 1, P.stripe);
  R(-4 + b1, -7, 3, 4 - l1, P.skinD);
  R(-4 + b1, -3 - l1, 3, 1, P.sock);
  R(-5 + b1, -2 - l1, 5, 2, P.shoeD);
  R(-5 + b1, -1 - l1, 5, 1, P.sole);
  // 遠側手（深色，在身體後面）
  if (e.swimPose) {
  } else if (e.atkT > 0) {
    const p = 1 - e.atkT / e.atkDur;
    if (e.combo === 1) {
      if (p < 0.3) {
        R(2, -22 + u, 4, 3, PD.shirt);
        R(5, -22 + u, 3, 3, PD.skin);
      } else {
        R(2, -22 + u, 3, 3, PD.shirt);
        R(5, -22 + u, 6, 3, PD.skin);
        R(11, -23 + u, 4, 4, P.skin);
        R(11, -23 + u, 1, 4, P.skinD);
        if (p < 0.7) {
          g.globalAlpha = 0.5;
          R(16, -24 + u, 6, 1, "#fff");
          R(17, -20 + u, 5, 1, "#fff");
          g.globalAlpha = 1;
        }
      }
    } else if (e.combo === 2) {
      if (p < 0.3) {
        R(2, -20 + u, 4, 3, PD.shirt);
        R(5, -20 + u, 3, 3, PD.skin);
      } else {
        R(2, -21 + u, 3, 3, PD.shirt);
        R(5, -20 + u, 5, 3, PD.skin);
        R(10, -21 + u, 4, 4, P.skin);
        R(10, -21 + u, 1, 4, P.skinD);
        if (p < 0.7) {
          g.globalAlpha = 0.5;
          R(15, -22 + u, 6, 1, "#fff");
          g.globalAlpha = 1;
        }
      }
    } else {
      if (p < 0.38) {
        R(2, -22 + u, 3, 3, PD.shirt);
        R(3, -18 + u, 3, 4, PD.skin);
        R(3, -15 + u, 4, 4, P.skin);
      } else {
        R(2, -24 + u, 3, 3, PD.shirt);
        R(4, -31 + u, 3, 8, PD.skin);
        R(4, -35 + u, 4, 4, P.skin);
        R(4, -35 + u, 1, 4, P.skinD);
        if (p < 0.7) {
          g.globalAlpha = 0.55;
          R(9, -38 + u, 1, 8, "#fff");
          R(2, -40 + u, 1, 6, "#fff");
          g.globalAlpha = 1;
        }
      }
    }
  } else if (e.cast > 0 && e.castType === 1) {
    if (e.cast > 0.29) {
      R(2, -33 + u, 3, 9, PD.skin);
      R(2, -24 + u, 3, 3, PD.shirt);
      racket(R, 3, -33 + u, 1);
    } else {
      R(2, -23 + u, 3, 3, PD.shirt);
      R(5, -23 + u, 5, 3, PD.skin);
      racket(R, 10, -22 + u, 0);
      g.globalAlpha = 0.5;
      R(8, -36 + u, 12, 1, "#fff");
      R(16, -32 + u, 6, 1, "#fff");
      g.globalAlpha = 1;
    }
  } else if (e.pp || (e.cast > 0 && e.castType === 6)) {
    R(2, -22 + u, 3, 3, PD.shirt);
    R(5, -22 + u, 4, 3, PD.skin);
    paddle(R, 9, -21 + u, e.ppSwing > 0 || e.castType === 6);
  } else if (e.cast > 0 && e.castType === 3) {
    R(2, -31 + u, 3, 8, PD.skin);
    R(2, -24 + u, 3, 3, PD.shirt);
    R(2, -33 + u, 3, 2, PD.skin);
  } else if (e.cast > 0 && e.castType === 4) {
    R(2, -32 + u, 3, 9, PD.skin);
    R(2, -24 + u, 3, 3, PD.shirt);
    R(2, -34 + u, 3, 2, PD.skin);
  } else if (e.swimD) {
    R(2, -23 + u, 3, 3, PD.shirt);
    R(5, -24 + u, 7, 3, PD.skin);
  } else if (moving) {
    const fw = [-2, 0, 2, 0][wf],
      fh = fw >> 1;
    R(2, -24 + u, 3, 3, PD.shirt);
    R(2 + fh, -21 + u, 3, 3, PD.skin);
    R(2 + fw, -18 + u, 3, 2, P.watch);
    R(2 + fw, -16 + u, 3, 2, PD.skin);
    R(4 + fw, -19 + u, 2, 4, P.phone);
  } else {
    R(2, -24 + u, 3, 3, PD.shirt);
    R(4, -21 + u, 2, 4, PD.skin);
    R(4, -18 + u, 2, 1, P.watch);
    R(5, -17 + u, 2, 2, PD.skin);
    R(6, -21 + u, 2, 5, P.phone);
  }
  // 黑色運動衫：黃色滾邊與側邊
  R(-5, -25 + u, 11, 12, P.shirt);
  R(-5, -13 + u, 11, 1, P.shirtD);
  R(-5, -22 + u, 1, 9, P.yel);
  R(5, -22 + u, 1, 9, P.yel);
  R(-4, -21 + u, 1, 6, P.yel);
  R(4, -21 + u, 1, 6, P.yel);
  R(-3, -25 + u, 1, 1, P.yel);
  R(-4, -24 + u, 1, 1, P.yel);
  R(4, -25 + u, 1, 1, P.yel);
  R(5, -24 + u, 1, 1, P.yel);
  R(0, -25 + u, 3, 1, P.skin);
  R(1, -24 + u, 1, 1, P.skin);
  R(0, -24 + u, 1, 1, P.shirtD);
  R(2, -24 + u, 1, 1, P.shirtD);
  // 前腳
  R(0 + b2, -13, 5, 6, P.shorts);
  R(0 + b2, -9, 5, 1, P.stripe);
  R(0 + b2, -8, 5, 1, P.shortsD);
  R(3 + b2, -12, 1, 1, "#dddddd");
  R(1 + b2, -7, 3, 4 - l2, P.skin);
  R(2 + b2, -6, 1, 1, P.skinD);
  R(1 + b2, -4 - l2, 1, 1, P.skinD);
  R(1 + b2, -3 - l2, 3, 1, P.sock);
  R(0 + b2, -2 - l2, 6, 2, P.shoe);
  R(2 + b2, -2 - l2, 2, 1, P.shoeL);
  R(0 + b2, -1 - l2, 6, 1, P.sole);
  // 頭：圓臉、黑粗框眼鏡、側分短髮
  const ln = moving && !act ? 1 : 0,
    RH = (dx, dy, w, h, c) => R(dx + ln, dy, w, h, c);
  RH(-1, -26 + u, 3, 1, P.skinD);
  RH(-4, -34 + u, 9, 8, P.skin);
  RH(-4, -26 + u, 9, 1, P.skin);
  RH(-3, -25 + u, 7, 1, P.skinD);
  RH(5, -29 + u, 1, 2, P.skin);
  RH(-5, -36 + u, 10, 2, P.hair);
  RH(-4, -37 + u, 8, 1, P.hair);
  RH(-5, -34 + u, 3, 4, P.hair);
  RH(0, -34 + u, 5, 1, P.hair);
  RH(3, -33 + u, 2, 1, P.hair);
  RH(-2, -37 + u, 2, 1, P.hairH);
  RH(-1, -38 + u, 4, 1, P.hair);
  RH(-3, -31 + u, 2, 3, P.skinD);
  RH(-2, -31 + u, 8, 1, P.glass);
  RH(-1, -30 + u, 1, 2, P.glass);
  RH(2, -30 + u, 1, 2, P.glass);
  RH(5, -30 + u, 1, 2, P.glass);
  RH(-1, -28 + u, 7, 1, P.glass);
  RH(0, -30 + u, 2, 2, P.lens);
  RH(3, -30 + u, 2, 2, P.lens);
  if (e.stun > 0) {
    RH(0, -30 + u, 1, 1, P.eye);
    RH(1, -29 + u, 1, 1, P.eye);
    RH(3, -29 + u, 1, 1, P.eye);
    RH(4, -30 + u, 1, 1, P.eye);
  } else {
    RH(1, -30 + u, 1, 1, P.eye);
    RH(4, -30 + u, 1, 1, P.eye);
  }
  if (e.cast > 0 && e.castType === 4) {
    RH(2, -27 + u, 3, 2, P.mouth);
    RH(5, -27 + u, 3, 1, "#dddddd");
  } else {
    RH(2, -27 + u, 3, 1, P.mouth);
    RH(5, -28 + u, 1, 1, P.skinD);
  }
  // 近側手（亮色、最上層）：平常握拳比讚、走路擺手
  if (e.swimPose) {
  } else if (e.atkT > 0 || e.pp || e.swimD) {
    R(-7, -24 + u, 3, 3, P.shirt);
    R(-6, -22 + u, 2, 4, P.skin);
    R(-4, -25 + u, 3, 3, P.skin);
  } else if (e.cast > 0 && (e.castType === 4 || e.castType === 3)) {
    R(-7, -24 + u, 3, 3, P.shirt);
    R(-8, -32 + u, 3, 8, P.skin);
    R(-8, -35 + u, 3, 3, P.skin);
  } else if (moving) {
    const sw = [2, 0, -2, 0][wf],
      sh = sw >> 1;
    R(-7, -24 + u, 3, 3, P.shirt);
    R(-7 + sh, -21 + u, 3, 3, P.skin);
    R(-7 + sw, -18 + u, 3, 3, P.skin);
    R(-7 + sw, -15 + u, 3, 2, P.skin);
  } else {
    const pump = Math.floor(t * 2.2) % 2;
    R(-7, -24 + u, 3, 3, P.shirt);
    R(-9, -23 + u, 2, 3, P.skin);
    R(-9, -29 + u - pump, 3, 6, P.skin);
    R(-9, -32 + u - pump, 4, 3, P.skin);
    R(-9, -32 + u - pump, 4, 1, P.skinD);
    R(-6, -31 + u - pump, 1, 2, P.skinD);
  }
  if (!e.name) return;
  g.font = "8px " + FONT;
  g.textAlign = "center";
  g.textBaseline = "bottom";
  const ny = by - 44 + u;
  g.fillStyle = "#000";
  g.fillText(e.name, X + 1, ny + 1);
  g.fillStyle = nameCol(e, t);
  g.fillText(e.name, X, ny);
  if (e.ttl) drawTitleTag(g, e.ttl, X, ny - 9);
}

function drawSwimmer(g, e, ox, t) {
  const f = e.face,
    sy = GROUND_Y - 15,
    X = Math.round(cx(e) - ox),
    pal = e.hurt > 0.08 ? FLASH : e.pal,
    sk = pal.skin || "#f0c0a0",
    skD = pal.skinD || sk,
    sh = pal.shirt || sk,
    shD = pal.shirtD || sh;
  const th = t * (e.swimD ? 15 : 9),
    shX = X + f * 9,
    shY = sy + 1;
  const arm = (ph, dark) => {
    const a = th + ph,
      c = Math.cos(a),
      sn = Math.sin(a),
      hx = shX + f * c * 14,
      hy = shY + sn * 10,
      ex = shX + (hx - shX) * 0.5,
      ey = shY + (hy - shY) * 0.5 - (sn < 0 ? 4 : 0);
    pline(g, shX, shY, ex, ey, 3, dark ? shD : sh);
    pline(g, ex, ey, hx, hy, 2, dark ? skD : sk);
    g.fillStyle = dark ? skD : sk;
    g.fillRect(Math.round(hx) - 1, Math.round(hy) - 1, 3, 3);
    if (c > 0.3 && Math.abs(sn) < 0.25 && Math.random() < 0.6)
      part(
        hx + ox,
        GROUND_Y - 12,
        (Math.random() - 0.5) * 50,
        -60 - Math.random() * 70,
        "#ffffff",
        0.35,
        1,
        400,
      );
  };
  arm(Math.PI, 1);
  g.save();
  g.translate(X, sy);
  g.rotate((f * Math.PI) / 2);
  drawTeacher(
    g,
    Object.assign({}, e, {
      x: -e.w / 2,
      y: -e.h / 2,
      vx: 100,
      walkT: t * 2.2,
      onGround: true,
      atkT: 0,
      cast: 0,
      stun: 0,
      name: "",
      swimPose: 1,
      pp: null,
      swimD: null,
      channel: null,
      face: f,
    }),
    0,
    t,
  );
  g.restore();
  arm(0, 0);
  if (Math.random() < 0.5)
    part(
      cx(e) - f * (16 + Math.random() * 4),
      GROUND_Y - 12,
      -f * 30 + (Math.random() - 0.5) * 30,
      -40 - Math.random() * 50,
      Math.random() < 0.5 ? "#ffffff" : "#cfefff",
      0.3,
      1,
      400,
    );
  if (e.name) {
    g.font = "8px " + FONT;
    g.textAlign = "center";
    g.textBaseline = "bottom";
    g.fillStyle = "#000";
    g.fillText(e.name, X + 1, sy - 12);
    g.fillStyle = nameCol(e, t);
    g.fillText(e.name, X, sy - 13);
    if (e.ttl) drawTitleTag(g, e.ttl, X, sy - 22);
  }
}

function drawTeacher(g, e, ox, t) {
  if (e.char.id === "guangshun") return drawGS(g, e, ox, t);
  if (e.char.id === "xiaojie") return drawXJ(g, e, ox, t);
  if (e.wolfA) return drawWolfMan(g, e, ox, t);
  if (
    e.char.id === "tim" ||
    e.char.id === "xiaoqi" ||
    e.char.id === "chelsea" ||
    e.char.id === "zhizhi" ||
    e.char.id === "chengcheng"
  )
    return drawTX(g, e, ox, t);
  if (e.char.id === "cangge") return drawCG(g, e, ox, t);
  if (e.redEye && !e._re) {
    e._re = 1;
    try {
      drawTeacher(g, e, ox, t);
    } finally {
      e._re = 0;
    }
    redEyes(g, e, ox, t);
    return;
  }
  if (e.char.id === "maoniang" && !e._mnIn) return drawMN(g, e, ox, t);
  if (e.char.id === "shishi") return drawSS(g, e, ox, t);
  if (e.char.id === "yingzhu") return drawYZ(g, e, ox, t);
  const P = e.hurt > 0.08 ? FLASH : e.pal,
    f = e.face;
  const X = Math.round(e.x + e.w / 2 - ox),
    by = Math.round(e.y + e.h);
  const R = (dx, dy, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(f > 0 ? X + dx : X - dx - w, by + dy, w, h);
  };
  const moving = e.onGround && Math.abs(e.vx) > 15,
    air = !e.onGround;
  const wf = moving ? Math.floor(e.walkT * 12) % 4 : 0;
  const u =
    moving && e.atkT <= 0 && e.cast <= 0
      ? wf % 2 === 0
        ? 1
        : 0
      : !moving && !air && e.atkT <= 0 && e.cast <= 0 && Math.floor(t * 2.2) % 2
        ? 1
        : 0;
  let b1 = 0,
    b2 = 0,
    l1 = 0,
    l2 = 0;
  if (moving) {
    b1 = [-2, 0, 2, 0][wf];
    b2 = -b1;
    l1 = wf === 1 ? 1 : 0;
    l2 = wf === 3 ? 1 : 0;
  }
  if (air) {
    b1 = -2;
    b2 = 2;
    l2 = 3;
  }
  if (e.stun > 0) {
    b1 = -1;
    b2 = 1;
  }
  // 後腳、後手
  const LK = e.char.look || {};
  if (LK.wide) {
    R(-5 + b1, -12, 5, 10 - l1, P.pantsD);
    R(-4 + b1, -9, 2, 1, P.pat);
    R(-3 + b1, -5 - l1, 2, 1, P.pat);
  } else R(-4 + b1, -12, 4, 10 - l1, P.pantsD);
  R(-4 + b1, -2 - l1, 5, 2, P.shoe);
  if (LK.sole) R(-4 + b1, -1 - l1, 5, 1, P.sole);
  const act0 = e.atkT > 0 || e.cast > 0 || e.dash;
  const sw = moving && !act0 ? [2, 0, -2, 0][wf] : 0,
    sh = sw >> 1;
  e._fw = moving && !act0 ? [-2, 0, 2, 0][wf] : 0;
  const PD = new Proxy(
    {},
    { get: (_, k) => (k === "shirt" ? P.shirtD : k === "skin" ? P.skinD : P[k]) },
  );
  // 遠側手（深色、在身體後面）
  const S = e.char.weapon === "paw" ? "rgba(0,0,0,0)" : P.stick,
    T = e.char.weapon === "paw" ? S : P.tip;
  if (e.swimPose) {
  } else if (e.char.weapon === "tri") drawTriArm(g, R, e, u, PD);
  else if (e.char.weapon === "book") drawBookArm(g, R, e, u, PD, LK);
  else if (e.atkT > 0) {
    const p = 1 - e.atkT / e.atkDur;
    if (e.combo === 1) {
      if (p < 0.3) {
        R(1, -26 + u, 3, 5, PD.shirt);
        R(1, -28 + u, 3, 2, PD.skin);
        R(-6, -29 + u, 9, 1, S);
      } else {
        R(2, -22 + u, 7, 3, PD.shirt);
        R(9, -22 + u, 2, 3, PD.skin);
        R(11, -21 + u, 14, 1, S);
        R(25, -21 + u, 2, 1, T);
      }
    } else if (e.combo === 2) {
      if (p < 0.33) {
        R(1, -31 + u, 3, 8, PD.shirt);
        R(1, -33 + u, 3, 2, PD.skin);
        R(2, -45 + u, 1, 12, S);
        R(2, -47 + u, 1, 2, T);
      } else {
        R(2, -21 + u, 6, 3, PD.shirt);
        R(8, -20 + u, 2, 3, PD.skin);
        for (let i = 0; i < 13; i++) R(10 + i, -19 + u + (i >> 1), 1, 1, S);
        R(23, -13 + u, 2, 1, T);
        if (p < 0.7) {
          g.globalAlpha = 0.55;
          for (let a = 0; a < 9; a++) {
            const an = -1.3 + a * 0.22;
            R(
              Math.round(6 + Math.cos(an) * 20),
              Math.round(-20 + u + Math.sin(an) * 20),
              2,
              1,
              "#ffffff",
            );
          }
          g.globalAlpha = 1;
        }
      }
    } else {
      if (p < 0.36) {
        R(-3, -22 + u, 5, 3, PD.shirt);
        R(-5, -22 + u, 2, 3, PD.skin);
        R(-15, -21 + u, 10, 1, S);
      } else {
        R(2, -22 + u, 9, 3, PD.shirt);
        R(11, -22 + u, 2, 3, PD.skin);
        R(13, -21 + u, 19, 1, S);
        R(32, -22 + u, 2, 3, T);
        if (p < 0.7) {
          g.globalAlpha = 0.5;
          R(-2, -25 + u, 10, 1, "#fff");
          R(-6, -19 + u, 12, 1, "#fff");
          g.globalAlpha = 1;
        }
      }
    }
  } else if (e.cast > 0 && (e.castType === 3 || e.castType === 4)) {
    R(1, -32 + u, 3, 9, PD.shirt);
    R(1, -34 + u, 3, 2, PD.skin);
    R(2, -45 + u, 1, 11, S);
    R(2, -46 + u, 1, 1, T);
  } else if (e.cast > 0) {
    R(2, -23 + u, 7, 3, PD.shirt);
    R(9, -23 + u, 2, 3, PD.skin);
  } else {
    const fw = e._fw || 0,
      fh = fw >> 1;
    if (LK.short) {
      R(2, -23 + u, 3, 3, PD.shirt);
      R(2 + fh, -20 + u, 3, 2, PD.skin);
      R(2 + fw, -18 + u, 3, 3, PD.skin);
    } else {
      R(2, -23 + u, 3, 4, PD.shirt);
      R(2 + fh, -19 + u, 3, 4, PD.shirt);
    }
    R(2 + fw, -15 + u, 3, 2, PD.skin);
    for (let i = 0; i < 10; i++) R(5 + fw + (i >> 2), -15 + u + i, 1, 1, S);
    R(7 + fw, -5 + u, 1, 1, T);
  }
  // 身體
  R(-5, -24 + u, 11, 11, P.shirt);
  R(-5, -24 + u, 2, 11, P.shirtD);
  R(5, -24 + u, 1, 11, P.shirtD);
  if (LK.vneck) {
    R(-4, -24 + u, 4, 1, P.collar);
    R(3, -24 + u, 3, 1, P.collar);
    R(0, -24 + u, 3, 1, P.skin);
    R(1, -23 + u, 1, 2, P.skin);
    R(-3, -23 + u, 2, 1, P.collar);
    R(1, -20 + u, 1, 6, P.shirtD);
    R(-5, -15 + u, 2, 2, P.shirtD);
  } else if (LK.tie) {
    R(-1, -24 + u, 5, 2, P.collar);
    R(1, -22 + u, 2, 7, P.tie);
    R(1, -16 + u, 2, 1, P.tieD);
  } else if (LK.tee) {
    R(-2, -25 + u, 6, 1, P.collar);
    R(-2, -24 + u, 1, 1, P.collar);
    R(3, -24 + u, 1, 1, P.collar);
    R(-1, -24 + u, 4, 1, P.skinD);
    R(-5, -24 + u, 2, 1, P.shirtD);
    R(4, -24 + u, 2, 1, P.shirtD);
  } else if (LK.polo) {
    R(-3, -24 + u, 8, 1, P.collar);
    R(-3, -23 + u, 2, 1, P.collar);
    R(3, -23 + u, 2, 1, P.collar);
    R(-1, -23 + u, 1, 1, P.skinD);
    R(0, -23 + u, 2, 1, P.skin);
    R(1, -22 + u, 1, 3, P.shirtD);
    R(0, -21 + u, 1, 1, P.collar);
    R(-3, -24 + u, 8, 1, P.collar);
  } else {
    R(-2, -24 + u, 7, 2, P.collar);
    R(1, -22 + u, 1, 3, P.shirtD);
    R(0, -21 + u, 1, 1, P.collar);
    R(0, -19 + u, 1, 1, P.collar);
  }
  if (LK.vneck || LK.plain) {
  } else if (LK.pocket) {
    R(-4, -21 + u, 4, 1, P.shirtD);
    R(-4, -20 + u, 1, 3, P.shirtD);
    R(-1, -20 + u, 1, 3, P.shirtD);
    R(-4, -18 + u, 4, 1, P.shirtD);
  } else {
    R(-3, -21 + u, 3, 3, P.shirtD);
    R(-2, -22 + u, 1, 2, P.pen);
  }
  if (LK.untuck) {
    R(-5, -13 + u, 11, 1, P.shirt);
    R(-5, -13 + u, 2, 1, P.shirtD);
    R(-5, -12 + u, 11, 1, P.shirtD);
  } else {
    R(-5, -13 + u, 11, 1, P.belt);
    R(1, -13 + u, 2, 1, P.buckle);
  }
  // 前腳
  if (LK.wide) {
    R(0 + b2, -12, 5, 10 - l2, P.pants);
    R(1 + b2, -10, 2, 1, P.pat);
    R(3 + b2, -7, 1, 2, P.pat);
    R(1 + b2, -5 - l2, 2, 1, P.pat);
    R(4 + b2, -4 - l2, 1, 1, P.pat);
  } else R(0 + b2, -12, 4, 10 - l2, P.pants);
  R(0 + b2, -2 - l2, 6, 2, P.shoe);
  if (LK.sole) {
    R(0 + b2, -1 - l2, 6, 1, P.sole);
    R(4 + b2, -2 - l2, 1, 1, P.sole);
  }
  const ln = moving && e.atkT <= 0 && e.cast <= 0 ? 1 : 0,
    RH = (dx, dy, w, h, c) => R(dx + ln, dy, w, h, c);
  // 頭
  RH(-2, -25 + u, 4, 1, P.skinD);
  RH(-4, -34 + u, 9, 9, P.skin);
  RH(-4, -26 + u, 9, 1, P.skinD);
  if (LK.bowl) RH(4, -29 + u, 1, 1, P.skinD);
  else RH(5, -29 + u, 1, 2, P.skin);
  if (LK.bowl) {
    RH(-3, -39 + u, 7, 1, P.hair);
    RH(-5, -38 + u, 10, 1, P.hair);
    RH(-6, -37 + u, 12, 4, P.hair);
    RH(-6, -33 + u, 4, 4, P.hair);
    RH(-6, -29 + u, 2, 1, P.hair);
    RH(-1, -33 + u, 7, 1, P.hair);
    RH(0, -32 + u, 2, 1, P.hair);
    RH(3, -32 + u, 2, 1, P.hair);
    RH(5, -32 + u, 1, 1, P.hair);
    RH(-3, -38 + u, 3, 1, P.hairH);
    RH(1, -37 + u, 2, 1, P.hairH);
  } else if (LK.bun) {
    RH(-5, -36 + u, 10, 2, P.hair);
    RH(-4, -37 + u, 8, 1, P.hair);
    RH(-5, -34 + u, 3, 5, P.hair);
    RH(-8, -35 + u, 4, 4, P.hair);
    RH(-7, -36 + u, 2, 1, P.hair);
    RH(-8, -33 + u, 1, 1, P.hairH);
    RH(0, -34 + u, 5, 1, P.hair);
    RH(3, -33 + u, 2, 1, P.hair);
    RH(-2, -36 + u, 2, 1, P.hairH);
    RH(1, -36 + u, 1, 1, P.hairH);
  } else {
    RH(-5, -36 + u, 10, 3, P.hair);
    RH(-5, -34 + u, 3, 5, P.hair);
    RH(3, -34 + u, 3, 1, P.hair);
    RH(-3, -36 + u, 3, 1, P.hairH);
  }
  if (LK.spiky === 2) {
    RH(-5, -38 + u, 2, 2, P.hair);
    RH(-3, -39 + u, 2, 3, P.hair);
    RH(-1, -40 + u, 2, 4, P.hair);
    RH(1, -39 + u, 2, 3, P.hair);
    RH(3, -38 + u, 2, 2, P.hair);
    RH(5, -36 + u, 1, 2, P.hair);
    RH(-6, -36 + u, 1, 3, P.hair);
    RH(-2, -38 + u, 1, 1, P.hairH);
    RH(2, -37 + u, 1, 1, P.hairH);
    RH(4, -35 + u, 2, 1, P.hair);
  } else if (LK.spiky) {
    RH(-4, -38 + u, 2, 2, P.hair);
    RH(-1, -39 + u, 2, 3, P.hair);
    RH(2, -38 + u, 2, 2, P.hair);
    RH(4, -37 + u, 2, 1, P.hair);
    RH(0, -38 + u, 1, 1, P.hairH);
  }
  RH(-3, -31 + u, 2, 3, P.skinD);
  if (LK.glasses) {
    RH(-1, -31 + u, 7, 1, P.glass);
    RH(0, -30 + u, 2, 2, P.lens);
    RH(3, -30 + u, 2, 2, P.lens);
    RH(2, -30 + u, 1, 1, P.glass);
    RH(-1, -30 + u, 1, 2, P.glass);
    RH(5, -30 + u, 1, 2, P.glass);
    RH(-2, -31 + u, 1, 1, P.glass);
  } else if (LK.bun) {
    RH(0, -32 + u, 2, 1, P.hairH);
    RH(3, -32 + u, 2, 1, P.hairH);
    RH(0, -30 + u, 1, 1, P.hair);
    RH(5, -30 + u, 1, 1, P.hair);
  } else {
    RH(0, -32 + u, 2, 1, P.hair);
    RH(3, -32 + u, 2, 1, P.hair);
  }
  if (e.stun > 0) {
    RH(0, -30 + u, 1, 1, P.eye);
    RH(1, -29 + u, 1, 1, P.eye);
    RH(3, -29 + u, 1, 1, P.eye);
    RH(4, -30 + u, 1, 1, P.eye);
  } else {
    RH(1, -30 + u, 1, 1, P.eye);
    RH(4, -30 + u, 1, 1, P.eye);
  }
  if (e.cast > 0 && e.castType === 1) RH(2, -28 + u, 3, 2, P.mouth);
  else if (LK.smile && e.hurt <= 0 && e.stun <= 0) {
    RH(1, -28 + u, 1, 1, P.mouth);
    RH(2, -27 + u, 3, 1, P.teeth || "#fff");
    RH(5, -28 + u, 1, 1, P.mouth);
    RH(2, -26 + u, 3, 1, P.skinD);
  } else if (LK.gentle) {
    RH(2, -27 + u, 2, 1, P.mouth);
    RH(4, -28 + u, 1, 1, P.mouth);
  } else RH(2, -27 + u, 2, 1, P.mouth);
  if (LK.headset && LK.tee) {
    RH(-3, -28 + u, 1, 3, P.mic);
    R(-2, -25 + u, 1, 1, P.mic);
    R(-1, -24 + u, 1, 1, P.mic);
    R(4, -24 + u, 1, 2, P.mic);
    R(3, -22 + u, 1, 2, P.mic);
    R(3, -21 + u, 2, 2, P.mic);
  } else if (LK.headset) {
    RH(-3, -28 + u, 1, 3, P.mic);
    RH(-2, -25 + u, 4, 1, P.mic);
    RH(2, -25 + u, 1, 1, P.mic);
    RH(3, -25 + u, 2, 2, P.mic);
  }
  // 近側手（亮色、在最上層）
  if (!e.swimPose) {
    if (LK.short) {
      R(-7, -23 + u, 3, 3, P.shirt);
      if (LK.tee) R(-7, -21 + u, 3, 1, P.collar);
      R(-7 + sh, -20 + u, 3, 2, P.skin);
      R(-7 + sw, -18 + u, 3, 3, P.skin);
    } else {
      R(-7, -23 + u, 3, 4, P.shirt);
      R(-7 + sh, -19 + u, 3, 4, P.shirt);
    }
    R(-7 + sw, -15 + u, 3, 2, P.skin);
    if (LK.bracelet) {
      R(-7 + sw, -16 + u, 3, 1, P.bead);
      R(-6 + sw, -16 + u, 1, 1, "#f0c060");
    }
  }
  // 名牌
  if (!e.name) return;
  g.font = "8px " + FONT;
  g.textAlign = "center";
  g.textBaseline = "bottom";
  const ny = by - 44 + u;
  g.fillStyle = "#000";
  g.fillText(e.name, X + 1, ny + 1);
  g.fillStyle = e.isClone ? "#ff9a5a" : e === session.G?.player ? "#ffd23f" : "#fff";
  g.fillText(e.name, X, ny);
}

function bookR(R, dx, dy, w, h) {
  R(dx, dy, w, h, "#b8323a");
  R(dx, dy, 1, h, "#7e1f26");
  R(dx + w - 1, dy + 1, 1, h - 2, "#f4efe0");
  R(dx + 2, dy + 2, w - 4, 1, "#f3d27a");
  if (h > 8) R(dx + 2, dy + h - 3, w - 4, 1, "#f3d27a");
}

function drawBookArm(g, R, e, u, P, LK) {
  const armH = (dx, dy, len) => {
    if (LK.short) {
      R(dx, dy, 3, 3, P.shirt);
      R(dx + 3, dy, len - 3, 3, P.skin);
    } else R(dx, dy, len, 3, P.shirt);
  };
  const armV = (dx, dy, len) => {
    if (LK.short) {
      R(dx, dy + len - 3, 3, 3, P.shirt);
      R(dx, dy, 3, len - 3, P.skin);
    } else R(dx, dy, 3, len, P.shirt);
  };
  if (e.atkT > 0) {
    const p = 1 - e.atkT / e.atkDur;
    if (e.combo === 1) {
      if (p < 0.3) {
        R(-3, -24 + u, 4, 3, P.skin);
        bookR(R, -11, -28, 7, 9);
      } else {
        armH(2, -22 + u, 7);
        R(9, -22 + u, 2, 3, P.skin);
        bookR(R, 11, -27, 8, 11);
        if (p < 0.7) {
          g.globalAlpha = 0.5;
          R(14, -31 + u, 8, 1, "#fff");
          R(20, -15 + u, 6, 1, "#fff");
          g.globalAlpha = 1;
        }
      }
    } else if (e.combo === 2) {
      if (p < 0.33) {
        armV(1, -31 + u, 8);
        R(1, -33 + u, 3, 2, P.skin);
        bookR(R, -1, -42 + u, 9, 8);
      } else {
        armH(2, -21 + u, 6);
        R(8, -20 + u, 2, 3, P.skin);
        bookR(R, 10, -21 + u, 8, 11);
        if (p < 0.7) {
          g.globalAlpha = 0.5;
          for (let a = 0; a < 7; a++) {
            const an = -1.2 + a * 0.32;
            R(Math.round(8 + Math.cos(an) * 20), Math.round(-18 + u + Math.sin(an) * 18), 2, 1, "#fff");
          }
          g.globalAlpha = 1;
        }
      }
    } else {
      if (p < 0.4) {
        armV(0, -33 + u, 9);
        R(0, -35 + u, 3, 2, P.skin);
        bookR(R, -3, -46 + u, 11, 10);
      } else {
        armH(2, -22 + u, 8);
        R(10, -22 + u, 2, 3, P.skin);
        bookR(R, 10, -13, 11, 13);
        if (p < 0.6) {
          g.globalAlpha = 0.6;
          R(8, -1, 26, 1, "#fff");
          R(12, -3, 18, 1, "#fff");
          g.globalAlpha = 1;
        }
      }
    }
  } else if (e.cast > 0 && e.castType === 4) {
    armV(1, -32 + u, 9);
    R(1, -34 + u, 3, 2, P.skin);
    R(-3, -42 + u, 12, 8, "#f4efe0");
    R(2, -42 + u, 1, 8, "#b8323a");
    for (let i = 0; i < 3; i++) {
      R(-1, -40 + u + i * 2, 3, 1, "#7a7a8a");
      R(4, -40 + u + i * 2, 4, 1, "#7a7a8a");
    }
  } else if (e.cast > 0 && e.castType === 3) {
    armV(1, -32 + u, 9);
    R(1, -34 + u, 3, 2, P.skin);
    R(2, -36 + u, 1, 2, P.skin);
  } else if (e.cast > 0) {
    armH(2, -23 + u, 7);
    R(9, -23 + u, 3, 2, P.skin);
    R(12, -23 + u, 2, 1, P.skin);
  } else {
    armV(2, -23 + u, 8);
    R(2, -15 + u, 3, 2, P.skin);
    if (LK.watch) R(2, -16 + u, 3, 1, P.watch);
    bookR(R, 3, -19 + u, 5, 9);
  }
}

function triR(R, dx, dy, s, dirY, P) {
  const fill = "#d6ecfa",
    edge = "#4f86ad";
  for (let r = 0; r < s; r++) {
    const w = s - r,
      yy = dirY < 0 ? dy - r : dy + r;
    R(dx, yy, w, 1, fill);
    R(dx, yy, 1, 1, edge);
    R(dx + w - 1, yy, 1, 1, edge);
  }
  R(dx, dy, s, 1, edge);
  if (s > 9) {
    const hy = dirY < 0 ? dy - 3 : dy + 2;
    R(dx + 2, hy, 2, 2, "#9cc4dd");
  }
  for (let i = 3; i < s - 2; i += 3) R(dx + i, dirY < 0 ? dy - 1 : dy + 1, 1, 1, "#2f5f80");
}

function drawTriArm(g, R, e, u, P) {
  if (e.atkT > 0) {
    const p = 1 - e.atkT / e.atkDur;
    if (e.combo === 1) {
      if (p < 0.33) {
        R(-3, -24 + u, 4, 3, P.shirt);
        R(-5, -24 + u, 2, 3, P.skin);
        triR(R, -14, -22 + u, 10, -1, P);
      } else {
        R(2, -22 + u, 7, 3, P.shirt);
        R(9, -22 + u, 2, 3, P.skin);
        triR(R, 11, -20 + u, 15, -1, P);
        if (p < 0.75) {
          g.globalAlpha = 0.5;
          R(4, -37 + u, 10, 1, "#fff");
          R(18, -30 + u, 8, 1, "#fff");
          g.globalAlpha = 1;
        }
      }
    } else if (e.combo === 2) {
      if (p < 0.33) {
        R(1, -31 + u, 3, 8, P.shirt);
        R(1, -33 + u, 3, 2, P.skin);
        triR(R, 2, -34 + u, 12, -1, P);
      } else {
        R(2, -21 + u, 6, 3, P.shirt);
        R(8, -20 + u, 2, 3, P.skin);
        triR(R, 10, -21 + u, 15, 1, P);
        if (p < 0.75) {
          g.globalAlpha = 0.5;
          for (let a = 0; a < 8; a++) {
            const an = -1.2 + a * 0.3;
            R(Math.round(8 + Math.cos(an) * 22), Math.round(-18 + u + Math.sin(an) * 20), 2, 1, "#fff");
          }
          g.globalAlpha = 1;
        }
      }
    } else {
      if (p < 0.4) {
        R(0, -33 + u, 3, 9, P.shirt);
        R(0, -35 + u, 3, 2, P.skin);
        triR(R, -2, -36 + u, 18, -1, P);
      } else {
        R(2, -22 + u, 8, 3, P.shirt);
        R(10, -22 + u, 2, 3, P.skin);
        triR(R, 12, -19 + u, 19, 1, P);
        if (p < 0.6) {
          g.globalAlpha = 0.6;
          R(10, -1, 24, 1, "#fff");
          R(14, -3, 16, 1, "#fff");
          g.globalAlpha = 1;
        }
      }
    }
  } else if (e.cast > 0 && e.castType === 4) {
    R(2, -23 + u, 8, 3, P.shirt);
    R(10, -23 + u, 3, 3, P.skin);
    R(13, -23 + u, 5, 1, P.skin);
    R(11, -26 + u, 1, 3, P.skin);
    R(12, -21 + u, 1, 1, P.skinD);
    triR(R, -8, -14 + u, 8, 1, P);
  } else if (e.cast > 0 && e.castType === 2) {
    R(2, -22 + u, 7, 3, P.shirt);
    R(9, -22 + u, 2, 3, P.skin);
    triR(R, 11, -19 + u, 13, -1, P);
  } else if (e.cast > 0 && e.castType === 3) {
    R(1, -32 + u, 3, 9, P.shirt);
    R(1, -34 + u, 3, 2, P.skin);
    R(2, -37 + u, 1, 3, P.skin);
    triR(R, -8, -14 + u, 8, 1, P);
  } else if (e.cast > 0) {
    R(2, -23 + u, 7, 3, P.shirt);
    R(9, -23 + u, 2, 3, P.skin);
    triR(R, -8, -14 + u, 8, 1, P);
  } else {
    const fw = e._fw || 0,
      fh = fw >> 1;
    R(2, -23 + u, 3, 4, P.shirt);
    R(2 + fh, -19 + u, 3, 4, P.shirt);
    R(2 + fw, -15 + u, 3, 2, P.skin);
    triR(R, 3 + fw, -14 + u, 10, 1, P);
  }
}

function pline(g, x0, y0, x1, y1, t, col) {
  g.fillStyle = col;
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
  for (let i = 0; i <= n; i++) {
    const k = n ? i / n : 0;
    g.fillRect(Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k), t, t);
  }
}

function drawRoot(g, x, y, w, h, col, t = 3) {
  pline(g, x, y + h * 0.6, x + w * 0.16, y + h * 0.5, t, col);
  pline(g, x + w * 0.16, y + h * 0.5, x + w * 0.34, y + h, t, col);
  pline(g, x + w * 0.34, y + h, x + w * 0.56, y, t, col);
  pline(g, x + w * 0.56, y, x + w, y, t, col);
}

function drawDummy(g, e, ox, t) {
  const X = Math.round(e.x + e.w / 2 - ox),
    by =
      Math.round(e.y + e.h) -
      (session.dummyAtk && e.onGround && Math.abs(e.vx) > 20
        ? Math.round(Math.abs(Math.sin(session.G.t * 14)) * 3)
        : 0);
  const fl = e.hurt > 0.08;
  const wob = e.hurt > 0 ? Math.round(Math.sin(t * 60) * e.hurt * 14) : 0;
  const R = (dx, dy, w, h, c) => {
    g.fillStyle = fl ? "#fff" : c;
    g.fillRect(X + dx, by + dy, w, h);
  };
  R(-7, -2, 15, 2, "#5a3a22");
  R(-1, -16, 3, 14, "#7a5230");
  R(0, -16, 1, 14, "#9a7048");
  const w1 = Math.round(wob * 0.5);
  if (e.punchT > 0) {
    const el = 0.42 - e.punchT,
      ext = el < 0.16 ? -3 : el < 0.3 ? 12 : 4;
    if (e.face > 0) {
      R(-12 + w1, -30, 22 + ext, 2, "#7a5230");
      R(-13 + w1, -31, 3, 5, "#e7c77f");
      R(10 + ext + w1, -32, 4, 6, "#e7c77f");
    } else {
      R(-10 - ext + w1, -30, 22 + ext, 2, "#7a5230");
      R(10 + w1, -31, 3, 5, "#e7c77f");
      R(-14 - ext + w1, -32, 4, 6, "#e7c77f");
    }
  } else {
    R(-12 + w1, -30, 24, 2, "#7a5230");
    R(-13 + w1, -31, 3, 5, "#e7c77f");
    R(10 + w1, -31, 3, 5, "#e7c77f");
  }
  R(-6 + w1, -31, 13, 16, "#d9b26a");
  R(-6 + w1, -31, 2, 16, "#b8914c");
  R(-6 + w1, -23, 13, 1, "#8a6a3a");
  R(-6 + w1, -17, 13, 1, "#8a6a3a");
  if (!fl) {
    pcircle(g, X + w1, by - 24, 4, "#e23b3b");
    pcircle(g, X + w1, by - 24, 2, "#ffffff");
    g.fillStyle = "#e23b3b";
    g.fillRect(X + w1, by - 24, 1, 1);
  }
  R(-4 + wob, -41, 9, 10, "#e2c07a");
  R(-4 + wob, -41, 9, 1, "#c9a35e");
  R(-4 + wob, -32, 9, 1, "#b8914c");
  R(-3 + wob, -38, 1, 1, "#3a2a1e");
  R(-1 + wob, -36, 1, 1, "#3a2a1e");
  R(-1 + wob, -38, 1, 1, "#3a2a1e");
  R(-3 + wob, -36, 1, 1, "#3a2a1e");
  R(2 + wob, -38, 1, 1, "#3a2a1e");
  R(4 + wob, -36, 1, 1, "#3a2a1e");
  R(4 + wob, -38, 1, 1, "#3a2a1e");
  R(2 + wob, -36, 1, 1, "#3a2a1e");
  R(-2 + wob, -34, 5, 1, "#8a5a3a");
  g.font = "8px " + FONT;
  g.textAlign = "center";
  g.textBaseline = "bottom";
  g.fillStyle = "#000";
  g.fillText("人機", X + 1, by - 44);
  g.fillStyle = "#ffb0b0";
  g.fillText("人機", X, by - 45);
}

function drawStars(g, e, ox, t) {
  if (e.stun <= 0 || e.gravT > 0 || e.foamT > 0 || e.pinT > 0 || e.jailT > 0) return;
  const X = cx(e) - ox,
    y = e.y - 6;
  for (let i = 0; i < 3; i++) {
    const a = t * 7 + i * 2.09,
      px = Math.round(X + Math.cos(a) * 9),
      py = Math.round(y + Math.sin(a) * 2.5);
    g.fillStyle = "#ffe24a";
    g.fillRect(px - 1, py, 3, 1);
    g.fillRect(px, py - 1, 1, 3);
  }
}

function drawTerrain(g, tr, ox, t) {
  const x = Math.round(tr.x - ox),
    h = Math.round(tr.h),
    y = Math.round(tr.base - h);
  if (h < 1) return;
  if (tr.kind === "mount") {
    for (let r = 0; r < h; r++) {
      const k = r / tr.fullH;
      const ww = Math.max(6, Math.round(tr.w * (0.4 + 0.6 * Math.min(1, k * 1.15))));
      const xx = x + Math.floor((tr.w - ww) / 2);
      g.fillStyle = k < 0.1 ? "#9a9c94" : k < 0.55 ? "#4f9a3f" : "#7a5a3a";
      g.fillRect(xx, y + r, ww, 1);
      g.fillStyle = k < 0.1 ? "#7a7c75" : k < 0.55 ? "#3c7a31" : "#5e4329";
      g.fillRect(xx + Math.floor(ww * 0.62), y + r, Math.ceil(ww * 0.38), 1);
      if (k > 0.12 && k < 0.55 && r % 5 === 2) {
        g.fillStyle = "#2f6a28";
        g.fillRect(xx + 2 + ((r * 7) % Math.max(1, ww - 4)), y + r, 2, 2);
      }
    }
  } else if (tr.kind === "plateau") {
    const cols = ["#b5532f", "#c96a3a", "#a04628", "#bd5d33"];
    for (let r = 0; r < h; r++) {
      const k = r + tr.fullH - h;
      g.fillStyle = k < 3 ? "#6cbf4a" : k < 4 ? "#4f9a3f" : cols[Math.floor((k - 4) / 6) % 4];
      g.fillRect(x, y + r, tr.w, 1);
    }
    g.fillStyle = "rgba(0,0,0,.22)";
    g.fillRect(x + tr.w - 4, y + 3, 4, h - 3);
    g.fillStyle = "rgba(255,255,255,.18)";
    g.fillRect(x, y + 3, 2, h - 3);
    g.fillStyle = "#e0b080";
    for (let i = 0; i < 10; i++) {
      const px = x + ((i * 37) % (tr.w - 6)) + 3,
        py = y + 6 + ((i * 13) % Math.max(1, h - 8));
      if (py < y + h) g.fillRect(px, py, 2, 1);
    }
  } else if (tr.kind === "stream") {
    g.globalAlpha = 0.88;
    g.fillStyle = "#2f7fd0";
    g.fillRect(x, y, tr.w, h);
    g.fillStyle = "#4f9fe6";
    g.fillRect(x, y, tr.w, 2);
    g.fillStyle = "#bfe8ff";
    for (let i = 0; i < 26; i++) {
      const px = (((i * 41 + t * 150 * tr.dir) % tr.w) + tr.w) % tr.w;
      g.fillRect(x + Math.floor(px), y + 2 + ((i * 5) % Math.max(1, h - 3)), 5, 1);
    }
    g.fillStyle = "#ffffff";
    const fx = tr.dir > 0 ? x + tr.w - 3 : x;
    g.fillRect(fx, y - 2, 3, h + 2);
    g.globalAlpha = 1;
  }
}

function drawBG(g, set, ox) {
  g.drawImage(set.far, 0, 0);
  g.drawImage(set.mid, -Math.round(ox * 0.5), 0);
  g.drawImage(set.ground, -Math.round(ox), GROUND_Y);
  for (const p of PLATS) {
    const x = Math.round(p.x - ox);
    g.fillStyle = set.plat[0];
    g.fillRect(x, p.y, p.w, 6);
    g.fillStyle = set.plat[1];
    g.fillRect(x, p.y, p.w, 2);
    g.fillStyle = set.plat[2];
    g.fillRect(x, p.y + 6, p.w, 1);
    for (let i = 10; i < p.w; i += 18) g.fillRect(x + i, p.y + 2, 1, 4);
    g.fillRect(x + 6, p.y + 7, 3, 3);
    g.fillRect(x + p.w - 9, p.y + 7, 3, 3);
  }
}

function bar(g, x, y, w, h, k, col, back = "#151a44") {
  g.fillStyle = "#14121f";
  g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle = back;
  g.fillRect(x, y, w, h);
  g.fillStyle = col;
  g.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, k))), h);
  g.fillStyle = "rgba(255,255,255,.35)";
  g.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, k))), 1);
}

function pxPanel(g, x, y, w, h, hc) {
  g.fillStyle = "#14121f";
  g.fillRect(x + 1, y - 1, w - 2, h + 2);
  g.fillRect(x - 1, y + 1, w + 2, h - 2);
  g.fillRect(x, y, w, h);
  g.fillStyle = "#27306a";
  g.fillRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle = "#4a5cb0";
  g.fillRect(x + 1, y + 1, w - 2, 1);
  g.fillStyle = hc || "#3a50c2";
  g.fillRect(x + 1, y + 1, w - 2, 2);
  g.fillStyle = "rgba(255,255,255,.35)";
  g.fillRect(x + 1, y + 1, w - 2, 1);
}

function hpCol(k) {
  return k > 0.6 ? "#4fd35a" : k > 0.3 ? "#f2d23a" : k > 0.15 ? "#f28a2e" : "#e8342e";
}

function enBar(g, x, y, w, h, v) {
  const k = Math.max(0, Math.min(1, v / EN_MAX)),
    full = k >= 1;
  g.fillStyle = "#14121f";
  g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle = "#2a1838";
  g.fillRect(x, y, w, h);
  g.fillStyle = full ? (Math.floor(session.G.t * 6) % 2 ? "#ffffff" : "#ff7ac0") : "#ff7ac0";
  g.fillRect(x, y, Math.round(w * k), h);
  if (h >= 4) {
    g.fillStyle = "rgba(255,255,255,.4)";
    g.fillRect(x, y, Math.round(w * k), 1);
  }
}

function hpBar(g, x, y, w, h, k) {
  k = Math.max(0, Math.min(1, k));
  let col = hpCol(k);
  if (k <= 0.15 && k > 0 && Math.floor(session.G.t * 6) % 2) col = "#ff9a8a";
  bar(g, x, y, w, h, k, col);
  const pc = k > 0 && k < 0.01 ? "<1%" : Math.ceil(k * 100) + "%";
  g.font = "8px " + FONT;
  g.textAlign = "right";
  g.textBaseline = "middle";
  g.fillStyle = "#000";
  g.fillText(pc, x + w - 2, y + h / 2 + 1);
  g.fillStyle = "#fff";
  g.fillText(pc, x + w - 3, y + h / 2);
}

function txt(g, s, x, y, col = "#fff", size = 9, al = "left") {
  g.font = size + "px " + FONT;
  g.textAlign = al;
  g.textBaseline = "top";
  g.fillStyle = "#000";
  g.fillText(s, x + 1, y + 1);
  g.fillStyle = col;
  g.fillText(s, x, y);
}
