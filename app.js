(function () {
  "use strict";
  const S = window.LP_STAGES, LY = window.LP_LAYERS, LK = window.LP_LOOKUP, FB = window.LP_FEEDBACK;
  const $ = (q, r) => (r || document).querySelector(q);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const GR = window.LP_GRAPH || {};
  const grLink = (code, txt) => {
    const g = GR[code];
    return `<a class="gr-link${g.exact ? "" : " gr-rel"}" href="${LK.graph}#node=${encodeURIComponent(g.node)}" target="_blank" rel="noopener" title="${esc(g.exact ? "בגרף הפיילוט: " + g.he : g.he)}">${txt}</a>`;
  };
  const graphify = (h) => h.replace(/(^|[^A-Za-z0-9])((?:CL|RR|TSK|RISK|EW|S)[\u2011-](\d{2}))(?![0-9])/g, (m, pre, txt, num) => {
    const code = txt.replace("\u2011", "-");
    return GR[code] ? pre + grLink(code, txt) : m;
  });
  const inline = (t) => graphify(esc(t).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"));
  const plain = (t) => t.replace(/\*\*/g, "");

  /* ---------- markdown של המסמכים → מבנה ---------- */
  function parse(md) {
    const out = { title: "", blocks: [] };
    let table = null, list = null;
    const flush = () => { if (table) out.blocks.push(table); if (list) out.blocks.push(list); table = list = null; };
    md.split("\n").forEach((raw) => {
      const l = raw.trim();
      if (!l) return;
      if (l.startsWith("|")) {
        const cells = l.slice(1, -1).split("|").map((c) => c.trim());
        if (list) { out.blocks.push(list); list = null; }
        if (!table) table = { t: "table", head: cells, rows: [] }; else table.rows.push(cells);
        return;
      }
      if (l.startsWith("- ")) { if (table) { out.blocks.push(table); table = null; } (list = list || { t: "list", items: [] }).items.push(l.slice(2)); return; }
      flush();
      if (l.startsWith("# ")) out.title = l.slice(2);
      else if (/^#{2,3} /.test(l)) out.blocks.push({ t: "h", text: l.replace(/^#+ /, "") });
      else if (l.startsWith("!!")) out.blocks.push({ t: "callout", text: l.slice(2) });
      else out.blocks.push({ t: "p", text: l });
    });
    flush();
    return out;
  }

  /* ---------- כפתורים ---------- */
  const entBtn = (k) => {
    const e = LK.ents[k];
    const graph = LK.graphTypes.includes(k) ? `<a class="mini" href="${LK.graph}#type=${encodeURIComponent(k)}" target="_blank" rel="noopener" title="הצמתים מהסוג הזה בגרף הפיילוט">גרף ↗</a>` : "";
    return `<span class="bwrap"><a class="lp-btn lp-ent" href="${LK.onto}#/type/${encodeURIComponent(k)}" target="_blank" rel="noopener" title="ישות מידע · שכבה ${e[1]} · ${esc(k)} – ההגדרה המלאה באפליקציית האונטולוגיה">ישות: ${esc(e[0])} ↗</a>${graph}</span>`;
  };
  const etBtn = (id) => {
    const R = LK.t[id], tool = R[2] === "כלי";
    return `<a class="et-btn et-${tool ? "tool" : "eng"}" data-t="${esc(id)}" href="${LK.tm}${esc(R[0])}" target="_blank" rel="noopener" title="${esc(R[2])}: ${esc(R[1])} – במפת הכלים">${esc(R[2])}: ${esc(R[1])} ↗</a>`;
  };
  const roleBtn = (r) => {
    const R = LK.roles[r];
    return `<a class="ha-btn" data-r="${r}" href="${LK.ha}${encodeURIComponent(R[0])}" target="_blank" rel="noopener" title="אדם מבצע: ${esc(R[1])} – כל הפעולות של בעל התפקיד באתר הפעולות האנושיות">אדם מבצע: ${esc(R[1])} ↗</a>`;
  };

  const graphCodes = (s) => [...new Set((s.md.match(/(?:CL|RR|TSK|RISK|EW|S)[\u2011-]\d{2}(?![0-9])/g) || []).map((c) => c.replace("\u2011", "-")))].filter((c) => GR[c]);
  function involved(s) {
    const comps = s.eng.filter((x) => x.startsWith("component/")), engs = s.eng.filter((x) => !x.startsWith("component/"));
    const grp = (cls, icon, title, sub, html) => html ? `<div class="grp ${cls}"><h4><span aria-hidden="true">${icon}</span> ${title}<small>${sub}</small></h4><div class="btns">${html}</div></div>` : "";
    const gc = graphCodes(s), cnt = [[s.ents.length, "ישויות מידע"], [comps.length, "רכיבים"], [engs.length, "מנועים וסוכנים"], [s.tools.length, "כלים"], [s.roles.length, "בעלי תפקידים"], [gc.length, "פריטי פיילוט"]]
      .filter(([n]) => n).map(([n, t]) => `${n} ${t}`).join(" · ");
    let open = false; try { open = localStorage.getItem("lp-involved") === "1"; } catch (e) {}
    return `<details class="involved"${open ? " open" : ""}>
      <summary><span class="sum-t">איך זה ממומש: מי ומה מעורב במעבר</span><span class="sum-c">${cnt}</span></summary>
      ${grp("g-ent", "▣", "ישויות מידע", "אפליקציית האונטולוגיה", s.ents.map(entBtn).join(""))}
      ${grp("g-comp", "⚙", "רכיבים", "מפת הכלים", comps.map(etBtn).join(""))}
      ${grp("g-eng", "⚙", "מנועים וסוכני AI", "מפת הכלים", engs.map(etBtn).join(""))}
      ${grp("g-tool", "🧰", "כלי מדף וצד שלישי", "מפת הכלים", s.tools.map(etBtn).join(""))}
      ${grp("g-role", "👤", "בעלי תפקידים", "אתר הפעולות האנושיות", s.roles.map(roleBtn).join(""))}
      ${grp("g-graph", "◉", "פריטי הפיילוט בגרף", "גרף הפיילוט", gc.map((c) => `<a class="lp-btn lp-gr${GR[c].exact ? "" : " rel"}" href="${LK.graph}#node=${encodeURIComponent(GR[c].node)}" target="_blank" rel="noopener" title="${esc(GR[c].exact ? "בגרף הפיילוט: " + GR[c].he : GR[c].he)}">${c}${GR[c].exact ? "" : " → " + GR[c].node} ↗</a>`).join(""))}
      <p class="note">השיוך של ישויות, מנועים, כלים ובעלי תפקידים לכל מעבר נגזר מאתרי MRFPS. מושגים בטקסט מסומנים בקו מנוקד ומקשרים למילון המושגים. מזהי הפיילוט (כמו CL‑04 או RR‑07) מסומנים בקו ירוק ופותחים את הצומת בגרף הפיילוט.</p>
    </details>`;
  }

  const perfHTML = (pf) => {
    if (!pf) return "";
    const [roles, engs] = pf;
    return `<div class="perf"><span class="lbl">מי מבצע</span>
      ${roles.length ? `<div class="pgrp p-human"><span class="pk"><span aria-hidden="true">👤</span> אדם</span>${roles.map(roleBtn).join("")}</div>` : ""}
      ${engs.length ? `<div class="pgrp p-soft"><span class="pk"><span aria-hidden="true">⚙</span> תוכנה, מנוע או סוכן</span>${engs.map((e) => etBtn("engine/" + e)).join("")}</div>` : ""}
    </div>`;
  };

  function stepCards(tb, perf) {
    const [, h2, h3] = tb.head.map(plain);
    return `<ol class="steps">${tb.rows.map((r, ri) => {
      const m = plain(r[0]).match(/^(\d+)\.\s*(.*)$/);
      const n = m ? m[1] : "", ttl = m ? m[2] : plain(r[0]);
      return `<li class="step"><div class="num">${n}</div><div class="sbody"><h4>${inline(ttl)}</h4>
        <div class="cols"><div class="do"><span class="lbl">${esc(h2)}</span><p>${inline(r[1])}</p></div>
        <div class="get"><span class="lbl">${esc(h3)}</span><p>${inline(r[2])}</p></div></div>${perfHTML(perf && perf[ri])}</div></li>`;
    }).join("")}</ol>`;
  }

  function stageHTML(s, i) {
    const d = parse(s.md);
    let body = "", firstP = true, ti = 0, placed = false;
    const PF = (window.LP_PERF || {})[s.id] || [];
    d.blocks.forEach((b) => {
      if (b.t === "h") {
        const ex = /דוגמה|איך זה נראה/.test(b.text);
        body += `<h3 class="${ex ? "ex-h" : ""}">${ex ? '<span class="tag">פיילוט</span> ' : ""}${inline(plain(b.text))}</h3>`;
      } else if (b.t === "p") { body += `<p class="${firstP ? "lead" : ""}">${inline(b.text)}</p>`; if (firstP) { body += involved(s); placed = true; } firstP = false; }
      else if (b.t === "callout") body += `<div class="callout"><span class="ic" aria-hidden="true">✔</span><p>${inline(b.text)}</p></div>`;
      else if (b.t === "list") body += `<ul class="ex-list">${b.items.map((x) => `<li>${inline(x)}</li>`).join("")}</ul>`;
      else if (b.t === "table") {
        body += stepCards(b, PF[ti++]);
        if (ti === 1) body += `<p class="perf-note">בכל צעד, תחת "מי מבצע": 👤 בעלי התפקידים שמבצעים או מאשרים אותו, ו־⚙ המנועים והסוכנים שמכינים עבורם את העבודה. סוכן מציע ומנוע מחשב, וההכרעה נשארת בידי אדם. השיוך לכל צעד הוא הצעה שנגזרה מאתרי MRFPS.</p>`;
      }
    });
    const prev = S[i - 1], next = S[i + 1];
    return `<article class="stage" id="stage-${s.id}">
      <header class="shead">
        <div class="lchips">${chip(s.from)}<span class="arr">←</span>${s.to.map(chip).join('<span class="arr">←</span>')}</div>
        <h2>${inline(d.title)}</h2>
        <a class="src" href="${s.doc}" target="_blank" rel="noopener">המסמך המקורי ↗</a>
      </header>
      <div class="content">${placed ? body : involved(s) + body}</div>
      <nav class="pn" aria-label="מעבר בין שלבים">
        ${prev ? `<a href="#/${prev.id}">→ המעבר הקודם: ${prev.short}</a>` : "<span></span>"}
        ${next ? `<a href="#/${next.id}">המעבר הבא: ${next.short} ←</a>` : "<span></span>"}
      </nav>
    </article>`;
  }
  const chip = (n) => `<span class="lchip l${n}">שכבה ${n} · ${esc(LY[n])}</span>`;

  /* ---------- תרשים זרימה ---------- */
  function diagram() {
    const W = 980, H = 320, x = (n) => W - 55 - (n - 1) * 108, y = 160;
    let g = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#475569"/></marker>
      <marker id="ahb" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#b45309"/></marker></defs>`;
    for (let n = 1; n < 9; n++) g += `<line x1="${x(n) - 40}" y1="${y}" x2="${x(n + 1) + 42}" y2="${y}" stroke="#475569" stroke-width="2" marker-end="url(#ah)"/>`;
    FB.forEach(([a, b, t], k) => {
      const xa = x(a), xb = x(b), up = k % 2 === 0, dy = 34 + Math.abs(a - b) * 14;
      const yy = up ? y - 42 : y + 42, cy = up ? y - 42 - dy : y + 42 + dy;
      g += `<path class="fb" d="M${xa},${yy} C${xa},${cy} ${xb},${cy} ${xb},${yy}" fill="none" stroke="#b45309" stroke-width="1.6" stroke-dasharray="5 4" marker-end="url(#ahb)"><title>${esc(t)} (${a} → ${b})</title></path>`;
    });
    for (let n = 1; n <= 9; n++) {
      const s = S.find((q) => q.from === n) || (n === 3 ? S[0] : null);
      const act = n >= 2;
      g += `<a href="${s ? "#/" + s.id : "#/"}" class="node${act ? "" : " off"}" data-l="${n}" aria-label="שכבה ${n}: ${esc(LY[n])}">
        <rect x="${x(n) - 42}" y="${y - 40}" width="84" height="80" rx="12"/>
        <text x="${x(n)}" y="${y - 16}" class="nn">${n}</text>
        ${wrap(LY[n]).map((ln, j) => `<text x="${x(n)}" y="${y + 2 + j * 13}" class="nt">${esc(ln)}</text>`).join("")}
      </a>`;
    }
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="תשע השכבות של MRFPS, המעברים ביניהן ולולאות המשוב">${g}</svg>`;
  }
  function wrap(t) { const w = t.split(" "), L = []; let c = ""; w.forEach((x) => { if ((c + " " + x).trim().length > 12 && c) { L.push(c); c = x; } else c = (c + " " + x).trim(); }); if (c) L.push(c); return L.slice(0, 3); }

  /* ---------- ניתוב ---------- */
  function render() {
    const id = (location.hash.match(/^#\/([\w-]+)/) || [])[1];
    const i = Math.max(0, S.findIndex((s) => s.id === id));
    const s = S[i];
    document.querySelectorAll(".tabs a").forEach((a) => a.setAttribute("aria-current", a.dataset.id === s.id ? "page" : "false"));
    document.querySelectorAll(".node").forEach((n) => { const l = +n.dataset.l; n.classList.toggle("on", l === s.from || s.to.includes(l)); });
    $("#stage").innerHTML = stageHTML(s, i);
    if (id) $("#stage").scrollIntoView({ behavior: "smooth", block: "start" });
    document.title = "MRFPS · " + plain(parse(s.md).title);
  }

  $("#diagram").innerHTML = diagram();
  $(".tabs").innerHTML = S.map((s) => `<a href="#/${s.id}" data-id="${s.id}"><b>${s.short}</b><span>${esc(LY[s.to[s.to.length - 1]])}</span></a>`).join("");
  window.addEventListener("hashchange", render);
  /* זוכרים אם המשתמש פתח או סגר את "מי ומה מעורב" */
  document.addEventListener("toggle", (e) => {
    if (!e.target.classList || !e.target.classList.contains("involved")) return;
    try { localStorage.setItem("lp-involved", e.target.open ? "1" : "0"); } catch (err) {}
  }, true);
  render();
})();
