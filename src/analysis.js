// 阵容强度分析
// 1) 单卡评分：以费用为基准，按真实基础属性在「同费用 + 同类（坦克 / 输出）」内归一化，再乘 seemeta 强度评级
// 2) 阵容评分：前排 / 后排（单卡评分 + 羁绊加成，按全员二星估算）+ 功能装均衡 + 羁绊深度
// 3) 出装：主C / 副C / 主坦 / 副坦 / 功能位，保证 破甲 / 减魔抗 / 重伤 / 减伤 四类功能装覆盖
(function (root) {
  const M = root.S19META, S = root.S19;
  const COST_BASE = { 1: 30, 2: 42, 3: 55, 4: 68, 5: 82, 7: 95 };
  const TIER_MULT = { "S+": 1.12, S: 1.06, A: 1, B: 0.95, C: 0.9, D: 0.85 };
  const FRONT_TRAITS = { "保镖": 1.6, "重装": 1.4, "心之钢": 0.6, "主唱": 0.9, "经纪人": 0.6, "海之歌": 0.6 };
  const BACK_TRAITS = { "法师": 1.6, "制作人": 1.2, "花式射手": 1.3, "疾风": 1.1, "爵士乐": 1.1, "舞者": 1.1, "R&B": 1.2, "K/DA": 0.8, "天才": 0.8, "编舞师": 0.8, "返场": 0.6, "合奏": 1, "离子火花": 0.6, "真实伤害": 0.8 };
  const FN_TIP = {
    "破甲": "物理输出打坦克更快，同类效果有一件即可。",
    "减魔抗": "核心装备有了再补功能装，同类效果选一件即可。",
    "重伤": "克制回血阵容（吸血鬼、蒙多等），全队有一件即可。",
    "减伤": "交给站前排的主坦，抗住集火。",
  };

  // ---------- 定位 ----------
  function roleOf(u) {
    const s = M.stats[u.e] || {}; const z = s.itz || "";
    if (u.e === "Sona") return "AP";
    if (u.e === "Smeech") return "F";
    if (u.e === "Nunu & Willump" || z.includes("tank")) return "T";
    const magic = z.startsWith("magic");
    if ((z.includes("fighter") || z.includes("assassin")) && (s.rg || 1) <= 2) return z.includes("assassin") ? "AS" : "F";
    return magic ? "AP" : "AD";
  }
  const isMagic = u => u.e === "Sona" || (u.e !== "Smeech" && (M.stats[u.e]?.itz || "").startsWith("magic"));
  const tierOf = u => M.tiers[u.e] || "B";

  // ---------- 单卡评分（同费用同类归一化） ----------
  const tankiness = s => s.hp * (1 + (s.ar + s.mr) / 200);
  const damage = (u, s) => {
    const range = s.rg >= 4 ? 1.1 : 1;
    if (!isMagic(u)) return s.ad * s.as * range;
    return s.as / Math.max(s.mana - s.im, 10) * 1000 * range; // 法系：施法频率
  };
  const NORM = (() => {
    const groups = {};
    for (const c of S.champions) {
      const s = M.stats[c.e]; if (!s) continue;
      const r = roleOf(c);
      const add = (k, v) => { if (v > 0) (groups[k] = groups[k] || []).push(v); };
      if (r === "T" || r === "F") add(c.c + ":tank", tankiness(s));
      if (r !== "T") add(c.c + ":dmg:" + (isMagic(c) ? "m" : "a"), damage(c, s));
    }
    const mean = {}; for (const [k, a] of Object.entries(groups)) mean[k] = a.reduce((x, y) => x + y, 0) / a.length;
    return mean;
  })();
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const scoreCache = {};
  function unitScore(u) {
    if (scoreCache[u.e]) return scoreCache[u.e];
    const s = M.stats[u.e], r = roleOf(u);
    let norm = 1;
    if (s && u.e !== "Sona") {
      const t = s.hp > 0 && NORM[u.c + ":tank"] ? clamp(tankiness(s) / NORM[u.c + ":tank"], 0.75, 1.25) : 1;
      const dk = u.c + ":dmg:" + (isMagic(u) ? "m" : "a");
      const d = NORM[dk] ? clamp(damage(u, s) / NORM[dk], 0.75, 1.25) : 1;
      norm = r === "T" ? t : r === "F" ? (t + d) / 2 : d;
    }
    const v = Math.min(100, Math.round((COST_BASE[u.c] || 30) * (0.7 + 0.3 * norm) * (TIER_MULT[tierOf(u)] || 1)));
    return (scoreCache[u.e] = { score: v, norm, role: r });
  }

  // ---------- 出装 ----------
  const poolOf = u => {
    const base = M.pools[(M.stats[u.e] || {}).itz] || [];
    if (M.builds[u.e]) return M.builds[u.e].concat(base);
    if (base.length) return base;
    const r = roleOf(u);
    return M.pools[r === "T" ? "magictank" : r === "AP" ? "magiccaster" : r === "AD" ? "attackmarksman" : "attackfighter"];
  };
  const fnOf = it => Object.keys(M.func).filter(f => M.func[f].includes(it));

  function planItems(units) {
    const by = arr => arr.slice().sort((a, b) => unitScore(b).score - unitScore(a).score);
    const tanks = by(units.filter(u => roleOf(u) === "T"));
    const fighters = by(units.filter(u => roleOf(u) === "F"));
    const carries = by(units.filter(u => ["AP", "AD", "AS"].includes(roleOf(u))));
    const has = e => units.find(u => u.e === e);
    const mainC = has("Sona") || carries[0] || fighters[0];
    const subC = (has("Sona") && has("Smeech")) || by(carries.concat(fighters)).find(u => u !== mainC);
    const front = tanks.length ? tanks : fighters.filter(u => u !== subC);
    const [mainT, subT, utilT] = [front[0], front[1], front[2] || null];
    const plan = [], used = new Set();
    const mk = (label, u, kind) => {
      if (!u || used.has(u.e)) return;
      used.add(u.e);
      const pool = poolOf(u).filter((x, i, a) => a.indexOf(x) === i);
      let items = pool.slice(0, 3);
      if (kind === "subT") { // 副坦尽量不和主坦撞装
        const taken = new Set(plan.filter(p => p.kind === "mainT").flatMap(p => p.items));
        const fresh = pool.filter(x => !taken.has(x));
        if (fresh.length >= 3) items = fresh.slice(0, 3);
      }
      plan.push({ label, kind, unit: u, items, alts: pool.filter(x => !items.includes(x)).slice(0, 2), fixes: {} });
    };
    mk("主 C", mainC, "mainC"); mk("副 C", subC, "subC"); mk("主坦", mainT, "mainT"); mk("副坦", subT, "subT");

    // 功能装均衡：缺哪类补哪类
    const covered = () => new Set(plan.flatMap(p => p.items.flatMap(fnOf)));
    const P = k => plan.find(p => p.kind === k);
    const put = (p, item, fn) => {
      if (!p || p.items.includes(item)) return false;
      const slot = p.kind === "util" ? p.items.length : 2;
      if (p.items[slot]) p.alts = [p.items[slot], ...p.alts].filter((x, i, a) => x !== item && a.indexOf(x) === i).slice(0, 2);
      p.items[slot] = item; p.fixes[item] = fn; return true;
    };
    let util = null;
    const utilPlan = () => {
      if (util) return util;
      if (utilT && !used.has(utilT.e)) { used.add(utilT.e); util = { label: "功能位", kind: "util", unit: utilT, items: [], alts: [], fixes: {} }; plan.push(util); return util; }
      return P("subT") || P("mainT");
    };
    if (!covered().has("减伤") && P("mainT")) put(P("mainT"), "石像鬼石板甲", "减伤");
    if (!covered().has("破甲")) {
      const ad = plan.find(p => ["mainC", "subC"].includes(p.kind) && !isMagic(p.unit) && p.unit.e !== "Smeech");
      if (ad) put(ad, "最后的轻语", "破甲"); else put(utilPlan(), "薄暮法袍", "破甲");
    }
    if (!covered().has("减魔抗")) {
      const h = utilPlan();
      if (h) put(h, isMagic(h.unit) ? "离子火花" : "薄暮法袍", "减魔抗");
    }
    if (!covered().has("重伤")) put(utilPlan(), "日炎斗篷", "重伤");

    const cov = covered();
    const funcs = Object.keys(M.func).map(f => ({ f, ok: cov.has(f), by: plan.flatMap(p => p.items.filter(it => fnOf(it).includes(f)).map(it => `${it}（${p.unit.n}）`)) }));

    // 合装顺序
    const order = [];
    const add = (p, item, tag, why) => { if (p && item && !order.some(o => o.item === item && o.who === p.unit.n)) order.push({ item, who: p.unit.n, tag, why, comps: M.items[item] || [] }); };
    const mc = P("mainC"), sc = P("subC"), mt = P("mainT"), st = P("subT");
    if (mc) add(mc, mc.items[0], "优先做", mc.unit.e === "Sona" ? "两滴眼泪先合蓝霸符。只有眼泪和斗篷时可先做适应性头盔。" : "主 C 第一件决定能否成型，散件先往这里凑。");
    if (mt) add(mt, mt.items.find(it => fnOf(it).includes("减伤")) || mt.items[0], "承伤", FN_TIP["减伤"]);
    if (sc) add(sc, sc.items[0], "输出", "副 C 第一件，让第二个输出点也能打出伤害。");
    for (const p of plan) for (const [it, f] of Object.entries(p.fixes)) if (f && f !== "减伤") add(p, it, "补" + f, FN_TIP[f]);
    for (const p of [mc, sc, mt, st, util]) if (p) for (const it of p.items) add(p, it, p.label, "");
    const comp = {};
    for (const p of plan) for (const it of p.items) for (const c of (M.items[it] || [])) comp[c] = (comp[c] || 0) + 1;
    return { plan, order, funcs, components: Object.entries(comp).sort((a, b) => b[1] - a[1]), mainC, mainT };
  }

  // ---------- 阵容评分 ----------
  const grade = s => s >= 85 ? "S" : s >= 72 ? "A" : s >= 58 ? "B" : s >= 45 ? "C" : "D";
  function evaluate(units, traitAnalysis) {
    const n = Math.max(units.length, 1);
    let fRaw = 0, bRaw = 0;
    for (const u of units) {
      const { score, role } = unitScore(u);
      if (role === "T") fRaw += score;
      else if (role === "F") { fRaw += score * 0.55; bRaw += score * 0.6; }
      else bRaw += score;
    }
    const act = traitAnalysis.list.filter(x => x.tier > 0 && !x.unique);
    for (const x of act) { fRaw += (FRONT_TRAITS[x.t] || 0) * x.tier * 6; bRaw += (BACK_TRAITS[x.t] || 0) * x.tier * 6; }
    const scale = n / 10;
    let frontScore = Math.min(100, fRaw / (470 * scale) * 100);
    let backScore = Math.min(100, bRaw / (560 * scale) * 100);
    const front = units.filter(u => ["T", "F"].includes(roleOf(u)));
    const back = units.filter(u => !["T", "F"].includes(roleOf(u)));
    const warnings = [];
    const tanks = units.filter(u => roleOf(u) === "T").length;
    if (tanks < 2) { frontScore *= 0.8; warnings.push(`真正的坦克只有 ${tanks} 个，主坦压力大，建议至少 2～3 个`); }
    if (tanks > 5) { backScore *= 0.88; warnings.push(`坦克 ${tanks} 个偏多，输出可能不够`); }
    if (back.length + units.filter(u => roleOf(u) === "F").length < 3) warnings.push("输出位不足 3 个，后期打不动");
    const dmg = back.filter(u => u.c < 7);
    const ap = dmg.filter(isMagic).length, ad = dmg.length - ap;
    if (ap >= 2 && ad >= 2) warnings.push(`法系 ${ap} 个、物理 ${ad} 个混搭，装备分散，先保证两个主 C 做满`);
    const items = planItems(units);
    const utility = items.funcs.filter(f => f.ok).length / 4 * 100;
    const depth = Math.min(act.reduce((s, x) => s + x.tier, 0), 16) / 16 * 100;
    const overall = Math.round(frontScore * 0.35 + backScore * 0.4 + depth * 0.1 + utility * 0.15);
    return {
      frontScore: Math.round(frontScore), backScore: Math.round(backScore), utility: Math.round(utility), depth: Math.round(depth),
      overall, grade: grade(overall), front, back, warnings, items,
      advice: items.mainT && items.mainC ? `用${items.mainT.n}承伤，把主要输出装集中给${items.mainC.n}。` : "",
    };
  }

  root.S19Analysis = { evaluate, roleOf, tierOf, unitScore, planItems, isMagic };
})(typeof window !== "undefined" ? window : globalThis);
