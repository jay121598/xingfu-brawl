import { session } from "../session.js";
import { FONT, H, W } from "../engine/base.js";
import { txt } from "./characters.js";
import { drawActor } from "./hud.js";
export { ULT_CUT, ULT_CUTS, drawCourt, drawCut };
// ===== 大招過場（真人照片去背）=====
const ULT_CUT = 1.9;

let ULT_CUTS;

function drawCut(g, C) {
  drawUltCut(g, (C.dur || ULT_CUT) - C.t, C.t, ULT_CUTS[C.id]);
}

function drawUltCut(g, k, remain, D) {
  if (!D) return;
  const T = session.G.t;
  g.save();
  g.imageSmoothingEnabled = false;
  const fade = k < 0.08 ? k / 0.08 : remain < 0.22 ? Math.max(0, remain / 0.22) : 1;
  g.globalAlpha = Math.min(1, k / 0.1);
  g.fillStyle = D.bg;
  g.fillRect(0, 0, W, H);
  g.globalAlpha = fade;
  const sl = Math.min(1, k / 0.18),
    y0 = H * 0.72,
    y1 = H * (0.72 - 0.62 * sl);
  g.fillStyle = D.band;
  g.beginPath();
  g.moveTo(0, y0);
  g.lineTo(W * sl, y1);
  g.lineTo(W * sl, y1 + 64);
  g.lineTo(0, y0 + 64);
  g.fill();
  g.fillStyle = D.edge;
  g.beginPath();
  g.moveTo(0, y0 - 4);
  g.lineTo(W * sl, y1 - 4);
  g.lineTo(W * sl, y1);
  g.lineTo(0, y0);
  g.fill();
  g.beginPath();
  g.moveTo(0, y0 + 64);
  g.lineTo(W * sl, y1 + 64);
  g.lineTo(W * sl, y1 + 68);
  g.lineTo(0, y0 + 68);
  g.fill();
  for (let i = 0; i < 26; i++) {
    const y = (i * 37) % H,
      len = 40 + ((i * 53) % 90),
      x = ((i * 97 + T * 900 * (1 + (i % 3) * 0.4)) % (W + len)) - len;
    g.fillStyle = i % 4 ? "rgba(255,255,255,.18)" : D.edge;
    g.globalAlpha = fade * (i % 4 ? 1 : 0.45);
    g.fillRect(D.mode === "lr" ? x : W - x, y, len, i % 5 ? 1 : 2);
  }
  g.globalAlpha = fade;
  const im = D.img;
  if (im.complete && im.width) {
    const ih = Math.min(H * 1.02, 300),
      iw = (im.width * ih) / im.height,
      ent = Math.min(1, k / 0.22),
      ease = 1 - Math.pow(1 - ent, 3);
    let x = W - iw - 6 + (1 - ease) * (iw + 60) + Math.sin(T * 3) * 2 - k * 8,
      vel = 0;
    const y = H - ih + 8;
    if (D.mode === "lr") {
      const xa = W * 0.1,
        xb = W * 0.1 + 40,
        t1 = 0.18,
        t2 = 0.78,
        TD = D.dur || ULT_CUT;
      if (k < t1) {
        const q = k / t1,
          e3 = 1 - Math.pow(1 - q, 4);
        x = -iw - 20 + (xa + iw + 20) * e3;
        vel = 1 - q;
      } else if (k < t2) {
        const q = (k - t1) / (t2 - t1);
        x = xa + (xb - xa) * (q * q * (3 - 2 * q));
        vel = 0;
      } else {
        const q = Math.min(1, (k - t2) / (TD - t2 - 0.04));
        x = xb + (W + 40 - xb) * q * q * q;
        vel = q;
      }
      if (D.silc && vel > 0.05) {
        for (let j = 1; j <= 4; j++) {
          g.globalAlpha = (fade * vel * 0.22 * (5 - j)) / 4;
          g.drawImage(D.silc, x - j * vel * 26, y, iw, ih);
        }
        g.globalAlpha = fade;
      }
    }
    if (D.silc)
      for (const [dx, dy] of [
        [-3, 0],
        [3, 0],
        [0, -3],
        [0, 3],
      ])
        g.drawImage(D.silc, x + dx, y + dy, iw, ih);
    g.drawImage(im, x, y, iw, ih);
    if (k < 0.3) {
      g.globalAlpha = fade * (1 - k / 0.3) * 0.8;
      g.fillStyle = "#fff";
      g.fillRect(0, 0, W, H);
      g.globalAlpha = fade;
    }
  }
  if (k > 0.22) {
    const q = Math.min(1, (k - 0.22) / 0.12),
      sc = 1 + (1 - q) * 1.6;
    g.save();
    g.translate(D.mode === "lr" ? W - 150 : 150, H * 0.5);
    g.scale(sc, sc);
    g.rotate(-0.08);
    g.globalAlpha = fade * q;
    txt(g, D.sub, 0, -46, "#ffd23f", 12, "center");
    g.font = "44px " + FONT;
    g.textAlign = "center";
    g.textBaseline = "middle";
    {
      const tw = g.measureText(D.name).width;
      if (tw > 260) g.font = Math.floor((44 * 260) / tw) + "px " + FONT;
    }
    for (const [dx, dy] of [
      [-3, 0],
      [3, 0],
      [0, -3],
      [0, 3],
      [-3, -3],
      [3, 3],
      [-3, 3],
      [3, -3],
      [0, 6],
    ]) {
      g.fillStyle = "#14121f";
      g.fillText(D.name, dx, dy);
    }
    g.fillStyle = "#ffffff";
    g.fillText(D.name, 0, 0);
    g.fillStyle = D.band;
    g.globalAlpha = fade * q * 0.6;
    g.fillText(D.name, 0, 2);
    g.globalAlpha = fade * q;
    g.fillStyle = "#ffffff";
    g.fillText(D.name, 0, -1);
    txt(g, D.tag, 0, 30, D.tagc, 10, "center");
    g.restore();
  }
  g.restore();
}

function drawCourt(g, C) {
  if (C.intro > 0) {
    drawUltCut(g, ULT_CUT - C.intro, C.intro, ULT_CUTS.cangge);
    return;
  }
  const t = C.t,
    a = t < 0.3 ? t / 0.3 : t > 4.9 ? Math.max(0, (5.2 - t) / 0.3) : 1;
  g.save();
  g.globalAlpha = a;
  g.fillStyle = "#4a301c";
  g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 32) {
    g.fillStyle = "#5a3a22";
    g.fillRect(x + 2, 20, 28, 120);
    g.fillStyle = "#3e2816";
    g.fillRect(x, 0, 2, H);
  }
  g.fillStyle = "#6b4a2f";
  g.fillRect(0, 128, W, 8);
  g.fillStyle = "#7a5a3a";
  g.fillRect(0, 222, W, 66);
  for (let x = 0; x < W; x += 24) {
    g.fillStyle = "#6b4a2f";
    g.fillRect(x, 222, 1, 66);
  }
  g.fillStyle = "#2a1a0e";
  g.fillRect(222, 6, 68, 28);
  g.fillStyle = "#d9b44a";
  g.fillRect(224, 8, 64, 24);
  g.fillStyle = "#2a1a0e";
  g.fillRect(226, 10, 60, 20);
  txt(g, "公民審判", 256, 13, "#ffd23f", 11, "center");
  // 審判長（蒼哥）
  const hitPhase = [3.3, 3.6, 3.9].some((s) => t >= s && t < s + 0.12);
  drawActor(g, C.caster, 256, 178, 1, 2, { cast: 1, castType: hitPhase ? 5 : 4 });
  g.fillStyle = "#3a2414";
  g.fillRect(170, 146, 172, 46);
  g.fillStyle = "#5a3a22";
  g.fillRect(170, 146, 172, 4);
  g.fillStyle = "#2a1a0e";
  g.fillRect(178, 156, 156, 30);
  g.fillStyle = "#d9b44a";
  g.fillRect(232, 162, 48, 12);
  txt(g, "審判長", 256, 163, "#2a1a0e", 8, "center");
  g.fillStyle = "#2a1a0e";
  g.fillRect(278, 142, 22, 4);
  // 被告／原告
  drawActor(g, C.target, 96, 222, 1, 2);
  drawActor(g, C.caster, 416, 222, -1, 2);
  for (const [x, lb] of [
    [40, "被告席"],
    [360, "原告席"],
  ]) {
    g.fillStyle = "#3a2414";
    g.fillRect(x, 192, 112, 30);
    g.fillStyle = "#5a3a22";
    g.fillRect(x, 192, 112, 3);
    g.fillStyle = "#d9b44a";
    g.fillRect(x + 34, 200, 44, 12);
    txt(g, lb, x + 56, 201, "#2a1a0e", 8, "center");
  }
  // 文字
  g.fillStyle = "rgba(0,0,0,.65)";
  g.fillRect(0, 226, W, 62);
  if (t > 0.5)
    txt(
      g,
      "被告：" +
        C.target.name +
        "　原告：" +
        C.caster.name +
        (t > 1.6 ? "　（累計傷害 " + C.v.d + "）" : ""),
      256,
      229,
      "#ffffff",
      9,
      "center",
    );
  if (t > 2.6) txt(g, "罪名：" + C.v.crime + "（" + C.v.law + "）", 256, 242, "#ffd23f", 10, "center");
  if (t >= 4) {
    txt(
      g,
      "判決：" + C.v.pun,
      256,
      258,
      C.v.death ? "#ff2020" : C.v.none ? "#cccccc" : "#ff6a4a",
      14,
      "center",
    );
  } else if (t > 2.6) txt(g, "審判長宣判中……", 256, 262, "#9aa3d6", 9, "center");
  if (hitPhase) {
    g.fillStyle = "rgba(255,255,255,.25)";
    g.fillRect(0, 0, W, H);
  }
  g.restore();
}
export function initGraphicsSpecials() {
  ULT_CUTS = {
    chengcheng: {
      src: "./assets/cuts/chengcheng.png",
      name: "普斯普斯起床起床",
      sub: "阿菊・生物科",
      tag: "— 上課不要睡覺 —",
      bg: "#0c1424",
      band: "#3a6a3a",
      edge: "#c8ff5a",
      sil: "#f4fff0",
      tagc: "#d8ffb0",
      mode: "lr",
    },
    guangshun: {
      src: "./assets/cuts/guangshun.png",
      name: "游泳池",
      sub: "廣順・體育科",
      tag: "— 全部給我下水 —",
      bg: "#041826",
      band: "#1a6aa8",
      edge: "#7fd3f7",
      sil: "#e8f8ff",
      tagc: "#9fe0ff",
    },
    chelsea: {
      src: "./assets/cuts/chelsea.png",
      name: "找趴呢",
      sub: "Chelsea・英文科",
      tag: "— Find a partner! —",
      bg: "#140a24",
      band: "#8a3aa8",
      edge: "#ffd23f",
      sil: "#fff0ff",
      tagc: "#ffd8f0",
    },
    zhizhi: {
      src: "./assets/cuts/zhizhi.png",
      name: "音樂劇開演",
      sub: "芝芝・音樂科",
      tag: "— 跟著節奏，一起唱 —",
      bg: "#12061e",
      band: "#a8243a",
      edge: "#ffd23f",
      sil: "#fff6e0",
      tagc: "#ffd0a0",
    },
    tim: {
      src: "./assets/cuts/tim.png",
      name: "繳報名費",
      sub: "Tim・數學科",
      tag: "— 半馬都跑完了，報名費也要收齊 —",
      bg: "#04161a",
      band: "#1f8a9a",
      edge: "#ffd23f",
      sil: "#e8fbff",
      tagc: "#ffe08a",
    },
    xiaoqi: {
      src: "./assets/cuts/xiaoqi.png",
      name: "極寒領域",
      sub: "小祈・生物科",
      tag: "— 聽我說個笑話 —",
      bg: "#06101c",
      band: "#2a6aa8",
      edge: "#bfe8ff",
      sil: "#f0faff",
      tagc: "#cfefff",
      mode: "lr",
    },
    yingzhu: {
      src: "./assets/cuts/yingzhu.png",
      name: "收作文囉",
      sub: "珠珠姐・國文科",
      tag: "— 遲交一秒，加倍奉還 —",
      bg: "#05081a",
      band: "#1e3a8a",
      edge: "#ffd23f",
      sil: "#fff6e0",
      tagc: "#ffd8a0",
      hitS: "bell",
    },
    junbao: {
      src: "./assets/cuts/junbao.png",
      name: "Bao力份子",
      sub: "Bao哥・數學科",
      tag: "— 台大數學系 —",
      bg: "#050d1c",
      band: "#1a4aa8",
      edge: "#7fd3f7",
      sil: "#e8f6ff",
      tagc: "#9fd8ff",
      mode: "lr",
      hitS: "bang",
      dur: 1.15,
    },
    cangge: {
      src: "./assets/cuts/cangge.png",
      name: "公民審判",
      sub: "蒼哥・公民科",
      tag: "— 終極奧義 —",
      bg: "#14060a",
      band: "#7a0e1c",
      edge: "#ffd23f",
      sil: "#fff7c2",
      tagc: "#ff9a9a",
    },
    guoshi: {
      src: "./assets/cuts/guoshi.png",
      name: "地理實察",
      sub: "士士・地理科",
      tag: "— 大里杙 —",
      bg: "#04141a",
      band: "#0d5c4c",
      edge: "#8ff0c8",
      sil: "#e8fff4",
      tagc: "#9ff0d0",
    },
  };

  for (const k in ULT_CUTS) {
    const D = ULT_CUTS[k];
    D.img = new Image();
    D.img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = D.img.width;
        c.height = D.img.height;
        const x = c.getContext("2d");
        x.drawImage(D.img, 0, 0);
        x.globalCompositeOperation = "source-in";
        x.fillStyle = D.sil;
        x.fillRect(0, 0, c.width, c.height);
        D.silc = c;
      } catch (_) {}
    };
    D.img.src = D.src;
  }
}
