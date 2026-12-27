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
    try { const id = f.dataset.id; if (id) await store().set("tennisNotes", id, v, true); else await store().add("tennisNotes", v);
      toast("Note enregistrée"); location.hash = "#/tennis"; }
    catch (x) { console.error(x); err.textContent = "Enregistrement impossible" + (x.code ? " · " + x.code : "") + ". Réessaie quand le réseau revient."; err.hidden = false; }
  }

  let onChip = () => {};
  function matchRow(x) { return `<a class="t-row" href="#/tennis/match/${esc(x._id)}"><span class="t-m"><span>vs ${esc(x.opponent || "?")}</span></span></a>`; }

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
  function act(a, b) {
    switch (a) {
      case "t-chip": { const g = b.closest("[data-group]"); if (!g) return true;
        if (g.dataset.multi) b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
        else { const on = b.getAttribute("aria-pressed") === "true"; g.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", "false")); if (!on || g.dataset.group === "type" || g.dataset.group === "outcome" || g.dataset.group === "format") b.setAttribute("aria-pressed", "true"); }
        if (g.dataset.group === "dur") { const o = document.getElementById("tn-dur"); if (o) o.value = ""; }
        onChip(g, b); return true; }
      case "t-filter": lsSet("tennis-filter", b.dataset.v); render(); return true;
      case "t-add": addMenu(); return true;
      case "t-note-save": saveNote(); return true;
      case "t-del": { if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Confirmer la suppression"; b.classList.add("danger"); return true; }
        store().del(b.dataset.col, b.dataset.id).then(() => { toast("Supprimé"); location.hash = "#/tennis"; }).catch(x => { console.error(x); toast("Suppression impossible"); }); return true; }
    }
    return false;
  }
  document.addEventListener("input", e => { if (e.target.id === "tn-dur" && e.target.value) document.querySelectorAll('[data-group="dur"] button').forEach(x => x.setAttribute("aria-pressed", "false")); });

  const views = { journal: vJournal, note: vNote };
  function view(p) { const k = p[1] || "journal"; return (views[k] || vJournal)(p); }

  /* ---------- Démo ---------- */
  function demo(mem) {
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
    mem.tennisMatches = mem.tennisMatches || [];
  }

  return { view, act, tabbar, sportBtn, demo, cols: ["tennisNotes", "tennisMatches"], THEMES, hm, chipRow, picked, store, n1 };
};
})();
