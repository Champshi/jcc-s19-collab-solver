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
      <div class="traits">${tags(a, true)}</div>${units.length >= 4 ? anaBlock(units, a, true) : ""}`;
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
  function transition(u, f) {
    const fs = new Set(f.units.map(x => x.e)), us = new Set(u.units.map(x => x.e));
    const keep = u.units.filter(x => fs.has(x.e)), sell = u.units.filter(x => !fs.has(x.e)), buy = f.units.filter(x => !us.has(x.e));
    return `<div class="trans"><div><h4>✅ 保留 ${keep.length}</h4>${keep.map(x => chip(x)).join("") || "—"}</div>
      <div><h4>💰 解锁后卖掉 ${sell.length}</h4>${sell.map(x => chip(x)).join("") || "—"}</div>
      <div><h4>🛒 补进 ${buy.length}</h4>${buy.map(x => chip(x)).join("") || "—"}</div></div>`;
  }
  const overlap = (a, b) => { const s = new Set(b.units.map(x => x.e)); return a.units.filter(x => s.has(x.e)).length; };
  const A = window.S19Analysis, M = window.S19META;
  function lanes(units) {
    const sorted = units.slice().sort((a, c) => c.c - a.c);
    const f = sorted.filter(u => ["T", "F"].includes(A.roleOf(u))), b = sorted.filter(u => !["T", "F"].includes(A.roleOf(u)));
    const tt = x => `title="${M.roleName[A.roleOf(x)]} · ${x.t.join(" / ")}${x.lock ? "\n需解锁：" + x.lock : ""}"`;
    return `<div class="lane f"><span>前排</span><div>${f.map(x => chip(x, "", tt(x))).join("") || "<i class='hint'>无</i>"}</div></div>
      <div class="lane b"><span>后排</span><div>${b.map(x => chip(x, "", tt(x))).join("") || "<i class='hint'>无</i>"}</div></div>`;
  }
  function scoreBars(v) {
    const s = (cls, name, val) => `<div class="sc ${cls}"><div>${name}<b>${val}</b></div><div class="bar"><span style="width:${val}%"></span></div></div>`;
    return `<div class="scores">${s("f", `前排 · ${v.front.length} 人`, v.frontScore)}${s("b", `后排 · ${v.back.length} 人`, v.backScore)}${s("", "综合强度", v.overall)}</div>`;
  }
  function anaBlock(units, traitA, open) {
    const v = A.evaluate(units, traitA);
    const items = v.itemsPlan.map(p => `<div class="it"><h5><span class="lb">${p.label}</span>${p.unit.n}<em>${M.roleName[p.role]} · ${p.source}</em></h5>
      <ul>${p.items.map(it => `<li>${it}<small>${(M.items[it] || []).join(" + ")}</small></li>`).join("")}</ul></div>`).join("");
    const prio = v.order.slice(0, 8).map(o => `<span>${o.item} <small>${o.who}</small></span>`).join("");
    const comps = v.components.map(([c, n]) => `<b>${c}</b>×${n}`).join("　");
    return `${scoreBars(v)}${v.warnings.map(w => `<div class="wn">⚠ ${w}</div>`).join("")}
      <details class="ana" ${open ? "open" : ""}><summary>装备推荐 & 合装顺序</summary>
        <div class="items">${items}</div>
        <div class="prio">${prio}</div>
        <div class="comps">散件需求：${comps}　· 有两个拳套可随时合窃贼手套</div>
      </details>`;
  }
  function board(b, kind, i, finals) {
    const u = b.units;
    const v = A.evaluate(u, b.analysis);
    const lockedN = u.filter(x => x.lock && !["Sona", "Smeech"].includes(x.e)).length;
    let head, extra = "";
    if (kind === "u") {
      head = `<span class="badge ${b.analysis.nonUnique >= 9 ? "ok" : "bad"}">${b.analysis.nonUnique} 羁绊</span><span class="badge">合奏 ${b.analysis.counts["合奏"] || 0}</span><span class="badge">总费用 ${u.reduce((s, x) => s + x.c, 0)}</span><span class="badge">过渡强度 ${v.overall}</span>`;
      if (finals.length) {
        const f = finals.slice().sort((x, y) => overlap(b, y) - overlap(b, x))[0];
        extra = `<details class="tr"><summary>点击获得变阵 → 大成方案 ${finals.indexOf(f) + 1}（共用 ${overlap(b, f)} 张）</summary>${transition(b, f)}</details>
          <button class="lnk" data-use="${u.map(x => x.e).join("|")}">用这套作为当前阵容</button>`;
      }
      return `<div class="board"><div class="bh"><b>解锁方案 ${i + 1}</b>${head}</div>${lanes(u)}<div class="traits">${tags(b.analysis, false)}</div>${extra}</div>`;
    }
    head = `<span class="badge">合奏 ${b.analysis.counts["合奏"] || 0}</span><span class="badge">${u.length} 人口</span>${lockedN ? `<span class="badge">含 ${lockedN} 张需解锁</span>` : ""}<span class="grade ${v.grade}" title="综合 ${v.overall}">${v.grade}</span>`;
    return `<div class="board ${i === 0 ? "top" : ""}"><div class="bh"><b>大成方案 ${i + 1}</b>${head}</div>${lanes(u)}
      <div class="traits">${tags(b.analysis, false)}</div>${anaBlock(u, b.analysis, i === 0)}</div>`;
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
          ${r.finals.map((b, i) => board(b, "f", i, r.finals)).join("")}</section>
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
