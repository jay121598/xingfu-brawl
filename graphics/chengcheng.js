import { FONT, pcircle } from "../engine/base.js";
import { session } from "../session.js";
import { cx } from "../game/state.js";
export { drawCCFx, drawCCProj };

function drawCCProj(g, p, x, y, t) {
  if (p.type !== "enzyme") return;
  if (!p.land) {
    pcircle(g, x + 4, y + 4, 4, "#4a8a2a");
    pcircle(g, x + 4, y + 4, 3, "#c8ff5a");
    g.fillStyle = "#ffffff";
    g.fillRect(x + 3, y + 2, 1, 1);
    return;
  }
  const a = p.life < 0.5 ? p.life / 0.5 : 1;
  g.save();
  g.globalAlpha = 0.85 * a;
  g.fillStyle = "#7ad04a";
  g.fillRect(x + 2, y + 3, p.w - 4, 4);
  g.fillStyle = "#c8ff5a";
  g.fillRect(x, y + 4, p.w, 3);
  for (let i = 0; i < 5; i++) {
    const bx = x + ((i * 17 + Math.floor(t * 8) * 3) % (p.w - 4)) + 2;
    g.fillStyle = "#e8ffb0";
    g.fillRect(bx, y + 2 - (((t * 6 + i) % 3) | 0), 2, 2);
  }
  g.font = "7px " + FONT;
  g.textAlign = "center";
  g.textBaseline = "bottom";
  g.fillStyle = "#c8ff5a";
  g.fillText("酵素", x + p.w / 2, y);
  g.restore();
}

function drawCCFx(g, ox, t) {
  for (const e of session.G.fighters) {
    if (e.alive === false) continue;
    const X = Math.round(cx(e) - ox);
    if (e.sleepyT > 0) {
      g.font = "9px " + FONT;
      g.textAlign = "center";
      g.textBaseline = "bottom";
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.8 + i / 3) % 1;
        g.globalAlpha = 1 - ph;
        g.fillStyle = "#bfe8ff";
        g.fillText("z", X + 6 + ph * 10, Math.round(e.y) - 4 - ph * 16);
      }
      g.globalAlpha = 1;
    }
    if (e.reflexT > 0) {
      g.strokeStyle = "#9fffb0";
      g.lineWidth = 1;
      g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 30);
      g.strokeRect(Math.round(e.x - ox) - 3, Math.round(e.y) - 3, e.w + 6, e.h + 6);
      g.globalAlpha = 1;
    }
    if (e.adrT > 0 && Math.floor(t * 8) % 2) {
      g.fillStyle = "#ff4a4a";
      g.fillRect(X - 1, Math.round(e.y) - 8, 3, 3);
      g.fillRect(X - 3, Math.round(e.y) - 7, 1, 1);
      g.fillRect(X + 3, Math.round(e.y) - 7, 1, 1);
    }
  }
}
