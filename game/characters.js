export { CHARS, FLASH, QUOTES, invertPal };
// ================= 角色資料 =================
let PAL_OLD;

let PAL;

function invertPal(p) {
  const o = {};
  for (const k in p) {
    o[k] = "#" + (parseInt(p[k].slice(1), 16) ^ 0xffffff).toString(16).padStart(6, "0");
  }
  return o;
}

let FLASH;

let PAL_YZ;

let ATK_YZ;

let PAL_CG;

let PAL_SS;

let ATK_SS;

let ATK_CG;

let PAL_GS;

let ATK_GS;

let PAL_MN;

let ATK_MN;

let PAL_JB;

let ATK;

let ATK_JB;

let PAL_XJ;

let ATK_XJ;

let CHARS;

let PASSIVES;

let QUOTES;
export function initGameCharacters() {
  PAL_OLD = {
    skin: "#f2c79a",
    skinD: "#d49a6a",
    hair: "#26221f",
    hairH: "#5a524c",
    shirt: "#9cc4e8",
    shirtD: "#6f97c0",
    collar: "#f4f4f4",
    tie: "#b8323a",
    tieD: "#7e1f26",
    pen: "#2a5bd7",
    belt: "#3a2a1e",
    buckle: "#d9b44a",
    pants: "#3b4a6b",
    pantsD: "#2a3550",
    shoe: "#1c1a1a",
    glass: "#1a1a22",
    lens: "#bfe3ff",
    eye: "#1a1a22",
    mouth: "#7a2a2a",
    stick: "#8a5a2b",
    tip: "#e23b3b",
  };
  PAL = {
    skin: "#e8b58b",
    skinD: "#c48f63",
    hair: "#191613",
    hairH: "#3d3530",
    shirt: "#93a996",
    shirtD: "#71877a",
    collar: "#a6bba9",
    tie: "#93a996",
    tieD: "#71877a",
    pen: "#93a996",
    belt: "#71877a",
    buckle: "#71877a",
    pants: "#3d3e44",
    pantsD: "#2b2c31",
    shoe: "#151515",
    sole: "#e9e9e9",
    glass: "#55565e",
    lens: "#dcedf4",
    eye: "#1a1a22",
    mouth: "#7a2a2a",
    teeth: "#ffffff",
    stick: "#8a5a2b",
    tip: "#e23b3b",
  };
  FLASH = Object.fromEntries(Object.keys(PAL).map((k) => [k, "#ffffff"]));
  PAL_YZ = {
    skin: "#f0c9a8",
    skinD: "#d29f80",
    hair: "#141013",
    hairH: "#4a4249",
    shirt: "#7ea4cf",
    shirtL: "#94b6db",
    shirtD: "#5a80ad",
    collar: "#9dbfe3",
    tie: "#7ea4cf",
    tieD: "#5a80ad",
    pen: "#7ea4cf",
    belt: "#5a80ad",
    buckle: "#5a80ad",
    pants: "#7a8fae",
    pantsD: "#64799a",
    pat: "#33476a",
    shoe: "#eeeef2",
    sole: "#b9bec6",
    glass: "#222",
    lens: "#ddd",
    eye: "#201a1e",
    brow: "#3a3036",
    mouth: "#c47c7e",
    teeth: "#fff",
    stick: "#b8323a",
    tip: "#f4f0e0",
    watch: "#dfe4ea",
    mic: "#121212",
    neck: "#e4e8ee",
  };
  ATK_YZ = {
    1: { dur: 0.26, a0: 0.08, a1: 0.16, dmg: 29, kb: 55, up: 20, range: 30 },
    2: { dur: 0.3, a0: 0.1, a1: 0.19, dmg: 33, kb: 70, up: 50, range: 30 },
    3: { dur: 0.46, a0: 0.18, a1: 0.28, dmg: 62, kb: 220, up: 200, range: 36 },
  };
  PAL_CG = {
    skin: "#e2ad83",
    skinD: "#c08a62",
    hair: "#121012",
    hairH: "#33302f",
    shirt: "#2f3038",
    shirtL: "#3e3f49",
    shirtD: "#222329",
    pants: "#2e4878",
    pantsL: "#4a6896",
    pantsD: "#243a62",
    shoe: "#18181c",
    sole: "#eeeeee",
    eye: "#1a1418",
    mouth: "#7a2a2a",
    teeth: "#ffffff",
    watch: "#0e0e10",
    logo: "#e8e8e8",
  };
  PAL_SS = {
    skin: "#eebf9a",
    skinD: "#cf9b75",
    hair: "#17121a",
    hairH: "#3b3442",
    card: "#1d1d23",
    cardL: "#34343d",
    dress: "#405a8c",
    dressL: "#5d78ad",
    dressD: "#2d4069",
    plaid: "#7d93c6",
    btn: "#5a5a66",
    sock: "#f3f3f3",
    shoe: "#ededed",
    shoeD: "#bcbcbc",
    sole: "#ffffff",
    glass: "#8b6d5c",
    eye: "#1a1418",
    mouth: "#a2484a",
    teeth: "#ffffff",
    watch: "#f6f6f6",
    watchF: "#1e1e1e",
  };
  ATK_SS = {
    1: { dur: 0.265, a0: 0.085, a1: 0.155, dmg: 29, kb: 50, up: 30, range: 30 },
    2: { dur: 0.29, a0: 0.1, a1: 0.18, dmg: 32, kb: 70, up: 50, range: 30 },
    3: { dur: 0.48, a0: 0.2, a1: 0.29, dmg: 62, kb: 170, up: 240, range: 40 },
  };
  ATK_CG = {
    1: { dur: 0.27, a0: 0.09, a1: 0.165, dmg: 30, kb: 50, up: 30, range: 30 },
    2: { dur: 0.3, a0: 0.1, a1: 0.19, dmg: 32, kb: 70, up: 50, range: 30 },
    3: { dur: 0.5, a0: 0.22, a1: 0.3, dmg: 64, kb: 160, up: 260, range: 40 },
  };
  PAL_GS = {
    skin: "#e7b68e",
    skinD: "#c58e66",
    hair: "#141216",
    hairH: "#35303a",
    shirt: "#1d1d22",
    shirtD: "#111114",
    yel: "#e8e04a",
    shorts: "#18181c",
    shortsD: "#0f0f12",
    stripe: "#f2f2f2",
    sock: "#101012",
    shoe: "#2d8f9a",
    shoeL: "#7cc9cf",
    shoeD: "#1f6b74",
    sole: "#f0f0f0",
    glass: "#0d0d0d",
    lens: "#cfe2ea",
    eye: "#1a1418",
    mouth: "#9a4a4a",
    watch: "#f07a24",
    phone: "#1a1a1e",
  };
  ATK_GS = {
    1: { dur: 0.24, a0: 0.08, a1: 0.14, dmg: 26, kb: 40, up: 20, range: 26 },
    2: { dur: 0.26, a0: 0.09, a1: 0.16, dmg: 29, kb: 60, up: 30, range: 26 },
    3: { dur: 0.42, a0: 0.16, a1: 0.26, dmg: 56, kb: 90, up: 330, range: 30 },
  };
  PAL_MN = {
    skin: "#f2cdb0",
    skinD: "#d6a888",
    hair: "#15121a",
    hairH: "#3a3442",
    dress: "#26222e",
    dressD: "#17141c",
    white: "#f6f6f8",
    whiteD: "#c8cad4",
    eye: "#1a1420",
    mask: "#f4f6f8",
    maskD: "#cfd5dc",
    shoe: "#141216",
    sock: "#f2f2f2",
    pink: "#ff9ac8",
    bow: "#e04a6a",
    mouth: "#8a3a4a",
    blush: "#f6a0a8",
  };
  ATK_MN = {
    1: { dur: 0.2, a0: 0.06, a1: 0.12, dmg: 27, kb: 35, up: 10, range: 28 },
    2: { dur: 0.22, a0: 0.07, a1: 0.14, dmg: 30, kb: 45, up: 20, range: 28 },
    3: { dur: 0.3, a0: 0.1, a1: 0.19, dmg: 42, kb: 170, up: 170, range: 34 },
  };
  PAL_JB = {
    skin: "#e8b58e",
    skinD: "#c48f68",
    hair: "#121014",
    hairH: "#3a3440",
    shirt: "#c9b290",
    shirtD: "#a8916e",
    collar: "#b59d78",
    tie: "#c9b290",
    tieD: "#a8916e",
    pen: "#c9b290",
    belt: "#a8916e",
    buckle: "#a8916e",
    pants: "#a9c4dc",
    pantsD: "#8eaac6",
    shoe: "#c4c8cf",
    sole: "#f2f2f4",
    glass: "#1a1a22",
    lens: "#bfe3ff",
    eye: "#1a1418",
    mouth: "#9a4a4a",
    teeth: "#fff",
    stick: "#5a8fb3",
    tip: "#cfe8f7",
    mic: "#151515",
    bead: "#d9a040",
  };
  ATK = {
    1: { dur: 0.26, a0: 0.08, a1: 0.15, dmg: 28, kb: 50, up: 0, range: 28 },
    2: { dur: 0.3, a0: 0.1, a1: 0.19, dmg: 32, kb: 70, up: 40, range: 30 },
    3: { dur: 0.42, a0: 0.15, a1: 0.26, dmg: 55, kb: 240, up: 170, range: 36 },
  };
  ATK_JB = {
    1: { dur: 0.3, a0: 0.1, a1: 0.18, dmg: 30, kb: 60, up: 30, range: 34 },
    2: { dur: 0.32, a0: 0.11, a1: 0.2, dmg: 34, kb: 80, up: 60, range: 34 },
    3: { dur: 0.5, a0: 0.2, a1: 0.3, dmg: 62, kb: 200, up: 230, range: 42 },
  };
  PAL_XJ = {
    skin: "#e9b996",
    skinD: "#c8916d",
    hair: "#2b2729",
    hairH: "#8a8688",
    shirt: "#b8bbc0",
    shirtL: "#d6d8dc",
    shirtD: "#8f9297",
    trim: "#1e2444",
    btn: "#e8e8ea",
    logo: "#2a2a33",
    pants: "#2c3e68",
    pantsL: "#47598a",
    pantsD: "#1f2c4c",
    shoe: "#16171b",
    sole: "#2c2c31",
    glass: "#26262b",
    lens: "#cfe2ea",
    eye: "#1a1418",
    mouth: "#9a4a4a",
    teeth: "#ffffff",
    watch: "#c9cdd3",
  };
  ATK_XJ = {
    1: { dur: 0.26, a0: 0.085, a1: 0.155, dmg: 25, kb: 45, up: 20, range: 28 },
    2: { dur: 0.28, a0: 0.095, a1: 0.175, dmg: 28, kb: 60, up: 40, range: 28 },
    3: { dur: 0.47, a0: 0.19, a1: 0.285, dmg: 56, kb: 220, up: 170, range: 38 },
  };
  CHARS = [
    {
      id: "maoniang",
      name: "貓娘",
      sub: "興附學生",
      hp: 1000,
      pal: PAL_MN,
      ok: true,
      weapon: "paw",
      look: {},
      atk: ATK_MN,
      cd: [0, 5, 8, 10, 30],
      btn: ["爪擊", "萌萌喵", "貼貼", "喵軍"],
      info: "穿著女僕裝的男學生，移動速度比老師們快 12%。<br><b>普攻・貓爪連擊</b>：抓、抓、三爪重擊，第三下把人打飛。<br><b>技1 爪擊突進</b>：高速衝刺穿過敵人，路徑上每個人都受到 55 傷害並暈眩 0.5 秒；有打到人的話，冷卻直接減半。<br><b>技2 萌萌喵～♥</b>：比心發出愛心波，穿透前方所有敵人造成 40 傷害並「被萌到」1.3 秒：只能朝貓娘走過來，不能攻擊也不能放技能。<br><b>技3 貼貼</b>：黏在前方敵人身上 2 秒，期間不會被打下來（還是會受傷），對方不能移動（Boss 例外）並持續扣血，貓娘每下回 5 血；最後一腳踢飛造成 40 傷害。<br><b>大招 萌萌喵・喵星大軍</b>：施放瞬間無敵。14 隻貓從畫面兩側衝出來（每隻 22 傷害並讓對方變慢），最後一隻巨大貓掌從天而降，砸中造成 110 傷害並暈眩 1 秒。",
    },
    {
      id: "guoshi",
      name: "士士",
      sub: "地理科",
      hp: 1000,
      pal: PAL,
      ok: true,
      weapon: "stick",
      look: { glasses: 1, spiky: 2, polo: 1, pocket: 1, untuck: 1, smile: 1, sole: 1, short: 1 },
      atk: ATK,
      cd: [0, 5, 7, 7, 25],
      btn: ["雞湯", "位置", "召喚", "實察"],
      info: "<b>普攻・教鞭三連擊</b>：點、劈、刺，第三下會把人打飛。<br><b>技1 心靈雞湯</b>：吐出勵志字句，命中暈眩 1.3 秒，並讓對方「喝下心靈雞湯」，5 秒內每 0.5 秒持續扣血。<br><b>技2 地理位置</b>：丟出圖釘彈，爆炸時傳送到爆炸點。<br><b>技3 地理召喚</b>：隨機召喚盆地（兩座山圍住前方）、台地（抬高地形）或溪流（往前沖退敵人）。地形 3 秒，溪流 2 秒。<br><b>技4 地理實察</b>：展開大里杙領域 10 秒，召喚反色分身「土土」（傷害與本體相同，會用技1、技3），領域內技2 變成與分身換位。",
    },
    {
      id: "junbao",
      name: "Bao哥",
      sub: "數學科",
      hp: 1000,
      pal: PAL_JB,
      ok: true,
      weapon: "tri",
      look: {
        tee: 1,
        bowl: 1,
        gentle: 1,
        sole: 1,
        short: 1,
        untuck: 1,
        plain: 1,
        headset: 1,
        bracelet: 1,
      },
      atk: ATK_JB,
      cd: [0, 6, 7, 9, 25],
      btn: ["骰子", "函數", "根號", "Bao力"],
      info: "<b>普攻・大三角板</b>：橫掃、下劈、高舉重砸，第三下把人挑飛。<br><b>技1 機率骰子</b>：擲出大骰子，碰到敵人或彈地兩次後爆開，擲出 1～6 點：點數越大傷害與範圍越大；6 點暴擊暈眩 1 秒，1 點則 Bao哥回血 45。<br><b>技2 函數衝刺</b>：自動朝向最近的敵人，依相對位置沿函數圖形衝刺：同高度走正弦波、敵人在上方走拋物線、在下方走一次函數，路線上會顯示對應的函數式。<br><b>技3 根號牢籠</b>：巨大的 √ 從天而降砸在最近的敵人身上（範圍更大），不論在空中或地面，被砸到都會被打回地面並定身 1.6 秒。<br><b>技4 Bao力份子</b>：比出手槍手勢指向敵人，敵人被 6 團刮鬍泡包圍並被持續狂射 3 秒，期間完全不能動。",
    },
    {
      id: "yingzhu",
      name: "珠珠姐",
      sub: "國文科",
      hp: 1050,
      pal: PAL_YZ,
      ok: true,
      weapon: "book",
      look: { bun: 1, vneck: 1, wide: 1, headset: 1, sole: 1, gentle: 1, untuck: 1, short: 1, watch: 1 },
      atk: ATK_YZ,
      cd: [0, 5, 8, 7, 28],
      btn: ["退秦", "舞劍", "死當", "作文"],
      info: "<b>普攻・國文課本</b>：拿課本拍、劈、重砸，第三下把人拍飛。<br><b>技1 燭之武退秦師</b>：一句「退！」化成文字衝擊波往前推，穿透所有敵人並大幅擊退。<br><b>技2 鴻門宴・項莊舞劍</b>：召喚一把劍在身邊飛舞 2.4 秒，意在沛公，會自動閃到最近的敵人兩側連續斬擊。<br><b>技3 死當</b>：丟出紅色「死當」印章，命中後對方 2 秒內的技能傷害只剩 39%。<br><b>技4 收作文囉</b>：全場敵人都欠一篇作文。要打中珠珠姐一下才算交出，交的時候依拖了幾秒受到傷害，越晚交傷害呈指數暴增；拖到 12 秒會被強制記遲交。",
    },
    {
      id: "cangge",
      name: "蒼哥",
      sub: "公民科",
      hp: 1000,
      pal: PAL_CG,
      ok: true,
      weapon: "gavel",
      look: {},
      atk: ATK_CG,
      cd: [0, 6, 8, 8, 35],
      btn: ["三權", "無形手", "碎唸", "審判"],
      info: "<b>普攻・法槌</b>：法槌敲、再敲、高舉重錘，第三下震飛對手。<br><b>技1 三權分立</b>：前方依序升起行政、立法、司法三根石柱，每根都把敵人往上頂。<br><b>技2 看不見的手</b>：經濟學那隻「看不見的手」從天而降，抓住最近的敵人往你這邊甩。<br><b>技3 碎唸爆音波</b>：<b>按住</b>持續朝前方發射碎唸（最多 3 秒），被打中會被釘住並持續扣血，放開就停。<br><b>技4 公民審判</b>：全場定格、強制開庭 5 秒。依被告累計對你造成的傷害判刑：傷害罪（沒收技能）、重傷罪與殺人未遂（監禁＋沒收）；若你血量低於 5% 且對方血量超過你 10 倍，判殺人罪死刑——10 秒內蒼哥只要攻擊命中對方一下（普攻或技能），即一擊必殺；單純身體碰到不算。",
    },
    {
      id: "guangshun",
      name: "廣順",
      sub: "體育科",
      hp: 1060,
      pal: PAL_GS,
      ok: true,
      weapon: "fist",
      look: {},
      atk: ATK_GS,
      cd: [0, 6, 8, 7, 30],
      btn: ["暴扣", "桌球", "籃球", "泳池"],
      info: "<b>普攻・體育拳</b>：刺拳、刺拳、上勾拳，第三下把人打上天。<br><b>技1 羽毛球暴扣</b>：跳起來扣殺。面向的方向有敵人才會自動瞄準，背對敵人就往前方地面一般扣殺。<br><b>技2 桌球連打</b>：<b>按住</b>才會連續對打（射程 220；範圍內沒人就會打空並進入冷卻，對手中途跑太遠也接不到），每一球路徑隨機，球打到人會彈回來、你再打回去，越打越快、越打越痛，最多 9 連打；放開後球回來就結束。連打期間有<b>霸體</b>，一般攻擊打不斷，吃到大招、強力暈眩或累積受傷 90 才會破。<br><b>技3 爆破籃球</b>：丟出籃球，彈跳三次或碰到敵人就爆炸。<br><b>技4 游泳池</b>：地板變成泳池 12 秒（平台還在），廣順移動與傷害 ×1.5，技3 變成游泳衝刺；在水裡出的每一招都會激起水花追加傷害，暴扣打進水裡會掀起小海嘯。掉進水裡的人都要游泳。",
    },
    {
      id: "shishi",
      name: "儀姐",
      sub: "公民科",
      hp: 1100,
      pal: PAL_SS,
      ok: true,
      weapon: "scroll",
      look: {},
      atk: ATK_SS,
      cd: [0, 5, 8, 11, 28],
      btn: ["通膨", "供需", "補貼", "恐慌"],
      info: "<b>普攻・國富論</b>：用捲起來的《國富論》拍、掃、重敲，第三下把人打飛。<br><b>技1 通貨膨脹</b>：撒出一疊鈔票往前飛，命中造成 50 傷害，並讓對方「貨幣貶值」4 秒：期間受到的所有傷害 +15%。<br><b>技2 供需法則</b>：在前方畫出供給線與需求線，交會點形成「市場均衡」，0.4 秒後把周圍的敵人全部吸到均衡點，造成 48 傷害並暈眩 0.5 秒。<br><b>技3 政府補貼</b>（唯一的回血技）：自己回復 90 血，身邊 150 範圍內的隊友回復 65 血（冷卻 11 秒）。<br><b>大招 經濟大恐慌</b>（大招能量累積較慢）：股市崩盤！一條暴跌的紅色 K 線劃過全場，所有敵人受到 90 傷害並「破產」：大招能量歸零、三個技能全部重新冷卻，而且 3 秒內移動變慢。",
    },
    {
      id: "xiaojie",
      name: "小介",
      sub: "物理科",
      hp: 1000,
      pal: PAL_XJ,
      ok: true,
      weapon: "fist",
      look: {},
      atk: ATK_XJ,
      cd: [0, 7, 8, 9, 30],
      btn: ["重力", "干涉", "撿鞋", "引力"],
      info: "<b>普攻・物理拳</b>：直拳、下勾拳，第三下「F = ma」推掌把人推飛。<br><b>技1 重力加速度</b>：在地面會先跳起來，到最高點再朝最近的敵人俯衝；已經在空中就直接俯衝。<b>起點越高傷害越高</b>（24～90），落地還有小範圍震波。<br><b>技2 干涉</b>：發射紅藍兩道光波交織成的干涉波，命中造成 24 傷害，並讓對方<b>左右移動顛倒 2 秒</b>。<br><b>技3 撿鞋運動</b>：把鞋子丟出去，落地後留在場上 8 秒。敵人撿到（或直接被砸中）會被<b>定身 3 秒並持續扣血</b>；小介自己或隊友撿到則<b>3 秒內持續回血</b>。<br><b>大招 萬有引力</b>：紫色重力場籠罩全場，所有敵人被壓在地上 3 秒動彈不得。期間小介的技能<b>100% 命中，而且同時命中每一個敵人</b>。",
    },
    {
      id: "tim",
      name: "Tim",
      sub: "數學科",
      hp: 1000,
      pal: PAL_TIM,
      ok: true,
      weapon: "fist",
      look: {},
      atk: ATK_TIM,
      cd: [0, 7, 8, 10, 30],
      btn: ["等差", "向量", "集合", "報名費"],
      info: "<b>普攻・解題拳</b>：兩記直拳，第三下全力推掌把人推飛。<br><b>技1 等差數列</b>：前方先出現一排藍色半透明殘影（間距相等的等差數列），接著沿殘影一格一格閃現衝刺撞向敵人；衝得越遠，殘影越多、傷害越高。<br><b>技2 向量</b>：從最近的敵人身上畫出一支向量 AB→ 指向 Tim，把敵人<b>整個拉到 Tim 面前</b>，造成 30 傷害並暈眩 0.45 秒，方便接普攻連段。<br><b>技3 集合</b>：在最近的敵人身上畫出 A、B 兩個交疊的大圓（範圍大、很難躲）。站在 <b>A∩B 交集</b>的敵人受 60 傷害並<b>定身 1.2 秒</b>，只在其中一個圓裡受 25 傷害。<br><b>大招 繳報名費</b>：強制向所有敵人收報名費，扣除目前血量的一定比例並<b>全部補給 Tim</b>。敵人越多每人收越少：1～5 人依序 25%、20%、15%、10%、5%。",
    },
    {
      id: "xiaoqi",
      name: "小祈",
      sub: "生物科",
      hp: 1000,
      pal: PAL_XQ,
      ok: true,
      weapon: "fist",
      look: {},
      atk: ATK_XQ,
      cd: [0, 6, 11, 9, 30],
      btn: ["分裂", "光合", "病毒", "極寒"],
      info: "<b>普攻・掌擊</b>：兩記掌擊，第三下推掌把人推飛。<br><b>技1 細胞分裂</b>：丟出一顆細胞，飛行中一分為二、再分成四，散開打中多個敵人。母細胞 55、分裂後 38、最小的 28 傷害；打中人時會當場分裂，碎片能再打一次同一個人（每一代最多一次），貼身全中最多 121。<br><b>技2 光合作用</b>：在腳邊種下一株植物 4 秒，持續幫自己和附近隊友回血（每人最多約 80）。<br><b>技3 病毒感染</b>：射出病毒，命中後 3 秒內持續扣血；被感染的人碰到自己的隊友會<b>把病毒傳染出去</b>。這一波病毒只流行 6 秒，而且<b>每個人每一波只會被感染一次</b>，痊癒後要等小祈下一次放技能才會再中。<br><b>大招 極寒領域</b>（大招能量累積較慢）：講一個冷笑話，全場進入極寒 10 秒：所有敵人<b>移動速度 -20%</b>，而且尷尬到 <b>2 秒內放不出技能</b>。<br>有 <b>1%</b> 機率講出真的好笑的笑話：所有敵人笑到動彈不得 5 秒（沒有極寒效果），小祈和隊友不會笑，而且<b>傷害 ×2 持續 10 秒並回復 100 血</b>。",
    },
    {
      id: "chelsea",
      name: "Chelsea",
      sub: "英文科",
      hp: 1000,
      pal: PAL_CH,
      ok: true,
      weapon: "fist",
      look: {},
      atk: ATK_CH,
      cd: [0, 6, 7, 14, 30],
      btn: ["紅筆", "單字卡", "過去式", "找趴呢"],
      info: "<b>普攻・Phonics 拳</b>：兩記直拳，第三下推掌把人推飛。<br><b>技1 紅筆批改</b>：拿紅筆朝最近的敵人一劃衝過去，路上每個敵人受 55 傷害並被挑飛，還會被打上紅色「✗」4 秒：<b>攻擊力 -30%、受到的傷害 +15%</b>。<br><b>技2 單字卡</b>：一次扇形射出 3 張單字卡，每張 24 傷害。<br><b>技3 過去式</b>：把自己倒轉回 3 秒前的位置和血量（血量只會變多），同時解除暈眩、定身和持續傷害。<br><b>大招 找趴呢</b>（大招能量累積較慢）：全場被傳送到派對小地圖 10 秒，兩兩配對 1v1；人數是奇數時隨機一人變成「曠野裡的孤狼」。<b>孤狼是自己人</b>：變身狼人，速度和攻擊 ×1.2，可以穿越各個場地到處幫忙。<b>孤狼是敵人</b>：被關進烙單區，我方受到的傷害有 5% 轉移到他身上。",
    },
    {
      id: "zhizhi",
      name: "芝芝",
      sub: "音樂科",
      hp: 1000,
      pal: PAL_ZZ,
      ok: true,
      weapon: "fist",
      look: {},
      atk: ATK_ZZ,
      cd: [0, 6, 9, 10, 30],
      btn: ["DoReMi", "節拍器", "HighC", "音樂劇"],
      info: "<b>普攻・指揮手</b>：兩記揮擊，第三下推掌把人推飛。<br><b>技1 Do Re Mi</b>：連射 Do、Re、Mi 三顆音符，每顆 22 傷害。<br><b>技2 節拍器</b>：頭上的大節拍器左右擺動，跟著拍子前後各打兩下（每下 17），被擺錘打到的敵人會被<b>大力推開</b>。<br><b>技3 High C</b>：飆高音，以芝芝為中心<b>全方向</b>擴散的大範圍音波（半徑約 160），45 傷害並把敵人往外震飛，<b>能打斷霸體</b>。<br><b>大招 音樂劇開演</b>（大招能量累積很慢）：戰鬥暫停，全場一起打音遊 10 秒，打中 80% 以上算成功。芝芝這隊成功的人<b>速度、傷害 ×1.5 持續 10 秒</b>；敵人一律受到 <b>200 + 每 miss 一個多 20</b> 的傷害。1% 機率出現十鍵隱藏版，芝芝這隊成功的人改成<b>無敵 7 秒</b>。",
    },
    {
      id: "chengcheng",
      name: "阿菊",
      sub: "生物科",
      hp: 1050,
      pal: PAL_CC,
      ok: true,
      weapon: "fist",
      look: {},
      atk: ATK_CC,
      cd: [0, 7, 8, 12, 30],
      btn: ["反射", "酵素", "腎上腺", "起床"],
      info: "<b>普攻・生物拳</b>：兩記直拳，第三下推掌把人推飛。打人時不時會喊出聲。<br><b>技1 膝跳反射</b>：進入反射狀態 1.5 秒（期間可以移動），這段時間被打到會<b>完全擋下</b>並立刻反擊，45 傷害、把對方打飛並暈眩 0.5 秒。<br><b>技2 消化酵素</b>：丟出一團消化酵素，落地變成酵素池 3 秒，站在裡面的敵人<b>持續扣血並減速</b>。<br><b>技3 腎上腺素</b>：4 秒內<b>移動速度 +35%、普攻傷害 +25%</b>。<br><b>大招 普斯普斯起床起床</b>：所有敵人昏昏欲睡 5 秒，<b>左右移動顛倒</b>；被打一下就會驚醒，並<b>額外扣 100 血</b>。",
    },
    { ok: false },
  ];
  PASSIVES = {
    guoshi: [
      "田野調查",
      "在地面上累積走動 350 距離後完成一次田野調查，下一次普攻命中傷害 +30% 並暈眩 0.4 秒。",
    ],
    junbao: ["刮鬍泡", "每使用 3 次技能（普攻與大招不算），獲得 3 秒刮鬍泡護盾，受到的傷害降低 20%。"],
    yingzhu: ["小朋友們開工", "開場時全隊傷害與移動速度提升 5%（10 秒），對手傷害降低 5%（10 秒）。"],
    cangge: ["夫妻同心", "與儀姐同隊出場時，攻擊力提升 10%。"],
    guangshun: ["逆轉勝", "血量越低傷害越高，血量見底時最多提升 10%。"],
    shishi: ["夫妻同心", "與蒼哥同隊出場時，最大血量提升 10%。"],
    tim: ["馬拉松跑者", "長跑訓練有素，移動速度永久 +8%。"],
    xiaoqi: ["恆定性", "血量低於 30% 時，每秒自動回復 1% 最大血量。"],
    chengcheng: ["適者生存", "血量低於 50% 時，普攻打中會回復造成傷害的 10%。"],
    chelsea: ["Fluent", "講英文很流利，三個技能冷卻時間 -10%。"],
    zhizhi: ["絕對音感", "普攻每打中第 4 下是「重拍」，傷害 ×1.5。"],
    xiaojie: ["牛頓第三定律", "受到近戰攻擊時，把 5% 的傷害以反作用力還給攻擊者。"],
    maoniang: ["九條命", "每場對戰一次：受到致命傷害時不會倒下，回復 250 血並無敵 2 秒。"],
  };

  for (const c of CHARS)
    if (c.id && PASSIVES[c.id])
      c.info += "<br><b>特性・" + PASSIVES[c.id][0] + "</b>：" + PASSIVES[c.id][1];
  QUOTES = [
    "加油！",
    "你一定可以",
    "相信自己",
    "失敗為成功之母",
    "努力不會白費",
    "明天會更好",
    "天生我材必有用",
  ];
}

const PAL_TIM = {
  skin: "#e8b48e",
  skinD: "#c48c68",
  hair: "#1c1a1e",
  hairH: "#45404c",
  shirt: "#1f8a9a",
  shirtL: "#3fb0bf",
  shirtD: "#156572",
  trim: "#177482",
  logo: "#eef6f7",
  pants: "#1c2236",
  pantsL: "#2e3752",
  pantsD: "#141828",
  shoe: "#2b3c72",
  sole: "#d8dce6",
  glass: "#141414",
  lens: "#a8cbe6",
  eye: "#141414",
  mouth: "#8a3a3a",
  teeth: "#ffffff",
  watch: "#1a1a1a",
};

const PAL_XQ = {
  skin: "#efc4a2",
  skinD: "#cf9c7c",
  hair: "#18161a",
  hairH: "#3c3644",
  shirt: "#f6f2f3",
  shirtD: "#d9d1d5",
  stripe: "#c07888",
  cuff: "#ffffff",
  pants: "#16161a",
  pantsL: "#2c2c34",
  pantsD: "#0c0c10",
  shoe: "#f3b6c3",
  sole: "#ffffff",
  glass: "#3a3a3a",
  lens: "#d4e8f4",
  eye: "#18161a",
  mouth: "#b0545c",
  teeth: "#ffffff",
  earring: "#c9a0ff",
  watch: "#1a1a1a",
};

const ATK_TIM = {
  1: { dur: 0.26, a0: 0.085, a1: 0.155, dmg: 26, kb: 45, up: 20, range: 28 },
  2: { dur: 0.28, a0: 0.095, a1: 0.175, dmg: 29, kb: 60, up: 40, range: 28 },
  3: { dur: 0.46, a0: 0.18, a1: 0.28, dmg: 57, kb: 220, up: 170, range: 38 },
};

const ATK_XQ = {
  1: { dur: 0.26, a0: 0.085, a1: 0.155, dmg: 29, kb: 45, up: 20, range: 28 },
  2: { dur: 0.28, a0: 0.095, a1: 0.175, dmg: 32, kb: 60, up: 40, range: 28 },
  3: { dur: 0.47, a0: 0.19, a1: 0.285, dmg: 62, kb: 220, up: 170, range: 38 },
};

const PAL_CH = {
  skin: "#efc6a6",
  skinD: "#cf9e80",
  hair: "#1a171c",
  hairH: "#3a3440",
  cardi: "#dcdcd8",
  cardiD: "#b4b4b0",
  shirt: "#18181c",
  shirtD: "#18181c",
  print: "#e8e8e8",
  purple: "#8a5ac0",
  patch1: "#e84a4a",
  patch2: "#f2c84a",
  mask: "#dcb68a",
  maskD: "#b8946a",
  glass: "#c9a050",
  lens: "#f3dc8a",
  pants: "#5c82ba",
  pantsL: "#82a4d4",
  pantsD: "#3f5f94",
  shoe: "#8a92a0",
  sole: "#e8e8ea",
  eye: "#1a171c",
  mouth: "#b0545c",
  teeth: "#ffffff",
  neck: "#7fd3ff",
};

const PAL_ZZ = {
  skin: "#f0c8a8",
  skinD: "#d0a082",
  hair: "#1c181a",
  hairH: "#3e3640",
  cardi: "#f1ead8",
  cardiD: "#d4ccb4",
  shirt: "#141416",
  shirtD: "#141416",
  btn: "#f6f6f4",
  pants: "#3e3f45",
  pantsL: "#5a5b62",
  pantsD: "#2c2d32",
  sock: "#141416",
  shoe: "#f3efe4",
  sole: "#d8d2c2",
  glass: "#5a5a60",
  lens: "#dce8f0",
  eye: "#1c181a",
  mouth: "#a0444c",
  teeth: "#ffffff",
};

const ATK_CH = {
  1: { dur: 0.26, a0: 0.085, a1: 0.155, dmg: 27, kb: 45, up: 20, range: 28 },
  2: { dur: 0.28, a0: 0.095, a1: 0.175, dmg: 30, kb: 60, up: 40, range: 28 },
  3: { dur: 0.46, a0: 0.18, a1: 0.28, dmg: 58, kb: 220, up: 170, range: 38 },
};

const ATK_ZZ = {
  1: { dur: 0.25, a0: 0.08, a1: 0.15, dmg: 26, kb: 45, up: 20, range: 28 },
  2: { dur: 0.27, a0: 0.09, a1: 0.17, dmg: 29, kb: 60, up: 40, range: 28 },
  3: { dur: 0.45, a0: 0.18, a1: 0.27, dmg: 56, kb: 220, up: 170, range: 38 },
};

const PAL_CC = {
  skin: "#d9a27a",
  skinD: "#b8825c",
  hair: "#1c1a1e",
  hairH: "#3e3a44",
  shirt: "#f4f4f4",
  shirtD: "#d8d8dc",
  vest: "#8f9399",
  vestD: "#6c7076",
  vestL: "#a8acb2",
  collar: "#3a3c42",
  pants: "#ececee",
  pantsL: "#ffffff",
  pantsD: "#c8c8cc",
  stripe: "#5a5c62",
  shoe: "#a89c88",
  sole: "#e6e0d4",
  eye: "#1c1a1e",
  mouth: "#8a3a3a",
  teeth: "#ffffff",
  watch: "#c8ccd2",
};

const ATK_CC = {
  1: { dur: 0.26, a0: 0.085, a1: 0.155, dmg: 27, kb: 45, up: 20, range: 28 },
  2: { dur: 0.28, a0: 0.095, a1: 0.175, dmg: 30, kb: 60, up: 40, range: 28 },
  3: { dur: 0.46, a0: 0.18, a1: 0.28, dmg: 58, kb: 220, up: 170, range: 38 },
};
