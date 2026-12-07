(function () {
  const S = window.S19, E = window.S19Engine;
  const $ = s => document.querySelector(s);
  const byE = Object.fromEntries(S.champions.map(c => [c.e, c]));
  const zh = e => (byE[e] ? byE[e].n : e);
  const LS = "s19collab.v2";

  const state = Object.assign({
    combo: 17, picked: [], unlocked: ["Vladimir"], pinned: [], banned: [], emblems: {},
    unlockSize: 9, finalSize: 10, unlockMaxCost: 4, kdaStars: 2, collabCounts: true, collabMin: 3,
    sonaBand: "K/DA", finalAllowLocked: false,
  }, (() => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } })());
  const m = location.hash.match(/c=(\d+)/); if (m) state.combo = +m[1];
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(state)); } catch (e) {} };
  const curCollab = () => new Set(S.collabs[state.combo - 1]);

  const collabPool = [...new Set(S.collabs.flat())].sort((a, b) => byE[a].c - byE[b].c || zh(a).localeCompare(zh(b), "zh"));
  // 棋子标签：♪=本局合奏，🔒=需解锁
  const chip = (c, extra = "", attrs = "", marks = true) => {
    const co = marks && (c.e === "Sona" || curCollab().has(c.e));
    const tr = marks && window.S19META ? window.S19META.tiers[c.e] : "";
    return `<span class="chip c${c.c} ${extra} ${co ? "co" : ""}" ${attrs}><b>${c.c}</b>${c.n}${marks && c.lock ? "<i>🔒</i>" : ""}${co ? "<i>♪</i>" : ""}${tr ? `<span class="tr ${tr}">${tr}</span>` : ""}</span>`;
  };

  // ---------- 合奏选择 ----------
  function renderPicker() {
    $("#pickChips").innerHTML = collabPool.map(e => chip(byE[e], state.picked.includes(e) ? "on" : "", `data-pick="${e}"`, false)).join("");
    const match = g => state.picked.every(p => g.includes(p));
    $("#combos").innerHTML = S.collabs.map((g, i) => `<button class="combo ${state.combo === i + 1 ? "sel" : ""} ${match(g) ? "" : "dim"}" data-combo="${i + 1}">
        <span class="no">#${i + 1}</span>${g.map(e => `<span class="mini c${byE[e].c}">${zh(e)}</span>`).join("")}</button>`).join("");
    const hits = S.collabs.map((g, i) => match(g) ? i + 1 : 0).filter(Boolean);
    $("#matchInfo").textContent = state.picked.length
      ? (hits.length ? `匹配到 ${hits.length} 组：${hits.map(h => "#" + h).join(" ")}${hits.length > 1 ? "，再点一个就能锁定" : "，已自动选中"}` : "没有组合同时包含这些棋子，检查一下是否点错")
      : "点上面你这局看到带「合奏」的棋子，一般点 2 个就能锁定是 40 组里的哪一组";
    if (state.picked.length && hits.length === 1 && state.combo !== hits[0]) { state.combo = hits[0]; renderPicker(); renderBoard(); run(); }
  }

  // ---------- 当前阵容（锁定）实时计数 ----------
  function renderBoard() {
    const units = E.buildUnits(S.collabs[state.combo - 1], state.sonaBand).filter(u => state.pinned.includes(u.e));
    const a = E.analyze(units, { kdaStars: +state.kdaStars, emblems: state.emblems, collabCounts: state.collabCounts });
    $("#pinList").innerHTML = units.map(u => chip(u, "x", `data-unpin="${u.e}"`)).join("") || `<i class="hint">还没选。在上面搜索框输入名字，点结果加入</i>`;
    const pct = Math.min(100, a.nonUnique / 9 * 100);
    $("#meter").innerHTML = `<div class="mt"><b class="${a.nonUnique >= 9 ? "okc" : ""}">${a.nonUnique}</b> / 9 个已激活非独有羁绊 · ${units.length} 人口</div>
      <div class="bar"><span style="width:${pct}%"></span></div>
      <div class="traits">${tags(a, true)}</div>${units.length >= 4 ? anaBlock(units, a) : ""}`;
  }
  function renderSearch() {
    const q = $("#search").value.trim();
    if (!q) { $("#searchRes").innerHTML = ""; return; }
    const res = S.champions.filter(c => c.c < 7 && (c.n.includes(q) || c.e.toLowerCase().includes(q.toLowerCase()) || c.t.some(t => t.includes(q)))).slice(0, 16);
    $("#searchRes").innerHTML = res.map(c => chip(c, state.pinned.includes(c.e) ? "on" : "", `data-pin="${c.e}" title="${c.t.join(" / ")}"`)).join("") || `<i class="hint">没找到</i>`;
  }

  // ---------- 设置 ----------
  function renderSettings() {
    const locked = S.champions.filter(c => c.lock && c.e !== "Smeech" && c.e !== "Sona" && c.e !== "Baron Nashor");
    $("#unlockedChips").innerHTML = locked.map(c => chip(c, state.unlocked.includes(c.e) ? "on" : "", `data-unl="${c.e}" title="${c.lock}"`, false)).join("");
    const opts = S.champions.filter(c => c.c < 7).map(c => `<option value="${c.e}">${c.c}费 ${c.n}</option>`).join("");
    $("#banSel").innerHTML = `<option value="">+ 禁用棋子</option>` + opts;
    $("#embSel").innerHTML = `<option value="">+ 转职纹章</option>` + Object.keys(S.traits).filter(t => t !== "合奏").map(t => `<option>${t}</option>`).join("");
    $("#sonaBand").innerHTML = S.sonaBands.map(t => `<option ${t === state.sonaBand ? "selected" : ""}>${t}</option>`).join("");
    $("#banList").innerHTML = state.banned.map(e => chip(byE[e], "x", `data-unban="${e}"`, false)).join("");
    $("#embList").innerHTML = Object.entries(state.emblems).filter(([, n]) => n > 0).map(([t, n]) => `<span class="chip emb x" data-unemb="${t}">${t} ×${n}</span>`).join("");
    for (const k of ["unlockSize", "finalSize", "unlockMaxCost", "kdaStars", "collabMin"]) $("#" + k).value = state[k];
    for (const k of ["collabCounts", "finalAllowLocked"]) $("#" + k).checked = state[k];
  }

  // ---------- 结果 ----------
  function tags(analysis, showInactive) {
    return analysis.list.filter(x => showInactive ? !x.unique || x.tier : x.tier > 0).map(x => {
      const cls = x.unique ? "u" : x.tier === 0 ? "off" : "t" + Math.min(x.tier, 4);
      const nxt = x.bp ? x.bp.map(b => b <= x.n ? `<em>${b}</em>` : b).join("/") : "";
      return `<span class="tt ${cls}" title="${x.bp ? "断点 " + x.bp.join("/") : "独有羁绊"}">${x.t} <small>${x.n}${x.bp ? " · " + nxt : ""}</small></span>`;
    }).join("");
  }
  const A = window.S19Analysis, M = window.S19META;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // 弈子方块：费用色 + 首字 + 角标（合奏 / 补）+ 单卡评分
  function tile(u, tag) {
    const s = A.unitScore(u);
    const co = u.e === "Sona" || curCollab().has(u.e);
    const t = tag || (co ? "合奏" : "");
    return `<div class="tile c${u.c}" title="${esc(M.roleName[s.role])} · ${esc(u.t.join(" / "))} · 单卡评分 ${s.score}（同费用${s.role === "T" ? "坦克" : "输出"}属性 ×${s.norm.toFixed(2)}，强度 ${A.tierOf(u)}）${u.lock ? "\n需解锁：" + esc(u.lock) : ""}">
      <div class="face"><b>${u.c}</b><span>${esc(u.n.slice(0, 1))}</span>${t ? `<i class="${t === "补" ? "add" : ""}">${t}</i>` : ""}</div>
      <div class="nm">${esc(u.n.replace(/\(.*\)/, ""))}</div><div class="us">${M.roleName[s.role]} ${s.score}</div></div>`;
  }
  const tiles = (units, tagFn) => `<div class="tiles">${units.slice().sort((a, c) => c.c - a.c || A.unitScore(c).score - A.unitScore(a).score).map(u => tile(u, tagFn && tagFn(u))).join("")}</div>`;
  const pills = an => `<div class="pills">${an.list.filter(x => x.tier > 0 && !x.unique).map(x => `<span class="pill t${Math.min(x.tier, 4)}"><b>${x.n}</b>${esc(x.t)}</span>`).join("")}</div>`;
  const ICON_CLS = it => /蓝霸符|适应性头盔|朔极|正义|大天使|圣盾|振奋/.test(it) ? "mana" : /狂徒|石像鬼|巨龙|棘刺|日炎|坚定|冕卫|薄暮|水银|离子/.test(it) ? "tank" : /珠光|灭世|虚空|莫雷洛|鬼索|纳什|海克斯/.test(it) ? "ap" : "ad";
  const icon = it => `<span class="ico ${ICON_CLS(it)}">${esc(it.slice(0, 1))}</span>`;
  const NOTE = { mainC: { AP: "先做一件回蓝装。第二格可补回蓝，第三格补法强或技能暴击。", AD: "先做攻速或暴击装，有破甲需求时第三格换最后的轻语。", F: "吸血 + 斯特拉克保证站场，再补输出。", AS: "先保证切入后能活，再补暴击。" },
    subC: { AP: "围绕回蓝和法强。", AD: "先攻速 / 暴击，再补破甲。", F: "大剑战士装：吸血、护盾、夜刃保命，三件齐了能单切后排。", AS: "暴击 + 吸血。" },
    mainT: "先减伤，再堆生命值。", subT: "和主坦错开装备，补另一种抗性。", util: "站前排的功能位，带团队功能装，自己不需要输出装。" };
  function itemSection(v, open) {
    const o = v.items.order; if (!o.length) return "";
    const first = o[0];
    const prio = `<div class="first">${icon(first.item)}<div><div class="ft"><em>${first.tag}</em> <b>${esc(first.item)}</b> <span>给${esc(first.who)}</span></div>
      <div class="cp">${first.comps.join(" ＋ ")}</div><div class="why">${esc(first.why)}</div></div></div>`;
    const rest = o.slice(1, 8).map((x, i) => `<li><span class="no">${i + 2}.</span>${icon(x.item)}<div><div class="ft"><em>${esc(x.tag)}</em> <b>${esc(x.item)}</b> <span>给${esc(x.who)}</span></div>
      <div class="cp">${x.comps.join(" ＋ ")}</div>${x.why ? `<div class="why">${esc(x.why)}</div>` : ""}</div></li>`).join("");
    const funcs = `<div class="funcs">${v.items.funcs.map(f => `<span class="${f.ok ? "ok" : "no"}" title="${esc(f.by.join("、") || "未覆盖")}">${f.ok ? "✓" : "✗"} ${f.f}</span>`).join("")}</div>`;
    const cards = v.items.plan.map(p => {
      const note = typeof NOTE[p.kind] === "string" ? NOTE[p.kind] : (NOTE[p.kind] || {})[p.role || A.roleOf(p.unit)] || "";
      return `<div class="hold"><h5>${esc(p.label)} · ${esc(p.unit.n)}</h5>
        ${p.items.map(it => `<div class="ir">${icon(it)}<div><b>${esc(it)}</b>${p.fixes[it] ? `<em class="fx">补${p.fixes[it]}</em>` : ""}<small>${(M.items[it] || []).join(" ＋ ")}</small></div></div>`).join("")}
        ${p.alts.length ? `<div class="alt">可替换 · ${p.alts.map(esc).join("、")}</div>` : ""}<div class="why">${esc(note)}</div></div>`;
    }).join("");
    const comps = v.items.components.map(([c, n]) => `<b>${c}</b>×${n}`).join("　");
    return `${prio}<details class="more" ${open ? "" : ""}><summary>查看合成顺序和完整出装</summary><ol class="order">${rest}</ol>
      ${funcs}<div class="holds">${cards}</div><div class="comps">散件需求：${comps}　· 有两个拳套随时可合窃贼手套</div></details>`;
  }
  function scoreBlock(v) {
    const s = (cls, name, val) => `<div class="sc ${cls}"><div>${name}<b>${val}</b></div><div class="bar"><span style="width:${val}%"></span></div></div>`;
    return `<div class="scores">${s("f", "前排", v.frontScore)}${s("b", "后排", v.backScore)}${s("u", "功能装", v.utility)}${s("", "综合", v.overall)}</div>`;
  }
  function anaBlock(units, traitA) {
    const v = A.evaluate(units, traitA);
    return `${scoreBlock(v)}${v.warnings.map(w => `<div class="wn">⚠ ${esc(w)}</div>`).join("")}
      <div class="adv"><h4>整体建议</h4><p>${esc(v.advice)}</p><p>装备优先围绕${esc(v.items.mainC ? v.items.mainC.n : "主 C")}启动和主坦承伤。主坦能撑住后，把剩余散件转给副输出和功能位。</p></div>${itemSection(v)}`;
  }
  function transition(u, f) {
    const fs = new Set(f.units.map(x => x.e)), us = new Set(u.units.map(x => x.e));
    const keep = u.units.filter(x => fs.has(x.e)), sell = u.units.filter(x => !fs.has(x.e)), buy = f.units.filter(x => !us.has(x.e));
    return `<div class="trans"><p><b>保留</b>${keep.map(x => esc(x.n)).join("、") || "—"}</p><p><b>补入</b>${buy.map(x => esc(x.n)).join("、") || "—"}</p><p><b>换下</b>${sell.map(x => esc(x.n)).join("、") || "—"}</p></div>`;
  }
  const overlap = (a, b) => { const s = new Set(b.units.map(x => x.e)); return a.units.filter(x => s.has(x.e)).length; };
  const gold = units => units.reduce((s, x) => s + x.c, 0);
  function board(b, kind, i, others) {
    const u = b.units;
    if (kind === "u") {
      const v = A.evaluate(u, b.analysis);
      const f = others.length ? others.slice().sort((x, y) => overlap(b, y) - overlap(b, x))[0] : null;
      return `<div class="board"><div class="bh"><div><h3>9 级 · 解锁方案 ${i + 1}</h3><p>同时激活 ${b.analysis.nonUnique} 个非独有羁绊${b.analysis.nonUnique >= 9 ? "，满足史密奇解锁" : "，还差 " + (9 - b.analysis.nonUnique) + " 个"}</p></div><span class="grade ${v.grade}">${v.grade}</span></div>
        <div class="meta"><span class="tag ${b.analysis.nonUnique >= 9 ? "ok" : "bad"}">${b.analysis.nonUnique} 羁绊</span>${u.length} 人口 · 合奏 ${b.analysis.counts["合奏"] || 0} · ${gold(u)} 金 · 过渡强度 ${v.overall}</div>
        ${tiles(u)}${pills(b.analysis)}
        ${f ? `<details class="tr"><summary>点击获得变阵 → 大成方案 ${others.indexOf(f) + 1}（共用 ${overlap(b, f)} 张）</summary>${transition(b, f)}</details>` : ""}
        <button class="lnk" data-use="${u.map(x => x.e).join("|")}">用这套作为当前阵容</button></div>`;
    }
    const v = A.evaluate(u, b.analysis);
    const from = others.length ? others.slice().sort((x, y) => overlap(y, b) - overlap(x, b))[0] : null;
    const fromSet = from ? new Set(from.units.map(x => x.e)) : null;
    const lockedN = u.filter(x => x.lock && !["Sona", "Smeech"].includes(x.e)).length;
    const sevens = u.filter(x => x.c === 7).length;
    return `<div class="board ${i === 0 ? "top" : ""}"><div class="bh"><div><h3>${state.finalSize} 级 琴女大成 · 方案 ${i + 1}</h3>
        <p>${from ? `已衔接解锁方案 ${others.indexOf(from) + 1} · ` : ""}灵光一闪需累计 20 次</p></div><span class="grade ${v.grade}" title="综合 ${v.overall}">${v.grade}</span></div>
      <div class="meta"><span class="tag ok">${sevens >= 2 ? "双 7 费" : sevens + " 张 7 费"}</span>${u.length} 人口 · ${b.analysis.nonUnique} 羁绊 · ${gold(u)} 金${lockedN ? ` · 含 ${lockedN} 张需解锁` : ""}</div>
      ${tiles(u, x => fromSet && !fromSet.has(x.e) ? (x.e === "Sona" || curCollab().has(x.e) ? "合奏" : "补") : "")}${pills(b.analysis)}
      ${from ? transition(from, b).replace('<div class="trans">', '<div class="trans flat">') : ""}
      <p class="guest"><b>琴女客串</b>${esc(state.sonaBand)}</p>
      ${anaBlock(u, b.analysis)}</div>`;
  }

  let timer = null;
  function run() {
    save();
    history.replaceState(null, "", "#c=" + state.combo);
    const g = S.collabs[state.combo - 1];
    $("#comboTitle").innerHTML = `本局合奏 #${state.combo}：` + g.map(e => chip(byE[e])).join("") + chip(byE.Sona);
    $("#out").innerHTML = `<div class="loading">计算中…</div>`;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const t0 = performance.now();
      const r = E.solve({
        collab: g, sonaBand: state.sonaBand, unlocked: state.unlocked, pinned: state.pinned, banned: state.banned, emblems: state.emblems,
        unlockSize: +state.unlockSize, finalSize: +state.finalSize, unlockMaxCost: +state.unlockMaxCost, kdaStars: +state.kdaStars,
        collabCounts: state.collabCounts, collabMin: +state.collabMin, finalAllowLocked: state.finalAllowLocked,
      });
      r.finals.sort((x, y) => A.evaluate(y.units, y.analysis).overall - A.evaluate(x.units, x.analysis).overall);
      $("#out").innerHTML = `
        <section><h2>① 9 级解锁史密奇 <small>${state.unlockSize} 人口凑 9 个非独有羁绊${+state.collabMin ? `，上场合奏 ≥${state.collabMin}（顺带推进娑娜）` : ""}${state.pinned.length ? "，已锁定当前阵容" : ""}</small></h2>
          ${r.unlocks.length ? r.unlocks.map((b, i) => board(b, "u", i, r.finals)).join("") : `<p class="warn">没找到方案：试试放宽最高费用、降低上场合奏数、减少锁定/禁用，或勾选已解锁棋子。</p>`}</section>
        <section><h2>② 速 10 大成 <small>按综合强度排序 · 娑娜（音乐总监选 ${state.sonaBand}）+ 史密奇 + 合奏，${state.finalSize} 人口</small></h2>
          ${r.finals.map((b, i) => board(b, "f", i, r.unlocks)).join("")}</section>
        <p class="hint">用时 ${Math.round(performance.now() - t0)} ms · 方案由搜索算法按羁绊数量/档位/费用打分生成，不代表实战胜率；站位与装备请自行判断。</p>`;
    }, 30);
  }

  // ---------- 事件 ----------
  const tog = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : arr.concat(v);
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-pick],[data-combo],[data-unl],[data-pin],[data-unpin],[data-unban],[data-unemb],[data-use]");
    if (!t) return;
    const d = t.dataset;
    if (d.pick) { state.picked = tog(state.picked, d.pick); renderPicker(); return; }
    if (d.combo) { state.combo = +d.combo; renderPicker(); renderBoard(); run(); $("#comboTitle").scrollIntoView({ behavior: "smooth" }); return; }
    if (d.pin) { state.pinned = tog(state.pinned, d.pin); renderSearch(); renderBoard(); run(); return; }
    if (d.unpin) { state.pinned = state.pinned.filter(x => x !== d.unpin); renderSearch(); renderBoard(); run(); return; }
    if (d.use) { state.pinned = d.use.split("|"); renderBoard(); $("#boardPanel").scrollIntoView({ behavior: "smooth" }); run(); return; }
    if (d.unl) state.unlocked = tog(state.unlocked, d.unl);
    if (d.unban) state.banned = state.banned.filter(x => x !== d.unban);
    if (d.unemb) delete state.emblems[d.unemb];
    renderSettings(); renderBoard(); run();
  });
  $("#clearPick").onclick = () => { state.picked = []; renderPicker(); };
  $("#clearBoard").onclick = () => { state.pinned = []; renderSearch(); renderBoard(); run(); };
  $("#search").oninput = renderSearch;
  $("#banSel").onchange = e => { const v = e.target.value; if (v && !state.banned.includes(v)) state.banned.push(v); renderSettings(); run(); };
  $("#embSel").onchange = e => { const v = e.target.value; if (v) state.emblems[v] = (state.emblems[v] || 0) + 1; renderSettings(); renderBoard(); run(); };
  $("#sonaBand").onchange = e => { state.sonaBand = e.target.value; run(); };
  for (const k of ["unlockSize", "finalSize", "unlockMaxCost", "kdaStars", "collabMin"]) $("#" + k).onchange = e => { state[k] = +e.target.value; renderBoard(); run(); };
  for (const k of ["collabCounts", "finalAllowLocked"]) $("#" + k).onchange = e => { state[k] = e.target.checked; renderBoard(); run(); };

  renderPicker(); renderSettings(); renderBoard(); run();
})();
