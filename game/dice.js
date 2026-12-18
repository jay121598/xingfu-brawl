import { burst, damage, floatT } from "./combat.js";
import { sfx } from "../audio/voices.js";
import { session } from "../session.js";
import { cx, enemiesOf } from "./state.js";
export { diceBoom, drawDie };

const PIPS = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};

function drawDie(g, X, Y, f, S, rot, a) {
  g.save();
  g.globalAlpha = a == null ? 1 : a;
  g.translate(Math.round(X), Math.round(Y));
  if (rot) g.rotate(Math.round(rot / (Math.PI / 4)) * (Math.PI / 4));
  const h = S / 2;
  g.fillStyle = "#1a1424";
  g.fillRect(-h - 1, -h - 1, S + 2, S + 2);
  g.fillStyle = "#fffbe8";
  g.fillRect(-h, -h, S, S);
  g.fillStyle = "#d9cfa8";
  g.fillRect(-h, h - Math.max(1, S / 8), S, Math.max(1, S / 8));
  const q = S * 0.28,
    ps = Math.max(1, Math.round(S / 7));
  g.fillStyle = f === 1 ? "#e23b3b" : "#1a1424";
  for (const [i, j] of PIPS[f] || PIPS[1])
    g.fillRect(Math.round(i * q - ps / 2), Math.round(j * q - ps / 2), ps, ps);
  g.restore();
}

function diceBoom(p) {
  const n = 1 + Math.floor(Math.random() * 6),
    X = p.x + p.w / 2,
    Y = p.y + p.h / 2,
    e = p.owner,
    col = n === 6 ? "#ff5a5a" : n === 1 ? "#9fd8ff" : "#ffe08a";
  burst(X, Y, 10 + n * 3, [col, "#fff", "#1a1424"], 90 + n * 20, 0.45, 2);
  sfx(n >= 5 ? "heavy" : "rootHit");
  session.G.shake = Math.max(session.G.shake, 1 + n * 0.6);
  floatT(
    X,
    Y - 22,
    n + " 點！" + (n === 6 ? " 暴擊" : n === 1 ? " 回血" : ""),
    col,
    n === 6 ? 14 : 11,
    1.1,
    -22,
  );
  session.G.fx.push({ type: "dice", x: X, y: Y, n, life: 0.9, max: 0.9 });
  for (const t of enemiesOf(e))
    if (Math.hypot(cx(t) - X, t.y + t.h / 2 - Y) < 34 + n * 3)
      damage(e, t, 14 + n * 8, {
        col,
        kb: 40 + n * 12,
        up: 60 + n * 10,
        dir: cx(t) >= X ? 1 : -1,
        stun: n === 6 ? 1 : 0,
        big: n === 6,
      });
  if (n === 1 && e.alive !== false) {
    e.hp = Math.min(e.maxHp, e.hp + 45);
    floatT(cx(e), e.y - 24, "+45", "#7dff9a", 9, 0.9, -20);
  }
}
