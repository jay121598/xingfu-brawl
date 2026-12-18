import { FONT, GROUND_Y, H, W, mk, pcircle } from "../engine/base.js";
import { session } from "../session.js";
import { PLATS, cx } from "../game/state.js";
import { drawTitleTag, nameCol } from "../game/cosmetics.js";
export { drawTQFx, drawTQProj, drawTX };

function drawTQProj(g, p, x, y, t) {
  if (p.type === "tvec") {
    const ox2 = p.x - x,
      ax = p.ax - ox2,
      ay = p.ay,
      bx = p.bx - ox2,
      by = p.by,
      k = Math.min(1, p.age / 0.2),
      a = p.done ? Math.max(0, 1 - (p.age - 0.22) / 0.5) : 1;
    const ex = ax + (bx - ax) * k,
      ey = ay + (by - ay) * k,
      ang = Math.atan2(by - ay, bx - ax);
    g.save();
    g.globalAlpha = a;
    g.strokeStyle = "#1a1424";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(ax, ay);
    g.lineTo(ex, ey);
    g.stroke();
    g.strokeStyle = "#ffd23f";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(ax, ay);
    g.lineTo(ex, ey);
    g.stroke();
    g.fillStyle = "#ffd23f";
    g.beginPath();
    g.moveTo(ex + Math.cos(ang) * 6, ey + Math.sin(ang) * 6);
    g.lineTo(ex + Math.cos(ang + 2.5) * 7, ey + Math.sin(ang + 2.5) * 7);
    g.lineTo(ex + Math.cos(ang - 2.5) * 7, ey + Math.sin(ang - 2.5) * 7);
    g.fill();
    pcircle(g, Math.round(ax), Math.round(ay), 3, "#ffffff");
    pcircle(g, Math.round(ax), Math.round(ay), 2, "#ffd23f");
    g.font = "8px " + FONT;
    g.textAlign = "center";
    g.textBaseline = "bottom";
    g.fillStyle = "#1a1424";
    g.fillText("AB→", (ax + bx) / 2 + 1, Math.min(ay, by) - 5);
    g.fillStyle = "#fff";
    g.fillText("AB→", (ax + bx) / 2, Math.min(ay, by) - 6);
    g.fillStyle = "#ffd23f";
    g.fillText("A", ax, ay - 6);
    g.fillText("B", bx, by - 6);
    g.restore();
    return;
  }
  if (p.type === "venn") {
    const k = Math.min(1, p.age / 0.35),
      r = 48,
      c1 = p.cx - p.dir * 26,
      c2 = p.cx + p.dir * 26,
      X = (v) => Math.round(v - (p.x - x));
    g.save();
    g.globalAlpha = p.done ? Math.max(0, 1 - (p.age - 0.35) / 0.6) : 0.35 + 0.4 * k;
    g.fillStyle = "rgba(122,215,255,.22)";
    g.beginPath();
    g.arc(X(c1), p.cy, r * k, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(159,255,176,.22)";
    g.beginPath();
    g.arc(X(c2), p.cy, r * k, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = "#7ad7ff";
    g.beginPath();
    g.arc(X(c1), p.cy, r * k, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = "#9fffb0";
    g.beginPath();
    g.arc(X(c2), p.cy, r * k, 0, Math.PI * 2);
    g.stroke();
    if (k > 0.6) {
      g.save();
      g.beginPath();
      g.arc(X(c1), p.cy, r * k, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = p.done
        ? "rgba(255,255,255,.55)"
        : "rgba(255,210,63," + (0.25 + 0.2 * Math.sin(t * 20)) + ")";
      g.beginPath();
      g.arc(X(c2), p.cy, r * k, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    g.font = "8px " + FONT;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#fff";
    g.fillText("A", X(c1) - p.dir * 24, p.cy - 26);
    g.fillText("B", X(c2) + p.dir * 24, p.cy - 26);
    g.fillStyle = "#ffd23f";
    g.fillText("∩", X(p.cx), p.cy);
    g.restore();
    return;
  }
  if (p.type === "cell") {
    const s = p.w,
      cxp = x + s / 2,
      cyp = y + s / 2,
      r = s / 2;
    pcircle(g, cxp, cyp, r, "#2f8a4a");
    pcircle(g, cxp, cyp, r - 1, "#9fffb0");
    pcircle(g, cxp + (p.gen ? 0 : 1), cyp, Math.max(1, (r / 2.6) | 0), "#3fbf6a");
    if (p.age > 0.15 && p.gen < 2) {
      g.fillStyle = "#2f8a4a";
      g.fillRect(cxp - r, cyp, s, 1);
    }
    return;
  }
  if (p.type === "plant") {
    const gy = p.gy,
      X = x + 8,
      gr = Math.min(1, p.age / 0.35),
      hh = Math.round(18 * gr),
      fade = p.life < 0.5 ? p.life / 0.5 : 1;
    g.save();
    g.globalAlpha = fade;
    g.globalAlpha = fade * (0.18 + 0.08 * Math.sin(t * 5));
    g.fillStyle = "#fff6a0";
    g.beginPath();
    g.moveTo(X - 4, gy - 60);
    g.lineTo(X + 4, gy - 60);
    g.lineTo(X + 40, gy);
    g.lineTo(X - 40, gy);
    g.fill();
    g.globalAlpha = fade;
    g.fillStyle = "#6b4a2a";
    g.fillRect(X - 5, gy - 3, 10, 3);
    g.fillStyle = "#3f9a3f";
    g.fillRect(X, gy - 3 - hh, 2, hh);
    if (hh > 6) {
      g.fillStyle = "#6fd04f";
      g.fillRect(X - 5, gy - 3 - hh + 6, 5, 3);
      g.fillRect(X + 2, gy - 3 - hh + 2, 5, 3);
      g.fillStyle = "#9fffb0";
      g.fillRect(X - 4, gy - 2 - hh + 6, 2, 1);
      g.fillRect(X + 4, gy - 2 - hh + 2, 2, 1);
    }
    if (hh > 14) {
      g.fillStyle = "#ffd23f";
      g.fillRect(X - 1, gy - 5 - hh, 4, 3);
      g.fillStyle = "#ff8ac8";
      g.fillRect(X, gy - 6 - hh, 2, 1);
    }
    g.font = "7px " + FONT;
    g.textAlign = "center";
    g.textBaseline = "bottom";
    g.fillStyle = "#fff6a0";
    if (Math.floor(t * 2) % 2) g.fillText("6CO₂+6H₂O→", X, gy - 26 - hh);
    g.restore();
    return;
  }
  if (p.type === "virus") {
    const cxp = x + 4.5,
      cyp = y + 4.5;
    g.fillStyle = "#6a1aa8";
    for (let i = 0; i < 6; i++) {
      const a = p.rot + (i * Math.PI) / 3;
      g.fillRect(Math.round(cxp + Math.cos(a) * 5) - 1, Math.round(cyp + Math.sin(a) * 5) - 1, 2, 2);
    }
    pcircle(g, cxp, cyp, 3, "#b060f0");
    g.fillStyle = "#e8c8ff";
    g.fillRect(cxp - 1, cyp - 2, 1, 1);
    return;
  }
}

function drawTQFx(g, ox, t) {
  for (const f of session.G.fx) {
    if (f.type === "fee") {
      const k = 1 - f.life / f.max;
      for (let i = 0; i < 6; i++) {
        const q = Math.min(1, Math.max(0, k * 1.4 - i * 0.08)),
          X = f.x + (f.tx - f.x) * q - ox,
          Y = f.y + (f.ty - f.y) * q - Math.sin(q * Math.PI) * 30;
        if (q <= 0 || q >= 1) continue;
        g.fillStyle = "#b8860b";
        g.fillRect(Math.round(X) - 2, Math.round(Y) - 2, 5, 5);
        g.fillStyle = "#ffd23f";
        g.fillRect(Math.round(X) - 1, Math.round(Y) - 1, 3, 3);
        g.fillStyle = "#fff6c0";
        g.fillRect(Math.round(X) - 1, Math.round(Y) - 1, 1, 1);
      }
    }
    if (f.type === "cold") {
      const k = Math.min(1, (f.max - f.life) / 0.4, f.life / 0.5);
      if (!f.funny) {
        // 冷色調＋上方深藍
        g.globalAlpha = 0.3 * k;
        g.fillStyle = "#a8dcff";
        g.fillRect(0, 0, W, H);
        const gr = g.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, "rgba(20,60,140,.55)");
        gr.addColorStop(0.5, "rgba(60,140,220,.12)");
        gr.addColorStop(1, "rgba(200,240,255,.25)");
        g.globalAlpha = k;
        g.fillStyle = gr;
        g.fillRect(0, 0, W, H);
        // 寒風
        for (let i = 0; i < 10; i++) {
          const y = ((i * 29 + 7) % (H - 40)) + 10,
            len = 30 + ((i * 17) % 40),
            x = ((t * (260 + i * 20) + i * 97) % (W + len)) - len;
          g.globalAlpha = 0.35 * k;
          g.fillStyle = "#ffffff";
          g.fillRect(Math.round(x), y, len, 1);
        }
        // 結冰地面＋冰柱
        g.globalAlpha = 0.85 * k;
        g.fillStyle = "#dff4ff";
        g.fillRect(0, GROUND_Y - 3, W, 5);
        g.fillStyle = "#9fd8ff";
        g.fillRect(0, GROUND_Y + 2, W, 2);
        g.fillStyle = "#ffffff";
        for (let x = (((-ox % 23) + 23) % 23) - 23; x < W; x += 23) g.fillRect(x, GROUND_Y - 3, 6, 1);
        for (const pl of PLATS) {
          const px = Math.round(pl.x - ox);
          g.fillStyle = "#e8f8ff";
          g.fillRect(px, pl.y - 2, pl.w, 2);
          for (let x = 3; x < pl.w - 2; x += 7) {
            const L = 3 + ((x * 7) % 5);
            g.fillStyle = "#bfe8ff";
            g.fillRect(px + x, pl.y, 2, L);
            g.fillStyle = "#ffffff";
            g.fillRect(px + x, pl.y, 1, L - 1);
          }
        }
        // 大雪
        for (let i = 0; i < 70; i++) {
          const sp = 18 + (i % 6) * 9,
            sx = (((i * 53 + t * sp * 0.6 + Math.sin(t * 1.3 + i) * 8) % W) + W) % W,
            sy = (i * 37 + t * (24 + (i % 7) * 9)) % H;
          const big = i % 5 === 0;
          g.globalAlpha = (big ? 0.95 : 0.7) * k;
          g.fillStyle = "#ffffff";
          if (big) {
            g.fillRect(Math.round(sx) - 1, Math.round(sy), 3, 1);
            g.fillRect(Math.round(sx), Math.round(sy) - 1, 1, 3);
          } else g.fillRect(Math.round(sx), Math.round(sy), 1, 1);
        }
        // 四周結霜
        g.globalAlpha = 0.9 * k;
        for (let i = 0; i < 60; i++) {
          const side = i % 4,
            q = ((i * 47) % 100) / 100,
            L = 6 + ((i * 13) % 14);
          let x, y, w, h;
          if (side === 0) {
            x = q * W;
            y = 0;
            w = 2;
            h = L;
          } else if (side === 1) {
            x = q * W;
            y = H - L;
            w = 2;
            h = L;
          } else if (side === 2) {
            x = 0;
            y = q * H;
            w = L;
            h = 2;
          } else {
            x = W - L;
            y = q * H;
            w = L;
            h = 2;
          }
          g.fillStyle = i % 3 ? "#e8f8ff" : "#9fd8ff";
          g.fillRect(Math.round(x), Math.round(y), w, h);
        }
        const vg = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
        vg.addColorStop(0, "rgba(220,245,255,0)");
        vg.addColorStop(1, "rgba(220,245,255,.55)");
        g.globalAlpha = k;
        g.fillStyle = vg;
        g.fillRect(0, 0, W, H);
        // 敵人身上結霜、吐白氣
        for (const e of session.G.fighters) {
          if (e.alive === false || e.team === f.team || e.koT > 0) continue;
          const X = Math.round(cx(e) - ox),
            Y = Math.round(e.y);
          g.globalAlpha = 0.35 * k;
          g.fillStyle = "#bfe8ff";
          g.fillRect(X - 8, Y, 16, e.h);
          g.globalAlpha = 0.9 * k;
          g.fillStyle = "#ffffff";
          g.fillRect(X - 8, Y + e.h - 3, 16, 2);
          g.fillRect(X - 6, Y - 2, 12, 1);
          for (let j = 0; j < 3; j++) {
            const ph = (t * 1.2 + j * 0.33 + e.id * 0.1) % 1;
            g.globalAlpha = (1 - ph) * 0.7 * k;
            g.fillStyle = "#ffffff";
            g.fillRect((X + e.face * (6 + ph * 10)) | 0, (Y + 8 - ph * 6) | 0, (2 + ph * 3) | 0, 2);
          }
        }
        g.globalAlpha = 1;
      } else {
        g.globalAlpha = 0.12 * k * (1 + Math.sin(t * 10));
        g.fillStyle = "#ffd23f";
        g.fillRect(0, 0, W, H);
        g.globalAlpha = 1;
      }
      if (f.max - f.life < 3.2) {
        const a = Math.min(1, (f.max - f.life) / 0.25, (3.2 - (f.max - f.life)) / 0.3);
        g.save();
        g.globalAlpha = a;
        const lines = f.joke.split("\n");
        g.font = "10px " + FONT;
        const w = Math.min(W - 20, Math.max(...lines.map((l) => g.measureText(l).width)) + 20),
          h = lines.length * 14 + 12,
          bx = (W - w) / 2,
          by = 74;
        g.fillStyle = "#0b1830";
        g.fillRect(bx, by, w, h);
        g.fillStyle = f.funny ? "#ffd23f" : "#9fdcff";
        g.fillRect(bx, by, w, 2);
        g.fillRect(bx, by + h - 2, w, 2);
        g.textAlign = "center";
        g.textBaseline = "top";
        g.fillStyle = "#fff";
        lines.forEach((l, i) => g.fillText(l, W / 2, by + 7 + i * 14));
        g.restore();
      }
    }
  }
  for (const e of session.G.fighters) {
    if (e.alive === false) continue;
    if (e.tdash) {
      const D = e.tdash;
      for (let i = D.i; i < D.pts.length; i++) {
        const vis = D.ph === 1 || D.t >= 0.06 * (i + 1);
        if (!vis) continue;
        g.save();
        g.globalAlpha = 0.32 + 0.12 * Math.sin(t * 20 + i);
        drawTX(
          g,
          Object.assign({}, e, {
            x: D.pts[i],
            y: D.y,
            ghost: 1,
            name: "",
            atkT: 0,
            cast: 0,
            tdash: null,
            hurt: 0,
          }),
          ox,
          t,
        );
        g.restore();
        g.font = "7px " + FONT;
        g.textAlign = "center";
        g.textBaseline = "bottom";
        g.fillStyle = "#8fd0ff";
        g.fillText("a" + (i + 1), Math.round(D.pts[i] + e.w / 2 - ox), Math.round(D.y) - 2);
      }
    }
    if (e.silT > 0) {
      g.font = "8px " + FONT;
      g.textAlign = "center";
      g.textBaseline = "bottom";
      g.fillStyle = "#bfe8ff";
      g.fillText("…", Math.round(cx(e) - ox), Math.round(e.y) - 12);
    }
    if (e.dbuffT > 0 && Math.floor(t * 6) % 2) {
      g.font = "7px " + FONT;
      g.textAlign = "center";
      g.textBaseline = "bottom";
      g.fillStyle = "#ffd23f";
      g.fillText("×2", Math.round(cx(e) - ox) + 10, Math.round(e.y) - 4);
    }
    if (e.virus) {
      g.fillStyle = "#b060f0";
      g.fillRect(Math.round(cx(e) - ox) - 1, Math.round(e.y) - 6, 3, 3);
    }
  }
}

// Six idle/walk poses per facing direction and palette. Names, titles and effects stay live.
const poses = new WeakMap();

function drawTX(g, e, ox, t) {
  const X = Math.round(e.x + e.w / 2 - ox),
    by = Math.round(e.y + e.h);
  const moving = e.onGround && Math.abs(e.vx) > 15,
    air = !e.onGround,
    wf = moving ? Math.floor(e.walkT * 12) % 4 : 0;
  const act = e.atkT > 0 || e.cast > 0 || !!e.tdash || !!e.metro || !!e.rpen;
  const u =
    moving && !act ? (wf % 2 === 0 ? 1 : 0) : !moving && !air && !act && Math.floor(t * 2.2) % 2 ? 1 : 0;
  if (
    !air &&
    !act &&
    !e.ghost &&
    !e.scale &&
    !e.swimPose &&
    !(e.hurt > 0) &&
    !(e.stun > 0) &&
    !(e.laughT > 0) &&
    g.globalAlpha === 1 &&
    e.pal
  ) {
    let frames = poses.get(e.pal);
    if (!frames) poses.set(e.pal, (frames = new Map()));
    const key = e.char.id + ":" + (e.face > 0 ? 6 : 0) + (moving ? 2 + wf : u);
    let frame = frames.get(key);
    if (!frame) {
      const [canvas, context] = mk(48, 56);
      paintBody(context, e, 24, 50, moving, air, wf, act, u);
      frames.set(key, canvas);
      frame = canvas;
    }
    g.drawImage(frame, X - 24, by - 50);
  } else {
    paintBody(g, e, X, by, moving, air, wf, act, u);
  }
  if (!e.name) return;
  g.font = "8px " + FONT;
  g.textAlign = "center";
  g.textBaseline = "bottom";
  const ny = by - 46 + u;
  g.fillStyle = "#000";
  g.fillText(e.name, X + 1, ny + 1);
  g.fillStyle = nameCol(e, t);
  g.fillText(e.name, X, ny);
  if (e.ttl) drawTitleTag(g, e.ttl, X, ny - 9);
}

function paintBody(g, e, X, by, moving, air, wf, act, u) {
  const id = e.char.id,
    isCC = id === "chengcheng",
    isT = id === "tim",
    isQ = id === "xiaoqi",
    isC = id === "chelsea",
    isZ = id === "zhizhi",
    LS = isC || isZ,
    fl = e.hurt > 0.08,
    PP = e.pal;
  const P = new Proxy(
      {},
      {
        get: (_, k) =>
          e.ghost ? (k === "lens" ? "#d8f0ff" : "#6ab8ff") : fl ? "#ffffff" : PP[k] || "#ff00ff",
      },
    ),
    f = e.face;
  const R = (dx, dy, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(f > 0 ? X + dx : X - dx - w, by + dy, w, h);
  };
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
  if (e.tdash) {
    b1 = -3;
    b2 = 3;
  }
  const PD = new Proxy(
    {},
    {
      get: (_, k) =>
        k === "shirt" ? P.shirtD : k === "skin" ? P.skinD : k === "cardi" ? P.cardiD : P[k],
    },
  );
  const FA = (Q) => (LS ? Q.cardi : Q.skin); // 前臂顏色（長袖＝外套）
  const sleeve = (Q, dx, dy) => {
    if (LS) R(dx, dy, 3, 3, Q.cardi);
    else if (isT || isCC) R(dx, dy, 3, 3, Q.shirt);
    else {
      R(dx, dy, 3, 2, Q.shirt);
      R(dx, dy + 2, 3, 1, Q.cuff);
    }
  };
  const arm = (Q, dx, dy, len) => {
    sleeve(Q, dx, dy);
    if (LS) {
      R(dx + 3, dy, len - 5, 3, Q.cardi);
      R(dx + len - 2, dy, 2, 3, Q.skin);
    } else R(dx + 3, dy, len - 3, 3, Q.skin);
  };
  // 背後頭髮
  if (isQ) {
    R(-7, -34 + u, 3, 13, P.hair);
    R(-6, -22 + u, 2, 2, P.hair);
    R(-5, -35 + u, 2, 3, P.hairH);
  }
  if (isC) {
    R(-7, -34 + u, 3, 9, P.hair);
    R(-6, -26 + u, 2, 2, P.hair);
  }
  if (isZ) {
    R(-7, -32 + u, 2, 6, P.hair);
    R(-8, -28 + u, 2, 3, P.hair);
  }
  // 後腳
  R(-4 + b1, -12, 4, 10 - l1, P.pantsD);
  if (isZ) {
    R(-4 + b1, -3 - l1, 4, 1, P.sock);
  }
  R(-4 + b1, -2 - l1, 5, 2, P.shoe);
  R(-4 + b1, -1 - l1, 5, 1, P.sole);
  // 遠側手
  if (e.atkT > 0) {
    const p = 1 - e.atkT / e.atkDur;
    if (e.combo < 3) {
      if (p < 0.35) {
        R(-2, -23 + u, 3, 3, LS ? PD.cardi : PD.shirt);
        R(-3, -21 + u, 3, 3, PD.skin);
      } else {
        arm(PD, 2, -22 + u + (e.combo === 2 ? 2 : 0), 9);
        R(11, -23 + u + (e.combo === 2 ? 2 : 0), 3, 4, PD.skin);
      }
    } else {
      if (p < 0.4) {
        R(-2, -24 + u, 3, 3, LS ? PD.cardi : PD.shirt);
        R(-4, -23 + u, 3, 4, PD.skin);
      } else {
        arm(PD, 2, -23 + u, 10);
        R(12, -25 + u, 3, 6, PD.skin);
        if (p < 0.8) {
          g.globalAlpha = 0.9;
          R(
            16,
            -22 + u,
            8,
            1,
            isT ? "#8fd0ff" : isQ ? "#9fffb0" : isC ? "#ff6a6a" : isCC ? "#c8ff5a" : "#ff8ac8",
          );
          g.globalAlpha = 1;
        }
      }
    }
  } else if (e.cast > 0 && e.castType === 4) {
    R(1, -24 + u, 3, 3, LS ? PD.cardi : PD.shirt);
    R(1, -33 + u, 3, 9, FA(PD));
    R(1, -35 + u, 3, 2, PD.skin);
  } else if (e.rpen) {
    arm(PD, 2, -22 + u, 10);
    R(12, -23 + u, 2, 4, PD.skin);
    R(13, -24 + u, 7, 2, "#e83a3a");
    R(19, -24 + u, 1, 2, "#ffffff");
  } else if (
    e.tdash ||
    e.metro ||
    (e.cast > 0 && (e.castType === 1 || e.castType === 2 || e.castType === 3))
  ) {
    arm(PD, 2, -22 + u, 9);
    R(11, -24 + u, 2, 6, PD.skin);
  } else if (moving) {
    const fw = [-2, 0, 2, 0][wf],
      fh = fw >> 1;
    sleeve(PD, 2, -24 + u);
    R(2 + fh, -21 + u, 3, 2, FA(PD));
    R(2 + fw, -19 + u, 3, 3, FA(PD));
    R(2 + fw, -16 + u, 3, 2, PD.skin);
  } else {
    sleeve(PD, 2, -24 + u);
    R(3, -21 + u, 2, 3, FA(PD));
    R(2, -18 + u, 3, 2, PD.skinD);
  }
  // 上衣
  if (LS) {
    R(-5, -25 + u, 11, 12, P.cardi);
    R(-5, -25 + u, 2, 12, P.cardiD);
    R(5, -24 + u, 1, 11, P.cardiD);
    R(-2, -25 + u, 5, 12, P.shirt);
    R(-5, -13 + u, 11, 1, P.cardiD);
    if (isC) {
      R(-2, -21 + u, 5, 1, P.purple);
      R(-1, -19 + u, 3, 3, P.print);
      R(0, -18 + u, 1, 1, P.shirt);
      R(0, -24 + u, 1, 1, P.neck);
      R(-4, -22 + u, 1, 2, P.patch1);
      R(4, -18 + u, 1, 2, P.patch2);
      R(-4, -16 + u, 1, 1, P.patch2);
    } else {
      R(-3, -26 + u, 7, 1, P.shirt);
      R(-2, -25 + u, 2, 2, P.shirt);
      R(2, -25 + u, 2, 2, P.shirt);
      R(0, -25 + u, 1, 1, P.skin);
      for (const yy of [-22, -19, -16]) R(0, yy + u, 1, 1, P.btn);
    }
  } else if (isCC) {
    R(-5, -25 + u, 11, 13, P.vest);
    R(-5, -25 + u, 2, 13, P.vestD);
    R(5, -24 + u, 1, 12, P.vestD);
    R(-1, -25 + u, 3, 13, P.shirt);
    R(0, -25 + u, 1, 13, P.shirtD);
    R(-4, -26 + u, 8, 1, P.collar);
    R(-3, -25 + u, 1, 3, P.collar);
    R(2, -25 + u, 1, 3, P.collar);
    R(-4, -21 + u, 3, 1, P.vestL);
    R(3, -18 + u, 2, 1, P.vestL);
    R(-4, -16 + u, 2, 1, P.vestL);
    R(-1, -20 + u, 3, 1, "#4a4a50");
    R(-1, -17 + u, 3, 1, "#4a4a50");
    R(-5, -13 + u, 11, 1, P.collar);
  } else {
    R(-5, -25 + u, 11, 12, P.shirt);
    R(-5, -25 + u, 2, 12, P.shirtD);
    R(5, -24 + u, 1, 11, P.shirtD);
    if (isT) {
      R(-5, -13 + u, 11, 1, P.shirtD);
      R(-2, -25 + u, 5, 1, P.trim);
      R(-1, -24 + u, 3, 1, P.skinD);
      R(-2, -22 + u, 6, 5, P.logo);
      R(-1, -21 + u, 1, 1, P.shirt);
      R(1, -21 + u, 1, 2, P.shirt);
      R(3, -20 + u, 1, 1, P.shirt);
      R(-1, -19 + u, 4, 1, P.shirtL);
      R(0, -23 + u, 3, 1, P.logo);
    } else {
      for (let i = -4; i <= 4; i += 2) R(i, -24 + u, 1, 11, P.stripe);
      R(-3, -26 + u, 7, 1, P.cuff);
      R(-2, -25 + u, 2, 2, P.cuff);
      R(2, -25 + u, 2, 2, P.cuff);
      R(0, -25 + u, 2, 1, P.skin);
      R(1, -24 + u, 1, 10, P.shirtD);
      for (const yy of [-22, -19, -16]) R(1, yy + u, 1, 1, P.cuff);
      R(-5, -13 + u, 11, 1, P.shirtD);
    }
  }
  // 前腳
  R(0 + b2, -12, 4, 10 - l2, P.pants);
  R(1 + b2, -11, 2, 4, P.pantsL);
  if (isCC) R(-1 + b2, -12, 1, 10 - l2, P.stripe);
  if (isZ) {
    R(0 + b2, -3 - l2, 4, 1, P.sock);
  }
  R(0 + b2, -2 - l2, 6, 2, P.shoe);
  R(0 + b2, -1 - l2, 6, 1, P.sole);
  const ln = moving && !act ? 1 : 0,
    RH = (dx, dy, w, h, c) => R(dx + ln, dy, w, h, c);
  // 頭
  RH(-4, -34 + u, 9, 8, P.skin);
  RH(-3, -26 + u, 7, 1, P.skinD);
  RH(5, -30 + u, 1, 2, P.skin);
  RH(-5, -36 + u, 10, 2, P.hair);
  RH(-4, -37 + u, 8, 1, P.hair);
  if (isT) {
    RH(-5, -34 + u, 2, 4, P.hair);
    RH(3, -35 + u, 3, 1, P.hair);
    RH(-3, -37 + u, 3, 1, P.hairH);
    RH(1, -36 + u, 2, 1, P.hairH);
    RH(-2, -31 + u, 1, 3, P.skinD);
  } else if (isQ) {
    RH(-5, -34 + u, 3, 7, P.hair);
    RH(3, -35 + u, 2, 1, P.hair);
    RH(-2, -36 + u, 3, 1, P.hairH);
    RH(-3, -29 + u, 1, 1, P.earring);
    RH(-2, -32 + u, 1, 1, P.skinD);
  } else if (isCC) {
    RH(-5, -38 + u, 10, 2, P.hair);
    RH(-5, -34 + u, 3, 6, P.hair);
    RH(-1, -34 + u, 6, 1, P.hair);
    RH(3, -33 + u, 2, 1, P.hair);
    RH(0, -33 + u, 1, 1, P.hair);
    RH(-3, -38 + u, 3, 1, P.hairH);
    RH(1, -37 + u, 3, 1, P.hairH);
  } else if (isC) {
    RH(-5, -34 + u, 3, 8, P.hair);
    RH(2, -35 + u, 4, 1, P.hair);
    RH(5, -34 + u, 1, 3, P.hair);
    RH(-1, -36 + u, 3, 1, P.hairH);
  } else {
    RH(-5, -34 + u, 2, 5, P.hair);
    RH(3, -35 + u, 2, 1, P.hair);
    RH(-2, -37 + u, 3, 1, P.hairH);
  }
  if (!isCC) {
    RH(-1, -32 + u, 3, 3, P.glass);
    RH(3, -32 + u, 3, 3, P.glass);
    RH(2, -31 + u, 1, 1, P.glass);
    RH(0, -31 + u, 1, 1, P.lens);
    RH(4, -31 + u, 1, 1, P.lens);
  } else {
    RH(0, -32 + u, 2, 1, P.hair);
    RH(4, -32 + u, 2, 1, P.hair);
  }
  if (isT) RH(-3, -31 + u, 2, 1, P.glass);
  if (e.laughT > 0) {
    RH(0, -31 + u, 2, 1, P.eye);
    RH(4, -31 + u, 2, 1, P.eye);
    if (!isC) {
      RH(1, -28 + u, 4, 2, P.mouth);
      RH(1, -28 + u, 4, 1, P.teeth);
    }
  } else {
    if (e.stun > 0) {
      RH(0, -31 + u, 1, 1, P.eye);
      RH(4, -31 + u, 1, 1, P.eye);
    } else {
      RH(1, -31 + u, 1, 1, P.eye);
      RH(5, -31 + u, 1, 1, P.eye);
    }
    if (!isC) {
      if (e.cast > 0 && e.castType === 4) {
        RH(1, -28 + u, 4, 2, P.mouth);
        RH(1, -28 + u, 4, 1, P.teeth);
      } else if (e.hurt > 0 || e.stun > 0) RH(2, -27 + u, 2, 1, P.mouth);
      else if (isT || isZ || isCC) {
        RH(1, -28 + u, 4, 1, P.mouth);
        RH(1, -28 + u, 4, 1, P.teeth);
        RH(1, -27 + u, 4, 1, P.mouth);
      } else RH(2, -27 + u, 3, 1, P.mouth);
    }
  }
  if (isC) {
    RH(-1, -29 + u, 7, 4, P.mask);
    RH(-1, -26 + u, 7, 1, P.maskD);
    RH(0, -28 + u, 6, 1, P.maskD);
    RH(-3, -30 + u, 2, 1, P.maskD);
    RH(-3, -29 + u, 1, 2, P.maskD);
  }
  // 近側手
  if (e.cast > 0 && e.castType === 4) {
    if (isT) {
      R(-7, -24 + u, 3, 3, P.shirt);
      R(-6, -32 + u, 3, 8, P.skin);
      R(-4, -35 + u, 4, 3, P.skin);
    } else if (LS) {
      R(-7, -24 + u, 3, 3, P.cardi);
      R(-7, -33 + u, 3, 9, P.cardi);
      R(-7, -35 + u, 3, 2, P.skin);
    } else {
      R(-7, -24 + u, 3, 2, P.shirt);
      R(-7, -22 + u, 3, 1, P.cuff);
      R(-7, -33 + u, 3, 9, P.skin);
    }
  } else if (act) {
    sleeve(P, -7, -24 + u);
    R(-7, -21 + u, 3, 4, FA(P));
    R(-7, -17 + u, 3, 1, LS ? P.cardiD : P.watch);
    R(-7, -16 + u, 3, 2, P.skin);
  } else if (moving) {
    const sw = [2, 0, -2, 0][wf],
      sh = sw >> 1;
    sleeve(P, -7, -24 + u);
    R(-7 + sh, -21 + u, 3, 2, FA(P));
    R(-7 + sw, -19 + u, 3, 3, FA(P));
    R(-7 + sw, -16 + u, 3, 1, LS ? P.cardiD : P.watch);
    R(-7 + sw, -15 + u, 3, 2, P.skin);
  } else {
    sleeve(P, -7, -24 + u);
    R(-7, -21 + u, 2, 4, FA(P));
    R(-7, -17 + u, 2, 1, LS ? P.cardiD : P.watch);
    R(-6, -16 + u, 2, 2, P.skin);
  }
}
