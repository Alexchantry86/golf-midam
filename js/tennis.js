/* Carnet sportif — module Tennis (notes, matchs de simple, bilan, pense-bête).
   Branché par js/app.js : window.TennisModule(api) renvoie { views, act, tabbar, fab, startCols, demo }. */
(function () {
"use strict";
window.TennisModule = function (A) {
  const { S, esc, iso, D, fmtD, fmtDs, icon, toast, canEdit, lsGet, lsSet, render } = A;
  const store = () => A.store();
  const TYPES = ["Entraînement", "Cours", "Match"];
  const THEMES = ["Service", "Retour", "Coup droit", "Revers", "Volée", "Smash", "Jeu de jambes", "Physique", "Tactique", "Mental"];
  const DURS = [30, 60, 90, 120];
  const n1 = v => Number(v).toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const hm = min => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? `${h} h${m ? " " + String(m).padStart(2, "0") : ""}` : `${m} min`; };
  const notes = () => S.data.tennisNotes || [];
  const matches = () => S.data.tennisMatches || [];
  const monthLab = k => D(k + "-15").toLocaleDateString("fr-FR", { month: "long", year: "numeric" }).replace(/^./, c => c.toUpperCase());
  const chipRow = (group, opts, sel, multi, cls = "") => `<div class="chips t-chips ${cls}" data-group="${group}" ${multi ? 'data-multi="1"' : ""}>${opts.map(o => { const v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o;
    return `<button type="button" data-act="t-chip" data-v="${esc(v)}" aria-pressed="${multi ? (sel || []).includes(v) : sel === v}">${esc(l)}</button>`; }).join("")}</div>`;
  const picked = (root, group) => [...root.querySelectorAll(`[data-group="${group}"] [aria-pressed="true"]`)].map(b => b.dataset.v);

  /* ---------- Journal ---------- */
  function entries() {
    const n = notes().map(x => ({ k: "note", d: x.date || "", x }));
    const m = matches().map(x => ({ k: "match", d: x.date || "", x }));
    return n.concat(m).sort((a, b) => b.d.localeCompare(a.d) || String(b.x.createdAt && b.x.createdAt.seconds || 0).localeCompare(String(a.x.createdAt && a.x.createdAt.seconds || 0)));
  }
  function noteRow(x) {
    const sub = [(x.themes || []).join(", "), x.comment ? "« " + String(x.comment).replace(/\s+/g, " ").slice(0, 80) + (x.comment.length > 80 ? "…" : "") + " »" : ""].filter(Boolean).join(" · ");
    return `<a class="t-row" href="#/tennis/note/${esc(x._id)}"><span class="t-d"><small>${D(x.date).toLocaleDateString("fr-FR", { weekday: "short" })}</small><b>${D(x.date).getDate()}</b></span>
      <span class="t-m"><span>${esc(x.type || "Note")}${x.duration ? " · " + hm(x.duration) : ""}</span>${sub ? `<small>${esc(sub)}</small>` : ""}</span>
      <span class="t-r">${x.rating ? `<small>${x.rating}/5</small>` : ""}</span></a>`;
  }
  function vJournal() {
    const f = lsGet("tennis-filter", "all"), all = entries();
    const list = all.filter(e => f === "all" || (f === "train" ? e.k === "note" : e.k === "match"));
    const by = {}; list.forEach(e => (by[e.d.slice(0, 7)] = by[e.d.slice(0, 7)] || []).push(e));
    const since = iso(new Date(Date.now() - 365 * 864e5)), m12 = matches().filter(m => m.date >= since && m.won != null);
    const mon = iso().slice(0, 7), minM = notes().filter(n => (n.date || "").startsWith(mon)).reduce((a, n) => a + (Number(n.duration) || 0), 0);
    const rows = Object.keys(by).sort().reverse().map(k => { const g = by[k], nn = g.filter(e => e.k === "note").length, mm = g.length - nn;
      return `<div class="t-mo">${monthLab(k)} · ${[nn ? `${nn} note${nn > 1 ? "s" : ""}` : "", mm ? `${mm} match${mm > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ")}</div>
      <div class="card t-list">${g.map(e => e.k === "note" ? noteRow(e.x) : matchRow(e.x)).join("")}</div>`; }).join("");
    const empty = !all.length ? A.emptyBox("Ton carnet de tennis est vide", "Note ta prochaine séance, ton prochain cours ou ton prochain match : tout apparaîtra ici, du plus récent au plus ancien.",
      canEdit() ? `<a class="btn sm" href="#/tennis/note/new">+ Note</a> <a class="btn sm navy" href="#/tennis/match/new">+ Match</a>` : "")
      : !list.length ? `<p class="small muted">Rien pour ce filtre.</p>` : "";
    const body = `<section class="view t-view">
      <div class="t-sum card"><div><div class="xs muted">12 mois</div><div class="t-big">${m12.length ? `${m12.filter(m => m.won).length} V · ${m12.filter(m => !m.won).length} D` : "—"}</div></div>
        <div style="text-align:right"><div class="xs muted">${D(mon + "-15").toLocaleDateString("fr-FR", { month: "long" }).replace(/^./, c => c.toUpperCase())}</div><div class="t-big">${minM ? hm(minM) : "—"}</div></div></div>
      <div class="chips">${[["all", "Tout"], ["train", "Entraînements"], ["match", "Matchs"]].map(([v, l]) => `<button type="button" data-act="t-filter" data-v="${v}" aria-pressed="${f === v}">${l}</button>`).join("")}</div>
      ${empty}${rows}</section>`;
    return { kicker: "Tennis", title: "Journal", right: sportBtn(), body };
  }

  /* ---------- Note : formulaire et fiche ---------- */
  function vNote(p) {
    const id = p[2], isNew = id === "new", x = isNew ? null : notes().find(n => n._id === id);
    if (!isNew && !x) return { title: "Note introuvable", back: ["#/tennis", "Journal"], body: A.emptyBox("Note introuvable", "Elle a peut-être été supprimée.") };
    if (!isNew && p[3] !== "edit" && !canEdit()) return noteView(x);
    if (!isNew && p[3] !== "edit") return noteView(x);
    if (!canEdit()) return { title: "Lecture seule", back: ["#/tennis", "Journal"], body: A.emptyBox("Lecture seule", "Ton compte ne permet pas d'ajouter de note.") };
    const v = x || { date: iso(), type: "Entraînement", duration: null, themes: [], rating: null, comment: "" };
    const qs = new URLSearchParams(location.hash.split("?")[1] || ""); if (isNew && qs.get("type")) v.type = qs.get("type");
    const durOther = v.duration && !DURS.includes(Number(v.duration)) ? v.duration : "";
    const body = `<form class="card t-form" id="t-note" data-id="${isNew ? "" : esc(id)}" onsubmit="return false">
      <div class="t-grid2"><div class="f"><label for="tn-date">Date</label><input id="tn-date" type="date" value="${esc(v.date)}" max="${iso()}"></div>
      <div class="f"><span class="lbl0">Type</span>${chipRow("type", TYPES, v.type, false, "t-big3")}</div></div>
      <p class="xs muted" style="margin:-4px 0 0">Un match avec un score ? <a href="#/tennis/match/new">Saisis-le comme match</a> : ses notes y sont rattachées.</p>
      <div class="f"><span class="lbl0">Durée (min)</span><div class="t-dur">${chipRow("dur", DURS.map(d => [String(d), d + " min"]), v.duration && DURS.includes(Number(v.duration)) ? String(v.duration) : "", false)}<input id="tn-dur" type="number" inputmode="numeric" min="5" max="600" step="5" placeholder="autre" aria-label="Autre durée en minutes" value="${esc(durOther)}"></div></div>
      <div class="f"><span class="lbl0">Thèmes travaillés <span class="muted">· plusieurs possibles</span></span>${chipRow("themes", THEMES, v.themes || [], true)}</div>
      <div class="f"><span class="lbl0">Ressenti</span>${chipRow("rating", ["1", "2", "3", "4", "5"], v.rating ? String(v.rating) : "", false, "t-rate")}</div>
      <div class="f"><label for="tn-com">Commentaire</label><textarea id="tn-com" rows="5" placeholder="Ce qui a marché, ce qui reste à travailler…">${esc(v.comment || "")}</textarea></div>
      <p class="small t-err" id="tn-err" hidden></p>
      <div class="t-save"><button type="button" class="btn" data-act="t-note-save">${isNew ? "Enregistrer la note" : "Enregistrer"}</button>${isNew ? "" : `<button type="button" class="btn ghost" data-act="t-del" data-col="tennisNotes" data-id="${esc(id)}">Supprimer</button>`}</div>
    </form>`;
    return { kicker: "Tennis", title: isNew ? "Nouvelle note" : "Modifier la note", back: [isNew ? "#/tennis" : "#/tennis/note/" + id, isNew ? "Journal" : "Note"], body };
  }
  function noteView(x) {
    const body = `<section class="view t-view"><div class="card t-detail">
      <div class="t-kv"><span class="pill">${esc(x.type || "Note")}</span>${x.duration ? `<span>${hm(x.duration)}</span>` : ""}${x.rating ? `<span>Ressenti ${x.rating}/5</span>` : ""}</div>
      ${(x.themes || []).length ? `<div class="chips t-static">${x.themes.map(t => `<span>${esc(t)}</span>`).join("")}</div>` : ""}
      ${x.comment ? `<p class="t-com">${esc(x.comment)}</p>` : `<p class="small muted">Pas de commentaire.</p>`}</div>
      ${canEdit() ? `<div class="row" style="gap:8px"><a class="btn ghost" href="#/tennis/note/${esc(x._id)}/edit">Modifier</a></div>` : ""}</section>`;
    return { kicker: fmtD(x.date), title: x.type || "Note", back: ["#/tennis", "Journal"], body };
  }
  async function saveNote() {
    const f = document.getElementById("t-note"); if (!f) return;
    const err = document.getElementById("tn-err"); err.hidden = true;
    const date = f.querySelector("#tn-date").value, type = picked(f, "type")[0] || "", other = Number(f.querySelector("#tn-dur").value) || null;
    const dur = other || Number(picked(f, "dur")[0]) || null, comment = f.querySelector("#tn-com").value.trim();
    const rating = Number(picked(f, "rating")[0]) || null, themes = picked(f, "themes");
    if (!(date && type) && !comment) { err.textContent = "Indique au moins la date et le type, ou un commentaire."; err.hidden = false; return; }
    if (date > iso()) { err.textContent = "La date ne peut pas être dans le futur."; err.hidden = false; return; }
    const v = { date: date || iso(), type: type || "Entraînement", duration: dur, themes, rating, comment };
    if (saving) return; saving = true;
    try { const id = f.dataset.id; if (id) await store().set("tennisNotes", id, v, true); else await store().add("tennisNotes", v);
      toast("Note enregistrée"); location.hash = "#/tennis"; }
    catch (x) { console.error(x); err.textContent = "Enregistrement impossible" + (x.code ? " · " + x.code : "") + ". Réessaie quand le réseau revient."; err.hidden = false; }
    finally { setTimeout(() => { saving = false; }, 800); }
  }

  let onChip = (g) => { if (document.getElementById("t-match")) refreshMatch(); };
  /* ---------- Matchs de simple : score, contrôle, fiche ---------- */
  const SURF = ["Dur", "Terre battue", "Gazon", "Synthétique", "Indoor"];
  const KINDS = ["Tournoi", "Interclubs", "Amical", "Entraînement"];
  const FORMATS = [["3s", "3 sets"], ["2s+stb", "2 sets + super TB"]];
  const OUTS = [["Terminé", "Terminé"], ["Abandon adversaire", "Abandon adv."], ["Abandon moi", "Abandon moi"], ["Forfait adversaire", "Forfait adv."], ["Forfait moi", "Forfait moi"]];
  const int = v => v === "" || v == null || !isFinite(Number(v)) ? null : Math.round(Number(v));
  /* Analyse d'un score : vainqueur et avertissements (jamais bloquants). */
  function judge(m) {
    const sets = (m.sets || []).filter(s => s && (s.me != null || s.opp != null)), warn = [], outcome = m.outcome || "Terminé";
    let sm = 0, so = 0, decidedAt = -1;
    const need = m.format === "2s+stb" ? 2 : 2;
    sets.forEach((s, i) => {
      const lab = s.super ? "Super tie-break" : `Set ${i + 1}`;
      if (s.me == null || s.opp == null) { warn.push(`${lab} : il manque un score.`); return; }
      if (decidedAt >= 0) warn.push(`${lab} saisi alors que le match était déjà gagné.`);
      const hi = Math.max(s.me, s.opp), lo = Math.min(s.me, s.opp);
      if (s.super) { if (!(hi >= 10 && hi - lo >= 2)) warn.push(`${lab} à ${s.me}-${s.opp} : il se joue en 10 points, 2 d'écart.`); }
      else if (hi === 6 && lo === 6) warn.push(`${lab} à 6-6 : il manque le tie-break.`);
      else if (hi === 7 && lo === 6) { if (s.tbMe == null || s.tbOpp == null) warn.push(`${lab} à 7-6 : points du tie-break non saisis.`);
        else { const th = Math.max(s.tbMe, s.tbOpp), tl = Math.min(s.tbMe, s.tbOpp); if (!(th >= 7 && th - tl >= 2) || (s.tbMe > s.tbOpp) !== (s.me > s.opp)) warn.push(`${lab} : tie-break ${s.tbMe}-${s.tbOpp} incohérent.`); } }
      else if (!((hi === 6 && lo <= 4) || (hi === 7 && lo === 5))) warn.push(`${lab} à ${s.me}-${s.opp} : score de set inhabituel.`);
      if (s.me !== s.opp) { if (s.me > s.opp) sm++; else so++; }
      if (decidedAt < 0 && (sm === need || so === need)) decidedAt = i;
    });
    let won = null;
    if (/adversaire$/.test(outcome)) won = true;
    else if (/moi$/.test(outcome)) won = false;
    else { if (!sets.length) warn.push("Aucun set saisi."); else if (sm === so || Math.max(sm, so) < need) warn.push("Le match n'est pas terminé avec ce score : vérifie les sets ou choisis l'issue."); else won = sm > so; }
    return { won, warn, sm, so };
  }
  function scoreTxt(m, html) {
    const s = (m.sets || []).filter(x => x && x.me != null && x.opp != null).map(x => {
      if (x.super) return `[${x.me}-${x.opp}]`;
      const tb = x.tbMe != null && x.tbOpp != null && Math.max(x.me, x.opp) === 7 && Math.min(x.me, x.opp) === 6 ? Math.min(x.tbMe, x.tbOpp) : null;
      return `${x.me}-${x.opp}${tb != null ? (html ? `<sup>${tb}</sup>` : `(${tb})`) : ""}`; }).join(" ");
    const o = m.outcome && m.outcome !== "Terminé" ? (/^Forfait/.test(m.outcome) ? "forfait" : "ab.") : "";
    return [s || (o ? "" : "—"), o].filter(Boolean).join(" ");
  }
  function matchRow(x) {
    const w = x.won === true ? '<span class="w">Gagné</span>' : x.won === false ? '<span class="l">Perdu</span>' : '<small>à compléter</small>';
    return `<a class="t-row m" href="#/tennis/match/${esc(x._id)}"><span class="t-d"><small>${D(x.date).toLocaleDateString("fr-FR", { weekday: "short" })}</small><b>${D(x.date).getDate()}</b></span>
      <span class="t-m"><span>vs ${esc(x.opponent || "?")}</span><small>${esc([x.kind, x.surface, x.venue].filter(Boolean).join(" · "))}</small></span>
      <span class="t-r">${w}<span class="t-sc">${scoreTxt(x, true)}</span></span></a>`;
  }
  const lastMatch = () => matches().slice().sort((a, b) => (b.date || "").localeCompare(a.date || ""))[0] || null;
  function recentOpp() { const seen = []; matches().slice().sort((a, b) => (b.date || "").localeCompare(a.date || "")).forEach(m => { if (m.opponent && !seen.includes(m.opponent)) seen.push(m.opponent); }); return seen; }
  function scoreGrid(v) {
    const sets = [0, 1, 2].map(i => (v.sets || [])[i] || {}), stb = v.format === "2s+stb";
    const cell = (i, side, val, cls = "") => `<input class="t-n ${cls}" inputmode="numeric" pattern="[0-9]*" maxlength="2" data-set="${i}" data-side="${side}" aria-label="${side.startsWith("tb") ? "Tie-break" : i === 2 && stb ? "Super tie-break" : "Set " + (i + 1)} ${/Me$|me/.test(side) ? "moi" : "adversaire"}" value="${val == null ? "" : val}">`;
    return `<div class="t-score" id="tm-score">${sets.map((s, i) => `<div class="t-set" data-row="${i}"><span class="t-sl">${i === 2 && stb ? "Super TB" : "Set " + (i + 1)}</span>${cell(i, "me", s.me)}<span class="muted">–</span>${cell(i, "opp", s.opp)}</div>
      <div class="t-set t-tb" data-tb="${i}" hidden><span class="t-sl muted">Tie-break</span>${cell(i, "tbMe", s.tbMe, "sm")}<span class="muted">–</span>${cell(i, "tbOpp", s.tbOpp, "sm")}</div>`).join("")}</div>`;
  }
  function readMatch(f) {
    const g = k => picked(f, k)[0] || "", fmt = g("format") || "3s";
    const sets = [0, 1, 2].map(i => { const q = s => int((f.querySelector(`[data-set="${i}"][data-side="${s}"]`) || {}).value);
      const s = { me: q("me"), opp: q("opp") }; if (i === 2 && fmt === "2s+stb") s.super = true;
      else if (s.me != null && s.opp != null && Math.max(s.me, s.opp) === 7 && Math.min(s.me, s.opp) === 6) { s.tbMe = q("tbMe"); s.tbOpp = q("tbOpp"); }
      return s; }).filter(s => s.me != null || s.opp != null);
    return { date: f.querySelector("#tm-date").value, opponent: f.querySelector("#tm-opp").value.trim(), venue: f.querySelector("#tm-venue").value.trim(),
      surface: g("surface"), kind: g("kind"), format: fmt, outcome: g("outcome") || "Terminé", sets,
      themes: picked(f, "themes"), rating: Number(picked(f, "rating")[0]) || null, comment: (f.querySelector("#tm-com") || {}).value ? f.querySelector("#tm-com").value.trim() : "" };
  }
  function refreshMatch() {
    const f = document.getElementById("t-match"); if (!f) return; const m = readMatch(f), j = judge(m);
    [0, 1, 2].forEach(i => { const me = int(f.querySelector(`[data-set="${i}"][data-side="me"]`).value), op = int(f.querySelector(`[data-set="${i}"][data-side="opp"]`).value);
      const show = !(i === 2 && m.format === "2s+stb") && me != null && op != null && ((Math.max(me, op) === 7 && Math.min(me, op) === 6));
      f.querySelector(`[data-tb="${i}"]`).hidden = !show;
      f.querySelector(`[data-row="${i}"] .t-sl`).textContent = i === 2 && m.format === "2s+stb" ? "Super TB" : "Set " + (i + 1); });
    const res = f.querySelector("#tm-res"), w = f.querySelector("#tm-warn");
    res.className = "t-res " + (j.won === true ? "ok" : j.won === false ? "ko" : "");
    res.innerHTML = `<span class="t-big">${j.won === true ? "Victoire" : j.won === false ? "Défaite" : "Score incomplet"}</span><span class="t-sc">${scoreTxt(m, true)}</span>`;
    w.hidden = !j.warn.length || !f.dataset.tried; w.innerHTML = j.warn.map(esc).join("<br>") + (j.warn.length ? "<br><b>Tu peux corriger ou enregistrer quand même.</b>" : "");
    const sb = f.querySelector('[data-act="t-match-save"]'); if (sb && !j.warn.length) { sb.textContent = sb.dataset.lab; delete sb.dataset.force; }
  }
  function vMatch(p) {
    const id = p[2], isNew = id === "new", x = isNew ? null : matches().find(m => m._id === id);
    if (!isNew && !x) return { title: "Match introuvable", back: ["#/tennis", "Journal"], body: A.emptyBox("Match introuvable", "Il a peut-être été supprimé.") };
    if (!isNew && p[3] !== "edit") return matchView(x);
    if (!canEdit()) return { title: "Lecture seule", back: ["#/tennis", "Journal"], body: A.emptyBox("Lecture seule", "Ton compte ne permet pas d'ajouter de match.") };
    const lm = lastMatch(), v = x || { date: iso(), opponent: "", venue: lm ? lm.venue || "" : "", surface: lm ? lm.surface : "", kind: lm ? lm.kind : "", format: lm ? lm.format : "3s", outcome: "Terminé", sets: [], themes: [], rating: null, comment: "" };
    const opps = recentOpp(), venues = [...new Set(matches().map(m => m.venue).filter(Boolean))], hasNotes = x && ((x.themes || []).length || x.rating || x.comment);
    const body = `<form class="t-form t-mform" id="t-match" data-id="${isNew ? "" : esc(id)}" onsubmit="return false">
      <div class="card t-col t-a-id">
        <div class="f"><label for="tm-opp">Adversaire</label><input id="tm-opp" list="tm-opps" autocomplete="off" value="${esc(v.opponent)}" placeholder="Nom de l'adversaire"><datalist id="tm-opps">${opps.map(o => `<option value="${esc(o)}">`).join("")}</datalist>
          ${opps.length ? `<div class="chips t-opps">${opps.slice(0, 4).map(o => `<button type="button" data-act="t-opp" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>` : ""}</div>
        <div class="t-grid2 eq"><div class="f"><label for="tm-date">Date</label><input id="tm-date" type="date" value="${esc(v.date)}" max="${iso()}"></div>
          <div class="f"><label for="tm-venue">Club / lieu</label><input id="tm-venue" list="tm-venues" value="${esc(v.venue || "")}" placeholder="Club"><datalist id="tm-venues">${venues.map(o => `<option value="${esc(o)}">`).join("")}</datalist></div></div>
      </div>
      <div class="card t-col t-a-sc">
        <div class="t-sh"><span class="lbl0" style="font-weight:700;color:var(--ink)">Score</span><span class="xs muted">Moi – Adversaire</span></div>
        ${chipRow("format", FORMATS, v.format || "3s", false, "t-fmt")}
        ${scoreGrid(v)}
        <p class="xs muted" style="margin:0">Clavier chiffré, passage automatique à la case suivante. La ligne tie-break apparaît à 7-6.</p>
        <div class="f"><span class="lbl0">Issue</span>${chipRow("outcome", OUTS, v.outcome || "Terminé", false)}</div>
        <div class="t-res" id="tm-res"></div>
        <div class="t-warn" id="tm-warn" hidden></div>
      </div>
      <div class="card t-col t-a-sf">
        <div class="f"><span class="lbl0">Surface${isNew && lm && v.surface ? ' · <span class="w">comme le dernier match</span>' : ""}</span>${chipRow("surface", SURF, v.surface, false)}</div>
        <div class="f"><span class="lbl0">Type</span>${chipRow("kind", KINDS, v.kind, false)}</div>
      </div>
      <details class="card t-col t-notes" ${hasNotes ? "open" : ""}><summary><span>Notes du match<small>thèmes, ressenti, commentaire</small></span></summary>
        <div class="f"><span class="lbl0">Thèmes</span>${chipRow("themes", THEMES, v.themes || [], true)}</div>
        <div class="f"><span class="lbl0">Ressenti</span>${chipRow("rating", ["1", "2", "3", "4", "5"], v.rating ? String(v.rating) : "", false, "t-rate")}</div>
        <div class="f"><label for="tm-com">Commentaire</label><textarea id="tm-com" rows="4" placeholder="Points forts, à travailler…">${esc(v.comment || "")}</textarea></div>
      </details>
      <p class="small t-err" id="tm-err" hidden></p>
      <div class="t-save"><button type="button" class="btn" data-act="t-match-save" data-lab="${isNew ? "Enregistrer le match" : "Enregistrer"}">${isNew ? "Enregistrer le match" : "Enregistrer"}</button>${isNew ? "" : `<a class="btn ghost" href="#/tennis/match/${esc(id)}">Annuler</a>`}</div>
    </form>`;
    setTimeout(refreshMatch, 0);
    return { kicker: "Tennis", title: isNew ? "Nouveau match" : "Modifier le match", back: [isNew ? "#/tennis" : "#/tennis/match/" + id, isNew ? "Journal" : "Match"], body };
  }
  async function saveMatch(b) {
    const f = document.getElementById("t-match"); if (!f) return; const err = f.querySelector("#tm-err"); err.hidden = true;
    const m = readMatch(f), j = judge(m);
    if (!m.opponent) { err.textContent = "Indique le nom de l'adversaire."; err.hidden = false; f.querySelector("#tm-opp").focus(); return; }
    if (!m.date || m.date > iso()) { err.textContent = m.date ? "La date ne peut pas être dans le futur." : "Indique la date du match."; err.hidden = false; return; }
    if (j.warn.length && !b.dataset.force) { f.dataset.tried = "1"; refreshMatch(); b.dataset.force = "1"; b.textContent = "Enregistrer quand même"; f.querySelector("#tm-warn").scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    const v = { ...m, won: j.won };
    if (saving) return; saving = true; setTimeout(() => { saving = false; }, 1500);
    try { const id = f.dataset.id; let nid = id; if (id) await store().set("tennisMatches", id, v, false); else nid = await store().add("tennisMatches", v);
      toast(j.won === true ? "Victoire enregistrée" : j.won === false ? "Défaite enregistrée" : "Match enregistré"); location.hash = "#/tennis/match/" + nid; }
    catch (x) { console.error(x); err.textContent = "Enregistrement impossible" + (x.code ? " · " + x.code : "") + "."; err.hidden = false; }
  }
  function h2h(name) { return matches().filter(m => m.opponent && m.opponent.toLowerCase() === String(name).toLowerCase()).sort((a, b) => (b.date || "").localeCompare(a.date || "")); }
  function matchView(x) {
    const sets = (x.sets || []).filter(s => s.me != null && s.opp != null), j = judge(x), hh = h2h(x.opponent);
    const cellMe = s => s.me > s.opp ? `<b>${s.me}</b>` : `<span class="lo">${s.me}</span>`, cellOp = s => s.opp > s.me ? `<b>${s.opp}</b>` : `<span class="lo">${s.opp}</span>`;
    const tb = (s, side) => s.tbMe != null && s.tbOpp != null && !s.super ? `<sup>${side === "me" ? s.tbMe : s.tbOpp}</sup>` : "";
    const badge = x.won === true ? '<span class="t-badge ok">Victoire</span>' : x.won === false ? '<span class="t-badge ko">Défaite</span>' : '<span class="t-badge">À compléter</span>';
    const body = `<section class="view t-view t-mview"><div class="t-main">
      <div class="card t-board"><div class="t-sh">${badge}<span class="xs muted">${esc([x.kind, x.surface, x.venue, (FORMATS.find(f => f[0] === x.format) || [])[1]].filter(Boolean).join(" · "))}</span></div>
        ${x.outcome && x.outcome !== "Terminé" ? `<p class="small muted" style="margin:0">${esc(x.outcome)}</p>` : ""}
        ${sets.length ? `<table class="t-tab"><thead><tr><th></th>${sets.map((s, i) => `<th>${s.super ? "Super TB" : "Set " + (i + 1)}</th>`).join("")}</tr></thead>
        <tbody><tr><td class="t-pl">Moi</td>${sets.map(s => `<td>${cellMe(s)}${tb(s, "me")}</td>`).join("")}</tr><tr><td class="t-pl">${esc(x.opponent)}</td>${sets.map(s => `<td>${cellOp(s)}${tb(s, "opp")}</td>`).join("")}</tr></tbody></table>` : `<p class="small muted">Pas de score saisi.</p>`}
        ${j.warn.length ? `<p class="xs t-warnt">${j.warn.map(esc).join(" ")}</p>` : ""}</div>
      ${((x.themes || []).length || x.rating || x.comment) ? `<div class="card t-detail"><b>Notes du match</b>${(x.themes || []).length ? `<div class="chips t-static">${x.themes.map(t => `<span>${esc(t)}</span>`).join("")}</div>` : ""}${x.rating ? `<span class="small muted">Ressenti ${x.rating}/5</span>` : ""}${x.comment ? `<p class="t-com">${esc(x.comment)}</p>` : ""}</div>` : ""}
      ${canEdit() ? `<div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn ghost" href="#/tennis/match/${esc(x._id)}/edit">Modifier</a></div>` : ""}
      </div><aside class="t-side"><a class="card t-h2h" href="#/tennis/adversaire/${encodeURIComponent(x.opponent || "")}"><span class="xs muted">Face-à-face avec ${esc(x.opponent)}</span><span class="t-big">${hh.filter(m => m.won === true).length} V · ${hh.filter(m => m.won === false).length} D</span>
        ${hh.slice(0, 4).map(m => `<span class="t-hl"><span>${fmtD(m.date)}</span><span class="${m.won ? "w" : m.won === false ? "l" : ""}">${scoreTxt(m, false)}</span></span>`).join("")}<span class="xs" style="color:var(--blue)">Fiche adversaire →</span></a></aside>
      ${canEdit() ? `<div class="t-delw"><button type="button" class="btn ghost" data-act="t-del" data-col="tennisMatches" data-id="${esc(x._id)}">Supprimer le match</button></div>` : ""}</section>`;
    return { kicker: fmtDs(x.date), title: "vs " + (x.opponent || "?"), back: ["#/tennis", "Journal"], body };
  }

  /* ---------- Bilan ---------- */
  function stats(from) {
    const ms = matches().filter(m => (!from || m.date >= from) && m.date <= iso()).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    const dec = ms.filter(m => m.won != null), W = dec.filter(m => m.won).length, L = dec.length - W;
    let sw = 0, sl = 0, tb = 0, tbw = 0, stb = 0, stbw = 0;
    ms.forEach(m => (m.sets || []).forEach(s => { if (s.me == null || s.opp == null || s.me === s.opp) return; if (s.me > s.opp) sw++; else sl++;
      if (s.super) { stb++; if (s.me > s.opp) stbw++; } else if (Math.max(s.me, s.opp) === 7 && Math.min(s.me, s.opp) === 6) { tb++; if (s.me > s.opp) tbw++; } }));
    let cur = 0, curW = null; for (let i = dec.length - 1; i >= 0; i--) { if (curW == null) curW = dec[i].won; if (dec[i].won !== curW) break; cur++; }
    let best = 0, run = 0; dec.forEach(m => { run = m.won ? run + 1 : 0; best = Math.max(best, run); });
    const ns = notes().filter(n => (!from || n.date >= from) && n.date <= iso()), mins = ns.reduce((a, n) => a + (Number(n.duration) || 0), 0);
    const rated = ns.filter(n => n.rating), avgR = rated.length ? rated.reduce((a, n) => a + n.rating, 0) / rated.length : null;
    const th = {}; ns.concat(ms).forEach(x => (x.themes || []).forEach(t => th[t] = (th[t] || 0) + 1));
    const themes = Object.entries(th).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const opp = {}; ms.forEach(m => { if (!m.opponent) return; const k = m.opponent; const o = opp[k] = opp[k] || { name: k, w: 0, l: 0, last: null }; if (m.won === true) o.w++; if (m.won === false) o.l++; o.last = m; });
    return { ms, W, L, sw, sl, tb, tbw, stb, stbw, cur, curW, best, ns, mins, avgR, themes, opps: Object.values(opp).sort((a, b) => (b.last.date || "").localeCompare(a.last.date || "")) };
  }
  const pct = (a, b) => b ? Math.round(a / b * 100) + " %" : "—";
  function vBilan() {
    const per = lsGet("tennis-per", "12"), from = per === "all" ? null : iso(new Date(Date.now() - 365 * 864e5)), st = stats(from), firstM = st.ms[0];
    const tile = (l, v, s, cls = "") => `<div class="kpi"><div class="l">${l}</div><div class="v ${cls}">${v}</div><div class="s">${s}</div></div>`;
    const max = st.themes.length ? st.themes[0][1] : 1;
    const body = `<section class="view t-view">
      <div class="seg t-per">${[["12", "12 mois"], ["all", "Tout"]].map(([v, l]) => `<button type="button" data-act="t-per" data-v="${v}" aria-pressed="${per === v}">${l}</button>`).join("")}</div>
      ${!st.ms.length && !st.ns.length ? A.emptyBox("Pas encore de données", "Le bilan se remplit avec tes matchs et tes notes d'entraînement.", canEdit() ? `<a class="btn sm" href="#/tennis/match/new">+ Match</a>` : "") : `
      <div class="kpis t-kpis">
        ${tile("Matchs", st.ms.length, firstM ? "depuis " + fmtD(firstM.date) : "aucun match")}
        ${tile("Bilan", `${st.W} V · ${st.L} D`, `<span class="w">${pct(st.W, st.W + st.L)} de victoires</span>`)}
        ${tile("Sets", `${st.sw} – ${st.sl}`, pct(st.sw, st.sw + st.sl) + " gagnés")}
        ${tile("Tie-breaks", st.tb + st.stb ? `${st.tbw + st.stbw} / ${st.tb + st.stb}` : "—", st.stb ? `dont super TB ${st.stbw} / ${st.stb}` : "gagnés / joués")}
        ${tile("Entraînement", st.mins ? hm(st.mins) : "—", `${st.ns.length} séance${st.ns.length > 1 ? "s" : ""}${st.avgR ? " · " + n1(st.avgR) + "/5" : ""}`)}
        ${tile("Série en cours", st.cur ? `${st.cur} ${st.curW ? "V" : "D"}` : "—", st.best ? `meilleure : ${st.best} V` : "—", st.curW ? "w" : st.curW === false ? "l" : "")}
      </div>
      <div class="t-two">
        <div class="card"><h2>Thèmes les plus travaillés</h2>${st.themes.length ? `<div class="t-bars">${st.themes.map(([t, n]) => `<span>${esc(t)}</span><span class="t-bar"><i style="width:${Math.round(n / max * 100)}%"></i></span><span class="muted">${n}</span>`).join("")}</div><p class="xs muted" style="margin:8px 0 0">Nombre de notes et de matchs où le thème est coché.</p>` : `<p class="small muted">Coche des thèmes dans tes notes pour les voir ici.</p>`}</div>
        <div class="card t-list"><h2 style="padding:14px 14px 0">Adversaires</h2>${st.opps.length ? st.opps.map(o => `<a class="t-orow" href="#/tennis/adversaire/${encodeURIComponent(o.name)}"><span>${esc(o.name)}</span><span>${o.w} – ${o.l}</span><span class="muted xs">${o.last.won === true ? '<b class="w">G</b>' : o.last.won === false ? '<b class="l">P</b>' : ""} ${fmtD(o.last.date).replace(/ \d{4}$/, "")}</span></a>`).join("") : `<p class="small muted" style="padding:0 14px 14px">Aucun match sur la période.</p>`}</div>
      </div>`}
    </section>`;
    return { kicker: "Tennis", title: "Bilan", right: sportBtn(), body };
  }
  function vAdv(p) {
    const name = p[2] || "", hh = h2h(name).filter(m => m.date <= iso()), w = hh.filter(m => m.won === true).length, l = hh.filter(m => m.won === false).length;
    const real = hh[0] ? hh[0].opponent : name;
    const body = `<section class="view t-view"><div class="card t-sum"><div><div class="xs muted">Face-à-face</div><div class="t-big">${w} V · ${l} D</div></div><div style="text-align:right"><div class="xs muted">Matchs</div><div class="t-big">${hh.length}</div></div></div>
      ${hh.length ? `<div class="card t-list">${hh.map(matchRow).join("")}</div>` : A.emptyBox("Aucun match", "Aucun match enregistré contre cet adversaire.")}</section>`;
    return { kicker: "Adversaire", title: real, back: ["#/tennis/bilan", "Bilan"], body };
  }

  /* ---------- Pense-bête tennis ---------- */
  let MEMO = null, memoTab = "match", memoEdit = false, memoDraft = null;
  const memoGrab = () => { if (!memoDraft) memoDraft = {}; document.querySelectorAll("[data-tmemo]").forEach(t => memoDraft[t.dataset.tmemo] = t.value); };
  fetch("data/pense-bete-tennis.json?v=" + Date.now()).then(r => r.ok ? r.json() : null).then(x => { MEMO = x; }).catch(() => {});
  function memoLists() {
    const m = MEMO || {}, ov = (S.profile && S.profile.memoTennis) || null, M = m.match || {}, E = m.entrainement || {};
    const L = ov ? { jeu: ov.jeu || [], tactique: ov.tactique || [], avant: ov.avant || "", train: ov.train || [] } : { jeu: M.jeu || [], tactique: M.tactique || [], avant: M.avant || "", train: E.points || [] };
    const stale = ov && m.updated && String(ov.at || "").slice(0, 10) < m.updated;
    return { L, ov, stale, m };
  }
  function memoHtml() {
    const ml = memoLists(), { ov, stale, m } = ml, L = memoEdit && memoDraft ? { ...ml.L, ...Object.fromEntries(Object.entries(memoDraft).map(([k, v]) => [k, k === "avant" ? v : v.split("\n")])) } : ml.L, li = a => a.map(x => `<li>${esc(x)}</li>`).join("");
    const feel = [...notes().filter(x => x.comment).map(x => ({ d: x.date, t: x.comment, w: x.type || "Note", h: "#/tennis/note/" + x._id })),
      ...matches().filter(x => x.comment).map(x => ({ d: x.date, t: x.comment, w: "Match vs " + (x.opponent || "?"), h: "#/tennis/match/" + x._id }))].sort((a, b) => String(b.d).localeCompare(String(a.d))).slice(0, 3);
    const tabs = `<div class="seg memo-tabs"><button type="button" data-act="t-memo-tab" data-v="match" aria-pressed="${memoTab === "match"}">${icon("flag", "width:15px;height:15px")} Avant le match</button><button type="button" data-act="t-memo-tab" data-v="train" aria-pressed="${memoTab === "train"}">${icon("dumb", "width:15px;height:15px")} Avant l'entraînement</button></div>`;
    if (memoEdit) {
      const ta = (k, lab, v, rows) => `<span class="lbl">${lab} <span class="xs muted">· un point par ligne</span></span><textarea class="memo-av" data-tmemo="${k}" rows="${rows}">${esc(Array.isArray(v) ? v.join("\n") : v)}</textarea>`;
      return `<div class="memo">${tabs}${memoTab === "train" ? ta("train", "Avant l'entraînement", L.train, 6) : ta("jeu", "Mon jeu", L.jeu, 4) + ta("tactique", "Tactique", L.tactique, 4) + `<span class="lbl">Échauffement</span><textarea class="memo-av" data-tmemo="avant" rows="2">${esc(L.avant)}</textarea>`}
        <div class="memo-btns"><button type="button" class="btn navy sm" data-act="t-memo-save">Enregistrer</button><button type="button" class="btn ghost sm" data-act="t-memo-cancel">Annuler</button>${ov ? `<button type="button" class="btn ghost sm" data-act="t-memo-reset">Version du coach</button>` : ""}</div></div>`;
    }
    const empty = !L.jeu.length && !L.tactique.length && !L.train.length && !L.avant;
    const body = empty ? `<p class="small muted">Ton pense-bête se remplira après tes premières notes : le coach le rédige à partir de tes entraînements et de tes matchs. Tu peux aussi écrire le tien.</p>`
      : memoTab === "train" ? (L.train.length ? `<ol class="memo-l">${li(L.train)}</ol>` : `<p class="small muted">Rien pour l'entraînement pour l'instant.</p>`)
      : `${L.jeu.length ? `<span class="lbl">Mon jeu</span><ol class="memo-l">${li(L.jeu)}</ol>` : ""}${L.tactique.length ? `<span class="lbl">Tactique</span><ul class="memo-l memo-s">${li(L.tactique)}</ul>` : ""}${L.avant ? `<p class="memo-avant small">${icon("dumb", "width:16px;height:16px;flex:none")}<span>${esc(L.avant)}</span></p>` : ""}`;
    return `<div class="memo">${tabs}
      ${canEdit() ? `<div class="memo-top">${stale ? `<span class="xs memo-stale">Le coach a mis à jour sa version le ${fmtD(m.updated)}</span>` : ov ? `<span class="xs muted">Ta version modifiée</span>` : "<span></span>"}<button type="button" class="btn ghost sm" data-act="t-memo-edit">${icon("pen", "width:15px;height:15px")} Modifier</button></div>` : ""}
      ${body}
      ${feel.length ? `<span class="lbl">Tes derniers ressentis</span><ul class="memo-f">${feel.map(f => `<li><a href="${f.h}" data-act="close-go"><span class="xs muted">${fmtDs(f.d)} · ${esc(f.w)}</span><span>${esc(String(f.t).replace(/\s+/g, " ").slice(0, 160))}</span><span class="memo-go" aria-hidden="true">›</span></a></li>`).join("")}</ul>` : ""}
      <p class="xs muted" style="margin:6px 0 0">${ov ? `Modifié par toi le ${fmtD(String(ov.at).slice(0, 10))}${m.updated ? ` · version du coach du ${fmtD(m.updated)}` : ""}` : m.updated ? `Mis à jour par le coach le ${fmtD(m.updated)}${m.sources ? " · " + esc(m.sources) : ""}` : "Pas encore de version du coach."}</p></div>`;
  }
  function openMemo() { A.openSheet("Pense-bête tennis", memoHtml()); }
  async function saveMemo() {
    memoGrab(); const g = k => memoDraft[k] != null ? memoDraft[k] : null, { L } = memoLists(), lines = v => v.split("\n").map(x => x.trim()).filter(Boolean);
    const v = { jeu: g("jeu") != null ? lines(g("jeu")) : L.jeu, tactique: g("tactique") != null ? lines(g("tactique")) : L.tactique, avant: g("avant") != null ? g("avant").trim() : L.avant, train: g("train") != null ? lines(g("train")) : L.train, at: new Date().toISOString() };
    try { await store().set("profile", "main", { memoTennis: v }, true); memoEdit = false; memoDraft = null; toast("Pense-bête enregistré"); openMemo(); } catch (x) { console.error(x); toast("Enregistrement impossible"); }
  }
  function fab(p) { if (p && (p[2] === "new" || p[3] === "edit")) return ""; return `<button class="memo-fab" data-act="t-memo" aria-label="Pense-bête tennis" title="Pense-bête">${icon("bulb")}</button>`; }

  /* ---------- Coquille : bouton Sports, barre d'onglets, actions ---------- */
  function sportBtn() { return `<a class="btn ghost sm sport-sw" href="#/">${icon("swap", "width:15px;height:15px")} Sports</a>`; }
  function tabbar(p) {
    const cur = p[1] === "bilan" ? "bilan" : "journal";
    const tb = (k, h, l, ic) => `<a href="${h}" ${k === cur ? 'aria-current="page"' : ""}>${icon(ic)}${l}</a>`;
    return `<nav class="tabbar t-tabbar">${tb("journal", "#/tennis", "Journal", "note")}${canEdit() ? `<button class="plus" data-act="t-add" aria-label="Ajouter une note ou un match">${icon("plus")}</button>` : ""}${tb("bilan", "#/tennis/bilan", "Bilan", "chart")}</nav>`;
  }
  function addMenu() {
    A.openSheet("Ajouter", `<div class="menu">
      <a href="#/tennis/note/new" data-act="close-go"><span class="ic" style="background:#0f2340">${icon("note")}</span><span>Note<small>Entraînement, cours ou match sans score</small></span></a>
      <a href="#/tennis/match/new" data-act="close-go"><span class="ic" style="background:#2f6b45">${icon("flag")}</span><span>Match<small>Match de simple avec son score</small></span></a></div>`);
  }
  // Enregistrer dès l'appui : la fermeture du clavier déplace les boutons collés en bas (sinon il faut toucher deux fois).
  const PD = ["t-note-save", "t-match-save", "t-memo-save"];
  document.addEventListener("pointerdown", e => { const b = e.target.closest && e.target.closest("[data-act]"); if (!b || !PD.includes(b.dataset.act)) return;
    e.preventDefault(); pdAt = Date.now(); act(b.dataset.act, b, true); });
  let pdAt = 0, saving = false;   // l'enregistrement re-dessine le formulaire : le « click » qui suit tombe sur un nouveau bouton, d'où un garde global (pas sur l'élément)
  function act(a, b, fromPD) {
    if (!fromPD && PD.includes(a) && Date.now() - pdAt < 1500) return true;   // clic qui suit l'appui déjà traité
    switch (a) {
      case "t-chip": { const g = b.closest("[data-group]"); if (!g) return true;
        if (g.dataset.multi) b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
        else { const on = b.getAttribute("aria-pressed") === "true"; g.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", "false")); if (!on || g.dataset.group === "type" || g.dataset.group === "outcome" || g.dataset.group === "format") b.setAttribute("aria-pressed", "true"); }
        if (g.dataset.group === "dur") { const o = document.getElementById("tn-dur"); if (o) o.value = ""; }
        onChip(g, b); return true; }
      case "t-filter": lsSet("tennis-filter", b.dataset.v); render(); return true;
      case "t-add": addMenu(); return true;
      case "t-per": lsSet("tennis-per", b.dataset.v); render(); return true;
      case "t-memo": memoEdit = false; openMemo(); return true;
      case "t-memo-tab": if (memoEdit) memoGrab(); memoTab = b.dataset.v; openMemo(); return true;
      case "t-memo-edit": memoEdit = true; memoDraft = null; openMemo(); return true;
      case "t-memo-cancel": memoEdit = false; memoDraft = null; openMemo(); return true;
      case "t-memo-save": saveMemo(); return true;
      case "t-memo-reset": store().set("profile", "main", { memoTennis: null }, true).then(() => { memoEdit = false; toast("Version du coach rétablie"); setTimeout(openMemo, 50); }).catch(() => toast("Impossible")); return true;
      case "t-note-save": saveNote(); return true;
      case "t-match-save": saveMatch(b); return true;
      case "t-opp": { const i = document.getElementById("tm-opp"); if (i) { i.value = b.dataset.v; document.getElementById("tm-date").focus(); } return true; }
      case "t-del": { if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Confirmer la suppression"; b.classList.add("danger"); return true; }
        store().del(b.dataset.col, b.dataset.id).then(() => { toast("Supprimé"); location.hash = "#/tennis"; }).catch(x => { console.error(x); toast("Suppression impossible"); }); return true; }
    }
    return false;
  }
  document.addEventListener("input", e => {
    const t = e.target;
    if (t.id === "tn-dur" && t.value) document.querySelectorAll('[data-group="dur"] button').forEach(x => x.setAttribute("aria-pressed", "false"));
    if (t.classList && t.classList.contains("t-n")) {   // saisie du score : chiffres seulement, passage automatique
      t.value = t.value.replace(/\D/g, "").slice(0, 2); refreshMatch();
      const isSet = t.dataset.side === "me" || t.dataset.side === "opp", f = document.getElementById("t-match"), fmt = f && (picked(f, "format")[0] || "3s");
      const superT = isSet && t.dataset.set === "2" && fmt === "2s+stb";
      const done = t.value.length === 2 || (t.value.length === 1 && (isSet && !superT ? true : Number(t.value) >= 2));
      if (done) { const all = [...document.querySelectorAll("#tm-score .t-n")].filter(x => !x.closest("[hidden]")); const nx = all[all.indexOf(t) + 1]; if (nx) nx.focus(); }
    } else if (t.closest && t.closest("#t-match")) refreshMatch();
  });

  const views = { journal: vJournal, note: vNote, match: vMatch, bilan: vBilan, adversaire: vAdv };
  function view(p) { const k = p[1] || "journal"; return (views[k] || vJournal)(p); }

  /* ---------- Démo ---------- */
  function demo(mem) {
    const injN = lsGet("tennis-demo-notes", null);   // recette : volume (mode démo uniquement)
    mem.tennisNotes = [
      { _id: "tn1", date: "2026-12-20", type: "Cours", duration: 90, themes: ["Service", "Revers"], rating: 4, comment: "Service : lancer de balle plus devant, je frappe enfin vers le haut. 2e balle liftée qui tient à 80 %.\nRevers : prise trop fermée sur les balles basses, à revoir avec Hugo." },
      { _id: "tn2", date: "2026-12-17", type: "Entraînement", duration: 60, themes: ["Retour", "Jeu de jambes"], rating: 3, comment: "Panier retour de service avec Hugo, retours trop courts en revers." },
      { _id: "tn3", date: "2026-12-02", type: "Entraînement", duration: 75, themes: ["Coup droit", "Physique"], rating: 4, comment: "" },
      { _id: "tn4", date: "2026-11-27", type: "Cours", duration: 60, themes: ["Volée", "Smash"], rating: 5, comment: "Volées basses : genoux pliés, raquette devant." },
      { _id: "tn5", date: "2026-11-19", type: "Entraînement", duration: 90, themes: ["Service", "Tactique"], rating: 4, comment: "Jeu en situation : service + 1." },
      { _id: "tn6", date: "2026-11-12", type: "Entraînement", duration: 60, themes: ["Revers", "Retour"], rating: 3, comment: "" },
      { _id: "tn7", date: "2026-11-05", type: "Cours", duration: 60, themes: ["Service"], rating: 4, comment: "Placement du pied avant au service." },
      { _id: "tn8", date: "2026-10-22", type: "Entraînement", duration: 90, themes: ["Physique", "Jeu de jambes"], rating: 4, comment: "" },
      { _id: "tn9", date: "2026-10-15", type: "Match", duration: 60, themes: ["Mental"], rating: 3, comment: "Set d'entraînement contre Hugo, pas de score noté." },
      { _id: "tn10", date: "2026-10-08", type: "Cours", duration: 60, themes: ["Revers", "Coup droit"], rating: 4, comment: "" }
    ];
    const M = (id, date, opponent, venue, surface, kind, format, sets, extra = {}) => { const m = { _id: id, date, opponent, venue, surface, kind, format, outcome: "Terminé", sets, themes: [], rating: null, comment: "", ...extra }; m.won = judge(m).won; return m; };
    mem.tennisMatches = [
      M("tm1", "2026-12-14", "Julien Martin", "TC Lambersart", "Indoor", "Tournoi", "2s+stb", [{ me: 6, opp: 4 }, { me: 6, opp: 7, tbMe: 5, tbOpp: 7 }, { me: 10, opp: 7, super: true }], { themes: ["Service", "Revers", "Mental"], rating: 4, comment: "Bien servi au 1er set. Perdu le fil après le break au 2e. Super tie-break : jeu long sur son revers, ça a payé." }),
      M("tm2", "2026-12-06", "Thomas Leroy", "LUC Tennis", "Dur", "Interclubs", "3s", [{ me: 4, opp: 6 }, { me: 7, opp: 6, tbMe: 7, tbOpp: 5 }, { me: 3, opp: 6 }], { themes: ["Retour"], rating: 3, comment: "Trop de fautes en retour au 3e set." }),
      M("tm3", "2026-11-29", "Nicolas Dubois", "TC Marcq-en-Barœul", "Terre battue", "Amical", "2s+stb", [{ me: 6, opp: 2 }, { me: 6, opp: 3 }]),
      M("tm4", "2026-10-18", "Hugo Petit", "TC Lambersart", "Indoor", "Entraînement", "3s", [{ me: 6, opp: 3 }, { me: 6, opp: 4 }]),
      M("tm5", "2026-09-07", "Maxime Lefebvre", "LUC Tennis", "Dur", "Tournoi", "3s", [{ me: 6, opp: 7, tbMe: 4, tbOpp: 7 }, { me: 4, opp: 6 }]),
      M("tm6", "2026-06-14", "Nicolas Dubois", "TC Marcq-en-Barœul", "Terre battue", "Interclubs", "3s", [{ me: 6, opp: 4 }, { me: 3, opp: 6 }, { me: 6, opp: 2 }]),
      M("tm7", "2026-05-03", "Julien Martin", "TC Lambersart", "Dur", "Amical", "3s", [{ me: 3, opp: 6 }, { me: 4, opp: 6 }]),
      M("tm8", "2025-10-12", "Julien Martin", "TC Lambersart", "Indoor", "Interclubs", "3s", [{ me: 6, opp: 3 }, { me: 6, opp: 4 }])
    ];
    if (Array.isArray(injN)) mem.tennisNotes = injN;
    const injM = lsGet("tennis-demo-matches", null); if (Array.isArray(injM)) mem.tennisMatches = injM;
  }

  return { view, act, tabbar, sportBtn, fab, demo, judge, scoreTxt, stats, cols: ["tennisNotes", "tennisMatches"], THEMES, hm, chipRow, picked, store, n1 };
};
})();
