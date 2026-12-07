// 阵容搜索引擎：随机重启 + 模拟退火，纯前端运行
(function (root) {
  const S = root.S19;
  const SMEECH = "Smeech", SONA = "Sona";

  function rng(seed) { // mulberry32，可复现
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 根据本局合奏组合，生成带“合奏”羁绊的弈子表
  function buildUnits(collabEn, sonaBand) {
    const set = new Set(collabEn);
    return S.champions.map((c, i) => {
      const t = c.t.slice();
      const collab = c.e === SONA || set.has(c.e);
      if (collab && !t.includes("合奏")) t.push("合奏");
      if (c.e === SONA && sonaBand && !t.includes(sonaBand)) t.push(sonaBand);
      return { ...c, t, collab, idx: i };
    });
  }

  function tierOf(trait, count) {
    const bp = S.traits[trait];
    if (!bp) return count > 0 ? 1 : 0; // 独有羁绊：有即激活
    let k = 0;
    for (const b of bp) if (count >= b) k++;
    return k;
  }

  // 统计羁绊：opts.kdaStars = 每个K/DA弈子按几星计；emblems = {羁绊:数量}
  function analyze(units, opts) {
    const counts = {};
    for (const u of units) for (const t of u.t) {
      counts[t] = (counts[t] || 0) + (t === "K/DA" ? opts.kdaStars : 1);
    }
    for (const [t, n] of Object.entries(opts.emblems || {})) {
      if (n > 0) counts[t] = (counts[t] || 0) + (t === "K/DA" ? opts.kdaStars : 1) * n;
    }
    const list = [];
    let nonUnique = 0;
    for (const [t, n] of Object.entries(counts)) {
      const tier = tierOf(t, n);
      const unique = !S.traits[t];
      if (tier > 0 && !unique && (t !== "合奏" || opts.collabCounts)) nonUnique++;
      list.push({ t, n, tier, unique, bp: S.traits[t] || null });
    }
    list.sort((a, b) => (b.tier > 0) - (a.tier > 0) || a.unique - b.unique || b.tier - a.tier || b.n - a.n);
    return { counts, list, nonUnique };
  }

  // 解锁史密奇阵容评分：先凑够非独有羁绊数，其次合奏≥3（推进娑娜解锁），再其次便宜、与大成阵容重合多
  function scoreUnlock(units, opts, ctx) {
    const a = analyze(units, opts);
    const need = opts.target;
    let s = Math.min(a.nonUnique, need) * 1000 + Math.max(0, a.nonUnique - need) * 10;
    const collabN = a.counts["合奏"] || 0;
    if (opts.collabMin > 0) s += (collabN >= opts.collabMin ? 400 : collabN * 60);
    // 羁绊层级越深越好（同样9羁绊时）
    for (const x of a.list) if (!x.unique && x.tier > 1) s += (x.tier - 1) * 8;
    let cost = 0;
    for (const u of units) cost += u.c;
    s -= cost * opts.costPenalty;
    if (ctx && ctx.finalSet) for (const u of units) if (ctx.finalSet.has(u.e)) s += 25;
    return s;
  }

  const TIER_W = [0, 4, 8, 13, 17, 21, 25, 29, 33];
  // 大成阵容评分：羁绊档位 + 合奏5 + 史密奇羁绊 + 费用（质量）
  function scoreFinal(units, opts) {
    const a = analyze(units, opts);
    let s = 0;
    for (const x of a.list) {
      if (!x.tier) continue;
      if (x.unique) { s += 3; continue; }
      let w = TIER_W[x.tier] || 33;
      if (x.t === "合奏") w += x.tier === 2 ? 18 : 10;
      if (x.t === "爵士乐" || x.t === "舞者") w += 6;
      s += w;
    }
    if ((a.counts["合奏"] || 0) < 3) s -= 20; // 大成至少 娑娜 + 两张合奏
    const es = new Set(units.map(u => u.e));
    for (const p of S.packages || []) if (p.every(e => es.has(e))) s += 15;
    const SA = root.S19Analysis;
    if (SA) { // 用单卡评分（属性归一化 × 强度评级）代替单纯费用
      const tanks = units.filter(u => SA.roleOf(u) === "T").length;
      if (tanks < 2) s -= 25; else if (tanks > 5) s -= 10;
    }
    for (const u of units) {
      s += SA ? SA.unitScore(u).score * 0.12 : u.c * 1.6;
      // 有没激活任何非独有羁绊的弈子，扣分
      const useful = u.t.some(t => S.traits[t] && tierOf(t, a.counts[t]) > 0);
      if (!useful && u.c < 7) s -= 6;
    }
    return s;
  }

  function keyOf(units) { return units.map(u => u.idx).sort((x, y) => x - y).join(","); }

  function search(pool, must, size, scoreFn, cfg) {
    const R = rng(cfg.seed || 7);
    const mustIdx = new Set(must.map(u => u.idx));
    const free = pool.filter(u => !mustIdx.has(u.idx));
    const slots = size - must.length;
    if (slots < 0 || free.length < slots) return [];
    const found = new Map();
    for (let r = 0; r < cfg.restarts; r++) {
      // 随机初始
      const shuffled = free.slice();
      for (let i = shuffled.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
      let cur = shuffled.slice(0, slots);
      let curS = scoreFn(must.concat(cur));
      let best = cur.slice(), bestS = curS;
      let T = cfg.t0;
      for (let it = 0; it < cfg.iters; it++) {
        const out = Math.floor(R() * slots);
        const cand = free[Math.floor(R() * free.length)];
        if (cur.some(u => u.idx === cand.idx)) continue;
        const next = cur.slice(); next[out] = cand;
        const ns = scoreFn(must.concat(next));
        if (ns >= curS || R() < Math.exp((ns - curS) / T)) {
          cur = next; curS = ns;
          if (curS > bestS) { bestS = curS; best = cur.slice(); }
        }
        T = Math.max(0.5, T * cfg.cool);
      }
      // 贪心收尾：逐个位置尝试替换
      let improved = true;
      while (improved) {
        improved = false;
        for (let i = 0; i < slots; i++) for (const cand of free) {
          if (best.some(u => u.idx === cand.idx)) continue;
          const next = best.slice(); next[i] = cand;
          const ns = scoreFn(must.concat(next));
          if (ns > bestS + 1e-9) { best = next; bestS = ns; improved = true; }
        }
      }
      const board = must.concat(best);
      found.set(keyOf(board), { units: board, score: bestS });
    }
    // 去重 + 多样性（重合≥ size-1 的视为同一套）
    const all = [...found.values()].sort((a, b) => b.score - a.score);
    const picked = [];
    for (const b of all) {
      const ids = new Set(b.units.map(u => u.idx));
      if (picked.some(p => p.units.filter(u => ids.has(u.idx)).length >= size - 1)) continue;
      picked.push(b);
      if (picked.length >= cfg.topK) break;
    }
    return picked;
  }

  function solve(input) {
    const units = buildUnits(input.collab, input.sonaBand);
    const byE = Object.fromEntries(units.map(u => [u.e, u]));
    const unlocked = new Set(input.unlocked || []);
    const banned = new Set(input.banned || []);
    const usable = u => !banned.has(u.e) && (!u.lock || unlocked.has(u.e));
    const base = {
      kdaStars: input.kdaStars || 2, emblems: input.emblems || {},
      collabCounts: input.collabCounts !== false,
    };
    const cfgF = { restarts: 40, iters: 2500, t0: 25, cool: 0.998, topK: 4, seed: 11 };
    const cfgU = { restarts: 50, iters: 2500, t0: 300, cool: 0.997, topK: 5, seed: 23 };

    // 1) 大成阵容：必带 娑娜 + 史密奇（两张7费视为已解锁）
    const fMust = [byE[SONA], byE[SMEECH]].concat((input.pinned || []).map(e => byE[e]).filter(Boolean))
      .filter((u, i, arr) => arr.findIndex(x => x.idx === u.idx) === i);
    const fPool = units.filter(u => u.e !== "Baron Nashor" && u.e !== SONA && u.e !== SMEECH &&
      (usable(u) || (input.finalAllowLocked && !banned.has(u.e) && u.c < 7)));
    const finals = search(fPool, fMust, input.finalSize || 10, b => scoreFinal(b, base), cfgF);

    // 2) 解锁史密奇阵容：不用7费，默认不用未解锁弈子
    const uOpts = { ...base, target: input.target || 9, collabMin: input.collabMin ?? 3, costPenalty: input.costPenalty ?? 12 };
    const finalSet = finals[0] ? new Set(finals[0].units.map(u => u.e)) : null;
    const uMust = (input.pinned || []).map(e => byE[e]).filter(u => u && u.c < 7 && usable(u));
    const uPool = units.filter(u => u.c < 7 && u.c <= (input.unlockMaxCost || 5) && usable(u));
    const unlocks = search(uPool, uMust, input.unlockSize || 9, b => scoreUnlock(b, uOpts, { finalSet }), cfgU);

    const decorate = (b, opts) => ({ ...b, analysis: analyze(b.units, opts) });
    return {
      units,
      finals: finals.map(b => decorate(b, base)),
      unlocks: unlocks.map(b => decorate(b, uOpts)),
    };
  }

  root.S19Engine = { solve, analyze, buildUnits, tierOf };
})(typeof window !== "undefined" ? window : globalThis);
