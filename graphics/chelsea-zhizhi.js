import { FONT, GROUND_Y, H, PX0, W } from "../engine/base.js";
import { partyOn } from "../game/chelsea-zhizhi.js";
import { PLATS, cx } from "../game/state.js";
import { session } from "../session.js";
export { drawCZFx, drawCZProj, drawPartyBG, drawWolfMan };

function drawCZProj(g, p, x, y, t) {
  if (p.type === "wcard") {
    g.fillStyle = "#1a1424";
    g.fillRect(x - 1, y - 1, p.w + 2, p.h + 2);
    g.fillStyle = "#ffffff";
    g.fillRect(x, y, p.w, p.h);
    g.fillStyle = "#e84a4a";
    g.fillRect(x, y, p.w, 2);
    g.font = "6px " + FONT;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#1a1424";
    g.fillText(p.word, x + p.w / 2, y + p.h / 2 + 1);
    return;
  }
  if (p.type === "note") {
    if (p.age < 0) return;
    g.fillStyle = p.col;
    g.fillRect(x + 1, y + 5, 4, 3);
    g.fillRect(x + 4, y, 1, 7);
    g.fillRect(x + 5, y, 3, 1);
    g.fillRect(x + 7, y + 1, 1, 2);
    g.fillStyle = "#ffffff";
    g.fillRect(x + 2, y + 5, 1, 1);
    g.font = "6px " + FONT;
    g.textAlign = "center";
    g.textBaseline = "bottom";
    g.fillStyle = p.col;
    g.fillText(p.syl, x + 4, y - 1);
    return;
  }
}

function drawPartyBG(g, ox, t) {
  const F = partyOn();
  if (!F) return;
  const k = Math.min(1, (F.max - F.life) / 0.4, F.life / 0.4);
  g.save();
  g.globalAlpha = k;
  const X = (v) => Math.round(v - ox);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#1a0a2e");
  gr.addColorStop(0.7, "#3a1450");
  gr.addColorStop(1, "#120818");
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 6; i++) {
    const a = Math.sin(t * 1.4 + i * 1.7) * 0.5,
      x0 = (W * (i + 0.5)) / 6;
    g.globalAlpha = k * 0.12;
    g.fillStyle = ["#ff4ad8", "#4ad8ff", "#ffd23f"][i % 3];
    g.beginPath();
    g.moveTo(x0, 0);
    g.lineTo(x0 + Math.sin(a) * W * 0.3 - 30, GROUND_Y);
    g.lineTo(x0 + Math.sin(a) * W * 0.3 + 30, GROUND_Y);
    g.fill();
  }
  g.globalAlpha = k;
  for (let i = 0; i < 24; i++) {
    g.fillStyle = (i + Math.floor(t * 4)) % 3 === 0 ? "#ff8ac8" : i % 2 ? "#ffd23f" : "#7ad7ff";
    g.fillRect((i * 23 + 7) % W, 10 + ((i * 37) % 40), 2, 2);
  }
  // 地板
  for (let x = 0; x < W; x += 16) {
    const c = (Math.floor((x + ox) / 16) + Math.floor(t * 3)) % 3;
    g.fillStyle = ["#5a2a8a", "#8a3aa8", "#3a1a6a"][c];
    g.fillRect(x, GROUND_Y, 16, 6);
  }
  g.fillStyle = "#1a0a2e";
  g.fillRect(0, GROUND_Y + 6, W, H - GROUND_Y);
  for (const A of F.ar) {
    g.fillStyle = "rgba(255,255,255,.06)";
    g.fillRect(X(A[0]), 40, A[1] - A[0], GROUND_Y - 40);
    g.fillStyle = "#ffd23f";
    g.fillRect(X(A[0]), GROUND_Y - 1, A[1] - A[0], 1);
  }
  for (const pl of PLATS) {
    g.fillStyle = "#ff8ac8";
    g.fillRect(X(pl.x), pl.y, pl.w, 3);
    g.fillStyle = "#8a3aa8";
    g.fillRect(X(pl.x), pl.y + 3, pl.w, 3);
  }
  // 分隔牆
  if (F.ar.length > 1) {
    const wx = X(PX0 + 240);
    g.globalAlpha = k * (0.5 + 0.2 * Math.sin(t * 6));
    g.fillStyle = "#ff4ad8";
    g.fillRect(wx + 12, 100, 8, GROUND_Y - 100);
    g.globalAlpha = k;
    g.fillStyle = "#ffffff";
    g.fillRect(wx + 15, 100, 2, GROUND_Y - 100);
  }
  g.font = "10px " + FONT;
  g.textAlign = "center";
  g.textBaseline = "top";
  g.fillStyle = "#ffd23f";
  g.fillText("Find a partner!  " + Math.ceil(F.life) + "s", W / 2, 62);
  g.restore();
}

function drawCZFx(g, ox, t) {
  for (const f of session.G.fx) {
    const k = f.life / f.max;
    if (f.type === "redline") {
      const a = k;
      g.save();
      g.globalAlpha = a;
      g.strokeStyle = "#ff3a3a";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(Math.round(f.x0 - ox), Math.round(f.y));
      g.lineTo(Math.round(f.x1 - ox), Math.round(f.y));
      g.stroke();
      g.strokeStyle = "#ffffff";
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(Math.round(f.x0 - ox), Math.round(f.y));
      g.lineTo(Math.round(f.x1 - ox), Math.round(f.y));
      g.stroke();
      g.restore();
    }
    if (f.type === "redpen") {
      const X = Math.round(f.x - ox),
        Y = Math.round(f.y);
      g.save();
      g.globalAlpha = k;
      g.strokeStyle = "#ff3a3a";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(X - 10, Y - 10);
      g.lineTo(X + 10, Y + 10);
      g.moveTo(X + 10, Y - 10);
      g.lineTo(X - 10, Y + 10);
      g.stroke();
      g.font = "8px " + FONT;
      g.textAlign = "center";
      g.textBaseline = "bottom";
      g.fillStyle = "#ff6a6a";
      g.fillText("Grammar!", X, Y - 12);
      g.restore();
    }
    if (f.type === "rewind") {
      g.save();
      for (let i = 0; i < f.pts.length; i += 3) {
        g.globalAlpha = k * 0.35 * (i / f.pts.length);
        g.fillStyle = "#9fd8ff";
        g.fillRect(Math.round(f.pts[i][0] - ox), Math.round(f.pts[i][1]), f.w, f.h);
      }
      g.restore();
    }
    if (f.type === "hic") {
      const X = Math.round(f.x - ox),
        Y = Math.round(f.y),
        p = 1 - k;
      g.save();
      g.strokeStyle = "#ff8ac8";
      g.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const r = 8 + p * 160 - i * 18;
        if (r <= 2) continue;
        g.globalAlpha = k * (1 - i * 0.25);
        g.beginPath();
        g.arc(X, Y, r, 0, Math.PI * 2);
        g.stroke();
      }
      g.globalAlpha = k * 0.15;
      g.fillStyle = "#ff8ac8";
      g.beginPath();
      g.arc(X, Y, 8 + p * 160, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }
  const F = partyOn();
  if (F && F.wolf != null && !F.wolfA) {
    const X = Math.round(PX0 + 236 - ox);
    g.fillStyle = "#c0a0ff";
    for (let i = 0; i <= 40; i += 5) g.fillRect(X + i, 52, 1, 44);
    g.fillRect(X, 52, 41, 2);
    g.font = "7px " + FONT;
    g.textAlign = "center";
    g.textBaseline = "bottom";
    g.fillStyle = "#c0a0ff";
    g.fillText("烙單區（我方受傷 5% 轉給他）", X + 20, 50);
  }
  for (const e of session.G.fighters) {
    if (e.alive === false) continue;
    const X = Math.round(cx(e) - ox);
    if (e.metro) {
      const M = e.metro,
        a = Math.sin(M.t * Math.PI * 2.5) * 1.25,
        L = 34,
        px = X,
        py = Math.round(e.y) - 18,
        bx = px + Math.sin(a) * L,
        byy = py + Math.cos(a) * L;
      g.globalAlpha = 0.25;
      g.fillStyle = "#ffd23f";
      g.beginPath();
      g.moveTo(px, py);
      g.arc(px, py, L + 4, Math.PI / 2 - 1.25, Math.PI / 2 + 1.25);
      g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = "#1a1424";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(bx, byy);
      g.stroke();
      g.strokeStyle = "#ffd23f";
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(bx, byy);
      g.stroke();
      g.fillStyle = "#1a1424";
      g.fillRect(Math.round(bx) - 5, Math.round(byy) - 5, 10, 10);
      g.fillStyle = "#ffd23f";
      g.fillRect(Math.round(bx) - 4, Math.round(byy) - 4, 8, 8);
      g.fillStyle = "#fff6c0";
      g.fillRect(Math.round(bx) - 3, Math.round(byy) - 3, 3, 2);
      g.fillStyle = "#8a5a2a";
      g.fillRect(px - 6, py - 5, 12, 6);
      g.fillStyle = "#c08040";
      g.fillRect(px - 5, py - 4, 10, 2);
    }
    if (e.zzBuffT > 0 && Math.floor(t * 6) % 2) {
      g.font = "8px " + FONT;
      g.textAlign = "center";
      g.textBaseline = "bottom";
      g.fillStyle = "#ff8ac8";
      g.fillText("♪×1.5", X + 12, Math.round(e.y) - 4);
    }
    if (e.atkDownT > 0 || e.markT > 0) {
      g.font = (e.markT > 0 ? "10px " : "7px ") + FONT;
      g.textAlign = "center";
      g.textBaseline = "bottom";
      g.fillStyle = "#ff3a3a";
      g.fillText("✗", X - 10, Math.round(e.y) - 4);
    }
  }
}

function drawWolfMan(g, e, ox, t) {
  const fl = e.hurt > 0.08,
    c = (k) => (fl ? "#ffffff" : k),
    f = e.face,
    X = Math.round(e.x + e.w / 2 - ox),
    by = Math.round(e.y + e.h);
  const R = (dx, dy, w, h, col) => {
    g.fillStyle = c(col);
    g.fillRect(f > 0 ? X + dx : X - dx - w, by + dy, w, h);
  };
  const moving = e.onGround && Math.abs(e.vx) > 15,
    wf = moving ? Math.floor(e.walkT * 14) % 4 : 0,
    u = moving ? (wf % 2 ? 0 : 1) : Math.floor(t * 3) % 2;
  const fur = "#7a7a86",
    dk = "#4a4a56",
    lt = "#b8b8c4",
    b1 = moving ? [-2, 0, 2, 0][wf] : 0;
  R(-9, -20 + u, 4, 3, fur);
  R(-11, -22 + u, 3, 3, lt); // 尾巴
  R(-4 + b1, -12, 4, 11, dk);
  R(-4 + b1, -2, 6, 2, "#2a2a30");
  R(0 - b1, -12, 4, 11, fur);
  R(0 - b1, -2, 6, 2, "#2a2a30");
  R(-5, -26 + u, 11, 14, fur);
  R(-5, -26 + u, 2, 14, dk);
  R(-1, -24 + u, 5, 8, lt);
  const atk = e.atkT > 0;
  R(atk ? 3 : 2, -24 + u, atk ? 10 : 3, 3, fur);
  R(atk ? 13 : 2, -22 + u, 2, 3, "#ffffff");
  R(-7, -24 + u, 3, 8, dk);
  R(-7, -16 + u, 3, 2, "#ffffff");
  R(-4, -35 + u, 10, 9, fur);
  R(-4, -35 + u, 2, 9, dk);
  R(5, -31 + u, 4, 4, lt);
  R(8, -31 + u, 1, 1, "#111111");
  R(5, -28 + u, 4, 1, "#3a1a1a");
  R(6, -27 + u, 1, 1, "#ffffff");
  R(-3, -38 + u, 2, 3, fur);
  R(2, -38 + u, 2, 3, fur);
  R(-2, -37 + u, 1, 1, "#ff9ab0");
  R(3, -37 + u, 1, 1, "#ff9ab0");
  R(2, -33 + u, 2, 1, "#ffd23f");
  if (!e.name) return;
  g.font = "8px " + FONT;
  g.textAlign = "center";
  g.textBaseline = "bottom";
  const ny = by - 48 + u;
  g.fillStyle = "#000";
  g.fillText(e.name + " 🐺", X + 1, ny + 1);
  g.fillStyle = "#ffd23f";
  g.fillText(e.name + " 🐺", X, ny);
}
