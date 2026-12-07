// 阵容强度分析：前排 / 后排 / 综合评分 + 装备推荐与合装优先级
(function (root) {
  const M = root.S19META, S = root.S19;
  const FRONT = new Set(["T", "F"]);
  const COST_BASE = { 1: 1, 2: 1.6, 3: 2.4, 4: 3.4, 5: 4.6, 7: 6.5 };
  const TIER_MULT = { "S+": 1.25, S: 1.15, A: 1.05, B: 1, C: 0.92, D: 0.85 };
  const TIER_STEP = ["D", "C", "B", "A", "S", "S+"];
  // 偏前排 / 偏输出的羁绊加成（每档）
  const FRONT_TRAITS = { "保镖": 1.6, "重装": 1.4, "心之钢": 0.6, "主唱": 0.8, "经纪人": 0.6, "合奏": 0.8 };
  const BACK_TRAITS = { "法师": 1.6, "制作人": 1.2, "花式射手": 1.3, "疾风": 1.1, "爵士乐": 1, "舞者": 1, "R&B": 1.2, "K/DA": 0.7, "天才": 0.8, "编舞师": 0.8, "返场": 0.6, "合奏": 0.8 };

  const roleOf = u => M.roles[u.e] || "B";
  const tierOf = u => M.tiers[u.e] || "B";
  const power = u => (COST_BASE[u.c] || 1) * (TIER_MULT[tierOf(u)] || 1);
  const grade = s => s >= 85 ? "S" : s >= 72 ? "A" : s >= 58 ? "B" : s >= 45 ? "C" : "D";

  function evaluate(units, traitAnalysis) {
    const front = units.filter(u => FRONT.has(roleOf(u)));
    const back = units.filter(u => !FRONT.has(roleOf(u)));
    const tiers = Object.fromEntries(traitAnalysis.list.filter(x => x.tier > 0 && !x.unique).map(x => [x.t, x.tier]));

    let fRaw = front.reduce((s, u) => s + power(u), 0);
    let bRaw = back.reduce((s, u) => s + power(u) * (roleOf(u) === "SP" ? 0.6 : 1), 0);
    for (const [t, k] of Object.entries(tiers)) {
      if (FRONT_TRAITS[t]) fRaw += FRONT_TRAITS[t] * k;
      if (BACK_TRAITS[t]) bRaw += BACK_TRAITS[t] * k;
    }
    const n = Math.max(units.length, 1);
    // 以 10 人口满配为基准归一化
    let frontScore = Math.min(100, fRaw / (24 * n / 10) * 100);
    let backScore = Math.min(100, bRaw / (42 * n / 10) * 100);

    const warnings = [];
    if (front.length < 3) { frontScore *= 0.8; warnings.push(`前排只有 ${front.length} 个，容易被切后排，建议至少 3 个`); }
    if (front.length > 6) { backScore *= 0.85; warnings.push(`前排 ${front.length} 个偏多，输出可能不够`); }
    // 七费双核（琴女法系 + 史密奇物理）是设计好的，不算混搭
    const dmg = back.filter(u => u.c < 7);
    const ap = dmg.filter(u => roleOf(u) === "AP").length;
    const ad = dmg.filter(u => ["AD", "AS", "B"].includes(roleOf(u))).length;
    if (ap >= 2 && ad >= 2) warnings.push(`法系 ${ap} 个、物理 ${ad} 个混搭，输出装分散，优先给 2 个主 C 做满`);

    const depth = traitAnalysis.list.filter(x => x.tier > 0 && !x.unique).reduce((s, x) => s + x.tier, 0);
    const overall = Math.min(100, frontScore * 0.4 + backScore * 0.5 + Math.min(depth, 15) / 15 * 10);

    // 主 C / 副 C / 主坦
    const byPower = arr => arr.slice().sort((a, b) => power(b) - power(a));
    const carries = byPower(back.filter(u => roleOf(u) !== "SP"));
    const tanks = byPower(front);
    const has = e => units.some(u => u.e === e);
    let mainC = carries[0], subC = carries[1];
    if (has("Sona") && has("Smeech")) { mainC = units.find(u => u.e === "Sona"); subC = units.find(u => u.e === "Smeech"); }
    const picks = [];
    if (mainC) picks.push(["主 C", mainC]);
    if (subC) picks.push(["副 C", subC]);
    if (tanks[0]) picks.push(["主坦", tanks[0]]);
    if (tanks[1]) picks.push(["副坦", tanks[1]]);

    const itemsPlan = picks.map(([label, u]) => {
      const fixed = M.builds[u.e];
      return { label, unit: u, role: roleOf(u), items: fixed || M.templates[roleOf(u)], source: fixed ? "实战数据" : "定位模板" };
    });

    // 合装优先级：主 C 第一件 > 主坦第一件 > 副 C 第一件 > 其余；窃贼手套（偷偷）有两个拳套就合
    const order = [];
    const pushItem = (plan, idx) => plan && plan.items[idx] && order.push({ item: plan.items[idx], who: plan.unit.n, label: plan.label });
    const [pC, pS, pT, pT2] = [itemsPlan.find(p => p.label === "主 C"), itemsPlan.find(p => p.label === "副 C"), itemsPlan.find(p => p.label === "主坦"), itemsPlan.find(p => p.label === "副坦")];
    pushItem(pC, 0); pushItem(pT, 0); pushItem(pS, 0); pushItem(pC, 1); pushItem(pS, 1); pushItem(pT, 1);
    pushItem(pC, 2); pushItem(pS, 2); pushItem(pT, 2); pushItem(pT2, 0);

    const comp = {};
    for (const p of itemsPlan) for (const it of p.items) for (const c of (M.items[it] || [])) comp[c] = (comp[c] || 0) + 1;
    const components = Object.entries(comp).sort((a, b) => b[1] - a[1]);

    return {
      frontScore: Math.round(frontScore), backScore: Math.round(backScore), overall: Math.round(overall),
      grade: grade(overall), front, back, warnings, itemsPlan, order, components,
      tierAvg: TIER_STEP[Math.round(units.reduce((s, u) => s + TIER_STEP.indexOf(tierOf(u)), 0) / n)] || "B",
    };
  }

  root.S19Analysis = { evaluate, roleOf, tierOf, power };
})(typeof window !== "undefined" ? window : globalThis);
