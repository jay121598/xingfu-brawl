import { CZ_T, partySync } from "../game/chelsea-zhizhi.js";
import { drawCZFx, drawCZProj, drawPartyBG } from "./chelsea-zhizhi.js";
import { drawTQFx, drawTQProj } from "./tim-xiaoqi.js";
import { drawCCFx, drawCCProj } from "./chengcheng.js";
import { drawDie } from "../game/dice.js";
import { TQ_T } from "../game/tim-xiaoqi.js";
import { CC_T } from "../game/chengcheng.js";
import { drawRH } from "../game/rhythm.js";
import { session } from "../session.js";
import { FONT, GROUND_Y, H, RS, W, ctx, pcircle } from "../engine/base.js";
import { BG } from "../world/backgrounds.js";
import { cx, enemiesOf, surfaceBelow } from "../game/state.js";
import { PP_RANGE, XJ_T, drawXJFx, drawXJProj, essayDmg } from "../game/skills.js";
import {
  bar,
  drawBG,
  drawRoot,
  drawSwimmer,
  drawTerrain,
  enBar,
  hpBar,
  pline,
  pxPanel,
  txt,
} from "./characters.js";
import { HUD2, drawOnlineHUD2, drawSoloHUD2 } from "./hud.js";
import { drawCourt, drawCut } from "./specials.js";
import { MN_T, drawMNProj } from "../story/hero.js";
import { drawFighter, drawFogSky, drawStoryHUD, drawStoryWorld } from "../story/dialogue.js";
export { render };

function render() {
  ctx.setTransform(RS, 0, 0, RS, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const g = ctx,
    t = session.G.t;
  let ox = Math.round(session.G.camX);
  const sh = session.G.shake > 0 ? Math.round((Math.random() - 0.5) * session.G.shake * 2) : 0,
    sv = session.G.shake > 0 ? Math.round((Math.random() - 0.5) * session.G.shake) : 0;
  const lift = (session.G.story && session.G.story.lift) || 0;
  if (lift) {
    g.fillStyle = "#000";
    g.fillRect(0, 0, W, H);
  }
  g.save();
  g.translate(sh, sv - Math.round(lift));
  drawBG(g, session.G.story && session.G.story.bg ? BG[session.G.story.bg] : BG.school, ox);
  if (session.G.story) drawFogSky(g, ox, t);
  const d = session.G.domain;
  if (d && d.k > 0) {
    g.save();
    g.beginPath();
    g.arc(d.ox - ox, d.oy, Math.max(1, d.k * d.k * 640), 0, Math.PI * 2);
    g.clip();
    drawBG(g, BG.dali, ox);
    g.restore();
    if (d.k < 1) {
      g.strokeStyle = "#ffd23f";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(d.ox - ox, d.oy, d.k * d.k * 640, 0, Math.PI * 2);
      g.stroke();
    }
  }
  const PL = session.G.pool;
  let poolR = 0;
  if (PL && PL.k > 0) {
    poolR = Math.max(1, PL.k * PL.k * 640);
    g.save();
    g.beginPath();
    g.arc(PL.ox - ox, PL.oy, poolR, 0, Math.PI * 2);
    g.clip();
    drawBG(g, BG.pool, ox);
    g.restore();
    if (PL.k < 1) {
      g.strokeStyle = "#7fd3f7";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(PL.ox - ox, PL.oy, poolR, 0, Math.PI * 2);
      g.stroke();
    }
  }
  partySync();
  drawPartyBG(g, ox, t);
  for (const tr of session.G.terrains) if (tr.kind !== "stream") drawTerrain(g, tr, ox, t);
  for (const e of session.G.fighters) {
    if (e.inWater || e.alive === false) continue;
    g.fillStyle = "rgba(0,0,0,.28)";
    const sy = surfaceBelow(cx(e), e.y + e.h - 2);
    const sw = Math.max(6, 14 - Math.round((sy - e.y - e.h) / 8));
    g.fillRect(Math.round(cx(e) - ox - sw / 2), sy - 1, sw, 2);
  }
  const order = session.G.fighters
    .slice()
    .sort((a, b) => (a === session.G.player) - (b === session.G.player));
  for (const e of order) {
    if (e.alive === false) continue;
    if (e.koT > 0 && e.kind === "teacher" && Math.floor(t * 10) % 2) continue;
    const oy = e.y,
      swimH =
        e.inWater &&
        e.onGround &&
        Math.abs(e.y + e.h - GROUND_Y) < 3 &&
        e.kind === "teacher" &&
        (e.swimD || (Math.abs(e.vx) > 15 && !(e.atkT > 0 || e.cast > 0 || e.pp || e.channel)));
    if (swimH) {
      drawSwimmer(g, e, ox, t);
    } else {
      if (e.inWater) e.y += 13 + Math.round(Math.sin(t * 4 + e.x * 0.1));
      drawFighter(g, e, ox, t);
      if (e.inWater) {
        const sx = Math.round(cx(e) - ox),
          rr = 6 + ((t * 14 + e.x) % 8);
        g.globalAlpha = 0.6 * (1 - (rr - 6) / 8);
        g.strokeStyle = "#e8f8ff";
        g.lineWidth = 1;
        g.beginPath();
        g.ellipse(sx, GROUND_Y - 12, rr + 4, 2, 0, 0, Math.PI * 2);
        g.stroke();
        g.globalAlpha = 1;
      }
    }
    e.y = oy;
  }
  drawXJFx(g, ox, t);
  drawTQFx(g, ox, t);
  drawCZFx(g, ox, t);
  drawCCFx(g, ox, t);
  if (session.G.story) drawStoryWorld(g, ox, t);
  if (PL && PL.k > 0) {
    g.save();
    g.beginPath();
    g.arc(PL.ox - ox, PL.oy, poolR, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = "rgba(40,140,215,.6)";
    g.fillRect(0, GROUND_Y - 12, W, H - GROUND_Y + 12);
    g.fillStyle = "rgba(180,230,255,.9)";
    for (let x = 0; x < W; x += 4) {
      const yy = GROUND_Y - 12 + Math.round(Math.sin((x + ox) * 0.08 + t * 4) * 1.2);
      g.fillRect(x, yy, 3, 1);
    }
    g.fillStyle = "rgba(255,255,255,.7)";
    for (let i = 0; i < 14; i++) {
      const xx = (i * 73 + t * 30) % W;
      g.fillRect(Math.round(xx), GROUND_Y - 8 + (i % 3) * 2, 4, 1);
    }
    for (const w of session.G.waves) {
      const x = Math.round(w.x - ox),
        h = Math.round(w.h);
      for (let r = 0; r < h; r++) {
        const ww = Math.round(10 + (h - r) * 0.5);
        g.fillStyle = r < 3 ? "#ffffff" : r < 6 ? "#9fdcff" : "#2f8fd6";
        g.fillRect(
          w.dir > 0 ? x - ww + Math.round(r * 0.2) : x - Math.round(r * 0.2),
          GROUND_Y - h + r,
          ww,
          1,
        );
      }
      g.fillStyle = "#ffffff";
      g.fillRect(w.dir > 0 ? x : x - 4, GROUND_Y - h - 2, 4, 3);
    }
    g.restore();
  }
  for (const tr of session.G.terrains) if (tr.kind === "stream") drawTerrain(g, tr, ox, t);
  for (const e of session.G.fighters) {
    if (e.rootT > 0 && !(e.rootT < 0.4 && Math.floor(t * 12) % 2)) {
      const X = Math.round(e.x - ox) - 10,
        Y = Math.round(e.y) - 8;
      drawRoot(g, X - 1, Y + 1, e.w + 22, e.h + 10, "#1d4a6e", 3);
      drawRoot(g, X, Y, e.w + 22, e.h + 10, "#9fe8ff", 2);
    }
    if (e.foamT > 0) {
      const k = Math.min(1, (3 - e.foamT) / 1.2),
        n = Math.round(3 + k * 9);
      for (let i = 0; i < n; i++) {
        const a = i * 2.4,
          rx = Math.round(cx(e) - ox + Math.cos(a) * (e.w / 2 + 1) * ((i % 3) / 2 + 0.3)),
          ry = Math.round(e.y + e.h * 0.5 + Math.sin(a * 1.3) * e.h * 0.42);
        pcircle(g, rx, ry, 2 + (i % 3), "#ffffff");
        g.fillStyle = "#d6ebf7";
        g.fillRect(rx - 1, ry + 2, 3, 1);
      }
    }
  }
  for (const e of session.G.fighters)
    if (e.channel) {
      const f = e.face,
        x0 = f > 0 ? Math.round(e.x + e.w - ox) : Math.round(e.x - ox),
        y0 = Math.round(e.y + 9),
        L = 150,
        ct = e.channel.t,
        pulse = 0.5 + 0.5 * Math.sin(session.G.t * 30);
      const gr = g.createLinearGradient(x0, 0, x0 + f * L, 0);
      gr.addColorStop(0, "rgba(255,110,165," + (0.6 + 0.2 * pulse) + ")");
      gr.addColorStop(0.6, "rgba(255,80,140,.3)");
      gr.addColorStop(1, "rgba(255,90,140,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(x0, y0 - 3);
      g.lineTo(x0 + f * L, y0 - 28);
      g.lineTo(x0 + f * L, y0 + 30);
      g.lineTo(x0, y0 + 5);
      g.closePath();
      g.fill();
      for (let k = 0; k < 7; k++) {
        const r = ((session.G.t * 210 + k * 23) % L) + 4,
          al = 1 - r / L;
        g.globalAlpha = al * 0.95;
        g.strokeStyle = k % 3 === 0 ? "#ffffff" : k % 3 === 1 ? "#ff7aa8" : "#ffd23f";
        g.lineWidth = r < 40 ? 3 : 2;
        g.beginPath();
        const sp = 0.22 + 0.28 * (r / L);
        g.arc(x0, y0 + 1, r, f > 0 ? -sp : Math.PI - sp, f > 0 ? sp : Math.PI + sp);
        g.stroke();
      }
      g.globalAlpha = 0.9;
      for (let k = 0; k < 10; k++) {
        const rr = (session.G.t * 420 + k * 37) % L,
          yy = y0 + 1 + Math.sin(k * 7.3) * (4 + rr * 0.17);
        g.fillStyle = k % 2 ? "#ffffff" : "#ffc0d8";
        g.fillRect(Math.round(x0 + f * rr) - (f > 0 ? 0 : 8), Math.round(yy), 8, 1);
      }
      const mr = 3 + ((session.G.t * 40) % 8);
      g.globalAlpha = 0.8;
      g.strokeStyle = "#ffffff";
      g.lineWidth = 1;
      g.beginPath();
      g.arc(x0, y0 + 1, mr, 0, Math.PI * 2);
      g.stroke();
      if (Math.floor(session.G.t * 8) % 2) {
        txt(g, "！！", x0 + f * 10, y0 - 16, "#ff5a8a", 10, "center");
      }
      g.globalAlpha = 1;
      g.fillStyle = "rgba(255,90,140,.9)";
      g.fillRect(
        x0 + (f > 0 ? 0 : -Math.round(L * Math.min(1, ct / 3))),
        Math.round(e.y) - 6,
        Math.round(L * Math.min(1, ct / 3)),
        2,
      );
      for (const t of enemiesOf(e))
        if (t.pinT > 0) {
          const tx = Math.round(cx(t) - ox),
            ty = Math.round(t.y + t.h / 2),
            rr = 6 + ((session.G.t * 60) % 14);
          g.globalAlpha = 1 - (rr - 6) / 14;
          g.strokeStyle = "#ff7aa8";
          g.lineWidth = 2;
          g.beginPath();
          g.arc(tx, ty, rr, 0, Math.PI * 2);
          g.stroke();
          g.globalAlpha = 1;
        }
    }
  for (const e of session.G.fighters)
    if (e.pp && e.pp.ball && e.pp.ball.x != null) {
      const b = e.pp.ball,
        n = e.pp.hits,
        hot = n >= 4,
        fire = n >= 7;
      const c1 = fire ? "#ff3a2a" : hot ? "#ff8a2a" : "#ffe9a0",
        c2 = fire ? "#ffd23f" : "#ffffff";
      for (let i = 1; i < b.tr.length; i++) {
        const k = i / b.tr.length;
        g.globalAlpha = k * 0.55;
        pline(
          g,
          b.tr[i - 1][0] - ox,
          b.tr[i - 1][1],
          b.tr[i][0] - ox,
          b.tr[i][1],
          Math.max(1, Math.round(k * (hot ? 5 : 3))),
          c1,
        );
        g.globalAlpha = k;
        pline(g, b.tr[i - 1][0] - ox, b.tr[i - 1][1], b.tr[i][0] - ox, b.tr[i][1], 1, c2);
      }
      g.globalAlpha = 0.35;
      pcircle(g, Math.round(b.x - ox), Math.round(b.y), hot ? 5 : 4, c1);
      g.globalAlpha = 1;
      g.fillStyle = "rgba(0,0,0,.25)";
      g.fillRect(Math.round(b.x - ox) - 1, GROUND_Y - 1, 3, 1);
      pcircle(g, Math.round(b.x - ox), Math.round(b.y), 2, "#ffffff");
      g.fillStyle = hot ? "#ff8a2a" : "#ffd8a0";
      g.fillRect(Math.round(b.x - ox), Math.round(b.y) + 1, 2, 1);
      if (e === session.G.player) {
        g.globalAlpha = 0.25;
        g.strokeStyle = "#ffe0b0";
        g.setLineDash([3, 3]);
        g.beginPath();
        g.ellipse(Math.round(cx(e) - ox), GROUND_Y - 1, PP_RANGE, 6, 0, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        g.globalAlpha = 1;
      }
      if (e.ppSwing > 0) {
        const px = Math.round(cx(e) - ox) + e.face * 14,
          py = Math.round(e.y + 11);
        g.globalAlpha = e.ppSwing / 0.12;
        g.strokeStyle = "#ffffff";
        g.lineWidth = 2;
        g.beginPath();
        g.arc(
          px - e.face * 4,
          py,
          9,
          e.face > 0 ? -1.2 : Math.PI - 1.2 + 2.4 - 2.4,
          e.face > 0 ? 1.2 : Math.PI + 1.2,
        );
        g.stroke();
        g.globalAlpha = 1;
      }
      if (e.pp.hits > 1)
        txt(g, "×" + e.pp.hits, Math.round(cx(e) - ox), Math.round(e.y) - 18, "#ffe0b0", 8, "center");
    }
  for (const pl of session.G.pillars) {
    if (!pl.h) continue;
    const x = Math.round(pl.x - ox),
      h = Math.round(pl.h),
      y = Math.round(pl.base - h);
    g.fillStyle = "#d8d2c0";
    g.fillRect(x - 7, y + 3, 14, h - 3);
    g.fillStyle = "#b9b2a0";
    g.fillRect(x + 3, y + 3, 4, h - 3);
    g.fillStyle = "#efeadb";
    g.fillRect(x - 6, y + 3, 2, h - 3);
    for (let i = -4; i <= 4; i += 4) {
      g.fillStyle = "#a8a090";
      g.fillRect(x + i, y + 5, 1, Math.max(0, h - 8));
    }
    g.fillStyle = "#efeadb";
    g.fillRect(x - 9, y, 18, 3);
    g.fillStyle = "#a8a090";
    g.fillRect(x - 9, y + 3, 18, 1);
    if (h > 20) txt(g, pl.lb[0], x, y + 8, "#5a4a30", 9, "center");
  }
  for (const h of session.G.hands) {
    const tg = h.target,
      k = h.t;
    const X = Math.round(cx(tg) - ox),
      dy = k < 0.3 ? -60 + k * 40 : k < 0.45 ? -48 + ((k - 0.3) / 0.15) * 36 : -12 - (k - 0.45) * 80;
    const Y = Math.round(tg.y + dy),
      closed = k >= 0.4;
    g.globalAlpha = Math.min(0.7, k * 3) * (k > 0.75 ? (0.9 - k) / 0.15 : 1);
    const c = "#fff3c8",
      d = "#e8c878";
    g.fillStyle = c;
    g.fillRect(X - 8, Y, 16, 12);
    g.fillStyle = d;
    g.fillRect(X - 8, Y + 11, 16, 1);
    if (closed) {
      g.fillStyle = c;
      g.fillRect(X - 8, Y + 12, 16, 5);
      g.fillStyle = d;
      for (let i = 0; i < 4; i++) g.fillRect(X - 7 + i * 4, Y + 13, 1, 4);
    } else {
      for (let i = 0; i < 4; i++) {
        g.fillStyle = c;
        g.fillRect(X - 8 + i * 4, Y + 12, 3, 8);
        g.fillStyle = d;
        g.fillRect(X - 8 + i * 4, Y + 19, 3, 1);
      }
      g.fillStyle = c;
      g.fillRect(X + 8, Y + 2, 5, 4);
    }
    g.fillStyle = c;
    g.fillRect(X - 5, Y - 10, 10, 10);
    g.globalAlpha = 1;
  }
  for (const e of session.G.fighters) {
    const X = Math.round(cx(e) - ox);
    if (e.jailT > 0) {
      const y0 = Math.round(e.y) - 4,
        h = e.h + 6;
      g.fillStyle = "#55585e";
      g.fillRect(X - 12, y0, 24, 2);
      g.fillRect(X - 12, y0 + h - 2, 24, 2);
      for (let i = -11; i <= 11; i += 4) {
        g.fillStyle = "#8a8e96";
        g.fillRect(X + i, y0, 2, h);
      }
      txt(g, "監禁 " + e.jailT.toFixed(1), X, y0 - 10, "#cfd3da", 8, "center");
    }
    if (e.pinT > 0 && e.jailT <= 0) {
      g.fillStyle = "#c9c9c9";
      g.fillRect(X - 1, Math.round(e.y) - 8, 2, 8);
      g.fillStyle = "#e23b3b";
      g.fillRect(X - 3, Math.round(e.y) - 11, 6, 3);
    }
    if (e.silenceT > 0) {
      const Y = Math.round(e.y) - (e.jailT > 0 ? 24 : 18);
      g.fillStyle = "#3a2a6a";
      g.fillRect(X - 14, Y, 28, 10);
      txt(g, "沒收 " + Math.ceil(e.silenceT), X, Y + 1, "#ffd23f", 7, "center");
    }
  }
  if (session.G.exec) {
    const X = session.G.exec,
      tx = Math.round(cx(X.target) - ox),
      ty = Math.round(X.target.y) - 24;
    txt(
      g,
      "死刑 " + X.t.toFixed(1),
      tx,
      ty,
      Math.floor(session.G.t * 6) % 2 ? "#ff2020" : "#ffffff",
      9,
      "center",
    );
    g.globalAlpha = 0.35 + Math.sin(session.G.t * 10) * 0.15;
    g.strokeStyle = "#ff2020";
    g.lineWidth = 2;
    g.strokeRect(
      Math.round(X.caster.x - ox) - 3,
      Math.round(X.caster.y) - 3,
      X.caster.w + 6,
      X.caster.h + 6,
    );
    g.globalAlpha = 1;
  }
  for (const f of session.G.fx)
    if (f.type === "streak") {
      const k0 = f.life / f.max;
      for (let i = 1; i < f.pts.length; i++) {
        const k = i / f.pts.length;
        g.globalAlpha = k * k0 * 0.6;
        pline(
          g,
          f.pts[i - 1][0] - ox,
          f.pts[i - 1][1],
          f.pts[i][0] - ox,
          f.pts[i][1],
          Math.max(1, Math.round(k * 4)),
          "#5fd0ff",
        );
        g.globalAlpha = k * k0;
        pline(g, f.pts[i - 1][0] - ox, f.pts[i - 1][1], f.pts[i][0] - ox, f.pts[i][1], 1, "#ffffff");
      }
      g.globalAlpha = 1;
    }
  for (const sw of session.G.swords) {
    const x = Math.round(sw.x - ox),
      y = Math.round(sw.y);
    const a =
      sw.slashT > 0
        ? (-1.4 + (1 - sw.slashT / 0.2) * 2.8) * sw.dir
        : Math.sin(session.G.t * 6) * 0.4 - 1.57 + (sw.owner.face > 0 ? 0 : 0);
    const ux = Math.cos(a),
      uy = Math.sin(a),
      bx = x,
      by2 = y + 12;
    if (sw.slashT > 0) {
      g.globalAlpha = 0.45;
      for (let k = 0; k < 8; k++) {
        const aa = (-1.4 + k * 0.35) * sw.dir;
        g.fillStyle = "#cfd9ff";
        g.fillRect(Math.round(bx + Math.cos(aa) * 16), Math.round(by2 + Math.sin(aa) * 16), 2, 2);
      }
      g.globalAlpha = 1;
    }
    pline(g, bx, by2, bx + ux * 16, by2 + uy * 16, 2, "#dfe6ee");
    pline(g, bx + ux * 2, by2 + uy * 2, bx + ux * 15, by2 + uy * 15, 1, "#ffffff");
    pline(g, bx - uy * 3, by2 + ux * 3, bx + uy * 3, by2 - ux * 3, 1, "#d9b44a");
    pline(g, bx, by2, bx - ux * 4, by2 - uy * 4, 2, "#5a3a22");
  }
  for (const e of session.G.fighters) {
    if (e.essay) {
      const X = Math.round(cx(e) - ox),
        Y = Math.round(e.y) - 30,
        es = e.essay;
      g.fillStyle = "#000";
      g.fillRect(X - 16, Y - 1, 9, 11);
      g.fillStyle = "#fffdf2";
      g.fillRect(X - 15, Y, 7, 9);
      g.fillStyle = "#9aa";
      for (let i = 0; i < 3; i++) g.fillRect(X - 14, Y + 2 + i * 2, 5, 1);
      const hot = es.t > 8 && Math.floor(session.G.t * 8) % 2;
      txt(g, es.t.toFixed(1) + "s", X - 5, Y - 1, "#ffd23f", 8);
      txt(g, "+" + essayDmg(es.t), X - 5, Y + 7, hot ? "#ffffff" : "#ff5a5a", 8);
    }
    if (e.soup) {
      const X = Math.round(cx(e) - ox),
        Y = Math.round(e.y) - (e.essay ? 56 : e.weakT > 0 ? 44 : 30);
      g.fillStyle = "#3a1a10";
      g.fillRect(X - 9, Y + 2, 18, 1);
      g.fillRect(X - 8, Y + 3, 16, 4);
      g.fillRect(X - 5, Y + 7, 10, 2);
      g.fillStyle = "#ffffff";
      g.fillRect(X - 8, Y + 3, 16, 3);
      g.fillRect(X - 7, Y + 6, 14, 1);
      g.fillRect(X - 4, Y + 7, 8, 1);
      g.fillStyle = "#d23a2a";
      g.fillRect(X - 8, Y + 5, 16, 1);
      g.fillStyle = "#f2b13a";
      g.fillRect(X - 8, Y + 2, 16, 1);
      g.fillStyle = "#e07a2a";
      g.fillRect(X - 3, Y + 2, 2, 1);
      g.globalAlpha = 0.85;
      g.fillStyle = "#ffffff";
      const st = Math.floor(session.G.t * 6) % 2;
      for (const [a, h] of [
        [-4, 4],
        [0, 6],
        [4, 4],
      ]) {
        g.fillRect(X + a + st, Y - h, 1, h - 1);
        g.fillRect(X + a + 1 - st, Y - h - 2, 1, 2);
      }
      g.globalAlpha = 1;
      txt(g, Math.ceil(e.soup.t) + "s", X + 11, Y + 1, "#ffd27a", 8);
    }
    if (e.weakT > 0) {
      const X = Math.round(cx(e) - ox),
        Y = Math.round(e.y) - (e.essay ? 44 : 30);
      g.fillStyle = "#7e1f26";
      g.fillRect(X - 12, Y - 1, 24, 10);
      g.fillStyle = "#d92d2d";
      g.fillRect(X - 11, Y, 22, 8);
      txt(g, "死當39%", X, Y, "#fff", 7, "center");
    }
  }
  for (const f of session.G.foams) {
    const fade = f.t < 0.3 ? f.t / 0.3 : 1;
    for (const c of f.clouds) {
      const k = Math.min(1, Math.max(0, (f.el - c.pop) / 0.12)) * fade;
      if (k <= 0) continue;
      const r = Math.max(1, Math.round(c.r * k + c.kick)),
        px = Math.round(c.x - ox),
        py = Math.round(c.y + Math.sin(session.G.t * 5 + c.ph) * 1.2);
      pcircle(g, px - r + 1, py + 1, r, "#5f8fb2");
      pcircle(g, px + r - 1, py + 1, r, "#5f8fb2");
      pcircle(g, px, py, r + 1, "#5f8fb2");
      pcircle(g, px - r + 1, py + 1, Math.max(1, r - 1), "#e2f0fa");
      pcircle(g, px + r - 1, py + 1, Math.max(1, r - 1), "#e2f0fa");
      pcircle(g, px, py, r, "#ffffff");
      g.fillStyle = "#b9d6ea";
      g.fillRect(px - r, py + r, r * 2 + 1, 1);
      g.fillStyle = "#ffffff";
      if (c.kick > 0.5) g.fillRect(px - 1, py - r - 2, 2, 1);
    }
  }
  for (const f of session.G.fx)
    if (f.type === "dice") {
      const k = 1 - f.life / f.max,
        sz = 10 + Math.min(1, k * 4) * 12;
      drawDie(g, f.x - ox, f.y - 6 - k * 18, f.n, sz, 0, Math.min(1, (f.life / f.max) * 2.5));
    }
  for (const f of session.G.fx)
    if (f.type === "graph") {
      const a = Math.min(1, (f.life / f.max) * 2);
      g.globalAlpha = a * 0.5;
      g.fillStyle = "#ffffff";
      const xs = f.pts.map((q) => q[0]),
        x0 = Math.min(...xs) - 8,
        x1 = Math.max(...xs) + 8;
      g.fillRect(Math.round(x0 - ox), Math.round(f.oy), Math.round(x1 - x0), 1);
      g.fillRect(Math.round(f.ox - ox), Math.round(f.oy) - 40, 1, 60);
      g.globalAlpha = a;
      for (let i = 0; i < f.pts.length - 1; i++)
        pline(g, f.pts[i][0] - ox, f.pts[i][1], f.pts[i + 1][0] - ox, f.pts[i + 1][1], 2, "#7ad7ff");
      const mid = f.pts[Math.floor(f.pts.length / 2)];
      let my = Math.min(...f.pts.map((q) => q[1])) - 14;
      txt(g, f.label, Math.round(mid[0] - ox), Math.max(44, Math.round(my)), "#9fe8ff", 10, "center");
      g.globalAlpha = 1;
    }
  for (const M of session.G.mkts || []) {
    const X = Math.round(M.x - ox),
      Y = Math.round(M.y),
      k = Math.min(1, M.t / 0.35),
      a = M.t > 0.6 ? Math.max(0, (0.9 - M.t) / 0.3) : 1;
    g.globalAlpha = a;
    pline(g, X - 50, Y - 60, X - 50 + 100 * k, Y - 60 + 60 * k, 2, "#ff8a8a");
    pline(g, X - 50, Y, X - 50 + 100 * k, Y - 60 * k, 2, "#9fd8ff");
    txt(g, "S", X + 52, Y - 66, "#9fd8ff", 8);
    txt(g, "D", X + 52, Y - 4, "#ff8a8a", 8);
    if (k >= 1) {
      g.fillStyle = "#ffd23f";
      g.fillRect(X - 3, Y - 33, 6, 6);
      g.globalAlpha = a * 0.25;
      g.beginPath();
      g.arc(X, Y - 30, 120 * (M.t < 0.5 ? (M.t - 0.35) / 0.15 : 1), 0, Math.PI * 2);
      g.fillStyle = "#ffd23f";
      g.fill();
      g.globalAlpha = a;
      txt(g, "均衡", X, Y - 46, "#ffd23f", 8, "center");
    }
    g.globalAlpha = 1;
  }
  if (session.G.crash) {
    const C = session.G.crash,
      k = Math.min(1, C.t / 0.55),
      a = C.t > 1 ? Math.max(0, (1.3 - C.t) / 0.3) : 1;
    g.globalAlpha = a * 0.25;
    g.fillStyle = "#ff2020";
    g.fillRect(0, 0, W, H);
    g.globalAlpha = a;
    const pts = [
        [0, 40],
        [60, 60],
        [110, 50],
        [170, 110],
        [220, 95],
        [290, 170],
        [340, 160],
        [420, 240],
        [W, 270],
      ],
      n = Math.max(1, Math.floor(k * (pts.length - 1)));
    for (let i = 1; i <= n; i++) {
      const A = pts[i - 1],
        B = pts[i];
      pline(g, A[0], A[1], B[0], B[1], 5, "#14121f");
      pline(g, A[0], A[1], B[0], B[1], 3, "#ff3a3a");
    }
    if (k >= 1) {
      const B = pts[pts.length - 1];
      txt(g, "▼ -99.9%", W - 90, H - 40, "#ff4a4a", 14);
    }
    g.globalAlpha = 1;
  }
  for (const B of session.G.booths || []) {
    const X = Math.round(B.x - ox),
      Y = Math.round(B.y),
      a = Math.min(1, B.t * 2);
    g.globalAlpha = a * (0.18 + 0.06 * Math.sin(session.G.t * 6));
    g.fillStyle = "#9fd8ff";
    g.beginPath();
    g.ellipse(X, Y - 2, 62, 10, 0, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = a * 0.7;
    g.strokeStyle = "#9fd8ff";
    g.lineWidth = 1;
    g.stroke();
    g.globalAlpha = a;
    g.fillStyle = "#14121f";
    g.fillRect(X - 8, Y - 13, 16, 13);
    g.fillStyle = "#ffffff";
    g.fillRect(X - 7, Y - 12, 14, 11);
    g.fillStyle = "#3a6ad8";
    g.fillRect(X - 7, Y - 8, 14, 3);
    g.fillStyle = "#14121f";
    g.fillRect(X - 4, Y - 12, 8, 1);
    g.fillStyle = "#f6f0d8";
    g.fillRect(X - 2, Y - 16 - Math.round((session.G.t * 20) % 4), 4, 5);
    txt(g, "投票所", X, Y - 28, "#9fd8ff", 7, "center");
    g.globalAlpha = 1;
  }
  for (const f of session.G.fx) {
    if (f.type === "mnghost") {
      g.globalAlpha = (f.life / f.max) * 0.45;
      g.fillStyle = "#ff9ac8";
      const gx = Math.round(f.x - ox),
        gy = Math.round(f.y);
      g.fillRect(gx - 1, gy - 6, 16, 7);
      g.fillRect(gx, gy, 14, 12);
      g.fillRect(gx - 2, gy + 12, 18, 20);
      g.globalAlpha = 1;
    } else if (f.type === "mnslash") {
      g.globalAlpha = f.life / f.max;
      g.fillStyle = "#ffffff";
      const sx = Math.round(f.x - ox),
        sy = Math.round(f.y);
      for (let i = 0; i < 8; i++) g.fillRect(sx - 4 * f.dir + i * f.dir, sy - 4 + i, 1, 2);
      g.globalAlpha = 1;
    }
  }
  for (const f of session.G.fx)
    if (f.type === "ring") {
      const k = 1 - f.life / f.maxL;
      g.globalAlpha = Math.max(0, f.life / f.maxL);
      g.strokeStyle = f.col;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(Math.round(f.x - ox), Math.round(f.y), f.max * k, 0, Math.PI * 2);
      g.stroke();
      g.globalAlpha = 1;
    }
  for (const p of session.G.projs) {
    const x = Math.round(p.x - ox),
      y = Math.round(p.y);
    if (MN_T.has(p.type)) {
      drawMNProj(g, p, x, y, t);
      continue;
    }
    if (XJ_T.has(p.type)) {
      drawXJProj(g, p, x, y, t);
      continue;
    }
    if (TQ_T.has(p.type)) {
      drawTQProj(g, p, x, y, t);
      continue;
    }
    if (CZ_T.has(p.type)) {
      drawCZProj(g, p, x, y, t);
      continue;
    }
    if (CC_T.has(p.type)) {
      drawCCProj(g, p, x, y, t);
      continue;
    }
    if (p.type === "cash") {
      for (let k = 0; k < 3; k++) {
        const yy = y + k * 2 - 2,
          xx = x + (k - 1) * 2;
        g.fillStyle = "#14121f";
        g.fillRect(xx - 1, yy - 1, p.w + 2, p.h + 2);
        g.fillStyle = "#bfe8a0";
        g.fillRect(xx, yy, p.w, p.h);
        g.fillStyle = "#5aa040";
        g.fillRect(xx + 1, yy + 1, p.w - 2, 1);
        g.fillRect(xx + 1, yy + p.h - 2, p.w - 2, 1);
        g.fillStyle = "#5aa040";
        g.fillRect(xx + p.w / 2 - 2, yy + 2, 4, p.h - 4);
      }
      continue;
    }
    if (p.type === "ballot") {
      g.fillStyle = "#14121f";
      g.fillRect(x - 1, y - 1, p.w + 2, p.h + 2);
      g.fillStyle = "#ffffff";
      g.fillRect(x, y, p.w, p.h);
      g.fillStyle = "#3a6ad8";
      g.fillRect(x, y + 4, p.w, 2);
      g.fillStyle = "#14121f";
      g.fillRect(x + 3, y, 4, 1);
      continue;
    }
    if (p.type === "text") {
      g.fillStyle = "#3a1a10";
      g.fillRect(x, y + 1, p.w, p.h - 2);
      g.fillRect(x + 1, y, p.w - 2, p.h);
      g.fillStyle = "#fff6d8";
      g.fillRect(x + 1, y + 1, p.w - 2, p.h - 2);
      g.fillStyle = "#ffd23f";
      g.fillRect(x + 1, y + p.h - 3, p.w - 2, 2);
      const tx = p.vx > 0 ? x : x + p.w - 4;
      g.fillStyle = "#3a1a10";
      g.fillRect(tx, y + p.h, 4, 2);
      g.fillStyle = "#fff6d8";
      g.fillRect(tx + 1, y + p.h - 1, 2, 2);
      g.font = "11px " + FONT;
      g.textAlign = "left";
      g.textBaseline = "middle";
      g.fillStyle = "#c2361b";
      g.fillText(p.text, x + 4, y + p.h / 2 + 0.5);
    } else if (
      p.type === "shuttle" &&
      p.tr &&
      p.tr.length > 1 &&
      (() => {
        for (let i = 1; i < p.tr.length; i++) {
          const k = i / p.tr.length;
          g.globalAlpha = k * 0.5;
          pline(
            g,
            p.tr[i - 1][0] - ox,
            p.tr[i - 1][1],
            p.tr[i][0] - ox,
            p.tr[i][1],
            Math.max(1, Math.round(k * 5)),
            "#5fd0ff",
          );
          g.globalAlpha = k;
          pline(
            g,
            p.tr[i - 1][0] - ox,
            p.tr[i - 1][1],
            p.tr[i][0] - ox,
            p.tr[i][1],
            Math.max(1, Math.round(k * 2)),
            "#ffffff",
          );
        }
        g.globalAlpha = 1;
        return false;
      })()
    ) {
    } else if (p.type === "shuttle") {
      const a = Math.atan2(p.vy, p.vx),
        ux = Math.cos(a),
        uy = Math.sin(a),
        cxp = x + 3,
        cyp = y + 3;
      g.fillStyle = "#e8c08a";
      g.fillRect(Math.round(cxp + ux * 2) - 1, Math.round(cyp + uy * 2) - 1, 3, 3);
      pline(g, cxp, cyp, cxp - ux * 7 - uy * 3, cyp - uy * 7 + ux * 3, 1, "#ffffff");
      pline(g, cxp, cyp, cxp - ux * 7 + uy * 3, cyp - uy * 7 - ux * 3, 1, "#ffffff");
      pline(g, cxp, cyp, cxp - ux * 8, cyp - uy * 8, 1, "#e8e8e8");
    } else if (p.type === "dice") {
      drawDie(g, x + 5, y + 5, p.face, 10, p.rot);
    } else if (p.type === "bball") {
      pcircle(g, x + 4, y + 4, 4, "#e8761e");
      g.fillStyle = "#2a1a10";
      const c = Math.cos(p.rot),
        s2 = Math.sin(p.rot);
      pline(g, x + 4 - c * 4, y + 4 - s2 * 4, x + 4 + c * 4, y + 4 + s2 * 4, 1, "#2a1a10");
      pline(g, x + 4 + s2 * 4, y + 4 - c * 4, x + 4 - s2 * 4, y + 4 + c * 4, 1, "#2a1a10");
      g.fillStyle = "#ffb070";
      g.fillRect(x + 2, y + 1, 2, 1);
    } else if (p.type === "ppmiss") {
      pcircle(g, x, Math.round(p.y), 2, "#ffffff");
      g.globalAlpha = 0.4;
      pcircle(g, x, Math.round(p.y), 4, "#ffe9a0");
      g.globalAlpha = 1;
    } else if (p.type === "ppdrop") {
      g.globalAlpha = Math.min(1, p.life * 2);
      pcircle(g, x, Math.round(p.y), 2, "#ffffff");
      g.globalAlpha = 1;
    } else if (p.type === "nag") {
      const a = Math.min(1, p.life / 0.25),
        age = 0.75 - p.life,
        sz = age < 0.08 ? 8 + (age / 0.08) * 4 : 12 - Math.min(2, age * 4);
      const cols = ["#ffb0d0", "#ffd23f", "#ffffff", "#9fe8ff"];
      g.globalAlpha = a;
      g.font = Math.round(sz) + "px " + FONT;
      g.textAlign = "center";
      g.textBaseline = "top";
      const yy = y + Math.round(Math.sin(age * 30 + p.hue * 9) * 1.5);
      g.fillStyle = "#4a0a24";
      for (const [dx, dy] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
        [1, 1],
      ])
        g.fillText(p.text, x + dx, yy + dy);
      g.fillStyle = cols[Math.floor(p.hue * 4)];
      g.fillText(p.text, x, yy);
      g.globalAlpha = 1;
    } else if (p.type === "wave") {
      const d = Math.sign(p.vx);
      g.globalAlpha = 0.7;
      for (let k = 0; k < 3; k++) {
        const ax = x + (d > 0 ? p.w - 2 - k * 5 : 2 + k * 5);
        for (let yy = 0; yy < p.h; yy += 2) {
          const off = Math.round(Math.sqrt(Math.max(0, 1 - ((yy - p.h / 2) / (p.h / 2)) ** 2)) * 4) * d;
          g.fillStyle = k === 0 ? "#fff6c8" : "#ffd23f";
          g.fillRect(ax + off, y + yy, 1, 1);
        }
      }
      g.globalAlpha = 1;
      txt(g, "退", x + p.w / 2, y + 7, "#ffd23f", 15, "center");
    } else if (p.type === "stamp") {
      g.fillStyle = "#7e1f26";
      g.fillRect(x - 1, y - 1, p.w + 2, p.h + 2);
      g.fillStyle = "#d92d2d";
      g.fillRect(x, y, p.w, p.h);
      g.fillStyle = "#ffe2e2";
      g.fillRect(x + 1, y + 1, p.w - 2, 1);
      g.font = "7px " + FONT;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = "#fff";
      g.fillText("死", x + p.w / 2, y + 4.5);
      g.fillText("當", x + p.w / 2, y + 11.5);
    } else if (p.type === "compass") {
      if (p.arc) {
        g.globalAlpha = 0.75;
        for (const [a, b] of p.arc) {
          g.fillStyle = "#ffe08a";
          g.fillRect(Math.round(a - ox), Math.round(b), 2, 2);
        }
        g.globalAlpha = 1;
      }
      const sp = session.G.t * 20;
      g.fillStyle = "#c9c9c9";
      pline(
        g,
        x + 4,
        y + 4,
        Math.round(x + 4 + Math.cos(sp) * 6),
        Math.round(y + 4 + Math.sin(sp) * 6),
        1,
        "#d0d0d0",
      );
      pline(
        g,
        x + 4,
        y + 4,
        Math.round(x + 4 - Math.cos(sp + 0.6) * 6),
        Math.round(y + 4 - Math.sin(sp + 0.6) * 6),
        1,
        "#e23b3b",
      );
      pcircle(g, x + 4, y + 4, 2, "#555");
      if (p.arc && p.arc.length > 3)
        txt(g, "r = 3", Math.round(p.cxp - ox), Math.round(p.cyp - 4), "#ffe08a", 8, "center");
    } else if (p.type === "root") {
      drawRoot(g, x - 2, y + 2, p.w + 4, p.h, "#1d4a6e", 4);
      drawRoot(g, x, y, p.w, p.h, "#9fe8ff", 3);
    } else if (p.type === "foam") {
      const z = p.sz || 1;
      pcircle(g, x + 1, y + 1, z + 1, "#6f9cbc");
      pcircle(g, x + 1, y + 1, z, "#ffffff");
      g.fillStyle = "#cfe6f5";
      g.fillRect(x + 1 - z, y + 1 + z, z * 2 + 1, 1);
    } else {
      g.fillStyle = "#9a9a9a";
      g.fillRect(x + 2, y + 4, 1, 4);
      pcircle(g, x + 2, y + 2, 3, "#e23b3b");
      g.fillStyle = "#fff";
      g.fillRect(x + 1, y + 1, 1, 1);
    }
  }
  for (const p of session.G.parts) {
    if (p.ring) {
      const k = 1 - p.life / p.max;
      g.strokeStyle = "rgba(255,230,140," + (1 - k) + ")";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(p.x - ox, p.y, 6 + k * 34, 0, Math.PI * 2);
      g.stroke();
      continue;
    }
    g.globalAlpha = Math.min(1, (p.life / p.max) * 1.5);
    g.fillStyle = p.col;
    g.fillRect(Math.round(p.x - ox), Math.round(p.y), p.size, p.size);
  }
  g.globalAlpha = 1;
  for (const f of session.G.floats) {
    g.globalAlpha = Math.min(1, (f.life / f.max) * 2);
    txt(g, f.text, Math.round(f.x - ox), Math.round(f.y), f.col, f.size, "center");
  }
  g.globalAlpha = 1;
  g.restore();
  // HUD
  {
    const n = performance.now();
    HUD2.dt = Math.min(0.05, (n - (HUD2.last || n)) / 1000);
    HUD2.last = n;
  }
  if (session.G.story) {
    drawStoryHUD(g);
    return;
  }
  if (session.G.online) {
    drawOnlineHUD2(g);
    return;
  }
  drawSoloHUD2(g);
  return;
  const p = session.G.player,
    dm = session.G.dummy;
  pxPanel(g, 6, 4, 150, 36, "#f7c23a");
  txt(g, p.name + "　" + p.char.sub, 10, 9, "#ffd23f", 9);
  hpBar(g, 10, 19, 140, 10, p.hp / p.maxHp);
  enBar(g, 10, 32, 140, 4, p.en || 0);
  pxPanel(g, W - 156, 4, 150, 43, "#f6a5b8");
  txt(g, session.dummyAtk ? "人機（會攻擊）" : "人機（訓練）", W - 152, 9, "#ffb0b0", 9);
  hpBar(g, W - 152, 19, 140, 10, dm.hp / dm.maxHp);
  txt(g, "總傷害 " + session.G.total + "　最高連擊 " + session.G.maxCombo, W - 152, 32, "#cfd2f5", 8);
  if (session.G.combo > 1) txt(g, session.G.combo + " HIT!", 12, 44, "#ffd23f", 14);
  if (session.G.pool) {
    const P = session.G.pool;
    pxPanel(g, W / 2 - 62, d ? 44 : 24, 124, 17, "#47cdf0");
    txt(g, "游泳池 " + Math.max(0, P.t).toFixed(1) + "s", W / 2, d ? 45 : 25, "#7fd3f7", 9, "center");
    bar(g, W / 2 - 56, d ? 56 : 36, 112, 2, P.t / 12, "#7fd3f7");
  }
  if (d) {
    pxPanel(g, W / 2 - 62, 24, 124, 17, "#f7c23a");
    txt(g, "地理實察 " + Math.max(0, d.t).toFixed(1) + "s", W / 2, 25, "#ffcf73", 9, "center");
    bar(g, W / 2 - 56, 36, 112, 2, d.t / 10, "#ffcf73");
  }
  if (session.G.banner) {
    const k = session.G.banner.t;
    g.globalAlpha = Math.min(1, k * 2);
    g.fillStyle = "#14121f";
    g.fillRect(0, H / 2 - 36, W, 34);
    g.fillStyle = "#3a50c2";
    g.fillRect(0, H / 2 - 34, W, 30);
    g.fillStyle = "#7593f5";
    g.fillRect(0, H / 2 - 34, W, 12);
    g.fillStyle = "rgba(255,255,255,.4)";
    g.fillRect(0, H / 2 - 34, W, 2);
    txt(g, session.G.banner.text, W / 2, H / 2 - 30, "#ffd23f", 20, "center");
    g.globalAlpha = 1;
  }
  drawRH(g, session.G.t);
  if (session.G.court) drawCourt(g, session.G.court);
  if (session.G.cut) drawCut(g, session.G.cut);
}
