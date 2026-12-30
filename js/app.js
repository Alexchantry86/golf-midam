/* Carnet sportif — golf (objectif Mid-Am 2028) et tennis (js/tennis.js) ; GitHub Pages + Firebase. */
(function () {
"use strict";
const APP_VERSION = "2.4.0";
const DEMO = /[?&]demo=1/.test(location.search);

/* ---------- Utilitaires ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const iso = (d = new Date()) => { const z = d.getTimezoneOffset() * 60000; return new Date(d - z).toISOString().slice(0, 10); };
const D = s => new Date(s + "T12:00:00");
const fmtD = s => s ? D(s).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—";
const fmtDs = s => s ? D(s).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }) : "—";
const fmtDl = s => s ? D(s).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : "—";
const n1 = v => v == null || !isFinite(v) ? "—" : Number(v).toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const n0 = v => v == null || !isFinite(v) ? "—" : Math.round(v).toLocaleString("fr-FR");
const pc = v => v == null || !isFinite(v) ? "—" : Math.round(v) + "%";
const pct = v => v == null || !isFinite(v) ? "—" : Math.round(v) + " %";
const sgn = v => v == null || !isFinite(v) ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toLocaleString("fr-FR", { maximumFractionDigits: 1 });
const num = v => { if (v === "" || v == null) return null; const x = parseFloat(String(v).replace(",", ".")); return isFinite(x) ? x : null; };
const byDateDesc = (a, b) => (b.date || "").localeCompare(a.date || "");
const daysBetween = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const mondayOf = s => { const d = D(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); };
const sizeTxt = b => b > 1048576 ? n1(b / 1048576) + " Mo" : n0(b / 1024) + " Ko";
const ytId = u => { const m = String(u || "").match(/(?:youtu\.be\/|[?&]v=|shorts\/|embed\/)([\w-]{11})/); return m ? m[1] : null; };
const clean = o => JSON.parse(JSON.stringify(o, (k, v) => v === undefined ? null : v));
const safeName = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w.-]+/g, "_").slice(-80);
const mmss = s => { const a = Math.abs(Math.round(s)); return (s < 0 ? "+" : "") + String(Math.floor(a / 60)).padStart(2, "0") + ":" + String(a % 60).padStart(2, "0"); };
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let tt; function toast(m) { const t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, m.length > 45 ? 7000 : 2200); }
async function fetchJSON(p) { const r = await fetch(p + "?v=" + Date.now()); if (!r.ok) throw new Error(p); return r.json(); }

const DOMAINS = ["Long jeu", "Fers", "Wedges", "Petit jeu", "Bunker", "Putting", "Parcours", "Physique / vitesse", "Mental / routine"];
const TAGS = ["Physique", "Driving", "Long jeu", "Wedging", "Chipping", "Bunker", "Putting"];
const TAG_COLOR = { "Physique": "#c8372d", "Driving": "#2c5aa0", "Long jeu": "#0f2340", "Wedging": "#a0612f", "Chipping": "#6d4c8f", "Bunker": "#9c7a2c", "Putting": "#2f6b45", "Petit jeu": "#7d7462" };
const LEGACY_TAG = { "Petit jeu": ["Wedging", "Chipping", "Bunker"] };   // ancienne catégorie, conservée à l'affichage
const DOMAIN_TAG = { "Physique / vitesse": "Physique", "Physique": "Physique", "Long jeu": "Long jeu", "Fers": "Long jeu", "Wedges": "Wedging", "Petit jeu": "Chipping", "Bunker": "Bunker", "Putting": "Putting" };
const tagPill = t => `<span class="tag" style="--c:${TAG_COLOR[t] || "#7d7462"}">${esc(t)}</span>`;
const tagsHtml = a => a && a.length ? `<span class="tags">${a.map(tagPill).join("")}</span>` : "";
function sessionTags(s) { const set = new Set(); for (const b of s.blocks || []) for (const t of ((S.drills[b.drill] || {}).tags || [])) set.add(t); return TAGS.filter(t => set.has(t)); }
function freeTags(s) { if (Array.isArray(s.tags) && s.tags.length) return s.tags; const t = DOMAIN_TAG[s.domain]; return t ? [t] : []; }
const AREA_COLOR = { "Long jeu": "#0f2340", "Fers": "#2c5aa0", "Wedges": "#a0612f", "Petit jeu": "#c8372d", "Bunker": "#c9b48c", "Putting": "#2f6b45", "Parcours": "#2c5aa0", "Physique": "#c8372d", "Physique / vitesse": "#c8372d", "Mental / routine": "#a0612f", "Test": "#7d7462", "Contrôle": "#7d7462" };
const areaColor = a => AREA_COLOR[a] || "#7d7462";
const METRICS = {
  fw: { label: "Fairways touchés", unit: "%", t: 60, dir: "high", short: "Fairways" },
  gir: { label: "Greens en régulation /18", t: 12, dir: "high", short: "GIR /18" },
  scr: { label: "Scrambling", unit: "%", t: 60, dir: "high", short: "Scrambling" },
  putts: { label: "Putts /18", t: 29.5, dir: "low", short: "Putts /18" },
  three: { label: "3-putts /18", t: 0.5, dir: "low", short: "3-putts /18" },
  short: { label: "Putts < 2 m manqués /18", t: 0.5, dir: "low", short: "Putts < 2 m ratés" },
  pen: { label: "Pénalités /18", t: 0.3, dir: "low", short: "Pénalités /18" }
};
const IC = {
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  chart: '<path d="M4 20V4M4 20h16M8 16l4-5 3 3 5-7"/>',
  clip: '<path d="M20 11.5l-8.3 8.3a5 5 0 0 1-7-7L13 4.5a3.3 3.3 0 0 1 4.7 4.7L9.4 17.5a1.7 1.7 0 0 1-2.4-2.4l7.6-7.6"/>',
  imp: '<path d="M12 3v11M7.5 9.5 12 14l4.5-4.5M4 15v4.5h16V15"/>',
  hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
  note: '<path d="M5 4h14v12l-4 4H5z"/><path d="M15 20v-4h4M8 9h8M8 13h5"/>',
  cam: '<path d="M3 7h4l2-2h6l2 2h4v12H3z"/><circle cx="12" cy="13" r="3.5"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M12 11v7M9 15l3 3 3-3"/>',
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pause: '<rect x="7" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/>',
  stepb: '<path d="M17 6l-7 6 7 6M7 6v12"/>',
  stepf: '<path d="M7 6l7 6-7 6M17 6v12"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  sh_line: '<path d="M5 19L19 5"/>',
  sh_v: '<path d="M12 3v18"/>',
  sh_h: '<path d="M3 12h18"/>',
  sh_arrow: '<path d="M4 20L19 5M11 5h8v8"/>',
  sh_angle: '<path d="M20 19H5L15 5"/><path d="M10 19a5 5 0 0 0-2-4"/>',
  sh_circle: '<circle cx="12" cy="12" r="8"/>',
  sh_rect: '<rect x="4" y="6" width="16" height="12" rx="1"/>',
  flag: '<path d="M6 21V4l11 4-11 4"/>',
  more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  play: '<polygon points="8,5 19,12 8,19" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6" y="5" width="4" height="14" fill="currentColor" stroke="none"/><rect x="14" y="5" width="4" height="14" fill="currentColor" stroke="none"/>',
  prev: '<path d="M19 20L9 12l10-8zM5 19V5"/>', next: '<path d="M5 4l10 8-10 8zM19 5v14"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  dumb: '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>', target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  t_drive: '<circle cx="15" cy="9" r="2.2"/><path d="M15 11.5V17M13 17h4M3 4l9 6"/><path d="M2 21h20"/>',
  t_long: '<path d="M3 19C7 6 15 4 21 12"/><circle cx="21" cy="15.5" r="1.6"/><path d="M2 21h20"/>',
  t_wedge: '<path d="M4 18C6 6 12 6 14 18"/><path d="M18 18V6l4 2-4 2"/><path d="M2 21h20"/>',
  t_chip: '<path d="M3 17c2-5 5-5 7 0"/><path d="M10 17h7"/><circle cx="19" cy="17" r="1.6"/><path d="M2 21h20"/>',
  t_bunker: '<circle cx="12" cy="8" r="2.2"/><path d="M3 15c3-2.5 6-2.5 9 0s6 2.5 9 0M3 20h18"/>',
  t_putt: '<ellipse cx="15" cy="19" rx="5.5" ry="1.8"/><path d="M15 19V4l5 2.5L15 9"/><circle cx="5" cy="18.5" r="1.6"/>',
  swap: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', out: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>'
};
const TAG_IC = { "Physique": "dumb", "Driving": "t_drive", "Long jeu": "t_long", "Wedging": "t_wedge", "Chipping": "t_chip", "Bunker": "t_bunker", "Putting": "t_putt" };
const tagIcons = tags => `<span class="tgi">${tags.map(t => `<span title="${esc(t)}" aria-label="${esc(t)}">${icon(TAG_IC[t] || "target")}</span>`).join("")}</span>`;
const icon = (k, st) => `<svg class="i" viewBox="0 0 24 24"${st ? ` style="${st}"` : ""}>${IC[k]}</svg>`;

/* ---------- État ---------- */
const S = {
  user: null, role: null, plan: null, drills: {}, drillList: [], profile: null,
  data: { tennisNotes: [], tennisMatches: [], completions: [], drillResults: [], messages: [], courseRequests: [], rounds: [], courses: [], lessons: [], sessions: [], validations: [], notes: [], videos: [], drillLinks: [] },
  catalog: [], setup: { q: "", club: null, course: null, tee: null }, loaded: false, planFilter: "todo", statusSel: ["todo"], tagSel: [], ddOpen: null, goalOpen: false, jSel: [], jMax: 60, vidFilter: "all", perf: { course: "", round: "all" }, draft: null, hole: 0, subs: [], run: null
};
const canEdit = () => S.role === "admin";
const valOf = id => S.data.validations.find(v => v._id === id) || null;
/* Module tennis (js/tennis.js) : vues #/tennis…, saisie des notes et matchs, bilan, pense-bête. */
const T = window.TennisModule ? window.TennisModule({ S, esc, iso, D, fmtD, fmtDs, fmtDl, icon, toast, canEdit, lsGet, lsSet, render: () => render(), store: () => Store, openSheet: (t, h) => openSheet(t, h), closeSheet: () => closeSheet(), emptyBox: (a, b, c) => emptyBox(a, b, c), DEMO }) : null;

/* ---------- Accès aux données ---------- */
let Store;
function firebaseStore() {
  const db = firebase.firestore(), st = firebase.storage(); st.setMaxUploadRetryTime(90000);
  const TS = () => firebase.firestore.FieldValue.serverTimestamp();
  return {
    listen(col, cb) { return db.collection(col).onSnapshot(s => cb(s.docs.map(d => ({ ...d.data(), _id: d.id }))), e => { console.error(col, e); toast("Lecture impossible : " + col); }); },
    listenDoc(path, cb) { return db.doc(path).onSnapshot(s => cb(s.exists ? s.data() : null), e => console.error(path, e)); },
    async add(col, data) { const r = await db.collection(col).add({ ...clean(data), createdAt: TS(), updatedAt: TS() }); return r.id; },
    async set(col, id, data, merge) { await db.collection(col).doc(id).set({ ...clean(data), updatedAt: TS() }, { merge: !!merge }); },
    async del(col, id) { await db.collection(col).doc(id).delete(); },
    upload(path, file, onProg) {
      const ext = (file.name.split(".").pop() || "").toLowerCase(), guess = { mp4: "video/mp4", mov: "video/quicktime", m4v: "video/x-m4v", "3gp": "video/3gpp", webm: "video/webm", avi: "video/x-msvideo" }[ext];
      const ref = st.ref(path); const task = ref.put(file, { contentType: file.type || guess || "application/octet-stream" });
      S.uploadTask = task;
      return new Promise((res, rej) => task.on("state_changed", s => onProg && onProg(s.bytesTransferred / s.totalBytes, s.bytesTransferred, s.totalBytes), e => { S.uploadTask = null; rej(e); }, async () => { S.uploadTask = null; res({ path, url: await ref.getDownloadURL() }); }));
    },
    async removeFile(path) { try { await st.ref(path).delete(); } catch (e) { console.warn(e); } },
    async userDoc(uid) { const s = await db.doc("users/" + uid).get(); return s.exists ? s.data() : null; }
  };
}
function demoStore() {
  const mem = { tennisNotes: [], tennisMatches: [], completions: [], drillResults: [], messages: [], courseRequests: [], rounds: [], courses: [], lessons: [], sessions: [], validations: [], notes: [], videos: [], drillLinks: [], profile: [] };
  const L = {}; let seq = 1;
  const emit = col => (L[col] || []).forEach(cb => cb(mem[col].map(x => ({ ...x }))));
  const api = {
    listen(col, cb) { (L[col] = L[col] || []).push(cb); setTimeout(() => cb(mem[col].map(x => ({ ...x }))), 0); return () => {}; },
    listenDoc(path, cb) { const [c, id] = path.split("/"); api.listen(c, a => cb((a.find(x => x._id === id) || null))); return () => {}; },
    async add(col, data) { const id = "d" + (seq++); mem[col].push({ ...clean(data), _id: id }); emit(col);
      if (col === "messages" && data.role === "user") {   // démo : simule la réponse du coach en direct
        setTimeout(() => api.set("messages", id, { status: "thinking" }, true), 300);
        setTimeout(() => { api.add("messages", { ref: data.ref, role: "coach", text: "(Démo) Réponse du coach à : « " + data.text + " »", at: new Date().toISOString() }); api.set("messages", id, { status: "answered" }, true); }, 1800); }
      return id; },
    async set(col, id, data, merge) { const i = mem[col].findIndex(x => x._id === id); const v = { ...(merge && i >= 0 ? mem[col][i] : {}), ...clean(data), _id: id }; if (i >= 0) mem[col][i] = v; else mem[col].push(v); emit(col); },
    async del(col, id) { mem[col] = mem[col].filter(x => x._id !== id); emit(col); },
    async upload(path, file, onProg) { for (let i = 1; i <= 4; i++) { await new Promise(r => setTimeout(r, 150)); onProg && onProg(i / 4, file.size * i / 4, file.size); } return { path, url: URL.createObjectURL(file) }; },
    async removeFile() {}
  };
  const pars = [4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 3, 4, 4, 5, 4, 3, 4, 5];
  mem.courses.push({ _id: "c1", name: "Parcours de démonstration", pars });
  const mk = (date, seed) => ({ date, courseId: "c1", course: "Parcours de démonstration", type: "Compétition", holesCount: 18, startHole: 1,
    holesData: pars.map((p, i) => { const r = (seed * 7 + i * 13) % 10; const score = p + (r < 2 ? -1 : r < 7 ? 0 : r < 9 ? 1 : 2); const putts = r === 8 ? 3 : r < 2 ? 1 : 2;
      return { n: i + 1, par: p, score, putts, fw: p === 3 ? null : (r % 3 === 0 ? "L" : r % 5 === 0 ? "R" : "Y"), short: r === 7 ? 1 : 0, pen: r === 9 ? 1 : 0 }; }), cost: "Exemple de données de démonstration." });
  mem.rounds.push({ ...mk("2026-10-10", 1), _id: "r1" }, { ...mk("2026-10-18", 2), _id: "r2" }, { ...mk("2026-10-21", 3), _id: "r3" });
  const nine = r => ({ ...r, holesCount: 9, holesData: r.holesData.slice(0, 9) });
  [["2026-05-09", 4], ["2026-05-23", 5, 9], ["2026-06-06", 6], ["2026-06-20", 7], ["2026-06-27", 8, 9], ["2026-07-11", 9], ["2026-07-25", 1], ["2026-08-08", 2], ["2026-08-14", 3, 9], ["2026-08-22", 4], ["2026-08-29", 5], ["2026-09-12", 6], ["2026-09-19", 7, 9], ["2026-09-26", 8], ["2026-10-04", 9, 9], ["2026-11-01", 2], ["2026-11-15", 6], ["2026-11-22", 7], ["2026-12-13", 4], ["2026-12-20", 5, 9]]
    .forEach(([dt, sd, h], k) => { const r = mk(dt, sd); mem.rounds.push({ ...(h ? nine(r) : r), _id: "x" + k }); });
  if (T) T.demo(mem);
  const inj = lsGet("golf-demo-rounds", null); if (Array.isArray(inj)) mem.rounds = inj;   // recette : cartes injectées (mode démo uniquement)
  mem.profile.push({ _id: "main", indexHistory: [{ date: "2026-09-01", value: 1.4 }, { date: "2026-10-24", value: 1.0 }] });
  return api;
}
function startData() {
  if (S.subs.length) return;
  for (const col of ["rounds", "courses", "lessons", "sessions", "validations", "notes", "videos", "drillLinks", "courseRequests", "messages", "drillResults", "completions", ...(T ? T.cols : [])]) S.subs.push(Store.listen(col, arr => { S.data[col] = arr; S.loaded = true; render(); }));
  S.subs.push(Store.listenDoc("profile/main", d => { S.profile = d; render(); }));
}

/* ---------- Démarrage ---------- */
async function boot() {
  try {
    const [plan, drills, cat] = await Promise.all([fetchJSON("data/plan.json"), fetchJSON("data/drills.json"), fetchJSON("data/courses.json").catch(() => ({ clubs: [] }))]);
    fetchJSON("data/pense-bete.json").then(x => { S.memo = x; if (S.user) render(); }).catch(() => {});
    S.catalog = cat.clubs || [];
    S.plan = plan; S.drillList = drills.drills; drills.drills.forEach(d => S.drills[d.id] = d);
  } catch (e) { $("#app").innerHTML = `<p class="muted" style="padding-top:40px">Impossible de charger le plan. Recharge la page.</p>`; return; }
  S.draft = lsGet("golf-draft", null);
  window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); });
  if (DEMO) { Store = demoStore(); S.user = { email: "démo" }; S.role = /[?&]lecture=1/.test(location.search) ? "lecture" : "admin"; startData(); render(); return; }
  if (!window.FIREBASE_CONFIG) { $("#app").innerHTML = loginHead() + `<div class="empty"><b>Configuration Firebase en attente</b>Le fichier js/config.js n'est pas encore renseigné. Aperçu possible avec <a href="?demo=1">le mode démonstration</a>.</div>`; return; }
  firebase.initializeApp(window.FIREBASE_CONFIG);
  Store = firebaseStore();
  firebase.auth().onAuthStateChanged(async u => {
    if (!u) { S.user = null; renderLogin(); return; }
    let ud = null; try { ud = await Store.userDoc(u.uid); } catch (e) { console.error(e); renderOffline(u); return; }   // coupure réseau ≠ compte non autorisé
    if (!ud || ud.active !== true) { renderDenied(u); return; }
    S.user = u; S.role = ud.role || "lecture"; startData(); render();
  });
}
function loginHead() { return `<header class="top"><div><div class="hello">Golf · Tennis</div><h1>Carnet sportif</h1></div></header>`; }
function renderLogin() {
  $("#app").innerHTML = `<div class="login">${loginHead()}<form id="login" class="stack card">
  <div class="f"><label for="l-email">E-mail</label><input id="l-email" type="email" autocomplete="username" required></div>
  <div class="f"><label for="l-pw">Mot de passe</label><input id="l-pw" type="password" autocomplete="current-password" required></div>
  <button class="btn" type="submit">Se connecter</button>
  <button class="btn ghost sm" type="button" id="l-reset">Mot de passe oublié</button>
  <p class="small muted" id="l-err" hidden></p></form></div>`;
  $("#login").addEventListener("submit", async e => {
    e.preventDefault(); const err = $("#l-err"); err.hidden = true;
    try { await firebase.auth().signInWithEmailAndPassword($("#l-email").value.trim(), $("#l-pw").value); }
    catch (x) { err.textContent = "Connexion refusée : vérifie l'e-mail et le mot de passe."; err.hidden = false; }
  });
  $("#l-reset").addEventListener("click", async () => {
    const em = $("#l-email").value.trim(); const err = $("#l-err");
    if (!em) { err.textContent = "Saisis ton e-mail puis clique à nouveau."; err.hidden = false; return; }
    try { await firebase.auth().sendPasswordResetEmail(em); err.textContent = "E-mail de réinitialisation envoyé."; } catch (x) { err.textContent = "Envoi impossible pour cette adresse."; }
    err.hidden = false;
  });
}
function renderOffline(u) {
  $("#app").innerHTML = `<div class="login">${loginHead()}<div class="empty"><b>Connexion impossible</b>Ton compte (${esc(u.email)}) n'a pas pu être vérifié : le réseau ne répond pas. Vérifie ta connexion puis réessaie.</div><button class="btn" type="button" onclick="location.reload()">Réessayer</button></div>`;
  window.addEventListener("online", () => location.reload(), { once: true });
}
function renderDenied(u) {
  $("#app").innerHTML = `<div class="login">${loginHead()}<div class="empty"><b>Compte non autorisé</b>Le compte ${esc(u.email)} n'est pas activé. Crée dans Firestore le document users/${esc(u.uid)} avec role = "admin" et active = true.</div><button class="btn ghost sm" data-act="logout">Se déconnecter</button></div>`;
}

/* ---------- Rendu ---------- */
const TAB_OF = { video: "plus", tableau: "tableau", plan: "plan", seance: "plan", exercice: "plan", parties: "parties", partie: "parties", plus: "plus", entrainements: "plus", entrainement: "plus", journal: "plus", import: "plus", cours: "plus", videos: "plus" };
function parts() { return (location.hash.replace(/^#\/?/, "").split("?")[0] || "accueil").split("/").map(decodeURIComponent); }
function render() {
  if (!S.user) return;
  const p = parts(); const tab = TAB_OF[p[0]] || "tableau";
  const keep = {}; document.querySelectorAll("#view [data-keep]").forEach(el => { if (el.value) keep[el.id] = el.value; });
  const focusId = document.activeElement && document.activeElement.id;
  VA.save();
  if (p[0] === "accueil") { $("#app").innerHTML = accueilHtml(); document.title = "Carnet sportif"; return; }
  const isT = p[0] === "tennis" && T;
  document.title = isT ? "Tennis · Carnet sportif" : "Golf · Carnet sportif";
  const views = { video: vVideo, tableau: vTableau, plan: vPlan, seance: vSeance, exercice: vExercice, entrainements: vEntrainements, journal: vJournal, import: vImport, entrainement: vEntrainement, cours: vCours, parties: vParties, partie: vPartie, videos: vVideos, plus: vPlus };
  const v = isT ? T.view : (views[p[0]] || vTableau);
  let out; try { out = v(p); } catch (e) { console.error(e); out = { body: `<div class="empty"><b>Erreur d'affichage</b>${esc(e.message)}</div>` }; }
  if (typeof out === "string") out = { body: out };
  if (!isT && !out.right && !out.back && p.length === 1 && ["tableau", "plan", "parties", "plus"].includes(p[0]) && T) out.right = T.sportBtn();
  const head = out.title === false ? "" : `<header class="top"><div style="min-width:0">${out.back ? `<a class="back" href="${out.back[0]}" ${out.back[0] === "#" ? 'data-act="back"' : ""}>← ${esc(out.back[1])}</a>` : `<div class="hello">${esc(out.kicker || fmtDl(iso()))}</div>`}<h1>${out.title || "Objectif Mid-Am 2028"}</h1></div>${out.right || ""}</header>`;
  const tb = (k, l, ic) => `<a href="#/${k}" ${k === tab ? 'aria-current="page"' : ""}>${icon(ic)}${l}</a>`;
  $("#app").innerHTML = `${head}<main id="view">${out.body}</main><p class="xs muted" style="margin-top:36px">v${APP_VERSION}${DEMO ? " · mode démonstration" : ""}</p>
    ${isT ? (T.fab ? T.fab(p) : "") + T.tabbar(p) : `${S.memo ? `<button class="memo-fab" data-act="memo" aria-label="Pense-bête avant de jouer" title="Pense-bête">${icon("bulb")}</button>` : ""}
    <nav class="tabbar">${tb("tableau", "Accueil", "home")}${tb("plan", "Séances", "cal")}${canEdit() ? `<button class="plus" data-act="add-menu" aria-label="Ajouter">${icon("plus")}</button>` : ""}${tb("parties", "Parties", "flag")}${tb("plus", "Plus", "more")}</nav>`}`;
  for (const id in keep) { const el = document.getElementById(id); if (el && !el.value) el.value = keep[id]; }
  if (focusId) { const el = document.getElementById(focusId); if (el && el.matches("input,textarea,select")) el.focus({ preventScroll: true }); }
  VA.mount();
}
/* Accueil multisport : deux pictos, rien d'autre. */
const PICTO_GOLF = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10.5" y="10.5" width="43" height="43" rx="12" fill="none" stroke="#0f2340" stroke-width="1.4"/><path d="M11 42 Q32 33 53 42" fill="none" stroke="#0f2340" stroke-width="1.4"/><path d="M34 19 V38" stroke="#0f2340" stroke-width="1.4"/><path d="M34.7 19 L43 22.5 L34.7 26 Z" fill="#b4533f"/><circle cx="23" cy="43.5" r="2" fill="#0f2340"/></svg>';
const PICTO_TENNIS = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10.5" y="10.5" width="43" height="43" rx="12" fill="none" stroke="#0f2340" stroke-width="1.4"/><g fill="none" stroke="#0f2340" stroke-width="1.1"><rect x="19" y="17" width="26" height="30"/><path d="M23 17 V47 M41 17 V47 M32 24 V40"/></g><path d="M16 32 H48" stroke="#0f2340" stroke-width="1.8"/><circle cx="40" cy="23" r="3.2" fill="#c6a75a"/></svg>';
function accueilHtml() {
  return `<main class="sports" aria-label="Choisis ton sport"><a class="sport" href="#/tableau">${PICTO_GOLF}<span>Golf</span></a><a class="sport" href="#/tennis">${PICTO_TENNIS}<span>Tennis</span></a></main>
  <p class="xs muted sports-v">v${APP_VERSION}${DEMO ? " · mode démonstration" : ""}</p>`;
}
function emptyBox(t, s, btn) { return `<div class="empty"><b>${t}</b>${s}${btn ? `<div style="margin-top:12px">${btn}</div>` : ""}</div>`; }

/* ---------- Calculs ---------- */
/* Scrambling : déduit (green manqué puis par ou mieux), corrigeable par trou via h.scrX = "ok" | "ko". */
function holeScr(h) {
  if (h.score == null || h.putts == null || holeGir(h) || h.scrX === "na") return null;
  if (h.scrX === "ok") return true; if (h.scrX === "ko") return false;
  return h.score <= (h.par || 4);
}
/* État du scrambling d'un trou : null (green touché ou trou incomplet) | "ok" | "ko" | "na" (pas de scrambling : green manqué par un raté de grand jeu). */
function scrState(h) {
  if (h.score == null || h.putts == null || holeGir(h)) return null;
  return h.scrX === "na" ? "na" : holeScr(h) ? "ok" : "ko";
}
function flipScr(h) {   // cycle réussi → raté → pas de scrambling ; revient au calcul auto quand on retombe sur la valeur déduite
  const cur = scrState(h); if (cur == null) return false;
  const nv = { ok: "ko", ko: "na", na: "ok" }[cur], auto = h.score <= (h.par || 4) ? "ok" : "ko";
  if (nv === auto) delete h.scrX; else h.scrX = nv; return true;
}
const SCR_T = [["chip", "Chipping", "C"], ["wedge", "Wedging", "W"], ["bunker", "Bunker", "B"]];
const roundFields = holesData => { const c = roundCalc({ holesData }); return { holesData, score: c.score, par: c.par, putts: c.putts, fwHit: c.fwHit, fwPoss: c.fwPoss, missL: c.missL, missR: c.missR, gir: c.gir, scr: c.scr, scrOpp: c.scrOpp, three: c.three, short: c.short, pen: c.pen }; };
function holeGir(h) { return h.score != null && h.putts != null && (h.score - h.putts) <= (h.par || 4) - 2; }
function roundCalc(r) {
  const hs = (r.holesData || []).filter(h => h.score != null);
  const o = { n: hs.length, score: 0, par: 0, putts: 0, puttsN: 0, fwHit: 0, fwPoss: 0, missL: 0, missR: 0, gir: 0, scrOpp: 0, scr: 0, three: 0, short: 0, pen: 0, scrBy: { chip: { n: 0, o: 0 }, wedge: { n: 0, o: 0 }, bunker: { n: 0, o: 0 } } };
  for (const h of hs) {
    const par = h.par || 4; o.score += h.score; o.par += par;
    if (h.putts != null) { o.putts += h.putts; o.puttsN++; if (h.putts >= 3) o.three++; }
    if (par >= 4 && h.fw) { o.fwPoss++; if (h.fw === "Y") o.fwHit++; else if (h.fw === "L") o.missL++; else if (h.fw === "R") o.missR++; }
    if (holeGir(h)) o.gir++; { const sc = holeScr(h); if (sc != null) { o.scrOpp++; if (sc) o.scr++; if (h.scrT && o.scrBy[h.scrT]) { o.scrBy[h.scrT].o++; if (sc) o.scrBy[h.scrT].n++; } } }
    o.short += h.short || 0; o.pen += h.pen || 0;
  }
  return o;
}
function statsOf(rounds) { return aggStats([...rounds].sort(byDateDesc).slice(0, 10)); }
function aggStats(r) {
  if (!r.length) return null;
  const t = { n: 0, holes: 0, fwHit: 0, fwPoss: 0, missL: 0, missR: 0, gir: 0, scrOpp: 0, scr: 0, putts: 0, puttsN: 0, three: 0, short: 0, pen: 0, toPar: [], score18: [], scrBy: { chip: { n: 0, o: 0 }, wedge: { n: 0, o: 0 }, bunker: { n: 0, o: 0 } } };
  for (const x of r) {
    const c = roundCalc(x); if (!c.n) continue; t.n++; t.holes += c.n;
    for (const k of ["fwHit", "fwPoss", "missL", "missR", "gir", "scrOpp", "scr", "putts", "puttsN", "three", "short", "pen"]) t[k] += c[k];
    for (const [k] of SCR_T) { t.scrBy[k].n += c.scrBy[k].n; t.scrBy[k].o += c.scrBy[k].o; }
    t.toPar.push((c.score - c.par) * 18 / c.n); if (c.n === 18) t.score18.push(c.score);
  }
  if (!t.n) return null;
  const per18 = (v, base) => base ? v * 18 / base : null; const avg = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : null;
  return { n: t.n, fw: t.fwPoss ? t.fwHit / t.fwPoss * 100 : null, fwN: per18(t.fwHit, t.holes), fwP: per18(t.fwPoss, t.holes), fwL: t.missL + t.missR ? t.missL / (t.missL + t.missR) * 100 : null, fwR: t.missL + t.missR ? t.missR / (t.missL + t.missR) * 100 : null, gir: per18(t.gir, t.holes), scr: t.scrOpp ? t.scr / t.scrOpp * 100 : null,
    putts: per18(t.putts, t.puttsN), three: per18(t.three, t.puttsN), short: per18(t.short, t.holes), pen: per18(t.pen, t.holes),
    missL: t.missL, missR: t.missR, scrN: t.scr, scrO: t.scrOpp, scrBy: t.scrBy, fwH: t.fwHit, fwO: t.fwPoss, toPar: avg(t.toPar), score18: avg(t.score18) };
}
function gaps(st) {
  const tg = (S.plan && S.plan.targets) || {};
  return Object.entries(METRICS).map(([k, m]) => { const t = tg[k] ?? m.t; const v = st ? st[k] : null;
    if (v == null) return { k, ...m, t, v: null, g: null };
    return { k, ...m, t, v, g: m.dir === "high" ? (t - v) / t : (v - t) / Math.max(t, 1) }; }).sort((a, b) => (b.g ?? -9) - (a.g ?? -9));
}
const gapCls = g => g == null ? "" : g <= 0 ? "ok" : g < 0.15 ? "warn" : "bad";
const gapCol = g => g == null ? "#c9b48c" : g <= 0 ? "#2f6b45" : g < 0.15 ? "#c9a227" : "#c8372d";
/* ---------- Pratique : séances choisies et réalisées (bibliothèque + objectif) ---------- */
const nf1 = v => Number(v).toLocaleString("fr-FR", { maximumFractionDigits: 1 });
function completions() {
  const a = S.data.completions.map(c => ({ ...c }));
  for (const v of S.data.validations) if ((v.status === "Faite" || v.status === "Partielle") && !a.some(c => c.legacyOf === v._id)) {
    const ss = S.plan.sessions.find(x => x.id === v._id); a.push({ _id: "legacy:" + v._id, legacy: true, session: v._id, date: v.validatedAt || (ss && ss.date) || null, status: v.status, actualMin: v.actualMin, rating: v.rating, feedback: [v.measure, v.feedback].filter(Boolean).join(" · ") }); }
  for (const f of S.data.sessions) a.push({ _id: "free:" + f._id, free: true, session: null, date: f.date, status: "Faite", actualMin: f.duration });   // entraînements libres : comptent dans l'objectif
  return a.filter(c => c.date).sort((x, y) => x.date.localeCompare(y.date) || String(x.at || "").localeCompare(String(y.at || "")));
}
const credit = c => c.status === "Partielle" ? 0.5 : 1;
const compsOf = id => completions().filter(c => c.session === id);
const doneToday = id => S.data.completions.find(c => c.session === id && c.date === iso()) || null;
function goal() {
  const g = Object.assign({ start: "2026-10-27", until: "2027-03-31", target: 66 }, S.plan.practiceGoal || {});
  const done = completions().filter(c => c.date >= g.start && c.date <= g.until).reduce((a, c) => a + credit(c), 0);
  const total = daysBetween(g.start, g.until), el = Math.max(0, Math.min(total, daysBetween(g.start, iso()) + 1));
  const expected = g.target * el / total, diff = done - expected, weeksLeft = Math.max(1 / 7, (total - el) / 7);
  return { ...g, done, expected, diff, need: Math.max(0, g.target - done) / weeksLeft, perWeek: g.target / (total / 7), total, el };
}
function paceOf(g) {
  if (g.done >= g.target) return ["ok", "Objectif atteint"];
  if (g.diff >= 1) return ["ok", `En avance de ${nf1(Math.floor(g.diff))} séance${Math.floor(g.diff) > 1 ? "s" : ""}`];
  if (g.diff > -1) return ["ok", "Dans le rythme"];
  const r = Math.ceil(-g.diff); return [r <= 3 ? "warn" : "bad", `En retard de ${r} séance${r > 1 ? "s" : ""}`];
}
function compTags(c) {
  if (c.free) { const f = S.data.sessions.find(x => "free:" + x._id === c._id); return f ? freeTags(f) : []; }
  const x = S.plan.sessions.find(y => y.id === c.session); return x ? sessionTags(x) : [];
}
function goalByType(g) {
  const cs = completions().filter(c => c.date >= g.start && c.date <= g.until);
  return TAGS.map(t => {
    const lib = S.plan.sessions.filter(x => sessionTags(x).includes(t)).length;
    const done = cs.filter(c => compTags(c).includes(t)).reduce((a, c) => a + credit(c), 0);
    const p = lib ? Math.min(100, done / lib * 100) : 0;
    if (!lib && !done) return "";
    return `<div class="gt"><span class="gti">${icon(TAG_IC[t])}</span><span class="gtn">${t}</span><span class="gtb"><i style="width:${p}%"></i></span><span class="gtv">${nf1(done)}${lib ? ` / ${lib}` : ""}</span></div>`;
  }).join("");
}
function goalGauge() {
  const g = goal(), [cls, lab] = paceOf(g), p = Math.min(100, g.done / g.target * 100), pe = Math.min(100, g.expected / g.target * 100);
  return `<details class="goal"${S.goalOpen ? " open" : ""}><summary><div class="row between"><span class="gv"><b>${nf1(g.done)}</b> / ${g.target} séances <small>d'ici le ${D(g.until).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</small></span><span class="gr"><span class="pill ${cls}">${lab}</span><span class="gexp" aria-label="Détail par type">${icon("chart")}</span></span></div>
    <div class="gbar" role="img" aria-label="${nf1(g.done)} séances sur ${g.target}, repère du jour ${nf1(g.expected)}"><i class="${cls}" style="width:${p}%"></i><em style="left:${pe}%"></em></div></summary>
    <div class="gtypes"><p class="xs muted">Séances faites par type / séances du programme qui le travaillent</p>${goalByType(g)}</div></details>`;
}
/* Liste déroulante à choix multiples (filtres) */
function dd(key, label, opts, sel) {
  const on = opts.filter(o => sel.includes(o[0])), txt = !on.length || on.length === opts.length ? "Tous" : on.length > 2 ? `${on.length} choisis` : on.map(o => o[1]).join(", ");
  return `<details class="dd" data-dd="${key}"${S.ddOpen === key ? " open" : ""}><summary><span class="l">${label}</span><span class="v">${esc(txt)}</span><span class="car">▾</span></summary>
    <div class="ddm">${opts.map(([v, lab, c]) => `<button type="button" data-act="dd" data-k="${key}" data-v="${esc(v)}" aria-pressed="${sel.includes(v)}"><span class="cb"></span><span class="t">${esc(lab)}</span>${c != null ? `<span class="c">${c}</span>` : ""}</button>`).join("")}
    <button type="button" class="ddall" data-act="dd-all" data-k="${key}">${on.length && on.length < opts.length ? "Tout afficher" : "Fermer"}</button></div></details>`;
}
const tagMatch = tags => !S.tagSel.length || tags.some(t => S.tagSel.includes(t) || (LEGACY_TAG[t] || []).some(x => S.tagSel.includes(x)));
const typeDD = () => dd("type", "Type", TAGS.map(t => [t, t]), S.tagSel);
function sessionOrder(list) {   // les moins pratiquées d'abord, puis les plus anciennes
  const idx = new Map(S.plan.sessions.map((x, i) => [x.id, i]));
  return list.map(x => { const cs = compsOf(x.id); return { s: x, n: cs.reduce((a, c) => a + credit(c), 0), last: cs.length ? cs[cs.length - 1].date : "" }; })
    .sort((a, b) => (a.last || "").localeCompare(b.last || "") || a.n - b.n || idx.get(a.s.id) - idx.get(b.s.id));
}
function practiceLog() {
  const a = S.data.sessions.map(s => ({ date: s.date, min: s.duration || 0, domain: s.domain, tags: freeTags(s) }));
  for (const c of completions()) { const s = S.plan.sessions.find(x => x.id === c.session); if (s) a.push({ date: c.date, min: c.actualMin ?? s.duration ?? 0, domain: s.domain, tags: sessionTags(s) }); }
  return a;
}
const currentIndex = () => { const h = (S.profile && S.profile.indexHistory) || []; return h.length ? h[h.length - 1] : null; };
const currentPhase = () => { const t = iso(); return (S.plan.phases || []).find(p => p.from <= t && t <= p.to) || null; };
const fmtVal = (m, v) => v == null ? "—" : m.unit === "%" ? pct(v) : n1(v);

/* ---------- Accueil ---------- */
function ring(pIdx, pPlan, label) {
  const C1 = 2 * Math.PI * 36, C2 = 2 * Math.PI * 25;
  return `<svg width="88" height="88" viewBox="0 0 88 88" style="flex:none" role="img" aria-label="Progression de l'index et du plan">
  <circle cx="44" cy="44" r="36" stroke="#f1e8d6" stroke-width="9" fill="none"/><circle cx="44" cy="44" r="36" stroke="#c8372d" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="${C1}" stroke-dashoffset="${C1 * (1 - Math.max(0.02, Math.min(1, pIdx)))}" transform="rotate(-90 44 44)"/>
  <circle cx="44" cy="44" r="25" stroke="#f1e8d6" stroke-width="7" fill="none"/><circle cx="44" cy="44" r="25" stroke="#0f2340" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="${C2}" stroke-dashoffset="${C2 * (1 - Math.max(0.02, Math.min(1, pPlan)))}" transform="rotate(-90 44 44)"/>
  <text x="44" y="49" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-weight="700" font-size="16" fill="#0f2340">${label}</text></svg>`;
}
function vTableau() {
  const plan = S.plan, target = plan.targetIndex ?? -2, ci = currentIndex();
  const h = ((S.profile && S.profile.indexHistory) || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  const startIdx = h.length ? h[0].value : null;
  const pIdx = ci && startIdx != null && startIdx !== target ? (startIdx - ci.value) / (startIdx - target) : 0;
  const left = daysBetween(iso(), plan.entryDeadline);
  const G0 = goal(), pPlan = Math.min(1, G0.done / G0.target), [paceCls, paceLab] = paceOf(G0);
  const todayDone = plan.sessions.filter(x => doneToday(x.id));
  const today = todayDone[0] || (sessionOrder(plan.sessions)[0] || {}).s;
  const ph = currentPhase(); const pend = S.data.videos.filter(v => v.analysis && v.analysis.status === "requested").length;
  const body = `<section class="view">
  <div class="ringcard">${ring(pIdx, pPlan, ci ? n1(ci.value) : "—")}
    <div><div class="sm">Index actuel → cible</div><div class="big">${ci ? n1(ci.value) : "—"} → <span class="red">${n1(target)}</span></div>
    <div class="sm">${ci ? `${n1(ci.value - target)} coups à gagner · ` : ""}<b style="color:var(--red)">${n0(left)} jours</b> avant la clôture des inscriptions · ${nf1(G0.done)}/${G0.target} séances</div>
    ${canEdit() ? `<button class="btn ghost sm" style="margin-top:6px" data-act="form" data-kind="index">Mettre à jour l'index</button>` : ""}</div></div>
  ${pend ? `<p class="note"><a href="#/videos">${pend} vidéo${pend > 1 ? "s" : ""} en attente d'analyse</a></p>` : ""}
  ${homeGolf(perRange(golfPer()), today)}
  </section>`;
  return { kicker: fmtDl(iso()), title: "Bonjour Alexandre", body };
}

function pathCard(plan) { return `<div class="card"><h2>Le parcours jusqu'au Mid-Am</h2><div class="path">${(plan.phases || []).map(x => { const c = x.to < iso() ? "past" : (x.from <= iso() && iso() <= x.to ? "now" : "");
    return `<div class="ms ${c}"><b>${esc(x.name)}</b>${x.indexTarget != null ? ` · index ${n1(x.indexTarget)}` : ""}${x === plan.phases[plan.phases.length - 2] ? '<span class="flag"></span>' : ""}<div class="s">${c === "now" ? "maintenant · " : ""}${fmtD(x.from)} → ${fmtD(x.to)}</div></div>`; }).join("")}</div></div>`; }
/* ---------- Accueil golf (v2.1) : forme, secteurs de jeu, activité, rythme — tout sur la période choisie ---------- */
const SECT = [   // [groupe, [clé, libellé, unité, sens, cible par défaut]]
  ["Jeu long", [["fw", "Fairways", "%", "high", 60], ["gir", "GIR /18", "", "high", 12]]],
  ["Putting", [["putts", "Putts /18", "", "low", 29.5], ["short", "Putts < 2 m ratés", "", "low", 0.5]]],
  ["Autour du green", [["scr", "Scrambling", "%", "high", 60], ["scrChip", "Chipping", "%", "high", 65], ["scrWedge", "Wedging", "%", "high", 55], ["scrBunker", "Bunker", "%", "high", 50]]],
  ["Discipline", [["pen", "Pénalités /18", "", "low", 0.3]]]
];
function homeStats(R) {
  const rs = S.data.rounds.filter(r => r.date && r.date >= R.from && r.date <= R.to), st = aggStats(rs); if (!st) return null;
  const by = k => st.scrBy[k].o ? st.scrBy[k].n / st.scrBy[k].o * 100 : null;
  return { ...st, scrChip: by("chip"), scrWedge: by("wedge"), scrBunker: by("bunker") };
}
function sectRow(st, [k, lab, unit, dir, t0]) {   // K1 : tableau aligné indicateur / toi / cible / écart
  const t = ((S.plan && S.plan.targets) || {})[k] ?? t0, v = st ? st[k] : null, isP = unit === "%";
  const fmt = x => x == null ? "—" : isP ? Math.round(x) + " %" : n1(x);
  let cnt = "";
  if (st && k === "fw" && st.fwO) cnt = `${st.fwH} / ${st.fwO}`;
  else if (st && k === "scr" && st.scrO) cnt = `${st.scrN} / ${st.scrO}`;
  else if (st && k.startsWith("scr") && k !== "scr") { const b = st.scrBy[{ scrChip: "chip", scrWedge: "wedge", scrBunker: "bunker" }[k]]; if (b.o) cnt = `${b.n} / ${b.o}`; }
  let gp = "";
  if (v != null) { const better = dir === "high" ? v - t : t - v, ok = better >= -0.001, ad = Math.abs(better), q = isP ? Math.round(ad) + " pts" : n1(ad);
    gp = ok ? `<span class="hgap ok">✓ +${q}</span>` : `<span class="hgap ko">${dir === "high" ? "↑" : "↓"} ${q}</span>`; }
  return `<tr data-href="#/parties/perf"><td class="kl"><a href="#/parties/perf">${lab}</a>${cnt ? ` <span class="kc">${cnt}</span>` : ""}</td><td class="kv">${fmt(v)}</td><td class="kt">${fmt(t)}</td><td class="ke">${gp}</td></tr>`;
}
function homeActivity(R) {
  const cs = cardsIn(R.from, R.to), hist = playHistory().filter(x => x.date >= R.from && x.date <= R.to);
  const items = [...cs.map(c => ({ date: c.date, holes: c.n })), ...hist.map(x => ({ date: x.date, holes: Number(x.holes) || 0 }))];
  const holes = items.reduce((a, x) => a + x.holes, 0), n18 = items.filter(x => x.holes === 18).length;
  const key = d => R.unit === "week" ? mondayOf(d) : d.slice(0, 7), buckets = [];
  for (let d = R.unit === "week" ? mondayOf(R.from) : R.from.slice(0, 7) + "-01"; d <= R.to; ) { buckets.push(key(d)); const x = D(d); if (R.unit === "week") x.setDate(x.getDate() + 7); else x.setMonth(x.getMonth() + 1); d = iso(x); }
  const shown = buckets.slice(-12), val = Object.fromEntries(shown.map(b => [b, { h: 0, f: 0 }]));
  items.forEach(x => { const o = val[key(x.date)]; if (o) { o.h += x.holes; if (x.holes === 18) o.f++; } });
  const W = 340, H = 92, L = 4, cw = (W - 2 * L) / Math.max(1, shown.length), bw = Math.min(28, cw * .6), mx = Math.max(18, ...shown.map(b => val[b].h));
  const lab = b => R.unit === "week" ? D(b).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }).replace(".", "") : D(b + "-15").toLocaleDateString("fr-FR", { month: "short" }).replace(".", "").slice(0, 4);
  const every = shown.length > 8 ? 2 : 1;
  const g = shown.map((b, i) => { const o = val[b], x = L + i * cw + (cw - bw) / 2, h = o.h / mx * 54, hf = Math.min(h, o.f * 18 / mx * 54);   // trous joués (sable) dont parties de 18 trous (marine, n×)
    return `${o.h ? `<rect x="${x}" y="${70 - h}" width="${bw}" height="${h}" rx="3" fill="#c9b48c"/>${o.f ? `<rect x="${x}" y="${70 - hf}" width="${bw}" height="${hf}" rx="3" fill="#0f2340"/>${hf > 12 && bw >= 14 ? `<text x="${x + bw / 2}" y="67" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fff">${o.f}×</text>` : ""}` : ""}<text x="${x + bw / 2}" y="${66 - h}" text-anchor="middle" font-size="9.5" fill="#0f2340">${o.h}</text>` : ""}${(shown.length - 1 - i) % every ? "" : `<text x="${x + bw / 2}" y="86" text-anchor="middle" font-size="9" fill="#7d7462">${lab(b)}</text>`}`; }).join("");
  const n9 = items.filter(x => x.holes === 9).length;
  return `<div class="card hcard"><div class="hk"><div><span class="hnum">${holes}</span><span class="xs muted">trous joués</span></div><div><span class="hnum">${n18}</span><span class="xs muted">parties de 18 t.</span></div><div><span class="hnum">${n9}</span><span class="xs muted">parties de 9 t.</span></div></div>
    ${holes ? `<svg viewBox="0 0 ${W} ${H}" style="display:block;width:100%;height:auto;margin-top:6px" role="img" aria-label="Trous joués par ${R.unit === "week" ? "semaine" : "mois"}, dont parties de 18 trous">${g}</svg>
    <div class="row xs muted" style="gap:14px;margin-top:2px"><span><i style="display:inline-block;width:10px;height:10px;background:#c9b48c;border-radius:2px;vertical-align:-1px"></i> trous joués</span><span><i style="display:inline-block;width:10px;height:10px;background:#0f2340;border-radius:2px;vertical-align:-1px"></i> dont parties de 18 trous (n×)</span></div>` : `<p class="xs muted" style="margin:4px 0 0">Aucun trou joué sur cette période.</p>`}</div>`;
}
function homeRhythm(R, today) {
  const g = goal(), [cls, lab] = paceOf(g), cs = completions().filter(c => c.date >= R.from && c.date <= R.to), n = cs.reduce((a, c) => a + credit(c), 0);
  const min = practiceLog().filter(p => p.date >= R.from && p.date <= R.to).reduce((a, p) => a + (p.min || 0), 0);
  const weeks = (daysBetween(R.from, R.to) + 1) / 7, exp = Math.round(g.perWeek * weeks);
  const mons = []; for (let w = mondayOf(R.from); w <= R.to; w = iso(new Date(D(w).getTime() + 7 * 864e5))) mons.push(w);
  const shown = mons.slice(-12), val = shown.map(w => cs.filter(c => mondayOf(c.date) === w).reduce((a, c) => a + credit(c), 0));
  const W = 340, H = 92, L = 4, cw = (W - 2 * L) / Math.max(1, shown.length), bw = Math.min(28, cw * .6), mx = Math.max(Math.ceil(g.perWeek) + 1, ...val), Y = v => 70 - v / mx * 56, every = shown.length > 8 ? 2 : 1;
  let o = `<line x1="0" x2="${W}" y1="${Y(g.perWeek)}" y2="${Y(g.perWeek)}" stroke="#2f6b45" stroke-dasharray="4 3"/><text x="${W}" y="${Y(g.perWeek) - 4}" text-anchor="end" font-size="9" fill="#2f6b45">${nf1(g.perWeek)} / sem.</text>`;
  shown.forEach((w, i) => { const x = L + i * cw + (cw - bw) / 2; if (val[i]) o += `<rect x="${x}" y="${Y(val[i])}" width="${bw}" height="${70 - Y(val[i])}" rx="3" fill="#0f2340"/>`;
    if (!((shown.length - 1 - i) % every)) o += `<text x="${x + bw / 2}" y="86" text-anchor="middle" font-size="9" fill="${w === mondayOf(iso()) ? "#0f2340" : "#7d7462"}">${D(w).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }).replace(".", "")}</text>`; });
  return `<div class="card hcard"><div class="hk"><div><span class="hnum">${nf1(n)}</span><span class="xs muted">séance${n >= 2 ? "s" : ""} d'entraînement</span></div><div><span class="hnum">${n1(min / 60)}</span><span class="xs muted">heures</span></div><div><span class="hnum">${exp}</span><span class="xs muted">visées sur la période</span></div></div>
    <div style="margin-top:8px"><span class="hgap ${cls === "ok" ? "ok" : "ko"}">${esc(lab)}</span> <span class="xs muted">sur l'objectif global</span></div>
    <svg viewBox="0 0 ${W} ${H}" style="display:block;width:100%;height:auto;margin-top:6px" role="img" aria-label="Séances par semaine et rythme visé">${o}</svg>
    ${today ? `<div class="row between hnext"><a class="xs muted" href="#/seance/${today.id}">${doneToday(today.id) ? "Faite aujourd'hui" : "Prochaine"} : ${esc(today.title)} · ${n0(today.duration)} min</a><a class="btn sm" href="#/seance/${today.id}">${icon("play", "width:13px;height:13px")} ${doneToday(today.id) ? "Voir" : "Démarrer"}</a></div>` : ""}</div>`;
}
function homeGolf(R, today) {
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const cs = cardsIn(R.from, R.to), prev = R.per === "all" ? [] : cardsIn(R.prevFrom, R.prevTo), f18 = cs.filter(c => c.full);
  const av = avg(cs.map(c => c.tp)), pav = prev.length ? avg(prev.map(c => c.tp)) : null, d = av != null && pav != null ? av - pav : null;
  const form = av == null ? `<div class="hform"><div class="lbl2">Forme du moment</div><p class="small muted" style="margin:8px 0 0">Aucune carte sur ${esc(R.label)}.${S.data.rounds.length ? " Choisis une période plus longue." : ""}</p>${canEdit() ? `<a class="btn sm" style="margin-top:10px" href="#/partie/new">Saisir une carte</a>` : ""}</div>`
    : `<div class="hform"><div class="lbl2">Forme du moment</div><div class="hbig">${sg1(av)}</div><div class="small muted">score moyen ${av > 0.04 ? "au-dessus du" : av < -0.04 ? "sous le" : "au"} par · ramené à 18 trous</div>
      <div class="xs muted">${cs.length} carte${cs.length > 1 ? "s" : ""}${f18.length ? ` · brut moyen ${n1(avg(f18.map(c => c.score)))}` : ""}</div>
      ${d != null && Math.abs(d) >= 0.05 ? `<span class="hgap ${d < 0 ? "ok" : "ko"}" style="margin-top:8px">${d < 0 ? "↓" : "↑"} ${n1(Math.abs(d))} ${d < 0 ? "de mieux" : "de plus"} que ${esc(R.prevLabel)}</span>` : d != null ? `<span class="xs muted">comme ${esc(R.prevLabel)}</span>` : ""}</div>`;
  const st = homeStats(R);
  const sect = `<div class="card hlist"><table class="ktab"><thead><tr><th>Indicateur</th><th>Toi</th><th>Cible</th><th>Écart</th></tr></thead><tbody>${SECT.map(([gname, rows]) => `<tr class="kg"><td colspan="4">${gname}</td></tr>${rows.map(r => sectRow(st, r)).join("")}`).join("")}</tbody></table></div>`;
  return `${perSeg(R.per)}<div class="hgrid"><div class="ha-f">${form}</div>
  <div class="ha-s"><div class="hsec"><span>Secteurs de jeu · écart à la cible</span><a href="#/parties/perf">Détail</a></div>${st ? "" : `<p class="xs muted" style="margin:0 2px 6px">Pas de carte sur la période : les valeurs apparaîtront avec ta prochaine partie.</p>`}${sect}</div>
  <div class="ha-a"><div class="hsec"><span>Activité</span><a href="#/parties/stats">Stats</a></div>${homeActivity(R)}</div>
  <div class="ha-r"><div class="hsec"><span>Rythme d'entraînement</span><a href="#/plan">Séances</a></div>${homeRhythm(R, today)}</div></div>
  ${cs.length ? `<div class="hsec"><span>Scores · ${esc(R.label)}</span><a href="#/parties/stats">Stats</a></div>${scoresCard(R, true)}` : ""}
  ${lastCards()}`;
}
function lastCards() {   // les 5 dernières cartes, quelle que soit la période
  const l = S.data.rounds.filter(r => r.date).sort(byDateDesc).map(r => ({ r, c: roundCalc(r) })).filter(x => x.c.n).slice(0, 5);
  if (!l.length) return "";
  return `<div class="hsec"><span>5 dernières cartes</span><a href="#/parties">Toutes</a></div><div class="card hlist">${l.map(({ r, c }) => { const d = c.score - c.par, tp = d * 18 / c.n;
    return `<a class="hrow" href="#/partie/${esc(r._id)}"><span class="hrl"><span class="xs muted" style="display:inline-block;width:60px">${fmtD(r.date).replace(/ \d{4}$/, "")}</span>${esc((r.course || "Partie").replace(/^Golf de /, ""))}${c.n === 18 ? "" : ` <span class="xs muted">· ${c.n} t.</span>`}</span>
    <span class="hrv"><b>${c.score}</b><span style="color:${d <= 0 ? "var(--ok)" : "var(--ink)"};font-weight:600;min-width:28px;text-align:right">${sgn(d)}</span><span class="chev" aria-hidden="true">›</span></span></a>`; }).join("")}</div>`;
}
/* Parties › Stats : ce qui a quitté l'accueil (scores, activité détaillée, trajectoire, parcours, rythme) */
function vStats() {
  const R = perRange(golfPer()), plan = S.plan;
  const body = `<section class="view">${partiesNav("stats")}<div class="gper-w">${perSeg(R.per)}</div>${scoresCard(R)}${activityChart(R)}
  <div class="card"><h2>Trajectoire d'index</h2><div class="chart">${indexChart(plan.targetIndex ?? -2, plan.targetDate)}</div></div>
  ${pathCard(plan)}${sessionsChart()}</section>`;
  return { kicker: "Parties", title: "Stats", body };
}
/* Historique de jeu sans carte (profile/main.playHistory : [{date, holes, course, notes}]) — alimente les trous joués.
   Une entrée est ignorée si une carte existe le même jour avec le même nombre de trous (pas de double comptage). */
function playHistory() {
  const h = (S.profile && S.profile.playHistory) || [], used = new Set();
  return h.filter(x => { const i = S.data.rounds.findIndex((r, k) => !used.has(k) && r.date === x.date && roundCalc(r).n === Number(x.holes)); if (i >= 0) { used.add(i); return false; } return true; });
}
/* Activité : trous joués, parties de 18 trous, score moyen (12 derniers mois ou tout l'historique) */
function sessionsChart() {
  const g = goal(), mon = d => mondayOf(d), cur = mon(iso()), cs = completions().filter(c => c.date >= g.start && c.date <= iso());
  const weeks = []; for (let w = mon(g.start); w <= cur; w = iso(new Date(D(w).getTime() + 7 * 864e5))) weeks.push(w);
  const shown = weeks.slice(-12); if (!shown.length) return "";
  const perWeek = g.perWeek, [cls, lab] = paceOf(g);
  let cum = 0; const rows = weeks.map(w => { const n = cs.filter(c => mon(c.date) === w).reduce((a, c) => a + credit(c), 0); cum += n;
    const end = w === cur ? iso() : iso(new Date(D(w).getTime() + 6 * 864e5)); const exp = g.target * Math.max(0, Math.min(g.total, daysBetween(g.start, end) + 1)) / g.total;
    return { w, n, gap: exp - cum }; }).slice(-12);
  const nf = v => v.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
  const W = 360, L = 24, R = 40, H = 200, T = 16, B = 168, cw = (W - L - R) / rows.length, bw = Math.min(18, cw * 0.5);
  const maxP = Math.max(4, Math.ceil(perWeek) + 1, ...rows.map(r => r.n), ...rows.map(r => Math.ceil(Math.max(0, r.gap)))), gs = rows.map(r => r.gap), maxG = Math.max(2, ...gs.map(Math.abs));
  const Y = v => B - v / maxP * (B - T), YG = v => (T + B) / 2 - v / maxG * (B - T) / 2, cx = i => L + i * cw + cw / 2;
  let o = "";
  for (let v = 0; v <= maxP; v += maxP > 8 ? 2 : 1) o += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#eadfc8"/><text x="${L - 4}" y="${Y(v) + 3}" text-anchor="end" font-size="9" fill="#7d7462">${v}</text>`;
  o += `<line x1="${L}" x2="${W - R}" y1="${Y(perWeek)}" y2="${Y(perWeek)}" stroke="#2f6b45" stroke-dasharray="4 3"/><text x="${W - R + 3}" y="${Y(perWeek) + 3}" font-size="9" fill="#2f6b45">${nf(perWeek)}/sem.</text>`;
  rows.forEach((r, i) => { const x = cx(i);
    if (r.w === cur) o += `<rect x="${L + i * cw}" y="${T - 6}" width="${cw}" height="${B - T + 6}" fill="#f3ead8" opacity=".7"/>`;
    if (r.n) o += `<rect x="${x - bw / 2}" y="${Y(r.n)}" width="${bw}" height="${B - Y(r.n)}" rx="2" fill="#0f2340"/><text x="${x}" y="${Y(r.n) - 4}" text-anchor="middle" font-size="9" font-weight="700" fill="#0f2340">${nf(r.n)}</text>`;
    o += `<text x="${x}" y="${H - 14}" text-anchor="middle" font-size="9" fill="${r.w === cur ? "#0f2340" : "#7d7462"}" font-weight="${r.w === cur ? 700 : 400}">${D(r.w).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }).replace(".", "")}</text>`; });
  const pts = rows.map((r, i) => [cx(i), Math.max(0, r.gap)]);
  o += `<polyline points="${pts.map(p => p[0] + "," + Y(p[1])).join(" ")}" fill="none" stroke="#c8372d" stroke-width="2"/>`;
  pts.forEach(p => o += `<circle cx="${p[0]}" cy="${Y(p[1])}" r="2.6" fill="#c8372d"/>`);
  const lp = pts[pts.length - 1]; if (lp[1] >= 0.5) o += `<text x="${lp[0]}" y="${Y(lp[1]) - 6}" text-anchor="middle" font-size="9" font-weight="700" fill="#c8372d">−${Math.ceil(lp[1] - 0.001)}</text>`;
  o += `<text x="${L}" y="${H - 2}" font-size="8.5" fill="#7d7462">semaine du</text>`;
  return `<div class="card"><h2>Séances · rythme vers l'objectif</h2>
  <div class="kpis" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:10px">
    <div class="kpi"><div class="l">Cette semaine</div><div class="v">${nf(rows[rows.length - 1].n)}</div><div class="s">objectif ${nf(perWeek)}</div></div>
    <div class="kpi"><div class="l">Total</div><div class="v">${nf(g.done)} / ${g.target}</div><div class="s">d'ici le ${fmtD(g.until)}</div></div>
    <div class="kpi"><div class="l">Rythme</div><div class="v" style="font-family:var(--f-sans);font-size:14px;font-weight:600;line-height:1.3;color:${cls === "ok" ? "#2f6b45" : "#c8372d"}">${lab}</div><div class="s">${nf(g.need)} / sem. à tenir</div></div></div>
  <svg viewBox="0 0 ${W} ${H}" style="display:block;width:100%;height:auto" role="img" aria-label="Séances réalisées par semaine et retard cumulé">${o}</svg>
  <div class="row xs muted" style="gap:12px;margin-top:4px;flex-wrap:wrap"><span><i style="display:inline-block;width:10px;height:10px;background:#0f2340;border-radius:2px;vertical-align:-1px"></i> réalisées</span><span><i style="display:inline-block;width:12px;height:0;border-top:2px dashed #2f6b45;vertical-align:3px"></i> rythme visé</span><span><i style="display:inline-block;width:12px;height:2px;background:#c8372d;vertical-align:3px"></i> retard cumulé (séances)</span></div></div>`;
}
/* Périodes d'analyse de l'accueil golf (scores + activité) : 4 sem., 3 mois, 6 mois, 1 an, 2 ans, tout. */
const GPER = [["4w", "4 sem."], ["3", "3 mois"], ["6", "6 mois"], ["12", "1 an"], ["24", "2 ans"], ["all", "Tout"]];
const GPER_LAB = { "4w": "4 dernières semaines", "3": "3 derniers mois", "6": "6 derniers mois", "12": "12 derniers mois", "24": "2 dernières années", "all": "depuis le début" };
const GPER_PREV = { "4w": "les 4 sem. d'avant", "3": "les 3 mois d'avant", "6": "les 6 mois d'avant", "12": "l'année d'avant", "24": "les 2 ans d'avant" };
function golfPer() { const p = lsGet("golf-per", "4w"); return GPER.some(x => x[0] === p) ? p : "4w"; }
function perRange(per) {
  const t = iso(), hist = playHistory();
  const first = [...S.data.rounds.map(r => r.date), ...hist.map(x => x.date)].filter(Boolean).sort()[0] || t;
  let from, unit;
  if (per === "4w") { from = iso(new Date(D(t).getTime() - 27 * 864e5)); unit = "week"; }
  else if (per === "all") { from = first < t ? first : t; unit = daysBetween(from, t) <= 100 ? "week" : "month"; }
  else { const m = Number(per) || 12, d = D(t); d.setMonth(d.getMonth() - m); d.setDate(d.getDate() + 1); from = iso(d); unit = m <= 3 ? "week" : "month"; }
  const len = daysBetween(from, t) + 1, prevTo = iso(new Date(D(from).getTime() - 864e5)), prevFrom = iso(new Date(D(from).getTime() - len * 864e5));
  return { per, from, to: t, unit, prevFrom, prevTo, label: GPER_LAB[per], prevLabel: GPER_PREV[per] || "" };
}
function perSeg(per) { return `<div class="seg gper" role="group" aria-label="Période analysée">${GPER.map(([v, l]) => `<button type="button" data-act="act-per" data-v="${v}" aria-pressed="${per === v}">${l}</button>`).join("")}</div>`; }
const sg1 = v => v == null || !isFinite(v) ? "—" : (v > 0.04 ? "+" : v < -0.04 ? "−" : "") + n1(Math.abs(v));
const tpCol = v => v <= 0 ? "#2f6b45" : v < 3 ? "#c9a227" : "#c8372d";
const tpTxt = v => v <= 0 ? "#2f6b45" : v < 3 ? "#8a6d10" : "#c8372d";
function cardsIn(from, to) {
  return S.data.rounds.filter(r => r.date && r.date >= from && r.date <= to).map(r => { const c = roundCalc(r); if (!c.n) return null;
    return { r, id: r._id, date: r.date, n: c.n, score: c.score, par: c.par, tp: (c.score - c.par) * 18 / c.n, full: c.n === 18, course: r.course || "Partie" }; }).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date));
}
/* Carte « Scores » : moyenne de la période ramenée à 18 trous, graphique un point par carte. */
function scoresCard(R, home) {
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const cs = cardsIn(R.from, R.to), prev = R.per === "all" ? [] : cardsIn(R.prevFrom, R.prevTo);
  const head = `<div class="sc-h"><h2>Scores · ${esc(R.label)}</h2><span class="xs muted">${fmtD(R.from)} – ${fmtD(R.to)}</span></div>`;
  if (!cs.length && home) return "";
  if (!cs.length) return `<div class="card gsc">${head}<p class="small muted" style="margin:6px 0 0">Aucune carte de score sur cette période${prev.length ? ` (moyenne ${sg1(avg(prev.map(c => c.tp)))} sur ${esc(R.prevLabel)})` : ""}. Choisis une période plus longue ou saisis ta prochaine carte.</p></div>`;
  const av = avg(cs.map(c => c.tp)), pav = prev.length ? avg(prev.map(c => c.tp)) : null, f18 = cs.filter(c => c.full);
  const best = f18.length ? f18.reduce((a, c) => c.score - c.par < a.score - a.par ? c : a) : null;
  const d = pav == null ? null : av - pav, dd = d == null ? "" : Math.abs(d) < 0.05 ? `<span class="sc-d">Comme ${esc(R.prevLabel)} (${sg1(pav)})</span>`
    : `<span class="sc-d ${d < 0 ? "ok" : "ko"}">${d < 0 ? "↗" : "↘"} ${n1(Math.abs(d))} coup${Math.abs(d) >= 2 ? "s" : ""} ${d < 0 ? "de mieux" : "de plus"} que ${esc(R.prevLabel)} (${sg1(pav)})</span>`;
  // graphique
  const W = 360, H = 180, L = 30, Rr = 46, T = 16, B = 160, x0 = D(R.per === "all" ? cs[0].date : R.from).getTime(), x1 = D(R.to).getTime();
  const tps = cs.map(c => c.tp).concat(pav != null ? [pav] : []), lo = Math.min(-1, Math.floor(Math.min(...tps)) - 1), hi = Math.max(4, Math.ceil(Math.max(...tps)) + 1);
  const X = s => L + (x1 > x0 ? (D(s).getTime() - x0) / (x1 - x0) : 0.5) * (W - L - Rr), Y = v => T + (v - lo) / (hi - lo) * (B - T);
  const dense = cs.length > 14, rad = dense ? 3.5 : 5.5;
  let g = `<rect x="${L}" y="${Y(Math.max(lo, 0))}" width="${W - L - Rr}" height="${B - Y(Math.max(lo, 0))}" fill="#fbe4e1" opacity=".5"/>`;
  if (lo < 0) g += `<rect x="${L}" y="${T}" width="${W - L - Rr}" height="${Y(0) - T}" fill="#e4efe6" opacity=".6"/>`;
  const step = hi - lo > 8 ? 4 : 2;
  for (let v = Math.ceil(lo); v <= hi; v++) if (v !== 0) { const lab = v % step === 0; g += `<line x1="${L}" x2="${W - Rr}" y1="${Y(v)}" y2="${Y(v)}" stroke="${lab ? "#d9d1c1" : "#e4dccd"}" stroke-width="${lab ? 1 : 0.8}"${lab ? "" : ' stroke-dasharray="3 3"'}/>${lab ? `<text x="${L - 4}" y="${Y(v) + 3}" text-anchor="end" font-size="9" fill="#7d7462">${sgn(v)}</text>` : ""}`; }   // une ligne à chaque échelon, libellé tous les ${step}
  g += `<line x1="${L}" x2="${W - Rr}" y1="${Y(0)}" y2="${Y(0)}" stroke="#0f2340" stroke-width="1.2"/><text x="${L - 4}" y="${Y(0) + 3}" text-anchor="end" font-size="9" fill="#0f2340" font-weight="700">par</text>`;
  // repères de temps
  const ticks = []; const span = (x1 - x0) / 864e5;
  if (span <= 40) { for (let t = D(mondayOf(R.from)).getTime(); t <= x1; t += 7 * 864e5) if (t >= x0) ticks.push([iso(new Date(t)), D(iso(new Date(t))).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }).replace(".", "")]); }
  else { const s = D(iso(new Date(x0))); s.setDate(1); s.setMonth(s.getMonth() + 1); const every = span > 800 ? 6 : span > 400 ? 3 : 1;
    for (let k = 0; s.getTime() <= x1; k++, s.setMonth(s.getMonth() + 1)) if ((s.getMonth()) % every === 0 || every === 1) ticks.push([iso(s), s.toLocaleDateString("fr-FR", every > 1 ? { month: "short", year: "2-digit" } : { month: "short" }).replace(".", "")]); }
  ticks.forEach(([s, l]) => g += `<line x1="${X(s)}" x2="${X(s)}" y1="${B}" y2="${B + 4}" stroke="#c9b48c"/><text x="${X(s)}" y="${H - 6}" text-anchor="middle" font-size="9" fill="#7d7462">${l}</text>`);
  const yA = Y(av), yP = pav != null ? (Math.abs(Y(pav) - yA) < 20 ? (Y(pav) >= yA ? yA + 20 : yA - 20) : Y(pav)) : 0;
  if (pav != null) g += `<line x1="${L}" x2="${W - Rr}" y1="${Y(pav)}" y2="${Y(pav)}" stroke="#9a917f" stroke-dasharray="2 3" stroke-width="1.3"/><text x="${W - Rr + 5}" y="${yP - 1}" font-size="8" fill="#6b6352">avant</text><text x="${W - Rr + 5}" y="${yP + 8}" font-size="9" fill="#6b6352">${sg1(pav)}</text>`;
  if (cs.length >= 8) { const mv = cs.map((c, i) => { const w = cs.slice(Math.max(0, i - 4), i + 1); return [X(c.date), Y(avg(w.map(z => z.tp)))]; });
    g += `<polyline points="${mv.map(p => p.join(",")).join(" ")}" fill="none" stroke="#c9b48c" stroke-width="1.6"/>`; }
  g += `<line x1="${L}" x2="${W - Rr}" y1="${Y(av)}" y2="${Y(av)}" stroke="#0f2340" stroke-dasharray="5 3" stroke-width="1.4"/>`;
  cs.forEach(c => { const x = X(c.date), y = Y(c.tp), col = tpCol(c.tp);
    const tip = `${fmtD(c.date)} · ${c.course}\n${c.score} (${sgn(c.score - c.par)}) sur ${c.n} trous${c.full ? "" : ` · ${sgn(c.tp)} ramené à 18`}`;
    g += `<a href="#/partie/${esc(c.id)}" aria-label="${esc(tip.replace("\n", " · "))}"><circle cx="${x}" cy="${y}" r="${rad + 6}" fill="transparent" data-tip="${esc(tip)}"/><circle cx="${x}" cy="${y}" r="${rad}" fill="${c.full ? col : "#fff"}" stroke="${c.full ? "#fff" : col}" stroke-width="${c.full ? 1.5 : 2.2}" pointer-events="none"/></a>`;
  });   // pas de score affiché sur les bulles (le détail est au toucher)
  g += `<rect x="${W - Rr + 2}" y="${yA - 13}" width="${Rr - 3}" height="26" rx="7" fill="#0f2340"/><text x="${W - Rr / 2 + 0.5}" y="${yA - 2.5}" text-anchor="middle" font-size="8" fill="#c9b48c">moy.</text><text x="${W - Rr / 2 + 0.5}" y="${yA + 8.5}" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">${sg1(av)}</text>`;
  const list = cs.slice().reverse(), shown = list.slice(0, 8);
  if (home) { return `<div class="card gsc"><div class="sc-h"><span class="xs muted">${fmtD(R.from)} – ${fmtD(R.to)}</span><span class="xs muted">moy. ${sg1(av)}</span></div>
    <svg viewBox="0 0 ${W} ${H}" style="display:block;width:100%;height:auto;margin-top:4px" role="img" aria-label="Score par carte par rapport au par, ${esc(R.label)} : moyenne ${sg1(av)}">${g}</svg>
    <div class="sc-lg xs muted"><span>● 18 trous</span><span>○ 9 trous ramené à 18</span><span>touche un point pour ouvrir la carte</span></div></div>`; }
  return `<div class="card gsc">${head}
  <div class="sc-top"><div><div class="xs muted">Score moyen, ramené à 18 trous</div><div class="sc-big">${sg1(av)}</div><div class="xs muted">par rapport au par</div></div>${dd}</div>
  <div class="kpis sc-k">
    <div class="kpi"><div class="l">Brut moyen</div><div class="v">${f18.length ? n1(avg(f18.map(c => c.score))) : "—"}</div><div class="s">${f18.length ? `sur ${f18.length} × 18 t.` : "aucun 18 t."}</div></div>
    <div class="kpi"><div class="l">Meilleure</div><div class="v" style="color:${best ? tpTxt(best.score - best.par) : "inherit"}">${best ? sgn(best.score - best.par) : "—"}</div><div class="s">${best ? `${best.score} · ${fmtD(best.date).replace(/ \d{4}$/, "")}` : "sur 18 t."}</div></div>
    <div class="kpi"><div class="l">Cartes</div><div class="v">${cs.length}</div><div class="s">${cs.length - f18.length ? `dont ${cs.length - f18.length} de 9 t.` : "sur la période"}</div></div>
  </div>
  <svg viewBox="0 0 ${W} ${H}" style="display:block;width:100%;height:auto;margin-top:8px" role="img" aria-label="Score par carte par rapport au par, ${esc(R.label)} : moyenne ${sg1(av)}">${g}</svg>
  <div class="sc-lg xs muted"><span>● 18 trous</span><span>○ 9 trous ramené à 18</span><span>- - moyenne</span>${pav != null ? "<span>·· période d'avant</span>" : ""}${cs.length >= 8 ? "<span style=\"color:#a0874f\">— moyenne glissante (5 cartes)</span>" : ""}<span>touche un point pour ouvrir la carte</span></div>
  <div class="sc-l">${shown.map(c => `<a href="#/partie/${esc(c.id)}"><span class="xs muted">${fmtD(c.date).replace(/ \d{4}$/, "")}</span><span class="sc-c">${esc(c.course)}${c.full ? "" : ` · ${c.n} t.`}</span><span class="n">${c.score} <b style="color:${tpTxt(c.tp)}">${sgn(c.score - c.par)}</b></span></a>`).join("")}</div>
  ${list.length > shown.length ? `<a class="xs" href="#/parties" style="display:block;margin-top:6px">Toutes les parties (${list.length} sur la période)</a>` : ""}
  </div>`;
}
/* Activité : trous joués et parties de 18 trous, par semaine (4 sem., 3 mois) ou par mois. */
function activityChart(R) {
  const hist = playHistory(), buckets = [];
  if (R.unit === "week") { for (let t = D(mondayOf(R.from)).getTime(); t <= D(R.to).getTime(); t += 7 * 864e5) { const k = iso(new Date(t)); buckets.push({ k, from: k, to: iso(new Date(t + 6 * 864e5)), lab: D(k).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }).replace(".", ""), long: "Semaine du " + fmtD(k) }); } }
  else { const s = D(R.from); s.setDate(1); const e = D(R.to); for (; s <= e; s.setMonth(s.getMonth() + 1)) { const k = iso(s).slice(0, 7), last = new Date(s.getFullYear(), s.getMonth() + 1, 0);
    buckets.push({ k, from: k + "-01", to: iso(last), lab: s.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "").slice(0, 4), long: s.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }).replace(/^./, c => c.toUpperCase()), y: s.getMonth() === 0 ? String(s.getFullYear()) : "" }); } }
  const inR = d => d && d >= R.from && d <= R.to, bOf = d => buckets.find(b => d >= b.from && d <= b.to);
  buckets.forEach(b => { b.holes = 0; b.r18 = 0; });
  for (const r of S.data.rounds) { if (!inR(r.date)) continue; const c = roundCalc(r); if (!c.n) continue; const b = bOf(r.date); if (!b) continue; b.holes += c.n; if (c.n === 18) b.r18++; }
  for (const x of hist) { const h = Number(x.holes) || 0; if (!inR(x.date) || !h) continue; const b = bOf(x.date); if (!b) continue; b.holes += h; if (h === 18) b.r18++; }
  const tot = buckets.reduce((a, b) => ({ holes: a.holes + b.holes, r18: a.r18 + b.r18 }), { holes: 0, r18: 0 });
  const head = `<h2>Activité · ${esc(R.label)}</h2>`;
  if (!tot.holes) return `<div class="card">${head}<p class="small muted">Aucun trou joué sur cette période.</p></div>`;
  const W = 360, L = 28, Rr = 6, T = 14, B = 128, H = 146, cw = (W - L - Rr) / buckets.length, bw = Math.min(cw * 0.62, 24), dense = buckets.length > 14;
  const top = Math.ceil(Math.max(18, ...buckets.map(b => b.holes)) / 18) * 18, Y = v => B - v / top * (B - T), cx = i => L + i * cw + cw / 2;
  let g = ""; for (let v = 0; v <= top; v += top > 72 ? 36 : 18) g += `<line x1="${L}" x2="${W - Rr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#eadfc8"/><text x="${L - 4}" y="${Y(v) + 3}" text-anchor="end" font-size="9" fill="#7d7462">${v}</text>`;
  buckets.forEach((b, i) => { const x = cx(i) - bw / 2;
    if (b.holes) { g += `<rect x="${x}" y="${Y(b.holes)}" width="${bw}" height="${B - Y(b.holes)}" rx="2.5" fill="#c9b48c"/>`;
      if (b.r18) g += `<rect x="${x}" y="${Y(b.r18 * 18)}" width="${bw}" height="${B - Y(b.r18 * 18)}" rx="2.5" fill="#0f2340"/>`;
      if (!dense) g += `<text x="${cx(i)}" y="${Y(b.holes) - 4}" text-anchor="middle" font-size="9" fill="#0f2340" font-weight="700">${b.holes}</text>`;
      if (!dense && b.r18 && B - Y(b.r18 * 18) > 13) g += `<text x="${cx(i)}" y="${B - 4}" text-anchor="middle" font-size="8.5" fill="#f3ead8" font-weight="700">${b.r18}×</text>`; }
    if (!dense) g += `<text x="${cx(i)}" y="${H - 3}" text-anchor="middle" font-size="${R.unit === "week" && buckets.length > 8 ? 7.5 : 9}" fill="#7d7462">${b.lab}</text>`;
    else if (b.y || i === 0) g += `<line x1="${L + i * cw}" x2="${L + i * cw}" y1="${T}" y2="${B + 4}" stroke="#d8cbb0"/><text x="${L + i * cw + 2}" y="${H - 3}" font-size="9" fill="#7d7462">${b.y || ""}</text>`;
    const pl = (n, w) => `${n} ${w}${n > 1 ? "s" : ""}`;
    g += `<rect x="${L + i * cw}" y="${T}" width="${cw}" height="${B - T}" fill="transparent" data-tip="${esc([b.long, b.holes ? pl(b.holes, "trou") + " joué" + (b.holes > 1 ? "s" : "") : "Aucun trou joué", b.r18 ? `dont ${pl(b.r18, "partie")} de 18 trous` : ""].filter(Boolean).join("\n"))}"/>`; });
  return `<div class="card gact">${head}
  <div class="kpis" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:8px">
    <div class="kpi"><div class="l">Trous joués</div><div class="v">${n0(tot.holes)}</div><div class="s">${R.unit === "week" ? "par semaine ci-dessous" : "par mois ci-dessous"}</div></div>
    <div class="kpi"><div class="l">Parties 18 t.</div><div class="v">${tot.r18}</div><div class="s">+ ${n0(tot.holes - tot.r18 * 18)} trous</div></div>
  </div>
  <svg viewBox="0 0 ${W} ${H}" style="display:block;width:100%;height:auto" role="img" aria-label="Trous joués et parties de 18 trous, ${esc(R.label)}">${g}</svg>
  <div class="row xs muted" style="gap:14px;margin-top:4px;flex-wrap:wrap"><span><i style="display:inline-block;width:10px;height:10px;background:#c9b48c;border-radius:2px;vertical-align:-1px"></i> trous joués</span><span><i style="display:inline-block;width:10px;height:10px;background:#0f2340;border-radius:2px;vertical-align:-1px"></i> dont parties de 18 trous (n×)</span></div>
  </div>`;
}
function golfPeriodBlock() { const R = perRange(golfPer()); return `<div class="gper-w">${perSeg(R.per)}</div>${scoresCard(R)}${activityChart(R)}`; }
function indexChart(target, tDate) {
  const h = ((S.profile && S.profile.indexHistory) || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  if (!h.length) return `<p class="small muted">Ajoute ton index pour suivre la trajectoire.</p>`;
  const W = 640, H = 220, L = 44, R = 16, T = 14, B = 30;
  const x0 = Math.min(+D(h[0].date), +D(iso()) - 60 * 864e5), x1 = +D(tDate);
  const vals = h.map(p => p.value).concat([target]); const ymin = Math.floor(Math.min(...vals) - 0.5), ymax = Math.ceil(Math.max(...vals) + 0.5);
  const X = d => L + (D(d) - x0) / (x1 - x0) * (W - L - R); const Y = v => T + (v - ymin) / (ymax - ymin) * (H - T - B);
  let g = "";
  for (let v = ymin; v <= ymax; v++) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#eadfc8"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#7d7462">${v < 0 ? "−" : ""}${Math.abs(v)}</text>`;
  for (let y = new Date(x0).getFullYear(); y <= new Date(x1).getFullYear(); y++) for (const m of [0, 6]) { const d = iso(new Date(y, m, 1)); if (+D(d) >= x0 && +D(d) <= x1) g += `<text x="${X(d)}" y="${H - 10}" text-anchor="middle" font-size="11" fill="#7d7462">${D(d).toLocaleDateString("fr-FR", { month: "short", year: "2-digit" })}</text>`; }
  g += `<line x1="${X(h[0].date)}" y1="${Y(h[0].value)}" x2="${X(tDate)}" y2="${Y(target)}" stroke="#c9b48c" stroke-width="1.5" stroke-dasharray="5 4"/>`;
  g += `<line x1="${X(iso())}" x2="${X(iso())}" y1="${T}" y2="${H - B}" stroke="#eadfc8"/>`;
  g += `<path d="M${X(tDate) - 2} ${Y(target) + 2} v-22 l12 5 -12 5" fill="#c8372d" stroke="#c8372d" stroke-width="1.5"/><text x="${X(tDate) - 8}" y="${Y(target) - 6}" text-anchor="end" font-size="11" fill="#c8372d">cible ${n1(target)}</text>`;
  if (h.length > 1) g += `<polyline fill="none" stroke="#0f2340" stroke-width="2.5" points="${h.map(p => X(p.date) + "," + Y(p.value)).join(" ")}"/>`;
  g += h.map((p, i) => `<circle cx="${X(p.date)}" cy="${Y(p.value)}" r="${i === h.length - 1 ? 5 : 3.5}" fill="#0f2340"/>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution de l'index vers la cible">${g}</svg><p class="xs muted" style="margin-top:4px">Haut du graphique = meilleur index. Pointillés : trajectoire vers la cible.</p>`;
}

/* ---------- Plan & séances ---------- */
function doneJournal() {   // séances du plan faites + entraînements libres, du plus récent au plus ancien
  const a = completions().filter(c => !c.legacy || true).map(c => {
    if (c.free) { const f = S.data.sessions.find(x => "free:" + x._id === c._id); return f ? { date: c.date, href: "#/entrainement/" + f._id, title: (f.content || "Entraînement libre").split("\n")[0], meta: `Entraînement libre · ${n0(f.duration)} min`, min: f.duration, free: true, tags: freeTags(f), part: false } : null; }
    const x = S.plan.sessions.find(y => y.id === c.session); return x ? { date: c.date, href: "#/seance/" + x.id, title: x.title, meta: `Séance du plan · ${n0(c.actualMin ?? x.duration)} min${c.rating ? ` · ${c.rating}/5` : ""}`, min: c.actualMin ?? x.duration, tags: sessionTags(x), part: c.status === "Partielle" } : null; }).filter(Boolean);
  return a.filter(e => tagMatch(e.tags)).reverse();
}
function vPlan() {
  const st = S.statusSel.length ? S.statusSel : ["todo", "done"];
  const list = S.plan.sessions.filter(x => tagMatch(sessionTags(x)));
  const ord = sessionOrder(list).sort((a, b) => (a.s.n || 0) - (b.s.n || 0)), j = doneJournal();   // ordre fixe du programme : une séance cochée reste à sa place
  const todo = ord.filter(r => !r.last || doneToday(r.s.id)), doneLib = ord.filter(r => r.last), freeJ = j.filter(e => e.free);
  const dur = m => `<span class="du">${icon("clock")}${n0(m || 0)}'</span>`;
  const srow = ({ s: x, n, last }) => { const dt = doneToday(x.id), tg = sessionTags(x), was = !dt && last;
    return `<div class="srow c ${dt ? "on" : ""}">${canEdit() ? `<button class="chk${was ? " was" : ""}" data-act="sess-check" data-sid="${x.id}" aria-pressed="${!!dt}" aria-label="${dt ? "Faite aujourd'hui : annuler" : was ? "Déjà faite : la refaire aujourd'hui" : "Marquer faite aujourd'hui"}">${dt || was ? "✓" : ""}</button>` : `<span class="chk${last ? " on" : ""}">${last ? "✓" : ""}</span>`}
      <a href="#/seance/${x.id}" title="${esc(x.title)}${last ? ` · ${nf1(n)}× · dernière ${fmtDs(last).replace(/\.$/, "")}` : ""}"><span class="num">${x.n}</span><span class="nm">${esc(x.title)}</span>${n > 1 ? `<span class="rep">${nf1(n)}×</span>` : ""}${tagIcons(tg)}${dur(x.duration)}</a></div>`; };
  const doneRows = freeJ.map(e => `<a class="srow c done" href="${e.href}" title="${esc(e.meta)}"><span class="chk on" aria-hidden="true">${e.part ? "½" : "✓"}</span><span class="row0"><span class="num dt">${D(e.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }).replace(".", "")}</span><span class="nm">${esc(e.title)}</span>${tagIcons(e.tags)}${dur(e.min)}</span></a>`).join("");
  const showTodo = st.includes("todo"), showDone = st.includes("done"), both = showTodo && showDone;
  const body = `<section class="view">
  ${goalGauge()}
  <div class="ddrow">${dd("status", "Statut", [["todo", "À faire", ord.filter(r => !r.last).length], ["done", "Faites", doneLib.length + freeJ.length]], S.statusSel)}${typeDD()}</div>
  ${(() => { const rows = both ? ord : showTodo ? todo : doneLib;
    return rows.length ? `<div class="slist">${rows.map(srow).join("")}</div>` : `<p class="small muted">${showTodo ? "Toutes les séances de ce type ont été faites." : "Aucune séance du programme faite pour l'instant."}</p>`; })()}
  ${showDone && freeJ.length ? `<div class="sec"><span>Entraînements libres · ${freeJ.length}</span></div><div class="slist">${doneRows}</div>` : ""}
  ${canEdit() ? `<button class="btn ghost wide" data-act="form" data-kind="session">+ Entraînement libre (hors plan)</button>` : ""}
  <details class="fold"><summary>${icon("note", "flex:none")} Préconisations du coach<span class="xs muted">${(S.plan.recos || []).length}</span></summary>
    <p class="small" style="margin:8px 0 10px">${esc(S.plan.objective)}</p>
    ${(S.plan.recos || []).map((r, i) => `<div class="reco"><div class="p">${i + 1}</div><div><h3>${esc(r.title)}</h3>${r.why ? `<p class="small muted" style="margin-top:4px">${esc(r.why)}</p>` : ""}${r.how ? `<p class="small" style="margin-top:6px">${esc(r.how)}</p>` : ""}${r.kpi ? `<p class="small" style="margin-top:6px"><span class="muted">Indicateur : </span>${esc(r.kpi)}</p>` : ""}</div></div>`).join("")}</details>
  </section>`;
  return { kicker: "Plan d'entraînement", title: "Séances", body };
}
// cases cochées des exercices : valables pour la journée en cours
function doneOf(s) { const dt = doneToday(s.id); if (dt && Array.isArray(dt.blocksDone) && dt.blocksDone.length === s.blocks.length) return dt.blocksDone;
  const st = lsGet("golf-done-" + s.id, null); return st && st.date === iso() && Array.isArray(st.d) && st.d.length === s.blocks.length ? st.d : s.blocks.map(() => false); }
function exIcons(id) {
  const d = S.drills[id] || {}, nv = (d.videos || []).length + S.data.drillLinks.filter(l => l.drill === id).length, nr = resultsOf(id).length, nd = S.data.notes.filter(x => x.ref === "drill:" + id).length;
  const ic = (k, n, t) => `<span class="ico" title="${t}">${icon(k)}${n != null ? `<b>${n}</b>` : ""}</span>`;
  return `<span class="icos">${nv ? ic("play", nv, "Vidéos") : ""}${ic("doc", null, "Fiche PDF")}${nr ? ic("chart", nr, "Résultats") : ""}${nd ? ic("clip", nd, "Documents") : ""}</span>`;
}
function exRows(s) {
  const done = doneOf(s), locked = !canEdit();
  return `<div class="exlist">${s.blocks.map((b, i) => { const d = S.drills[b.drill] || { name: b.drill };
    return `<div class="exrow ${done[i] ? "on" : ""}"><button class="chk" data-act="ex-toggle" data-sid="${s.id}" data-i="${i}" aria-pressed="${done[i]}" aria-label="Exercice fait" ${locked ? "disabled" : ""}>${done[i] ? "✓" : ""}</button>
      <a href="#/exercice/${b.drill}/${s.id}"><span class="nm">${esc(d.name)}</span><span class="mt">${b.min} min ${exIcons(b.drill)}</span></a><a class="go" href="#/exercice/${b.drill}/${s.id}" aria-label="Détail">›</a></div>`; }).join("")}</div>`;
}
function tagFilter() { return `<div class="chips tagchips" role="group" aria-label="Type d'entraînement"><span class="lbl" style="align-self:center;margin-right:2px">Type</span><button data-act="tf" data-f="" aria-pressed="${!S.tagFilter}">Tous</button>${TAGS.map(t => `<button data-act="tf" data-f="${t}" aria-pressed="${S.tagFilter === t}" style="--c:${TAG_COLOR[t]}">${t}</button>`).join("")}</div>`; }
async function markSession(s) {
  const dt = doneToday(s.id);
  if (dt) { await Store.del("completions", dt._id); toast("Séance retirée d'aujourd'hui"); return; }
  const d = doneOf(s), n = d.filter(Boolean).length, part = n > 0 && n < s.blocks.length;
  const mins = part ? s.blocks.reduce((a, b, i) => a + (d[i] ? b.min : 0), 0) : s.duration;
  await Store.add("completions", { session: s.id, date: iso(), status: part ? "Partielle" : "Faite", blocksDone: n ? d : s.blocks.map(() => true), actualMin: mins, rating: null, feedback: "", at: new Date().toISOString() });
  lsSet("golf-done-" + s.id, null); const g = goal(); toast(`${part ? "Séance partielle" : "Séance faite"} · ${nf1(g.done)}/${g.target}`);
}
function vSeance(p) {
  const s = S.plan.sessions.find(x => x.id === p[1]); if (!s) return { back: ["#/plan", "Séances"], title: "Séance", body: `<section class="view">${emptyBox("Séance introuvable", "Elle a peut-être été retirée du plan.")}</section>` };
  const cs = compsOf(s.id), n = cs.reduce((a, c) => a + credit(c), 0), dt = doneToday(s.id), done = doneOf(s), nd = done.filter(Boolean).length;
  const nNotes = S.data.notes.filter(x => x.ref === "plan:" + s.id).length, nVid = S.data.videos.filter(v => v.ref === "plan:" + s.id).length;
  const body = `<section class="view">
  <div class="meta">${tagsHtml(sessionTags(s))}<span>${n0(s.duration)} min</span><span>·</span><span>${cs.length ? `faite ${nf1(n)}× · dernière ${fmtDs(cs[cs.length - 1].date).replace(/\.$/, "")}` : "jamais faite"}</span></div>
  <p class="small" style="margin:0"><span class="muted">Objectif · </span>${esc(s.kpi)}</p>
  <div><div class="row between" style="margin-bottom:4px"><h2 style="margin:0">Exercices</h2><span class="xs muted">${nd}/${s.blocks.length} cochés</span></div>${exRows(s)}
    <p class="xs muted icolegend">${icon("play")} vidéos · ${icon("doc")} fiche PDF · ${icon("chart")} résultats · ${icon("clip")} documents</p></div>
  ${canEdit() ? (dt ? `<div class="card donebox"><div class="row between"><b>✓ ${dt.status === "Partielle" ? "Faite en partie" : "Faite"} aujourd'hui</b><button class="btn ghost sm" data-act="sess-check" data-sid="${s.id}">Annuler</button></div>
      <form class="stack" data-form="completion" data-id="${dt._id}" style="gap:8px;margin-top:8px">
        <div class="f"><span class="lbl">Ressenti</span><div class="seg" data-seg="rating">${[1, 2, 3, 4, 5].map(o => `<button type="button" data-v="${o}" aria-pressed="${dt.rating === o}">${o}</button>`).join("")}</div></div>
        <div class="f"><label for="c-fb">Ce qui a marché, ce qui coince</label><textarea id="c-fb" name="feedback" data-keep rows="2">${esc(dt.feedback || "")}</textarea></div>
        <div><button class="btn navy sm" type="submit">Enregistrer le ressenti</button></div></form></div>`
    : `<button class="btn wide" data-act="sess-check" data-sid="${s.id}">${nd && nd < s.blocks.length ? `Marquer faite en partie (${nd}/${s.blocks.length})` : "Marquer la séance faite aujourd'hui"}</button>`) : ""}
  <details class="fold"><summary>${icon("hist", "flex:none")} Historique<span class="xs muted">${cs.length}</span></summary>${cs.length ? `<div class="list" style="margin-top:8px">${cs.slice().reverse().map(c => `<div class="item"><div class="head"><span class="small">${fmtD(c.date)} · ${c.status === "Partielle" ? "partielle" : "faite"}${c.rating ? ` · ressenti ${c.rating}/5` : ""}</span>${canEdit() && !c.legacy && c.date !== iso() ? `<button class="btn ghost sm" data-act="del-completion" data-id="${c._id}">Supprimer</button>` : ""}</div>${c.feedback ? `<div class="small muted">${esc(c.feedback)}</div>` : ""}</div>`).join("")}</div>` : `<p class="small muted" style="margin:8px 0 0">Pas encore réalisée.</p>`}</details>
  <details class="fold"><summary>${icon("note", "flex:none")} Notes et documents<span class="xs muted">${nNotes}</span></summary><div style="margin-top:8px">${notesBlock("plan:" + s.id)}</div></details>
  <details class="fold"><summary>${icon("cam", "flex:none")} Vidéos<span class="xs muted">${nVid}</span></summary><div style="margin-top:8px">${videosBlock("plan:" + s.id)}</div></details>
  </section>`;
  return { back: ["#/plan", "Séances"], title: esc(s.title), body };
}

/* ---------- Vidéos des pros ---------- */
const ytFrame = (id, title) => `<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(title)}" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>`;
function proVideo(v) { return `<div class="stack" style="gap:6px">${ytFrame(v.yt, v.title)}<div class="small"><b>${esc(v.pro)}</b> · ${esc(v.title)} <a href="https://www.youtube.com/watch?v=${v.yt}" target="_blank" rel="noopener">↗</a></div></div>`; }

/* ---------- Exercice ---------- */
/* ---------- Résultats des exercices ---------- */
function resultsOf(id) { return S.data.drillResults.filter(r => r.drill === id).sort((a, b) => (a.date || "").localeCompare(b.date || "") || String(a.at || "").localeCompare(String(b.at || ""))); }
const nfr = v => v == null || v === "" ? "—" : Number(v).toLocaleString("fr-FR", { maximumFractionDigits: 1 });
function metVal(m, v) { return v == null ? "—" : nfr(v) + (m.max ? "/" + m.max : m.unit ? " " + m.unit : ""); }
function metOk(m, v) { return m.target == null || v == null ? null : m.lower ? v <= m.target : v >= m.target; }
function resultLine(d, r, short) { const ms = d.measure || []; const parts = ms.filter(m => r.values && r.values[m.key] != null).map(m => (ms.length > 1 && !short ? m.label + " : " : ms.length > 1 ? m.label.split(/[:·(]/)[0].replace(/^(Réussis|Putts réussis) /, "").trim() + " " : "") + metVal(m, r.values[m.key])); return parts.join(" · ") || (r.note ? "note" : ""); }
function metChart(m, rs) {
  const pts = rs.filter(r => r.values && r.values[m.key] != null).map(r => ({ d: r.date, v: Number(r.values[m.key]) })); if (!pts.length) return "";
  const W = 320, H = 84, L = 26, R = 34, T = 10, B = 66;
  const vals = pts.map(p => p.v).concat(m.target != null ? [m.target] : []);
  let lo = m.max ? 0 : Math.min(...vals), hi = m.max || Math.max(...vals); if (!m.max) { const pad = Math.max(1, (hi - lo) * 0.15); lo = Math.max(0, lo - pad); hi = hi + pad; } if (hi === lo) hi = lo + 1;
  const X = i => pts.length === 1 ? (L + W - R) / 2 : L + i * (W - L - R) / (pts.length - 1), Y = v => B - (v - lo) / (hi - lo) * (B - T);
  let g = `<line x1="${L}" x2="${W - R}" y1="${B}" y2="${B}" stroke="#eadfc8"/><text x="${L - 4}" y="${B + 3}" text-anchor="end" font-size="9" fill="#7d7462">${nfr(lo)}</text><text x="${L - 4}" y="${T + 3}" text-anchor="end" font-size="9" fill="#7d7462">${nfr(hi)}</text>`;
  if (m.target != null) g += `<line x1="${L}" x2="${W - R}" y1="${Y(m.target)}" y2="${Y(m.target)}" stroke="#2f6b45" stroke-dasharray="4 3"/><text x="${W - R + 4}" y="${Y(m.target) + 3}" font-size="9" fill="#2f6b45">obj. ${nfr(m.target)}</text>`;
  if (pts.length > 1) g += `<polyline points="${pts.map((p, i) => X(i) + "," + Y(p.v)).join(" ")}" fill="none" stroke="#0f2340" stroke-width="1.6"/>`;
  pts.forEach((p, i) => { const ok = metOk(m, p.v); g += `<circle cx="${X(i)}" cy="${Y(p.v)}" r="3.4" fill="${ok == null ? "#0f2340" : ok ? "#2f6b45" : "#c8372d"}" stroke="#fff" stroke-width="1"/>`; });
  const lp = pts[pts.length - 1]; g += `<text x="${X(pts.length - 1)}" y="${Y(lp.v) - 7}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f2340">${nfr(lp.v)}</text>`;
  g += `<text x="${L}" y="${H - 3}" font-size="8.5" fill="#7d7462">${fmtD(pts[0].d)}</text>${pts.length > 1 ? `<text x="${W - R}" y="${H - 3}" text-anchor="end" font-size="8.5" fill="#7d7462">${fmtD(lp.d)}</text>` : ""}`;
  const best = m.lower ? Math.min(...pts.map(p => p.v)) : Math.max(...pts.map(p => p.v));
  return `<div class="met"><div class="row between small"><span>${esc(m.label)}</span><span class="muted xs">dernier ${metVal(m, lp.v)} · meilleur ${metVal(m, best)}${m.target != null ? " · objectif " + (m.lower ? "≤ " : "") + nfr(m.target) : ""}</span></div>
    <svg viewBox="0 0 ${W} ${H}" style="display:block;width:100%;height:auto" role="img" aria-label="Évolution : ${esc(m.label)}">${g}</svg></div>`;
}
function resultsCard(d, sid) {
  const ms = d.measure || [], rs = resultsOf(d.id), sess = sid && S.plan.sessions.find(x => x.id === sid);
  const form = canEdit() ? `<form class="stack" data-form="result" data-drill="${d.id}" data-sid="${sess ? sess.id : ""}" style="gap:10px">
    <div class="grid">${ms.map(m => `<div class="f"><label for="rv-${m.key}">${esc(m.label)}</label><div class="inunit"><input id="rv-${m.key}" name="v_${m.key}" type="number" inputmode="decimal" step="any" min="0" ${m.max ? `max="${m.max}"` : ""} data-keep placeholder="${m.target != null ? "obj. " + (m.lower ? "≤ " : "") + nfr(m.target) : ""}"><span>${m.max ? "/ " + m.max : esc(m.unit || "")}</span></div></div>`).join("")}
      <div class="f"><label for="rv-date">Date</label><input id="rv-date" name="date" type="date" value="${iso()}" max="${iso()}"></div>
      <div class="f full"><label for="rv-note">Note (sensations, conditions)</label><input id="rv-note" name="note" data-keep placeholder="Facultatif"></div></div>
    ${sess ? `<p class="xs muted" style="margin:0">Rattaché à la séance « ${esc(sess.title)} ».</p>` : ""}
    <div><button class="btn navy sm" type="submit">Enregistrer le résultat</button></div></form>` : "";
  const charts = ms.map(m => metChart(m, rs)).filter(Boolean).join("");
  const hist = rs.slice().reverse().slice(0, 10).map(r => { const ss = r.session && S.plan.sessions.find(x => x.id === r.session);
    return `<div class="item"><div class="head"><span class="small"><b style="font-weight:600">${fmtD(r.date)}</b>${ss ? ` · <a href="#/seance/${ss.id}">séance</a>` : ""}</span>${canEdit() ? `<button class="btn ghost sm" data-act="del-result" data-id="${r._id}">Supprimer</button>` : ""}</div>
      <div class="small">${esc(resultLine(d, r)) || "—"}</div>${r.note ? `<div class="xs muted">${esc(r.note)}</div>` : ""}</div>`; }).join("");
  return `<div class="card"><h2>Mes résultats${rs.length ? ` · ${rs.length} saisie${rs.length > 1 ? "s" : ""}` : ""}</h2>
    ${form}
    ${charts ? `<div class="stack" style="margin-top:14px;gap:12px">${charts}</div>` : rs.length ? "" : `<p class="small muted" style="margin:10px 0 0">Chaque résultat enregistré s'ajoute à la courbe de progression de l'exercice.</p>`}
    ${hist ? `<details class="hist" style="margin-top:10px"><summary class="small">Historique</summary><div class="list" style="margin-top:6px">${hist}</div></details>` : ""}</div>`;
}
function vExercice(p) {
  const d = S.drills[p[1]]; if (!d) return emptyBox("Exercice introuvable", "", `<a class="btn ghost sm" href="#/plan">Retour aux séances</a>`);
  const used = S.plan.sessions.filter(s => (s.blocks || []).some(b => b.drill === d.id));
  const links = S.data.drillLinks.filter(l => l.drill === d.id);
  const lk = x => S.drillList.filter(o => o.id !== d.id).reduce((t, o) => t.split(esc(o.name)).join(`<a href="#/exercice/${o.id}">${esc(o.name)}</a>`), esc(x));
  const li = a => a && a.length ? `<ul class="plain small">${a.map(x => `<li>${lk(x)}</li>`).join("")}</ul>` : `<p class="small muted">—</p>`;
  const nNotes = S.data.notes.filter(n => n.ref === "drill:" + d.id).length, nVid = (d.videos || []).length + links.length;
  const sub = (t, x) => x && x.length ? `<h3 class="exh">${t}</h3>` : "";
  const mk = (a, c) => a && a.length ? `<ul class="mk ${c}">${a.map(x => `<li>${lk(x)}</li>`).join("")}</ul>` : "";
  const body = `<section class="view">
  <p class="exmeta">${(d.tags || []).map(t => `<span>${icon(TAG_IC[t] || "target")}${esc(t)}</span>`).join("")}${d.fault ? `<span class="muted">Défaut : ${esc(d.fault)}</span>` : ""}</p>
  ${d.objective ? `<p class="exobj">${esc(d.objective)}</p>` : ""}
  <div class="card ex">
    ${d.success ? `<div class="exok">${icon("target", "flex:none")}<div><span class="lbl">Réussi si</span><p>${esc(d.success)}</p></div></div>` : ""}
    ${sub("Mise en place", d.setup)}${mk(d.setup, "bul")}
    ${d.equipment && d.equipment.length ? `<p class="xs muted exeq">Matériel : ${d.equipment.map(lk).join(" · ")}</p>` : ""}
    ${sub("Déroulé", d.steps)}${d.steps && d.steps.length ? `<ol class="steps">${d.steps.map(x => `<li>${lk(x)}</li>`).join("")}</ol>` : ""}
  </div>
  ${(d.cues || []).length || (d.errors || []).length ? `<div class="card ex">${sub("Consignes clés", d.cues)}${mk(d.cues, "yes")}${sub("À éviter", d.errors)}${mk(d.errors, "no")}</div>` : ""}
  ${resultsCard(d, p[2])}
  <details class="fold"><summary>${icon("play", "flex:none")} Vidéos et démonstrations<span class="xs muted">${nVid || ""}</span></summary><div class="stack" style="margin-top:10px">
    ${(d.videos || []).map(proVideo).join("")}
    ${links.map(l => { const y = ytId(l.url); return `<div class="stack">${y ? `<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${y}" title="${esc(l.label || d.name)}" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" loading="lazy"></iframe></div>` : ""}<div class="row between small"><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label || l.url)}</a>${canEdit() ? `<button class="btn ghost sm" data-act="del-link" data-id="${l._id}">Retirer</button>` : ""}</div></div>`; }).join("")}
    ${(d.refs || []).map(r => `<a class="small" href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.label)} ↗</a>`).join("")}
    <a class="demo" href="https://www.youtube.com/results?search_query=${encodeURIComponent(d.yt || d.name)}" target="_blank" rel="noopener">${icon("play", "color:#c8372d;flex:none")}<span>Voir les démonstrations sur YouTube ↗</span></a>
    ${canEdit() ? `<form class="stack" data-form="link" data-drill="${d.id}"><div class="grid"><div class="f full"><label for="lk-url">Ajouter une vidéo (lien YouTube ou autre)</label><input id="lk-url" name="url" data-keep placeholder="https://youtu.be/…"></div><div class="f full"><label for="lk-label">Titre</label><input id="lk-label" name="label" data-keep placeholder="Ex. démo du pro"></div></div><div><button class="btn ghost sm" type="submit">Ajouter la vidéo</button></div></form>` : ""}
</div></details>
  <details class="fold"><summary>${icon("clip", "flex:none")} Mes documents et notes<span class="xs muted">${nNotes || ""}</span></summary><div style="margin-top:8px">${notesBlock("drill:" + d.id, { title: "", intro: "Photos (schéma, carte de score du practice), PDF (fiche de ton pro) ou simple note : tout reste attaché à cet exercice.", fileLabel: "Ajouter des photos ou des PDF (20 Mo max. par fichier)", btn: "Enregistrer" })}</div></details>
  ${used.length ? `<details class="fold"><summary>${icon("cal", "flex:none")} Séances qui l'utilisent<span class="xs muted">${used.length}</span></summary><div class="list" style="margin-top:8px">${used.map(s => `<a class="item" href="#/seance/${s.id}"><div class="head"><span>${esc(s.title)}</span><span class="small muted">n° ${s.n || ""}</span></div></a>`).join("")}</div></details>` : ""}
  <div class="dl"><a class="btn ghost sm" href="data/fiches/${d.id}.pdf" download="Fiche - ${esc(d.name)}.pdf">${icon("doc", "flex:none")} Fiche à imprimer</a><a class="xs" href="data/fiches/classeur-exercices.pdf" download="Classeur des exercices.pdf">Classeur des ${S.drillList.length} fiches</a></div>
  </section>`;
  return { back: ["#", "Retour"], title: esc(d.name), body };
}

/* ---------- Notes & vidéos ---------- */
function notesBlock(ref, o = {}) {
  const notes = S.data.notes.filter(n => n.ref === ref).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const k = ref.replace(/[^\w]/g, "_");
  return `<div class="card">${o.title === "" ? "" : `<h2>${o.title || "Notes"}</h2>`}${o.intro && !notes.length ? `<p class="small muted" style="margin:0 0 8px">${o.intro}</p>` : ""}
  ${notes.length ? `<div class="list">${notes.map(n => `<div class="item"><div class="head"><span class="small muted">${fmtD(n.date)}</span>${canEdit() ? `<button class="btn ghost sm" data-act="del-note" data-id="${n._id}">Supprimer</button>` : ""}</div>
    ${n.text ? `<p class="pre small">${esc(n.text)}</p>` : ""}
    ${(n.files || []).map(f => /^image\//.test(f.type) ? `<a href="${esc(f.url)}" target="_blank" rel="noopener"><img src="${esc(f.url)}" alt="${esc(f.name)}" style="max-height:220px;max-width:100%;object-fit:contain;border-radius:10px;display:block"></a>` : `<a class="small" href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.name)} (${sizeTxt(f.size || 0)}) ↗</a>`).join("")}</div>`).join("")}</div>` : ""}
  ${canEdit() ? `<form class="stack" data-form="note" data-ref="${esc(ref)}" style="margin-top:6px">
    <div class="f"><label for="nt-${k}">Écrire une note</label><textarea id="nt-${k}" name="text" data-keep placeholder="Sensations, chiffres, consignes à retenir…"></textarea></div>
    <div class="f"><label for="nf-${k}">${o.fileLabel || "Joindre une photo ou un fichier"}</label><input id="nf-${k}" name="files" type="file" multiple accept="image/*,application/pdf,.txt,.md,.doc,.docx"></div>
    <div class="progress" hidden><span></span></div>
    <div><button class="btn navy sm" type="submit">${o.btn || "Ajouter la note"}</button></div></form>` : ""}</div>`;
}
function coachEye(a, vid) {
  if (a.status === "requested") return `<section class="eye wait"><div class="eye-h"><span class="eye-t">L'œil du coach</span><span class="xs muted">en attente</span></div><p class="small muted">Analyse demandée le ${fmtD(a.requestedAt)}, prête le soir même vers 19 h. Elle apparaîtra ici : positions clés, points forts, points à corriger et exercices.</p></section>`;
  if (a.status !== "done") return "";
  const structured = a.summary || (a.fix || []).length || (a.frames || []).length;
  if (!structured) return a.text ? `<section class="eye"><div class="eye-h"><span class="eye-t">L'œil du coach</span><span class="xs muted">${fmtD(a.at)}</span></div><div class="pre small">${esc(a.text)}</div></section>` : "";
  const fr = (a.frames || []).filter(f => f.url);
  const cmp = a.compare || {};
  return `<section class="eye"><div class="eye-h"><span class="eye-t">L'œil du coach</span><span class="eye-hr"><span class="xs muted">${fmtD(a.at)}${a.angle ? " · " + esc(a.angle) : ""}</span>${a.pdf ? `<a class="eye-pdf" href="${esc(a.pdf)}" target="_blank" rel="noopener" download aria-label="Télécharger la synthèse en PDF" title="Synthèse PDF">${icon("doc")}<span>PDF</span></a>` : ""}</span></div>
    ${a.summary ? `<p class="eye-sum">${esc(a.summary)}</p>` : ""}
    ${fr.length ? `<div class="eye-frames">${fr.map((f, i) => `<figure><a href="${esc(f.url)}" target="_blank" rel="noopener"><img src="${esc(f.url)}" alt="${esc(f.label)}" loading="lazy"></a><figcaption><b>${i + 1}. ${esc(f.label)}</b>${f.note ? `<span>${esc(f.note)}</span>` : ""}</figcaption></figure>`).join("")}</div>` : ""}
    ${(a.good || []).length ? `<div class="eye-b"><span class="lbl">Ce qui va bien</span><ul class="eye-good">${a.good.map(g => `<li>${esc(g)}</li>`).join("")}</ul></div>` : ""}
    ${(a.fix || []).length ? `<div class="eye-b"><span class="lbl">À corriger · par priorité</span><ol class="eye-fix">${a.fix.map(f => `<li><b>${esc(f.title)}</b>${f.what ? `<span>${esc(f.what)}</span>` : ""}${f.why ? `<span class="muted">${esc(f.why)}</span>` : ""}${vid && canEdit() ? `<button type="button" class="eye-ask" data-act="chat-about" data-id="${vid}" data-t="${esc(f.title)}">Une question sur ce point ?</button>` : ""}</li>`).join("")}</ol></div>` : ""}
    ${(a.drills || []).length ? `<div class="eye-b"><span class="lbl">Exercices</span><div class="eye-drills">${a.drills.map(d => { const x = S.drills[d.id]; return `<a href="${x ? "#/exercice/" + d.id : "#"}"><b>${esc(x ? x.name : d.title || d.id)}</b>${d.cue ? `<span>${esc(d.cue)}</span>` : ""}<i>›</i></a>`; }).join("")}</div></div>` : ""}
    ${(cmp.better || []).length || (cmp.watch || []).length ? `<div class="eye-b eye-cmp"><span class="lbl">Par rapport aux vidéos précédentes${cmp.ref ? ` · ${esc(cmp.ref)}` : ""}</span>
      ${(cmp.better || []).length ? `<ul class="cmp-up">${cmp.better.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      ${(cmp.watch || []).length ? `<ul class="cmp-watch">${cmp.watch.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}</div>` : ""}
    ${a.next ? `<p class="eye-next small"><span class="lbl">Prochaine vidéo</span><br>${esc(a.next)}</p>` : ""}
  </section>`;
}
function planAskHtml(m, ms) {   // le coach propose d'ajouter les exercices au plan : réponse en un toucher
  const r = ms.find(x => x.planReply === m._id);
  if (r) return ` · ${r.planAdd ? "ajout au plan demandé" : "pas d'ajout au plan"}`;
  return canEdit() ? `</span><span class="plan-ask"><span class="xs">Ajouter ces exercices à ton plan d'entraînement ?</span><button type="button" class="btn navy sm" data-act="plan-yes" data-id="${m._id}">${icon("plus", "width:15px;height:15px")} Oui, au plan</button><button type="button" class="btn ghost sm" data-act="plan-no" data-id="${m._id}">Non merci</button>` : "";
}
function coachChat(v) {
  const a = v.analysis || {}; if (a.status !== "done") return "";
  const ms = S.data.messages.filter(m => m.ref === "video:" + v._id).sort((x, y) => (x.at || "").localeCompare(y.at || ""));
  const waiting = ms.filter(m => m.role === "user" && m.status !== "answered" && m.status !== "thinking").length;
  const k = "cq-" + v._id;
  const sugg = ["Explique-moi autrement le point 1", "Par quel exercice commencer ?", "Comment sentir si je le fais bien ?"];
  return `<section class="chat"><div class="eye-h"><span class="chat-t">Questions au coach</span>${waiting ? `<span class="pill warn">${waiting} en attente</span>` : ms.length ? `<span class="xs muted">${ms.length} message${ms.length > 1 ? "s" : ""}</span>` : ""}</div>
    ${ms.length ? `<div class="chat-list">${ms.map(m => `<div class="msg ${m.role === "coach" ? "coach" : "me"}"><div class="pre">${esc(m.text)}</div><span class="xs muted">${m.role === "coach" ? "Coach" : "Toi"} · ${fmtD((m.at || "").slice(0, 10))}${m.role === "coach" && m.ask === "plan" ? planAskHtml(m, ms) : ""}${m.role === "user" && m.status === "error" ? ` · réponse impossible <button type="button" class="eye-ask" data-act="chat-retry" data-id="${m._id}">Réessayer</button>` : m.role === "user" && m.status !== "answered" && m.status !== "thinking" ? " · en attente de réponse" : ""}</span></div>`).join("")}${ms.some(m => m.role === "user" && m.status === "thinking") ? `<div class="msg coach"><div class="pre typing"><i></i><i></i><i></i></div><span class="xs muted">Le coach écrit…</span></div>` : ""}</div>` : `<p class="small muted" style="margin:0">Une remarque pas claire ? Pose ta question : la réponse s'affiche ici.</p>`}
    ${canEdit() ? `<form class="chat-form" data-form="chat" data-id="${v._id}">
      ${ms.length ? "" : `<div class="chat-sugg">${sugg.map(q => `<button type="button" data-act="chat-sugg" data-id="${v._id}" data-t="${esc(q)}">${esc(q)}</button>`).join("")}</div>`}
      <div class="chat-in"><textarea id="${k}" name="text" data-keep rows="2" placeholder="Ta question…"></textarea><button class="btn navy sm" type="submit">Envoyer</button></div>
      <p class="xs muted" style="margin:0">Réponse en quelques secondes. Si le service est indisponible, réponse le soir vers 19 h.</p></form>` : ""}
  </section>`;
}
const ANGLE_LABEL = { "Down-the-line": "Dans l'axe", "De face": "De face" };
const angleLabel = a => ANGLE_LABEL[a] || a || "Vidéo";
function videoRefLink(v) {
  if (!v.ref) return ""; const [t, id] = v.ref.split(":");
  if (t === "plan") { const s = S.plan.sessions.find(x => x.id === id); return s ? `<a href="#/seance/${id}">${esc(s.title)}</a>` : ""; }
  if (t === "free" && id !== "none") return `<a href="#/entrainement/${id}">Entraînement</a>`; return "";
}
function videoRow(v, showRef) {
  const a = v.analysis || {}, th = a.status === "done" && (a.frames || []).find(f => f.url);
  const q = S.data.messages.filter(m => m.ref === "video:" + v._id && m.role === "user").length;
  let refTxt = ""; if (showRef && v.ref) { const [t, id] = v.ref.split(":"); if (t === "plan") { const s = S.plan.sessions.find(x => x.id === id); if (s) refTxt = s.title; } else if (t === "free" && id !== "none") refTxt = "Entraînement libre"; }
  const st = a.status === "done" ? `<span class="pill ok">analysée</span>` : a.status === "requested" ? `<span class="pill warn">en attente</span>` : `<span class="pill">non analysée</span>`;
  return `<a class="vrow" href="#/video/${v._id}"><span class="vthumb">${th ? `<img src="${esc(th.url)}" alt="" loading="lazy">` : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6l11 6-11 6z" fill="currentColor"/></svg>`}</span>
    <span class="vmain"><span class="vt">${esc(angleLabel(v.angle))}${v.club ? ` · ${esc(v.club)}` : ""}</span><span class="vs">${fmtD(v.date)}${refTxt ? " · " + esc(refTxt) : ""}${q ? ` · ${q} question${q > 1 ? "s" : ""}` : ""}</span></span>
    <span class="vside">${st}<i>›</i></span></a>`;
}
function vVideo(p) {
  const v = S.data.videos.find(x => x._id === p[1]);
  if (!v) return { back: ["#/videos", "Vidéos"], title: "Vidéo", body: `<section class="view">${emptyBox("Vidéo introuvable", "Elle a peut-être été supprimée.")}</section>` };
  const a = v.analysis || {}, ref = videoRefLink(v);
  const body = `<section class="view">
  ${vaHtml(v)}
  <div class="meta">${a.status === "done" ? `<span class="pill ok">analysée</span>` : a.status === "requested" ? `<span class="pill warn">analyse en attente</span>` : `<span class="pill">non analysée</span>`}${v.club ? `<span>${esc(v.club)}</span>` : ""}${ref ? `<span>${ref}</span>` : ""}</div>
  ${canEdit() ? `<div class="row" style="gap:6px"><span class="xs muted">Angle :</span><div class="chips" style="margin:0">${["De face", "Down-the-line", "Autre"].map(x => `<button data-act="vid-angle" data-id="${v._id}" data-v="${x}" aria-pressed="${v.angle === x}">${esc(angleLabel(x))}</button>`).join("")}</div></div>` : ""}
  ${v.comment ? `<div class="card"><span class="lbl">Ce que tu voulais qu'on regarde</span><p class="small pre" style="margin:3px 0 0">${esc(v.comment)}</p></div>` : ""}
  ${coachEye(a, v._id) || (canEdit() ? `<section class="eye wait"><div class="eye-h"><span class="eye-t">L'œil du coach</span></div><p class="small muted" style="margin:0">Pas encore d'analyse pour cette vidéo.</p><div><button class="btn navy sm" data-act="ask-analysis" data-id="${v._id}">Demander l'analyse</button></div></section>` : "")}
  ${coachChat(v)}
  ${canEdit() ? `<div class="row">${a.status === "done" ? `<button class="btn ghost sm" data-act="ask-analysis" data-id="${v._id}">Redemander une analyse</button>` : ""}<button class="btn ghost sm" data-act="del-video" data-id="${v._id}">Supprimer la vidéo</button></div>` : ""}
  </section>`;
  return { back: ["#/videos", "Vidéos"], kicker: fmtD(v.date), title: angleLabel(v.angle), body };
}
function videosBlock(ref) {
  const vids = S.data.videos.filter(v => v.ref === ref).sort(byDateDesc); const k = ref.replace(/[^\w]/g, "_");
  return `<div class="card"><h2>Vidéos</h2>
  ${vids.length ? `<div class="vlist">${vids.map(v => videoRow(v)).join("")}</div>` : ""}
  ${canEdit() ? videoForm(ref, k) : ""}</div>`;
}
function videoForm(ref, k) {
  return `<form class="stack" data-form="video" data-ref="${esc(ref)}" style="margin-top:6px">
    <div class="f"><span class="lbl">Vidéo</span>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <label class="btn ghost sm" for="vf-${k}" style="cursor:pointer">Choisir dans la galerie</label>
        <label class="btn ghost sm" for="vk-${k}" style="cursor:pointer">Filmer</label>
      </div>
      <input id="vf-${k}" name="file" type="file" accept="video/*" hidden onchange="this.form.querySelector('.vname').textContent=this.files[0]?this.files[0].name:'';this.form.fileCam.value=''">
      <input id="vk-${k}" name="fileCam" type="file" accept="video/*" capture="environment" hidden onchange="this.form.querySelector('.vname').textContent=this.files[0]?this.files[0].name:'';this.form.file.value=''">
      <span class="vname xs muted" style="overflow-wrap:anywhere"></span></div>
    <div class="grid">
      <div class="f"><label for="va-${k}">Angle</label><select id="va-${k}" name="angle" required><option value="" selected disabled>Choisir…</option><option value="De face">De face (face à toi)</option><option value="Down-the-line">Dans l'axe (derrière toi)</option><option>Autre</option></select></div>
      <div class="f"><label for="vc-${k}">Club</label><input id="vc-${k}" name="club" data-keep placeholder="Ex. fer 7"></div>
      <div class="f full"><label for="vm-${k}">Ce que tu veux qu'on regarde</label><textarea id="vm-${k}" name="comment" data-keep placeholder="Ex. chemin de club à la transition"></textarea></div>
    </div>
    <label class="row small" style="color:var(--ink)"><input type="checkbox" name="ask" checked style="width:auto"> Demander l'analyse à Claude</label>
    <div class="upl stack" hidden style="gap:4px"><div class="progress"><span></span></div><div class="row between xs muted"><span class="upl-t">Préparation…</span><button type="button" class="btn ghost sm" data-act="upload-cancel">Annuler</button></div><span class="upl-h xs muted"></span></div>
    <div><button class="btn navy sm" type="submit">Envoyer la vidéo</button></div></form>`;
}
function vVideos() {
  const f = S.vidFilter; let l = [...S.data.videos].sort(byDateDesc);
  if (f === "req") l = l.filter(v => v.analysis && v.analysis.status === "requested"); if (f === "done") l = l.filter(v => v.analysis && v.analysis.status === "done");
  const n = S.data.videos.length;
  const body = `<section class="view">
  ${n ? `<div class="chips">${[["all", "Toutes"], ["req", "En attente"], ["done", "Analysées"]].map(([k, lab]) => `<button data-act="vf" data-f="${k}" aria-pressed="${f === k}">${lab}</button>`).join("")}</div>` : ""}
  ${l.length ? `<div class="vlist">${l.map(v => videoRow(v, true)).join("")}</div>` : n ? `<p class="small muted">Aucune vidéo dans ce filtre.</p>` : emptyBox("Aucune vidéo", "Ajoute une vidéo ci-dessous ou depuis une séance : l'analyse du coach arrive le soir même.")}
  ${canEdit() ? `<details class="card addvid"${n ? "" : " open"}><summary>+ Ajouter une vidéo</summary><div style="margin-top:10px">${videoForm("free:none", "free")}</div></details>` : ""}</section>`;
  return { back: ["#/plus", "Plus"], title: "Vidéos", body };
}


/* ---------- Journal : toutes les activités, horodatées ---------- */
const J_KINDS = [["plan", "Séances du plan", "cal"], ["free", "Entraînements libres", "dumb"], ["round", "Parties", "flag"], ["lesson", "Cours", "user"], ["video", "Vidéos et analyses", "video"], ["result", "Résultats d'exercices", "chart"], ["note", "Notes et documents", "note"]];
function stampOf(o) {   // horodatage réel de la saisie (at, sinon createdAt Firestore)
  const t = o.at || o.createdAt; if (!t) return null;
  const d = typeof t === "string" ? new Date(t) : t.toDate ? t.toDate() : t.seconds ? new Date(t.seconds * 1000) : null;
  return d && !isNaN(d) ? d : null;
}
function refTarget(ref) {
  const [t, id] = String(ref || "").split(":");
  if (t === "plan") { const x = S.plan.sessions.find(y => y.id === id); return x ? ["#/seance/" + id, "Séance n° " + x.n] : null; }
  if (t === "drill") { const d = S.drills[id]; return d ? ["#/exercice/" + id, d.name] : null; }
  if (t === "free" && id !== "none") return ["#/entrainement/" + id, "Entraînement libre"];
  if (t === "video") return ["#/video/" + id, "Vidéo"];
  return null;
}
function journal() {
  const a = [], push = (k, o, date, title, sub, href) => { if (!date) return; const st = stampOf(o); a.push({ k, date, st, title, sub, href, key: date + "T" + (st ? st.toISOString().slice(11, 19) : "00:00:00") }); };
  for (const c of completions()) {
    if (c.free) { const f = S.data.sessions.find(x => "free:" + x._id === c._id); if (f) push("free", f, f.date, (f.content || "Entraînement libre").split("\n")[0], `${n0(f.duration)} min${f.rating ? ` · ${f.rating}/5` : ""}`, "#/entrainement/" + f._id); continue; }
    const x = S.plan.sessions.find(y => y.id === c.session); if (!x) continue;
    push("plan", c, c.date, `${x.n ? "n° " + x.n + " · " : ""}${x.title}`, `${c.status === "Partielle" ? "Partielle" : "Faite"} · ${n0(c.actualMin ?? x.duration)} min${c.rating ? ` · ${c.rating}/5` : ""}`, "#/seance/" + x.id);
  }
  for (const r of S.data.rounds) { const c = roundCalc(r); push("round", r, r.date, r.course || "Partie", c.n ? `${c.score} (${sgn(c.score - c.par)}) · ${c.n} trous` : "Carte", "#/partie/" + r._id); }
  for (const l of S.data.lessons) push("lesson", l, l.date, l.theme || "Cours", `Cours${l.pro ? " · " + l.pro : ""}`, "#/cours/" + l._id);
  for (const v of S.data.videos) {
    push("video", v, v.date, `${angleLabel(v.angle)}${v.club ? " · " + v.club : ""}`, "Vidéo ajoutée", "#/video/" + v._id);
    const an = v.analysis || {}; if (an.status === "done" && an.at) { push("video", { at: an.at }, String(an.at).slice(0, 10), `Analyse · ${angleLabel(v.angle)}${v.club ? " · " + v.club : ""}`, "Analyse du coach", "#/video/" + v._id);
      const e = a[a.length - 1]; if (e) { e.summary = an.text || (an.summary || "").split(/(?<=\.)\s/)[0] || ""; e.axes = (an.fix || []).map(f => f.title).filter(Boolean); } }
  }
  for (const r of S.data.drillResults) { const d = S.drills[r.drill]; if (d) push("result", r, r.date, d.name, resultLine(d, r) || "Résultat", "#/exercice/" + d.id); }
  for (const n of S.data.notes) { const t = refTarget(n.ref); const st = stampOf(n); push("note", n, n.date || (st && iso(st)), t ? t[1] : "Note", (n.files || []).length ? `${n.files.length} fichier${n.files.length > 1 ? "s" : ""}${n.text ? " · " + n.text.slice(0, 60) : ""}` : (n.text || "").slice(0, 80), t ? t[0] : "#/journal"); }
  return a.sort((x, y) => y.key.localeCompare(x.key));
}
function journalChart(list) {   // activités par semaine, 12 dernières semaines
  const W = 340, H = 96, L = 4, R = 4, T = 14, B = 18, N = 12, mon = d => { const x = D(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return iso(x); };
  const w0 = mon(iso()), weeks = Array.from({ length: N }, (_, i) => { const x = D(w0); x.setDate(x.getDate() - 7 * (N - 1 - i)); return iso(x); });
  const cnt = weeks.map(w => list.filter(e => mon(e.date) === w).length), mx = Math.max(3, ...cnt), bw = (W - L - R) / N;
  let g = "";
  weeks.forEach((w, i) => { const h = (H - T - B) * cnt[i] / mx, x = L + i * bw + 3, y = H - B - h;
    g += `<rect x="${x}" y="${y}" width="${bw - 6}" height="${Math.max(h, cnt[i] ? 2 : 1)}" rx="2" fill="${i === N - 1 ? "#0f2340" : cnt[i] ? "#6b7280" : "#e5e7eb"}"/>`;
    if (cnt[i]) g += `<text x="${x + (bw - 6) / 2}" y="${y - 3}" text-anchor="middle" font-size="10" fill="#6b7280">${cnt[i]}</text>`;
    if (i % 3 === 0 || i === N - 1) g += `<text x="${i === N - 1 ? x + bw - 6 : x + (bw - 6) / 2}" y="${H - 4}" text-anchor="${i === N - 1 ? "end" : "middle"}" font-size="10" fill="#6b7280">${i === N - 1 ? "cette sem." : D(w).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }).replace(".", "")}</text>`; });
  return `<svg viewBox="0 0 ${W} ${H}" style="display:block;width:100%;height:auto" role="img" aria-label="Activités par semaine sur 12 semaines">${g}</svg>`;
}
function vJournal() {
  const all = journal(), sel = S.jSel, l = sel.length ? all.filter(e => sel.includes(e.k)) : all;
  const m0 = iso().slice(0, 7), pm = (() => { const x = D(iso()); x.setDate(1); x.setMonth(x.getMonth() - 1); return iso(x).slice(0, 7); })();
  const nM = l.filter(e => e.date.slice(0, 7) === m0).length, nP = l.filter(e => e.date.slice(0, 7) === pm).length;
  const ic = Object.fromEntries(J_KINDS.map(k => [k[0], k[2]])), lab = Object.fromEntries(J_KINDS.map(k => [k[0], k[1]]));
  let cur = "", rows = "";
  for (const e of l.slice(0, S.jMax)) {
    const mo = e.date.slice(0, 7); if (mo !== cur) { if (cur) rows += `</div>`; cur = mo; const n = l.filter(x => x.date.slice(0, 7) === mo).length;
      rows += `<div class="sec"><span>${D(mo + "-01").toLocaleDateString("fr-FR", { month: "long", year: "numeric" })} · ${n}</span></div><div class="jlist">`; }
    const hr = e.st && iso(e.st) === e.date ? e.st.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : "";
    rows += `<a class="jrow" href="${e.href}"><span class="jd"><b>${D(e.date).getDate()}</b><small>${D(e.date).toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "")}</small></span><span class="jic" title="${esc(lab[e.k])}">${icon(ic[e.k])}</span><span class="jt"><span class="nm">${esc(e.title)}</span>${e.summary ? `<span class="jsum">${esc(e.summary)}</span>${e.axes && e.axes.length ? `<span class="jax">À travailler : ${e.axes.map(esc).join(" · ")}</span>` : ""}` : `<span class="mt">${esc(e.sub)}</span>`}</span><span class="jh">${hr}</span></a>`;
  }
  if (cur) rows += `</div>`;
  const body = `<section class="view">
  <div class="card"><div class="row between"><span class="small"><b class="jn">${nM}</b> activité${nM > 1 ? "s" : ""} ce mois-ci</span><span class="xs muted">${nP} le mois dernier</span></div>${journalChart(l)}</div>
  <div class="ddrow">${dd("jk", "Activité", J_KINDS.map(k => [k[0], k[1], all.filter(e => e.k === k[0]).length]), sel)}</div>
  ${l.length ? rows : emptyBox("Aucune activité", "Séances, parties, cours, vidéos, résultats et notes apparaîtront ici, du plus récent au plus ancien.")}
  ${l.length > S.jMax ? `<button class="btn ghost wide" data-act="j-more">Afficher plus (${l.length - S.jMax})</button>` : ""}
  </section>`;
  return { back: ["#/plus", "Plus"], title: "Journal", body };
}


/* ---------- Import Excel / CSV : parties et entraînements ---------- */
const nrm = x => String(x ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9<]/g, "");
const IMP_R = { partie: "pid", carte: "pid", date: "date", parcours: "course", golf: "course", type: "type", repere: "tee", tee: "tee", cr: "cr", slope: "slope", trou: "hole", par: "par", score: "score", coups: "score", putts: "putts", fairway: "fw", fw: "fw", "<2mrates": "short", "putts<2mrates": "short", "2mrates": "short", penalites: "pen", notes: "notes" };
const IMP_S = { date: "date", dureemin: "duration", duree: "duration", types: "tags", type: "tags", contenu: "content", mesureresultat: "result", mesure: "result", resultat: "result", qualite: "rating", sensationsremarques: "notes", remarques: "notes", sensations: "notes" };
const IMP_H = { date: "date", trous: "holes", nbtrous: "holes", nombredetrous: "holes", trousjoues: "holes", golf: "course", parcours: "course", notes: "notes", commentaire: "notes", commentaires: "notes" };
const R_TYPES = ["Compétition", "Partie qualificative", "Partie amicale", "Entraînement sur le parcours"];
function loadXLSX() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = "js/vendor/xlsx.full.min.js"; sc.onload = () => res(window.XLSX); sc.onerror = () => rej(new Error("Lecteur Excel indisponible")); document.head.appendChild(sc); });
}
function impDate(v) {
  if (v == null || v === "") return null;
  if (v instanceof Date) { if (isNaN(v)) return null; const d = new Date(v.getTime() + 12 * 3600e3); return iso(d); }
  if (typeof v === "number" && window.XLSX) { const c = XLSX.SSF.parse_date_code(v); return c ? `${c.y}-${String(c.m).padStart(2, "0")}-${String(c.d).padStart(2, "0")}` : null; }
  const t = String(v).trim(); let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = t.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/); if (m) { const y = m[3].length === 2 ? "20" + m[3] : m[3]; return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; }
  return null;
}
const impNum = v => { if (v == null || v === "") return null; const n = Number(String(v).replace(",", ".").trim()); return isFinite(n) ? n : NaN; };
function impFw(v) { const t = nrm(v); if (!t) return null; if (/^(t|touche|y|oui|x|ok|1)$/.test(t)) return "Y"; if (/^(g|gauche|l|left)$/.test(t)) return "L"; if (/^(d|droite|r|right)$/.test(t)) return "R"; return undefined; }
function impTags(v) {
  const out = [], bad = [];
  for (const p of String(v ?? "").split(/[,;\/+]| et /).map(x => x.trim()).filter(Boolean)) {
    const t = nrm(p), m = TAGS.find(x => nrm(x) === t) || (/physi|muscu|mobil/.test(t) ? "Physique" : /driv|drive|bois ?1/.test(t) ? "Driving" : /long|fer|bois|hybr/.test(t) ? "Long jeu" : /wedg|pitch/.test(t) ? "Wedging" : /chip|approche/.test(t) ? "Chipping" : /bunk|sable/.test(t) ? "Bunker" : /putt/.test(t) ? "Putting" : null);
    if (m) { if (!out.includes(m)) out.push(m); } else bad.push(p);
  }
  return { tags: out, bad };
}
function impTable(rows, map, key) {   // repère la ligne d'en-tête, renvoie des objets clés internes + n° de ligne Excel
  const hi = rows.slice(0, 8).findIndex(r => (r || []).some(c => map[nrm(c)] === key)); if (hi < 0) return null;
  const cols = rows[hi].map(c => map[nrm(c)] || null), out = [];
  rows.slice(hi + 1).forEach((r, i) => { if (!r || r.every(c => c == null || String(c).trim() === "")) return; const o = { _line: hi + i + 2 }; cols.forEach((k, j) => { if (k && o[k] == null) o[k] = r[j]; }); out.push(o); });
  return out;
}
function parseImport(wb) {
  const res = { rounds: [], sessions: [], hist: [], sheets: [] };
  for (const name of wb.SheetNames) {
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: true, defval: null });
    const R = impTable(rows, IMP_R, "hole");
    if (R) {
      res.sheets.push(name); const by = new Map(); let last = null;
      for (const o of R) {
        const help = !impDate(o.date) && o.date != null && isNaN(impNum(o.hole)); if (help) continue;   // ligne d'aide du modèle
        const pid = o.pid != null && String(o.pid).trim() !== "" ? String(o.pid).trim() : last; last = pid;
        const k = pid ?? "?"; if (!by.has(k)) by.set(k, { pid: k, lines: [], holes: [], errs: [] }); const g = by.get(k); g.lines.push(o._line);
        for (const f of ["date", "course", "type", "tee", "cr", "slope", "notes"]) if (g[f] == null && o[f] != null && String(o[f]).trim() !== "") g[f] = o[f];
        const n = impNum(o.hole), par = impNum(o.par), sc = impNum(o.score), pu = impNum(o.putts), fw = impFw(o.fw), sh = impNum(o.short), pen = impNum(o.pen), L = `ligne ${o._line}`;
        if (!Number.isInteger(n) || n < 1 || n > 18) { g.errs.push(`${L} : n° de trou invalide`); continue; }
        if (!Number.isInteger(par) || par < 3 || par > 6) { g.errs.push(`${L} : par invalide`); continue; }
        if (!Number.isInteger(sc) || sc < 1 || sc > 15) { g.errs.push(`${L} : score invalide`); continue; }
        if (pu != null && (!Number.isInteger(pu) || pu < 0 || pu > sc)) { g.errs.push(`${L} : putts invalides`); continue; }
        if (fw === undefined) { g.errs.push(`${L} : fairway « ${o.fw} » (Touché, Gauche ou Droite)`); continue; }
        if (g.holes.some(h => h.n === n)) { g.errs.push(`${L} : trou ${n} en double`); continue; }
        g.holes.push({ n, par, score: sc, putts: pu, fw: par >= 4 ? fw : null, short: Number.isFinite(sh) ? sh : 0, pen: Number.isFinite(pen) ? pen : 0 });
      }
      for (const g of by.values()) {
        g.date = impDate(g.date); g.course = g.course != null ? String(g.course).trim() : ""; g.holes.sort((a, b) => a.n - b.n);
        g.type = R_TYPES.find(t => nrm(t) === nrm(g.type)) || "Compétition"; g.tee = g.tee != null ? String(g.tee).trim() : null;
        g.cr = Number.isFinite(impNum(g.cr)) ? impNum(g.cr) : null; g.slope = Number.isFinite(impNum(g.slope)) ? impNum(g.slope) : null;
        if (!g.date) g.errs.unshift("date manquante ou illisible"); if (!g.course) g.errs.unshift("parcours manquant"); if (!g.holes.length) g.errs.unshift("aucun trou valide");
        g.dup = !!(g.date && g.course && S.data.rounds.some(r => r.date === g.date && nrm(r.course) === nrm(g.course)));
        res.rounds.push(g);
      }
      continue;
    }
    const E = impTable(rows, IMP_S, "duration");
    if (E) {
      res.sheets.push(name);
      for (const o of E) {
        const d = impDate(o.date), du = impNum(o.duration); if (!d && isNaN(du)) continue;   // ligne d'aide
        const errs = [], { tags, bad } = impTags(o.tags), rt = impNum(o.rating);
        if (!d) errs.push("date manquante ou illisible"); if (!(du > 0 && du < 1000)) errs.push("durée invalide");
        if (!tags.length) errs.push("type manquant"); if (bad.length) errs.push(`type inconnu : ${bad.join(", ")}`);
        if (rt != null && !(Number.isInteger(rt) && rt >= 1 && rt <= 5)) errs.push("qualité de 1 à 5");
        const txt = k => o[k] != null ? String(o[k]).trim() : "";
        const x = { line: o._line, date: d, duration: du, tags, content: txt("content"), result: txt("result"), rating: rt != null && !isNaN(rt) ? String(rt) : "", notes: txt("notes"), errs };
        if (!x.content) x.content = tags.join(" · ") + (x.notes ? " — " + x.notes.split("\n")[0].slice(0, 80) : "");
        x.dup = !!(d && S.data.sessions.some(f => f.date === d && Number(f.duration) === du && nrm(f.content) === nrm(x.content)));
        res.sessions.push(x);
      }
      continue;
    }
    const Hh = impTable(rows, IMP_H, "holes");
    if (Hh) {
      res.sheets.push(name); const prevH = (S.profile && S.profile.playHistory) || [];
      for (const o of Hh) {
        const d = impDate(o.date), h = impNum(o.holes); if (!d && isNaN(h)) continue;   // ligne d'aide
        const errs = []; if (!d) errs.push("date manquante ou illisible"); if (!(Number.isInteger(h) && h >= 1 && h <= 36)) errs.push("nombre de trous invalide");
        const x = { line: o._line, date: d, holes: h, course: o.course != null ? String(o.course).trim() : "", notes: o.notes != null ? String(o.notes).trim() : "", errs };
        x.dup = !!(d && (prevH.concat(res.hist.filter(y => !y.errs.length)).some(y => y.date === d && Number(y.holes) === h && nrm(y.course) === nrm(x.course) && nrm(y.notes) === nrm(x.notes))));
        res.hist.push(x);
      }
    }
  }
  return res;
}
async function saveImportedRound(g) {
  const cName = g.course; let c = S.data.courses.find(x => nrm(x.name) === nrm(cName)), courseId = c ? c._id : null;
  const pars = c && c.pars ? c.pars.slice() : Array(18).fill(null); for (const h of g.holes) pars[h.n - 1] = h.par;
  if (courseId) await Store.set("courses", courseId, { name: c.name, pars }, true); else courseId = await Store.add("courses", { name: cName, pars });
  const calc = roundCalc({ holesData: g.holes });
  await Store.add("rounds", { date: g.date, type: g.type, courseId, course: c ? c.name : cName, holesCount: g.holes.length, startHole: g.holes[0].n, holesData: g.holes, cost: "", notes: g.notes ? String(g.notes) : "",
    tee: g.tee || null, cr: g.cr, slope: g.slope, catalogId: null, imported: true,
    diff: calc.n === 18 && g.cr && g.slope ? Math.round(113 / g.slope * (calc.score - g.cr) * 10) / 10 : null,
    score: calc.score, par: calc.par, putts: calc.putts, fwHit: calc.fwHit, fwPoss: calc.fwPoss, missL: calc.missL, missR: calc.missR, gir: calc.gir, scr: calc.scr, scrOpp: calc.scrOpp, three: calc.three, short: calc.short, pen: calc.pen });
}
async function readImportFile(file) {
  S.imp = { name: file.name, busy: true }; render();
  try {
    const X = await loadXLSX(), buf = await file.arrayBuffer();
    const wb = X.read(buf, { type: "array", cellDates: true, codepage: 65001, raw: /\.csv$/i.test(file.name) });
    const r = parseImport(wb); S.imp = { name: file.name, ...r };
    if (!r.sheets.length) S.imp.fatal = "Aucun onglet reconnu : il faut une colonne « Trou » (parties) ou « Durée (min) » (entraînements). Pars du modèle.";
  } catch (e) { console.error(e); S.imp = { name: file.name, fatal: "Fichier illisible : " + (e.message || e) }; }
  render();
}
function vImport() {
  const I = S.imp, okR = I && I.rounds ? I.rounds.filter(g => !g.errs.length && !g.dup) : [], okS = I && I.sessions ? I.sessions.filter(x => !x.errs.length && !x.dup) : [], okH = I && I.hist ? I.hist.filter(x => !x.errs.length && !x.dup) : [];
  const nH = ((S.profile && S.profile.playHistory) || []).length, plH = n => `${n} partie${n > 1 ? "s" : ""} d'historique`;
  const st = o => o.errs.length ? `<span class="pill warn">à corriger</span>` : o.dup ? `<span class="pill">déjà présente</span>` : `<span class="pill ok">prête</span>`;
  const errs = o => o.errs.length ? `<span class="ie">${o.errs.map(esc).join(" · ")}</span>` : "";
  let prev = "";
  if (I && I.busy) prev = `<p class="small muted">Lecture de ${esc(I.name)}…</p>`;
  else if (I && I.fatal) prev = `<div class="card"><p class="small">${esc(I.fatal)}</p></div>`;
  else if (I && I.done) prev = `<div class="card stack"><p class="small">Import terminé : ${I.done.r} partie${I.done.r > 1 ? "s" : ""}, ${I.done.s} entraînement${I.done.s > 1 ? "s" : ""}${I.done.h ? " et " + plH(I.done.h) : ""} ajoutés.</p><div class="row">${I.done.h ? `<a class="btn ghost sm" href="#/tableau">Voir l'activité</a>` : ""}${I.done.r ? `<a class="btn ghost sm" href="#/parties">Voir les parties</a>` : ""}<a class="btn ghost sm" href="#/journal">Voir le journal</a></div></div>`;
  else if (I && I.sheets) {
    prev = `<div class="card stack"><div class="row between"><span class="small">${esc(I.name)}</span><button class="btn ghost sm" data-act="imp-reset">Annuler</button></div>
    ${I.rounds.length ? `<div class="sec"><span>Parties · ${I.rounds.length}</span></div><div class="ilist">${I.rounds.map(g => { const c = g.holes.length ? roundCalc({ holesData: g.holes }) : null;
      return `<div class="irow"><span class="it"><span class="nm">${g.date ? fmtD(g.date) : "—"} · ${esc(g.course || "?")}</span><span class="mt">${c ? `${c.score} (${sgn(c.score - c.par)}) · ${c.n} trou${c.n > 1 ? "s" : ""}` : ""}${g.tee ? " · " + esc(g.tee) : ""}</span>${errs(g)}</span>${st(g)}</div>`; }).join("")}</div>` : ""}
    ${I.sessions.length ? `<div class="sec"><span>Entraînements · ${I.sessions.length}</span></div><div class="ilist">${I.sessions.map(x => `<div class="irow"><span class="it"><span class="nm">${x.date ? fmtD(x.date) : "—"} · ${Number.isFinite(x.duration) ? n0(x.duration) + " min" : "?"} · ${esc(x.tags.join(", ") || "?")}</span><span class="mt">${esc(x.content)}</span>${errs(x)}</span>${st(x)}</div>`).join("")}</div>` : ""}
    ${I.hist.length ? `<div class="sec"><span>Historique sans carte · ${I.hist.length} · ${n0(okH.reduce((a, x) => a + x.holes, 0))} trous</span></div><div class="ilist">${I.hist.map(x => `<div class="irow"><span class="it"><span class="nm">${x.date ? fmtD(x.date) : "—"} · ${Number.isFinite(x.holes) ? x.holes + " trous" : "?"}${x.course ? " · " + esc(x.course) : ""}</span>${x.notes ? `<span class="mt">${esc(x.notes)}</span>` : ""}${errs(x)}</span>${st(x)}</div>`).join("")}</div>` : ""}
    ${!I.rounds.length && !I.sessions.length && !I.hist.length ? `<p class="small muted">Le fichier ne contient aucune ligne remplie.</p>` : ""}
    ${okR.length + okS.length + okH.length ? `<button class="btn wide" data-act="imp-go">Importer ${[okR.length ? `${okR.length} partie${okR.length > 1 ? "s" : ""}` : "", okS.length ? `${okS.length} entraînement${okS.length > 1 ? "s" : ""}` : "", okH.length ? plH(okH.length) : ""].filter(Boolean).join(" et ")}</button>` : ""}
    ${I.rounds.concat(I.sessions, I.hist).some(o => o.errs.length || o.dup) ? `<p class="xs muted">Les lignes « à corriger » ou « déjà présentes » ne sont pas importées. Corrige le fichier et recharge-le si besoin.</p>` : ""}</div>`;
  }
  const body = `<section class="view">
  <div class="card stack"><h2>1. Modèle Excel</h2><p class="small muted">Un onglet « Parties » (une ligne par trou) et un onglet « Entraînements » (une ligne par séance). Mode d'emploi dans l'onglet « Lisez-moi ».</p>
  <p class="small muted">Historique sans carte : un onglet avec les colonnes Date, Trous (nombre de trous joués), Golf, Notes. Il alimente les trous joués de l'accueil, sans toucher aux statistiques de score.</p>
  <a class="btn ghost sm" href="data/modele-import.xlsx" download="Modele import Golf Mid-Am.xlsx">${icon("doc", "flex:none")} Télécharger le modèle</a></div>
  ${canEdit() ? `<div class="card stack"><h2>2. Importer le fichier</h2><p class="small muted">.xlsx ou .csv. Un aperçu s'affiche avant tout enregistrement ; les doublons sont écartés.</p>
  <label class="btn sm filebtn">${icon("imp", "flex:none")} Choisir un fichier<input type="file" id="imp-file" accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" hidden></label>${nH ? `<div class="row between" style="align-items:center"><span class="small muted">Historique enregistré : ${plH(nH)}</span><button class="btn ghost sm" data-act="imp-hist-clear">Effacer</button></div>` : ""}</div>${prev}` : `<p class="small muted">Import réservé au propriétaire du compte.</p>`}
  </section>`;
  return { back: ["#/plus", "Plus"], title: "Import", body };
}

/* ---------- Plus : entraînements libres, cours, vidéos ---------- */
function vPlus() {
  const pend = S.data.videos.filter(v => v.analysis && v.analysis.status === "requested").length;
  const it = (href, ic, col, t, s) => `<a href="${href}"><span class="ic" style="background:${col}">${icon(ic)}</span><span>${t}<small>${s}</small></span></a>`;
  const body = `<section class="view"><div class="card menu">
    ${it("#/journal", "hist", "#374151", "Journal", `${journal().length} activités horodatées`)}
    ${it("#/import", "imp", "#4b5563", "Import", "Parties et entraînements depuis Excel")}
    ${it("#/entrainements", "dumb", "#2c5aa0", "Entraînements libres", `${S.data.sessions.length} séance${S.data.sessions.length > 1 ? "s" : ""} hors plan`)}
    ${it("#/cours", "user", "#a0612f", "Cours avec le pro", `${S.data.lessons.length} cours saisi${S.data.lessons.length > 1 ? "s" : ""}`)}
    ${it("#/videos", "video", "#c8372d", "Vidéos et analyses", pend ? `${pend} en attente d'analyse` : `${S.data.videos.length} vidéo${S.data.videos.length > 1 ? "s" : ""}`)}
    ${it("#/parties/perf", "chart", "#0f2340", "Performance détaillée", "Carte par parcours")}
    ${DEMO ? "" : `<button data-act="logout"><span class="ic" style="background:#7d7462">${icon("out")}</span><span>Se déconnecter<small>${esc(S.user.email || "")}</small></span></button>`}
  </div>${domainBars()}</section>`;
  return { kicker: "Suivi", title: "Plus", body };
}
function domainBars() {
  const since = iso(new Date(Date.now() - 60 * 864e5)); const pr = practiceLog().filter(p => p.date >= since && p.date <= iso()); if (!pr.length) return "";
  const m = {}; for (const p of pr) { const ks = p.tags && p.tags.length ? p.tags : ["Autre"]; for (const k of ks) m[k] = (m[k] || 0) + (p.min || 0) / ks.length; }
  const tot = Object.values(m).reduce((a, b) => a + b, 0) || 1;
  return `<div class="card"><h2>Répartition 60 jours · ${n1(tot / 60)} h</h2><div class="hbars">${Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="hbar"><span>${esc(k)}</span><div class="bar"><span style="width:${(v / tot * 100).toFixed(1)}%;background:${TAG_COLOR[k] || "#7d7462"}"></span></div><span class="t">${n0(v / tot * 100)} %</span></div>`).join("")}</div></div>`;
}
function vEntrainements() {
  let l = [...S.data.sessions].sort(byDateDesc).filter(s => tagMatch(freeTags(s)));
  const body = `<section class="view">${canEdit() ? `<button class="btn wide" data-act="form" data-kind="session">+ Entraînement libre</button>` : ""}
  <div class="ddrow">${typeDD()}</div>
  ${l.length ? `<div class="card"><div class="list">${l.map(s => `<a class="item" href="#/entrainement/${s._id}"><div class="head"><span class="small muted">${fmtD(s.date)} · ${n0(s.duration)} min${s.rating ? ` · ${s.rating}/5` : ""}</span>${tagsHtml(freeTags(s))}</div><p class="small pre">${esc(s.content)}</p>${s.result ? `<p class="small"><span class="muted">Mesure : </span>${esc(s.result)}</p>` : ""}</a>`).join("")}</div></div>`
    : emptyBox("Aucun entraînement libre", "Les séances hors plan (practice improvisé, parcours d'entraînement) se notent ici.")}</section>`;
  return { back: ["#/plus", "Plus"], title: "Entraînements libres", body };
}
function vEntrainement(p) {
  const s = S.data.sessions.find(x => x._id === p[1]); if (!s) return S.loaded ? emptyBox("Entraînement introuvable", "", `<a class="btn ghost sm" href="#/entrainements">Retour</a>`) : `<p class="muted">Chargement…</p>`;
  const body = `<section class="view">
  <div class="meta"><span>${fmtD(s.date)}</span><span>·</span><span>${n0(s.duration)} min</span>${s.rating ? `<span>· qualité ${s.rating}/5</span>` : ""}${tagsHtml(freeTags(s))}${canEdit() ? `<button class="btn ghost sm" data-act="form" data-kind="session" data-id="${s._id}">Modifier</button>` : ""}</div>
  <div class="card"><p class="pre">${esc(s.content)}</p>${s.result ? `<p class="small" style="margin-top:6px"><span class="muted">Mesure : </span>${esc(s.result)}</p>` : ""}${s.notes ? `<p class="small muted pre" style="margin-top:6px">${esc(s.notes)}</p>` : ""}</div>
  ${notesBlock("free:" + s._id)}${videosBlock("free:" + s._id)}</section>`;
  return { back: ["#/entrainements", "Entraînements libres"], title: esc(freeTags(s).join(" · ") || s.domain || "Entraînement"), body };
}
function vCours(p) {
  const one = p && p[1], l = [...S.data.lessons].sort(byDateDesc).filter(x => !one || x._id === one);
  const body = `<section class="view">${canEdit() && !one ? `<button class="btn wide" data-act="form" data-kind="lesson">+ Cours avec le pro</button>` : ""}
  ${l.length ? l.map(s => `<div class="card stack"><div class="row between"><h3>${esc(s.theme)}</h3><span class="small muted">${fmtD(s.date)}${s.pro ? " · " + esc(s.pro) : ""}</span></div>
  ${s.findings ? `<p class="small pre"><span class="lbl">Constats</span><br>${esc(s.findings)}</p>` : ""}${s.drills ? `<p class="small pre"><span class="lbl">Consignes</span><br>${esc(s.drills)}</p>` : ""}${s.toWork ? `<p class="small pre"><span class="lbl">À travailler</span><br>${esc(s.toWork)}</p>` : ""}
  <div class="row">${s.video ? `<a class="small" href="${esc(s.video)}" target="_blank" rel="noopener">Vidéo ↗</a>` : ""}${canEdit() ? `<button class="btn ghost sm" data-act="form" data-kind="lesson" data-id="${s._id}">Modifier</button>` : ""}</div></div>`).join("")
    : emptyBox("Aucun cours saisi", "Après chaque cours : thème, constats du pro, consignes et ce qui doit être travaillé.")}</section>`;
  return { back: one ? ["#", "Retour"] : ["#/plus", "Plus"], title: one ? "Cours" : "Cours avec le pro", body };
}

/* ---------- Parties (UX Club-house) ---------- */
function partiesNav(sub) { return `<div class="chips"><a href="#/parties" ${!sub ? 'aria-current="page"' : ""}>Cartes</a><a href="#/parties/stats" ${sub === "stats" ? 'aria-current="page"' : ""}>Stats</a><a href="#/parties/perf" ${sub === "perf" ? 'aria-current="page"' : ""}>Détail par trou</a></div>`; }
function vParties(p) {
  if (p[1] === "perf") return vPerf();
  if (p[1] === "stats") return vStats();
  const l = [...S.data.rounds].sort(byDateDesc);
  const body = `<section class="view">${partiesNav()}
  ${canEdit() ? draftCard() : ""}
  ${canEdit() ? (S.draft && !S.draft.id ? `<button class="btn ghost wide" data-act="draft-new">+ Nouvelle carte (abandonne la carte en cours)</button>` : `<a class="btn wide" href="#/partie/new">+ Nouvelle carte</a>`) : ""}
  ${l.length ? l.map(r => { const c = roundCalc(r); return `<a class="card" href="#/partie/${r._id}"><div class="row between"><h3 class="serif" style="font-size:17px">${esc(r.course)}</h3><span class="serif" style="font-size:20px;font-weight:700">${c.score} <span class="small muted">${sgn(c.score - c.par)}</span></span></div>
    <div class="meta"><span>${fmtD(r.date)}</span><span>·</span><span>${esc(r.type || "")}</span><span>·</span><span>${c.n} trous</span></div>
    ${miniCard(r)}
    <div class="meta"><span>${c.puttsN ? c.putts + " putts" : ""}</span><span>FW ${c.fwPoss ? c.fwHit + "/" + c.fwPoss : "—"}</span><span>GIR ${c.gir}/${c.n}</span><span>Scr. ${c.scrOpp ? c.scr + "/" + c.scrOpp : "—"}</span>${c.short ? `<span>${c.short} putt${c.short > 1 ? "s" : ""} &lt; 2 m ratés</span>` : ""}</div></a>`; }).join("")
    : emptyBox("Aucune carte saisie", "Saisis ta prochaine partie trou par trou, sur le parcours ou après.")}
  </section>`;
  return { kicker: "Cartes de score", title: "Parties", body };
}
function miniCard(r) {
  const hs = (r.holesData || []).slice().sort((a, b) => a.n - b.n);
  return `<div class="holestrip"><table><tr><th class="l">Trou</th>${hs.map(h => `<th>${h.n}</th>`).join("")}</tr><tr><td class="l">Score</td>${hs.map(h => `<td>${scoreCell(h.score, h.par || 4, true)}</td>`).join("")}</tr></table></div>`;
}
function scoreCell(score, par, small) {
  if (score == null) return `<span class="muted">·</span>`; const d = score - par; const c = d <= -2 ? "b2" : d === -1 ? "b1" : d === 1 ? "p1" : d >= 2 ? "p2" : "";
  return `<span class="sc ${c}" ${small ? 'style="width:22px;height:22px;font-size:12px"' : ""}>${score}</span>`;
}
function avgCell(avg, par) {
  if (avg == null) return "—"; const d = avg - par; const c = d < -0.05 ? "b1" : d >= 1 ? "p2" : d >= 0.5 ? "p1" : "";
  return `<span class="sc ${c}" style="width:auto;min-width:30px;height:26px;padding:0 3px;font-size:12px">${n1(avg)}</span>`;
}
function scorecardTable(rows, mode, rid) {
  const halves = [rows.filter(r => r.n <= 9), rows.filter(r => r.n > 9)].filter(h => h.length);
  const fwCell = r => mode === "one" ? (r.par < 4 ? `<span class="muted">·</span>` : r.fw === "Y" ? `<span class="dot on"></span>` : r.fw === "L" ? `<span class="miss">G</span>` : r.fw === "R" ? `<span class="miss">D</span>` : "—")
    : (r.fwPoss ? `${pc(r.fwHit / r.fwPoss * 100)}<div class="xs miss">${r.missL ? r.missL + "G " : ""}${r.missR ? r.missR + "D" : ""}</div>` : `<span class="muted">·</span>`);
  const girCell = r => mode === "one" ? (r.score == null ? "—" : `<span class="dot ${r.gir ? "on" : ""}"></span>`) : (r.cnt ? `<span style="display:block;margin:-6px -3px;padding:6px 3px;background:rgba(15,35,64,${(r.gir / r.cnt) * .35})">${pc(r.gir / r.cnt * 100)}</span>` : "—");
  const scrIn = r => `${r.scrS === "na" ? `<span class="muted">–</span>` : r.scr ? "✓" : `<span class="miss">✗</span>`}${r.scrT && r.scrS !== "na" ? `<sub class="sct">${(SCR_T.find(x => x[0] === r.scrT) || [])[2] || ""}</sub>` : ""}`;
  const scrCell = r => mode === "one" ? (r.score == null || r.scrS == null ? `<span class="muted">·</span>` : (rid ? `<button type="button" class="scrb" data-act="scr-flip-round" data-id="${rid}" data-n="${r.n}" title="Toucher : réussi → raté → pas de scrambling">${scrIn(r)}</button>` : scrIn(r))) : (r.scrOpp ? `${r.scr}/${r.scrOpp}` : `<span class="muted">·</span>`);
  return halves.map(h => {
    const sum = k => h.reduce((s, r) => s + (r[k] || 0), 0);
    const totScore = mode === "one" ? (h.every(r => r.score != null) ? sum("score") : "—") : n1(sum("avg"));
    return `<div class="tbl-wrap" style="margin-bottom:10px"><table class="scorecard"><thead><tr><th class="rl">${h[0].n <= 9 ? "Aller" : "Retour"}</th>${h.map(r => `<th>${r.n}</th>`).join("")}<th>Tot.</th></tr></thead><tbody>
    <tr><td class="rl">Par</td>${h.map(r => `<td>${r.par}</td>`).join("")}<td class="tot">${sum("par")}</td></tr>
    <tr><td class="rl">${mode === "one" ? "Score" : "Moyenne"}</td>${h.map(r => `<td>${mode === "one" ? scoreCell(r.score, r.par) : avgCell(r.cnt ? r.avg : null, r.par)}</td>`).join("")}<td class="tot">${totScore}</td></tr>
    <tr><td class="rl">Putts</td>${h.map(r => `<td>${mode === "one" ? (r.putts ?? "—") : (r.cnt ? n1(r.puttsAvg) : "—")}</td>`).join("")}<td class="tot">${mode === "one" ? sum("putts") : n1(sum("puttsAvg"))}</td></tr>
    <tr><td class="rl">Fairway</td>${h.map(r => `<td>${fwCell(r)}</td>`).join("")}<td class="tot">${mode === "one" ? (() => { const o = h.filter(r => r.par >= 4 && r.fw); return o.length ? `${o.filter(r => r.fw === "Y").length}/${o.length}` : ""; })() : ""}</td></tr>
    <tr><td class="rl">GIR</td>${h.map(r => `<td>${girCell(r)}</td>`).join("")}<td class="tot">${mode === "one" ? h.filter(r => r.gir).length : ""}</td></tr>
    <tr><td class="rl">Scrambling</td>${h.map(r => `<td>${scrCell(r)}</td>`).join("")}<td class="tot">${mode === "one" ? (() => { const o = h.filter(r => r.scr != null); return o.length ? `${o.filter(r => r.scr).length}/${o.length}` : ""; })() : ""}</td></tr>
    <tr><td class="rl">&lt; 2 m ratés</td>${h.map(r => `<td>${r.score == null && mode === "one" ? "—" : (r.short ? `<span class="miss">${r.short}</span>` : `<span class="muted">·</span>`)}</td>`).join("")}<td class="tot">${sum("short")}</td></tr>
    </tbody></table></div>`;
  }).join("");
}
function holeRowsOne(r) {
  return (r.holesData || []).slice().sort((a, b) => a.n - b.n).map(h => ({ n: h.n, par: h.par || 4, score: h.score, putts: h.putts, fw: h.fw, gir: holeGir(h), scr: holeScr(h), scrS: scrState(h), scrT: h.scrT || null, scrX: h.scrX || null, short: h.short || 0 }));
}
function holeRowsAvg(rounds, pars) {
  const by = {};
  for (const r of rounds) for (const h of r.holesData || []) { if (h.score == null) continue; const o = by[h.n] = by[h.n] || { n: h.n, par: h.par || pars[h.n - 1] || 4, cnt: 0, sc: 0, pt: 0, ptN: 0, fwPoss: 0, fwHit: 0, missL: 0, missR: 0, gir: 0, scrOpp: 0, scr: 0, short: 0 };
    o.cnt++; o.sc += h.score; if (h.putts != null) { o.pt += h.putts; o.ptN++; }
    if (o.par >= 4 && h.fw) { o.fwPoss++; if (h.fw === "Y") o.fwHit++; if (h.fw === "L") o.missL++; if (h.fw === "R") o.missR++; }
    if (holeGir(h)) o.gir++; { const sc = holeScr(h); if (sc != null) { o.scrOpp++; if (sc) o.scr++; } } o.short += h.short || 0; }
  return Object.values(by).sort((a, b) => a.n - b.n).map(o => ({ ...o, avg: o.sc / o.cnt, puttsAvg: o.ptN ? o.pt / o.ptN : 0 }));
}
function perfKpis(rounds) {
  const st = statsOf(rounds); if (!st) return "";
  const tm = st.missL + st.missR;
  return `<div class="kpis"><div class="kpi"><div class="l">Score / par</div><div class="v">${sgn(st.toPar)}</div><div class="s">ramené à 18 trous</div></div>
  <div class="kpi"><div class="l">Fairways</div><div class="v">${pct(st.fw)}${st.fwO ? `<small> (${st.fwH}/${st.fwO})</small>` : ""}</div><div class="s">${tm ? `ratés ${pc(st.missL / tm * 100)} G · ${pc(st.missR / tm * 100)} D` : "aucun raté"}</div></div>
  <div class="kpi"><div class="l">GIR /18</div><div class="v">${n1(st.gir)}</div><div class="s">scrambling ${pct(st.scr)}${st.scrO ? ` (${st.scrN}/${st.scrO})` : ""}</div>${SCR_T.some(([k]) => st.scrBy[k].o) ? `<div class="s xs">${SCR_T.filter(([k]) => st.scrBy[k].o).map(([k, l]) => `${l} ${st.scrBy[k].n}/${st.scrBy[k].o}`).join(" · ")}</div>` : ""}</div>
  <div class="kpi"><div class="l">Putts /18</div><div class="v">${n1(st.putts)}</div><div class="s">${n1(st.short)} ratés &lt; 2 m · ${n1(st.three)} 3-putts</div></div></div>`;
}
function synthesis(rows, rounds) {
  const st = statsOf(rounds); if (!st) return "";
  const byPar = {}; for (const r of rows) if (r.cnt) { const b = byPar[r.par] = byPar[r.par] || { d: 0, n: 0 }; b.d += (r.avg - r.par) * r.cnt; b.n += r.cnt; }
  const pars = Object.entries(byPar).map(([p, b]) => ({ p, d: b.d / b.n })).sort((a, b) => b.d - a.d);
  const out = [];
  if (pars.length) { const w = pars[0], bst = pars[pars.length - 1]; out.push(`Les <b>par ${w.p}</b> te coûtent <b>${sgn(w.d)}</b> en moyenne${pars.length > 1 ? `, les <b>par ${bst.p}</b> ${sgn(bst.d)}` : ""}.`); }
  const tm = st.missL + st.missR; if (tm >= 3) { const side = st.missL >= st.missR ? "gauche" : "droite"; out.push(`Quand tu manques le fairway, c'est à <b>${side}</b> ${pc(Math.max(st.missL, st.missR) / tm * 100)} du temps.`); }
  const G = gaps(st).filter(g => g.g != null && g.g > 0);
  if (G.length) out.push(`Plus gros écart avec un joueur +2 : <b>${esc(G[0].label.toLowerCase())}</b> (${fmtVal(G[0], G[0].v)} pour ${fmtVal(G[0], G[0].t)}).`);
  else out.push("Tes statistiques sont au niveau des repères d'un joueur +2.");
  return `<div class="card hl"><span class="lbl">Ce que dit ta carte</span><p class="small" style="margin-top:4px;line-height:1.55">${out.join(" ")}</p></div>`;
}
function vPerf() {
  const rounds = S.data.rounds; const courses = [...new Set(rounds.map(r => r.courseId).filter(Boolean))].map(id => S.data.courses.find(c => c._id === id) || { _id: id, name: (rounds.find(r => r.courseId === id) || {}).course || "Parcours" });
  if (!courses.length) return { kicker: "Cartes de score", title: "Performance détaillée", body: `<section class="view">${partiesNav("perf")}${emptyBox("Pas encore de carte", "La carte détaillée apparaît dès la première partie saisie trou par trou.", canEdit() ? `<a class="btn sm" href="#/partie/new">Saisir une carte</a>` : "")}</section>` };
  if (!S.perf.course || !courses.some(c => c._id === S.perf.course)) S.perf.course = courses[0]._id;
  const course = courses.find(c => c._id === S.perf.course); const cr = rounds.filter(r => r.courseId === course._id).sort(byDateDesc);
  if (S.perf.round !== "all" && !cr.some(r => r._id === S.perf.round)) S.perf.round = "all";
  const one = S.perf.round !== "all" ? cr.find(r => r._id === S.perf.round) : null;
  const rows = one ? holeRowsOne(one) : holeRowsAvg(cr, course.pars || []);
  const costly = !one ? rows.filter(r => r.cnt).map(r => ({ n: r.n, d: r.avg - r.par, r })).sort((a, b) => b.d - a.d).slice(0, 3) : [];
  const body = `<section class="view">${partiesNav("perf")}
  <div class="grid" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
    <div class="f"><label for="pf-course">Parcours</label><select id="pf-course" data-act-change="perf-course">${courses.map(c => `<option value="${c._id}" ${c._id === course._id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div>
    <div class="f"><label for="pf-round">Partie</label><select id="pf-round" data-act-change="perf-round"><option value="all">Moyenne · ${cr.length} partie${cr.length > 1 ? "s" : ""}</option>${cr.map(r => `<option value="${r._id}" ${r._id === S.perf.round ? "selected" : ""}>${fmtD(r.date)} · ${roundCalc(r).score}</option>`).join("")}</select></div>
  </div>
  ${perfKpis(one ? [one] : cr)}
  ${scorecardTable(rows, one ? "one" : "avg")}
  <p class="xs muted" style="margin-top:-6px">Cercle rouge : sous le par · carré bleu : au-dessus (double : +1 et plus en moyenne, double bogey sur une partie). Fairway : ● touché, G / D raté. GIR : ● green en régulation.</p>
  ${synthesis(rows, one ? [one] : cr)}
  ${costly.length ? `<div class="card"><h2>Trous les plus coûteux</h2><div class="list">${costly.map(c => `<div class="item"><div class="head"><span><b class="serif">Trou ${c.n}</b> · par ${c.r.par}</span><span class="serif" style="color:var(--red);font-weight:700">${sgn(c.d)}</span></div><p class="small muted">${c.r.fwPoss ? `Fairway ${pc(c.r.fwHit / c.r.fwPoss * 100)} (${c.r.missL} G, ${c.r.missR} D) · ` : ""}GIR ${pc(c.r.gir / c.r.cnt * 100)} · ${n1(c.r.puttsAvg)} putts</p></div>`).join("")}</div></div>` : ""}
  ${one ? `<a class="btn ghost sm" href="#/partie/${one._id}">Ouvrir la carte</a>` : ""}
  </section>`;
  return { kicker: "Cartes de score", title: "Performance détaillée", body };
}
function vPartie(p) {
  if (p[1] === "new" || p[2] === "edit") return vEditor(p);
  const r = S.data.rounds.find(x => x._id === p[1]); if (!r) return S.loaded ? emptyBox("Carte introuvable", "", `<a class="btn ghost sm" href="#/parties">Retour</a>`) : `<p class="muted">Chargement…</p>`;
  const c = roundCalc(r);
  const ord = [...S.data.rounds].sort((a, b) => (a.date || "").localeCompare(b.date || "") || String(a._id).localeCompare(String(b._id))), k = ord.indexOf(r);
  const prev = ord[k - 1], next = ord[k + 1];   // précédente = plus ancienne, suivante = plus récente
  const nav = `<div class="rnav" data-prev="${prev ? prev._id : ""}" data-next="${next ? next._id : ""}">${prev ? `<a class="rn" href="#/partie/${prev._id}" aria-label="Partie précédente">‹</a>` : `<span class="rn off">‹</span>`}<span class="xs muted">Partie ${k + 1} / ${ord.length}</span>${next ? `<a class="rn" href="#/partie/${next._id}" aria-label="Partie suivante">›</a>` : `<span class="rn off">›</span>`}</div>`;
  const body = `<section class="view" data-swipe="round">
  ${nav}
  <div class="meta"><span>${fmtD(r.date)}</span><span>·</span><span>${esc(r.type || "")}</span><span>·</span><span>${c.n} trous</span>${r.tee ? `<span>· repère ${esc(r.tee)}</span>` : ""}${r.cr ? `<span>· SSS ${n1(r.cr)} / slope ${r.slope}</span>` : ""}${r.diff != null ? `<span class="pill acc">différentiel ${n1(r.diff)}</span>` : ""}</div>
  ${perfKpis([r])}
  ${scorecardTable(holeRowsOne(r), "one", canEdit() ? r._id : null)}
  ${synthesis(holeRowsAvg([r], []), [r])}
  ${r.cost ? `<div class="card"><h2>Où sont partis les coups</h2><p class="pre small">${esc(r.cost)}</p></div>` : ""}
  ${r.notes ? `<div class="card"><h2>Notes</h2><p class="pre small">${esc(r.notes)}</p></div>` : ""}
  ${canEdit() ? `<div class="row"><a class="btn ghost sm" href="#/partie/${r._id}/edit">Modifier</a><button class="btn danger sm" data-act="del-round" data-id="${r._id}">Supprimer</button></div>` : ""}
  </section>`;
  return { back: ["#/parties", "Parties"], title: esc(r.course), body, right: `<span class="serif" style="font-size:26px;font-weight:700;white-space:nowrap">${c.score}<span class="small muted"> ${sgn(c.score - c.par)}</span></span>` };
}

/* ---------- Catalogue des parcours ---------- */
const norm = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
function findCourse(id) { for (const c of S.catalog) for (const k of c.courses) if (k.id === id) return { club: c, course: k }; return null; }
function searchCatalog(q) {
  const n = norm(q).replace(/\b(golf|club|de|du|des|la|le|les|g c)\b/g, " ").trim(); if (n.length < 2) return [];
  const words = n.split(/\s+/);
  return S.catalog.filter(c => { const hay = norm([c.name, c.city, ...(c.aliases || []), ...c.courses.map(k => k.name)].join(" ")); return words.every(w => hay.includes(w)); });
}
const myCourses = () => S.data.courses.filter(c => !findCourse(c._id));
const teeLabel = t => `${t.name}${t.gender === "F" ? " (dames)" : ""}`;
function setupPicker() {
  const st = S.setup;
  if (st.club) {
    const c = S.catalog.find(x => x.id === st.club); if (!c) { st.club = null; return setupPicker(); }
    const k = c.courses.find(x => x.id === st.course) || (c.courses.length === 1 ? c.courses[0] : null); if (k) st.course = k.id;
    const t = k && (k.tees.find(x => x.name === st.tee) || null);
    return `<div class="card hl stack" style="gap:10px"><div class="row between"><div><span class="lbl">Club</span><div class="serif" style="font-size:18px;font-weight:700">${esc(c.name)}</div><span class="xs muted">${esc(c.city || "")} · ${c.courses.length} parcours</span></div><button type="button" class="btn ghost sm" data-act="setup-clear">Changer</button></div>
      <div class="f"><span class="lbl">Parcours</span><div class="seg" style="grid-auto-flow:row;grid-template-columns:repeat(${Math.min(c.courses.length + (c.pending || []).length, 3)},minmax(0,1fr))">${c.courses.map(x => `<button type="button" data-act="setup-course" data-v="${x.id}" aria-pressed="${x.id === st.course}">${esc(x.name)}<br><small style="font-weight:500">par ${x.par.reduce((a, b) => a + b, 0)}</small></button>`).join("")}${(c.pending || []).map(x => `<button type="button" data-act="setup-pending" data-v="${esc(c.name + " · " + x)}">${esc(x)}<br><small style="font-weight:500">carte à venir</small></button>`).join("")}</div></div>
      ${k ? `<div class="f"><span class="lbl">Repère de départ</span><div class="pick" style="grid-template-columns:repeat(${Math.min(k.tees.length, 5)},minmax(0,1fr))">${k.tees.map(x => `<button type="button" data-act="setup-tee" data-v="${esc(x.name)}" aria-pressed="${x.name === st.tee}"><b style="font-size:15px">${esc(x.name)}${x.gender === "F" ? " ♀" : ""}</b><small>${x.total || (x.len && x.len.length) ? n0(x.total || x.len.reduce((a, b) => a + b, 0)) + " m" : "&nbsp;"}${x.cr ? `<br>${n1(x.cr)} / ${x.slope}` : ""}</small></button>`).join("")}</div></div>` : ""}
      ${k ? `<p class="xs muted">Carte chargée : par, handicap des trous${t ? ", distances" + (t.cr ? ", SSS et slope (différentiel calculé)" : "") : ""}. <a href="${esc((k.source || "").split(" ")[0])}" target="_blank" rel="noopener">Source</a></p>` : ""}
    </div>`;
  }
  if (st.newName) return `<div class="card hl row between"><div><span class="lbl">Nouveau parcours</span><div class="serif" style="font-size:18px;font-weight:700">${esc(st.newName)}</div><span class="xs muted">Pas encore au catalogue : par 4 par défaut, modifiable trou par trou. Je recherche la carte et l'ajoute.</span></div><button type="button" class="btn ghost sm" data-act="setup-clear">Changer</button></div>`;
  if (st.course && !findCourse(st.course)) { const c = S.data.courses.find(x => x._id === st.course);
    return `<div class="card hl row between"><div><span class="lbl">Parcours</span><div class="serif" style="font-size:18px;font-weight:700">${esc(c ? c.name : st.q)}</div><span class="xs muted">${c && c.pars ? "pars enregistrés lors d'une carte précédente" : "carte demandée à Claude · par 4 par défaut"}</span></div><button type="button" class="btn ghost sm" data-act="setup-clear">Changer</button></div>`; }
  return `<div class="f"><label for="ed-search">Golf ou parcours</label><input id="ed-search" autocomplete="off" placeholder="Ex. Bondues, Golf du Sart…" value="${esc(st.q)}"></div><div id="course-sugg">${suggList(st.q)}</div>`;
}
function suggList(q) {
  const hits = searchCatalog(q); const n = norm(q);
  const mine = n.length >= 2 ? myCourses().filter(c => norm(c.name).includes(n)) : myCourses().slice(0, 5);
  let h = "";
  const ok = hits.filter(c => c.courses.length), pend = hits.filter(c => !c.courses.length);
  h += pend.map(c => `<button type="button" class="q" data-act="setup-pending" data-v="${esc(c.name)}" style="font:inherit;text-align:left;cursor:pointer;width:100%;margin-top:6px"><span class="d" style="background:#c9a227"></span><span><b>${esc(c.name)}</b><br><span class="xs muted">${esc(c.city || "")} · carte à venir : par 4 par défaut</span></span><span class="st">à venir</span></button>`).join("");
  if (ok.length) h += ok.map(c => `<button type="button" class="q" data-act="setup-club" data-v="${c.id}" style="font:inherit;text-align:left;cursor:pointer;width:100%;margin-top:6px"><span class="d" style="background:#2f6b45"></span><span><b>${esc(c.name)}</b><br><span class="xs muted">${esc(c.city || "")} · ${c.courses.map(k => esc(k.name)).join(", ")}${(c.pending || []).length ? " · " + c.pending.map(esc).join(", ") + " (à venir)" : ""}</span></span><span class="st ok">carte ✓</span></button>`).join("");
  if (mine.length) h += mine.map(c => `<button type="button" class="q" data-act="setup-mine" data-v="${c._id}" style="font:inherit;text-align:left;cursor:pointer;width:100%;margin-top:6px"><span class="d" style="background:#c9b48c"></span><span>${esc(c.name)}</span><span class="st">déjà joué</span></button>`).join("");
  if (n.length >= 3 && !hits.length) h += `<button type="button" class="q" data-act="setup-new" style="font:inherit;text-align:left;cursor:pointer;width:100%;margin-top:6px"><span class="d" style="background:#c8372d"></span><span>Ajouter « ${esc(q.trim())} »<br><span class="xs muted">Pas encore dans le catalogue : saisie avec par 4 par défaut, et je recherche la carte.</span></span><span class="st">+</span></button>`;
  if (!h && n.length < 2) h = `<p class="xs muted" style="margin-top:6px">Tape le nom du golf : les parcours et la carte (par, handicap, distances, SSS, slope) se chargent automatiquement.</p>`;
  return h;
}

function draftCard() {
  const d = S.draft; if (!d || d.id) return "";
  const played = d.holes.filter(h => h.score != null); const tp = played.reduce((a, h) => a + h.score - (h.par || 4), 0);
  return `<div class="card hl stack" style="gap:8px"><div class="row between"><div><span class="lbl">Carte en cours</span><div class="serif" style="font-size:17px;font-weight:700">${esc(d.course)}</div><span class="xs muted">${fmtD(d.date)} · ${played.length}/${d.holes.length} trous saisis${played.length ? " · " + (tp === 0 ? "au par" : sgn(tp)) : ""}</span></div></div>
    <div class="row"><a class="btn navy sm" href="#/partie/new">Reprendre</a>${played.length ? `<button class="btn sm" data-act="draft-finish">Terminer et enregistrer</button>` : ""}<button class="btn ghost sm" data-act="draft-discard">Abandonner</button></div></div>`;
}

/* ---------- Saisie de carte (UX Club-house) ---------- */
function saveDraft() { lsSet("golf-draft", S.draft); if (S.draft && S.draft.id) persistEdit(); }
/* Modification d'une carte déjà enregistrée : chaque changement de trou est enregistré tout de suite (synthèse et stats à jour). */
let editTimer = null;
function persistEdit() {
  const d = S.draft; clearTimeout(editTimer);
  editTimer = setTimeout(async () => {
    if (!d || !d.id || S.draft !== d) return;
    const f = roundFields(d.holes.map(x => ({ ...x }))), n = d.holes.filter(h => h.score != null).length;
    f.diff = n === 18 && d.cr && d.slope ? Math.round(113 / d.slope * (f.score - d.cr) * 10) / 10 : null;
    try { await Store.set("rounds", d.id, f, true); } catch (x) { console.error(x); toast("Modification non enregistrée (" + ((x && x.code) || "réseau") + ")"); }
  }, 400);
}
function draftFromRound(r) { return { id: r._id, date: r.date, type: r.type, courseId: r.courseId, catalogId: r.catalogId || null, tee: r.tee || null, cr: r.cr ?? null, slope: r.slope ?? null, course: r.course, holesCount: r.holesCount || (r.holesData || []).length, startHole: r.startHole || 1, holes: (r.holesData || []).map(h => ({ ...h })), cost: r.cost || "", notes: r.notes || "", stage: "holes" }; }
function holeNumbers(start, count) { const a = []; for (let i = 0; i < count; i++) a.push(((start - 1 + i) % 18) + 1); return a; }
const SCORE_NAMES = { "-3": "albatros", "-2": "eagle", "-1": "birdie", "0": "par", "1": "bogey", "2": "double", "3": "triple" };
function vEditor(p) {
  if (!canEdit()) return emptyBox("Lecture seule", "Ton compte ne permet pas de saisir de carte.");
  if (p[2] === "edit") { const r = S.data.rounds.find(x => x._id === p[1]); if (!r) return `<p class="muted">Chargement…</p>`; if (!S.draft || S.draft.id !== r._id) { S.draft = draftFromRound(r); S.hole = 0; saveDraft(); } }
  else if (S.draft && S.draft.id) { S.draft = null; saveDraft(); }
  const d = S.draft;
  if (!d || d.stage === "setup" || !d.stage) {
    const x = d || { date: iso(), type: "Compétition", holesCount: 18, startHole: 1 };
    const body = `<section class="view"><form class="stack card" data-form="setup">
      <div class="grid">
        <div class="f"><label for="ed-date">Date</label><input id="ed-date" name="date" type="date" value="${esc(x.date)}" required></div>
        <div class="f"><label for="ed-type">Type</label><select id="ed-type" name="type">${["Compétition", "Partie qualificative", "Partie amicale", "Entraînement sur le parcours"].map(o => `<option ${x.type === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>
      </div>
      <div id="setup-picker">${setupPicker()}</div>
      <div class="f"><span class="lbl">Nombre de trous</span><div class="seg" data-seg="holesCount">${[7, 9, 12, 15, 18].map(n => `<button type="button" data-v="${n}" aria-pressed="${x.holesCount === n}">${n}</button>`).join("")}</div></div>
      <div class="f" style="max-width:200px"><label for="ed-start">Trou de départ</label><select id="ed-start" name="startHole">${Array.from({ length: 18 }, (_, i) => `<option value="${i + 1}" ${x.startHole === i + 1 ? "selected" : ""}>${i + 1}</option>`).join("")}</select></div>
      <button class="btn" type="submit">Commencer la saisie</button>${d ? `<button class="btn ghost sm" type="button" data-act="draft-discard">Abandonner la saisie</button>` : ""}
    </form></section>`;
    return { back: ["#/parties", "Parties"], title: "Nouvelle carte", body };
  }
  if (d.stage === "finish") {
    const body = `<section class="view">
    ${perfKpis([{ holesData: d.holes, date: d.date }])}
    ${scorecardTable(holeRowsOne({ holesData: d.holes }), "one", "draft")}
    <form class="stack card" data-form="finish">
      <div class="f"><label for="ed-cost">Où sont partis les coups</label><textarea id="ed-cost" name="cost" placeholder="Ex. 2 coups perdus au départ du 7 et du 12, chip trop long au 15…">${esc(d.cost || "")}</textarea></div>
      <div class="f"><label for="ed-notes">Notes / mental</label><textarea id="ed-notes" name="notes">${esc(d.notes || "")}</textarea></div>
      ${d.holes.some(h => h.score == null) ? `<p class="small muted">${d.holes.filter(h => h.score != null).length} trous saisis sur ${d.holes.length} : seuls les trous saisis sont enregistrés.</p>` : ""}
      <button class="btn" type="submit">Enregistrer la carte</button><button class="btn ghost sm" type="button" data-act="draft-discard">Abandonner</button>
    </form></section>`;
    return { back: ["#", "Retour aux trous"], title: "Terminer la carte", body, backAct: "ed-holes" };
  }
  const i = Math.min(S.hole, d.holes.length - 1); const h = d.holes[i]; const par = h.par || 4;
  const g = h.score != null && h.putts != null ? holeGir(h) : null; const ss = g === false ? scrState(h) : null;
  const tot = d.holes.filter(x => x.score != null); const toPar = tot.reduce((s, x) => s + x.score - (x.par || 4), 0);
  const opts = [par - 2, par - 1, par, par + 1, par + 2]; const custom = h.score != null && !opts.includes(h.score);
  const mini = (k, l) => `<div class="mini"><button type="button" data-act="h-step" data-k="${k}" data-d="-1" aria-label="Moins">−</button><div class="v">${h[k] ?? 0}</div><button type="button" data-act="h-step" data-k="${k}" data-d="1" aria-label="Plus">+</button><div class="l">${l}</div></div>`;
  const body = `<section class="view">
  <div class="holestrip"><table>
    <tr><th class="l">Trou</th>${d.holes.map((x, j) => `<th class="${j === i ? "cur" : ""}" data-act="h-go" data-i="${j}">${x.n}</th>`).join("")}</tr>
    <tr><td class="l">Par</td>${d.holes.map((x, j) => `<td class="${j === i ? "cur" : ""}">${x.par || 4}</td>`).join("")}</tr>
    <tr><td class="l">Score</td>${d.holes.map((x, j) => `<td class="${j === i ? "cur" : ""}">${scoreCell(x.score, x.par || 4, true)}</td>`).join("")}</tr>
  </table></div>
  <div class="row between"><span><span class="serif" style="font-size:22px;font-weight:700">Trou ${h.n}</span>${h.len || h.si ? `<span class="small muted"> · ${h.len ? h.len + " m" : ""}${h.len && h.si ? " · " : ""}${h.si ? "hcp " + h.si : ""}</span>` : ""}</span><span class="small muted">${tot.length ? `${tot.length} trou${tot.length > 1 ? "s" : ""} · ${sgn(toPar) === "—" ? "par" : (toPar === 0 ? "au par" : sgn(toPar))}` : `${i + 1}/${d.holes.length}`}</span></div>
  <div class="f"><span class="lbl">Par</span><div class="seg">${[3, 4, 5].map(v => `<button type="button" data-act="h-set" data-k="par" data-v="${v}" aria-pressed="${par === v}">Par ${v}</button>`).join("")}</div></div>
  <div class="f"><span class="lbl">Score</span><div class="pick">${opts.map(v => `<button type="button" data-act="h-score" data-v="${v}" aria-pressed="${h.score === v}"><b>${v}</b><small>${SCORE_NAMES[v - par] || ""}</small></button>`).join("")}</div>
    <div class="row" style="margin-top:6px"><span class="xs muted">Autre score :</span><button type="button" class="btn ghost sm" data-act="h-step" data-k="score" data-d="1">${custom ? h.score + " · +1" : "+3 et plus"}</button>${custom ? `<button type="button" class="btn ghost sm" data-act="h-step" data-k="score" data-d="-1">−1</button>` : ""}</div></div>
  <div class="f"><span class="lbl">Putts</span><div class="pick">${[0, 1, 2, 3, 4].map(v => `<button type="button" data-act="h-set" data-k="putts" data-v="${v}" aria-pressed="${h.putts === v}"><b>${v}</b></button>`).join("")}</div></div>
  ${par >= 4 ? `<div class="f"><span class="lbl">Fairway</span><div class="seg red">${[["L", "← Gauche"], ["Y", "Touché"], ["R", "Droite →"]].map(([v, l]) => `<button type="button" data-act="h-set" data-k="fw" data-v="${v}" aria-pressed="${h.fw === v}">${l}</button>`).join("")}</div></div>` : `<p class="xs muted">Par 3 : pas de fairway.</p>`}
  <div class="two" style="grid-template-columns:1fr 1fr;gap:8px">${mini("short", "Putts < 2 m ratés")}${mini("pen", "Pénalités")}</div>
  <div class="auto">${g == null ? `<span class="pill">GIR calculé après le score et les putts</span>` : `<span class="pill ${g ? "ok" : ""}">${g ? "Green en régulation" : "Green manqué"}</span>`}${ss == null ? "" : `<button type="button" class="pill ${ss === "ok" ? "ok" : ss === "ko" ? "bad" : ""} pbtn" data-act="scr-flip" aria-label="${ss === "na" ? "Pas de scrambling" : "Scrambling " + (ss === "ok" ? "réussi" : "raté")} : toucher pour changer">${ss === "na" ? "Pas de scrambling" : "Scrambling " + (ss === "ok" ? "réussi" : "raté")} <span aria-hidden="true">⇄</span></button>`}</div>
  ${ss === "ok" || ss === "ko" ? `<div class="sctype">${SCR_T.map(([v, l]) => `<button type="button" data-act="h-set" data-k="scrT" data-v="${v}" aria-pressed="${h.scrT === v}">${l}</button>`).join("")}</div>` : ""}

  <div class="row between"><button class="btn ghost" type="button" data-act="h-go" data-i="${i - 1}" ${i === 0 ? "disabled" : ""}>← Trou ${i ? d.holes[i - 1].n : ""}</button>
    ${i < d.holes.length - 1 ? `<button class="btn navy" type="button" data-act="h-next">Trou ${d.holes[i + 1].n} →</button>` : `<button class="btn" type="button" data-act="h-finish">Terminer la carte</button>`}</div>
  <div class="row" style="justify-content:center">${tot.length ? `<button class="btn ghost sm" type="button" data-act="draft-finish">Terminer ici (${tot.length} trou${tot.length > 1 ? "s" : ""})</button>` : ""}<button class="btn ghost sm" type="button" data-act="draft-discard">Abandonner la carte</button></div>
  <p class="xs muted">Sans saisie, « Trou suivant » enregistre le par et 2 putts. « Terminer ici » n'enregistre que les trous saisis. La carte est conservée sur ce téléphone jusqu'à l'enregistrement.</p>
  </section>`;
  return { back: ["#/parties", "Parties"], title: esc(d.course), body, kicker: fmtD(d.date) };
}
function startDraft(form) {
  const fd = new FormData(form); const hc = Number(form.querySelector('[data-seg="holesCount"] [aria-pressed="true"]')?.dataset.v || 18);
  const st = S.setup; let courseId = null, course = "", pars = [], si = [], len = [], tee = null, cr = null, slope = null, catalogId = null;
  const f = st.course && findCourse(st.course);
  if (f) { const t = f.course.tees.find(x => x.name === st.tee);
    if (!t) { toast("Choisis ton repère de départ."); return; }
    catalogId = courseId = f.course.id; course = `${f.club.name} · ${f.course.name}`; pars = f.course.par; si = t.si || f.course.si || []; len = t.len || []; tee = t.name; cr = f.course.par.length === 18 ? t.cr : null; slope = f.course.par.length === 18 ? t.slope : null; lsSet("golf-tee-" + f.course.id, t.name); }
  else if (st.course) { const c = S.data.courses.find(x => x._id === st.course); courseId = st.course; course = c ? c.name : st.q; pars = (c && c.pars) || []; }
  else if (st.newName) { course = st.newName; }
  else { toast("Choisis un golf dans la liste."); return; }
  const start = Number(fd.get("startHole") || 1);
  S.draft = { date: fd.get("date") || iso(), type: fd.get("type"), courseId, catalogId, course, tee, cr, slope, holesCount: hc, startHole: start,
    holes: holeNumbers(start, hc).map(n => { const L = pars.length || 18, j = (n - 1) % L; return { n, par: pars[j] || 4, si: si[j] || null, len: len[j] || null, score: null, putts: null, fw: null, short: 0, pen: 0 }; }), stage: "holes", cost: "", notes: "" };
  if (st.newName && !S.data.courseRequests.some(r => norm(r.name) === norm(st.newName))) Store.add("courseRequests", { name: st.newName, date: iso(), status: "open" }).catch(() => {});
  S.setup = { q: "", club: null, course: null, tee: null }; S.hole = 0; saveDraft(); render();
}
async function saveRound() {
  const d = S.draft; if (!d) return;
  if (!d.holes.some(h => h.score != null)) { toast("Aucun trou renseigné."); return; }
  d.holes = d.holes.filter(h => h.score != null);
  try {
    let courseId = d.courseId;
    if (!courseId) { const ex = S.data.courses.find(c => c.name.toLowerCase() === d.course.toLowerCase()); courseId = ex ? ex._id : null; }
    if (d.catalogId && !S.data.courses.some(c => c._id === d.catalogId)) { await Store.set("courses", d.catalogId, { name: d.course, pars: findCourse(d.catalogId).course.par, catalogId: d.catalogId }); }
    const c = courseId ? S.data.courses.find(x => x._id === courseId) : null;
    const pars = (c && c.pars ? c.pars.slice() : Array(18).fill(null)); for (const h of d.holes) pars[h.n - 1] = h.par || 4;
    if (courseId) await Store.set("courses", courseId, { name: c ? c.name : d.course, pars }, true);
    else courseId = await Store.add("courses", { name: d.course, pars });
    const calc = roundCalc({ holesData: d.holes });
    const doc = { date: d.date, type: d.type, courseId, course: d.course, holesCount: d.holes.length, startHole: d.startHole, holesData: d.holes, cost: d.cost || "", notes: d.notes || "",
      tee: d.tee || null, cr: d.cr ?? null, slope: d.slope ?? null, catalogId: d.catalogId || null,
      diff: calc.n === 18 && d.cr && d.slope ? Math.round(113 / d.slope * (calc.score - d.cr) * 10) / 10 : null,
      score: calc.score, par: calc.par, putts: calc.putts, fwHit: calc.fwHit, fwPoss: calc.fwPoss, missL: calc.missL, missR: calc.missR, gir: calc.gir, scr: calc.scr, scrOpp: calc.scrOpp, three: calc.three, short: calc.short, pen: calc.pen };
    let id = d.id; if (id) await Store.set("rounds", id, doc); else id = await Store.add("rounds", doc);
    S.draft = null; saveDraft(); toast("Carte enregistrée"); location.hash = "#/partie/" + id;
  } catch (e) { console.error(e); toast(e && e.code === "permission-denied" ? "Enregistrement refusé par Firebase (règles de sécurité). La saisie est conservée : préviens Claude." : "Enregistrement impossible (" + ((e && e.code) || "réseau") + "). La saisie est conservée, réessaie."); }
}

/* ---------- Feuilles : formulaires et menu « + » ---------- */
const FORMS = {
  session: { title: "Entraînement libre", col: "sessions", fields: [
    { k: "date", label: "Date", type: "date", req: 1 }, { k: "duration", label: "Durée (min)", type: "number", req: 1 },
    { k: "tags", label: "Type d'entraînement (un ou plusieurs)", type: "tags", full: 1 },
    { k: "content", label: "Contenu (facultatif)", type: "textarea", full: 1, ph: "Ex. 30 balles fer 7 avec headcover, puis 20 putts à 2 m" },
    { k: "result", label: "Mesure / résultat", type: "text", full: 1, ph: "Ex. 14/20 putts à 2 m" },
    { k: "rating", label: "Qualité (1 à 5)", type: "select", opts: ["", "1", "2", "3", "4", "5"] },
    { k: "notes", label: "Sensations / remarques", type: "textarea", full: 1 }] },
  lesson: { title: "Cours avec le pro", col: "lessons", fields: [
    { k: "date", label: "Date", type: "date", req: 1 }, { k: "pro", label: "Pro", type: "text" },
    { k: "theme", label: "Thème", type: "text", full: 1, req: 1 },
    { k: "findings", label: "Constats du pro", type: "textarea", full: 1 },
    { k: "drills", label: "Exercices / consignes donnés", type: "textarea", full: 1 },
    { k: "toWork", label: "À travailler d'ici le prochain cours", type: "textarea", full: 1 },
    { k: "rating", label: "Ressenti (1 à 5)", type: "select", opts: ["", "1", "2", "3", "4", "5"] }, { k: "video", label: "Lien vidéo", type: "text" }] },
  index: { title: "Mettre à jour l'index", fields: [{ k: "date", label: "Date", type: "date", req: 1 }, { k: "value", label: "Index (−2,0 = plus 2)", type: "number", req: 1 }] }
};
const NUMERIC = new Set(["duration", "rating", "value"]);
let editing = null;
function openSheet(title, html) { $("#sheet-title").textContent = title; $("#sheet-body").innerHTML = html; $("#sheet").hidden = false; }
/* Pense-bête (v2.4, maquette P1) : À travailler (tes points, classés : les 3 premiers = priorités) · Conseil du coach (data/pense-bete.json, mis à jour d'après tes ressentis) · Stratégie.
   Avant l'entraînement : par type. Ta version : profile/main.memo2 = { partie: [], train: { <type>: [] }, at }. Ancienne version (profile.memo) reprise si memo2 absent. */
const MEMO_TYPES = ["Long jeu", "Petit jeu", "Putting", "Driving", "Physique"];
function memoCoach(ctx) {   // ctx = "partie" ou un type d'entraînement
  const m = S.memo || {}, P = m.partie || {}, E = m.entrainement || {};
  if (ctx === "partie") return { travail: P.travail || P.swing || [], coach: P.coach || [], strategie: P.strategie || [], avant: P.avant || "" };
  const t = E[ctx] || (ctx === "Long jeu" && Array.isArray(E.points) ? { travail: E.points } : {});
  return { travail: t.travail || [], coach: t.coach || [] };
}
function memoMine(ctx) {   // ta liste (modifiée) ou celle du coach par défaut
  const p = S.profile || {}, m2 = p.memo2, old = p.memo;
  if (m2) { const l = ctx === "partie" ? m2.partie : (m2.train || {})[ctx]; if (Array.isArray(l)) return { list: l, mine: true, at: m2.at }; }
  else if (old) { const l = ctx === "partie" ? old.swing : ctx === "Long jeu" ? old.train : null; if (Array.isArray(l)) return { list: l, mine: true, at: old.at }; }
  return { list: memoCoach(ctx).travail, mine: false };
}
function memoCtx() { if (!S.memoType) S.memoType = lsGet("golf-memo-type", "Long jeu"); return S.memoTab === "train" ? S.memoType : "partie"; }
function memoSync() { const D = S.memoDraft; if (!D) return; document.querySelectorAll("#sheet-body [data-memo-i]").forEach(t => { D.list[Number(t.dataset.memoI)] = t.value; }); }
async function memoSave() {   // enregistre le brouillon de la liste « À travailler » du contexte courant
  memoSync(); const D = S.memoDraft; if (!D) return false; const list = D.list.map(x => x.trim()).filter(Boolean);
  S.memoDraft = null; if (JSON.stringify(list) === JSON.stringify(memoMine(D.ctx).list)) return false;
  const p = S.profile || {}, cur = p.memo2 || { partie: memoMine("partie").list, train: { "Long jeu": memoMine("Long jeu").list } };
  const next = { partie: cur.partie || [], train: { ...(cur.train || {}) }, at: new Date().toISOString() };
  if (D.ctx === "partie") next.partie = list; else next.train[D.ctx] = list;
  try { await Store.set("profile", "main", { memo2: next }, true); toast("Pense-bête enregistré"); return true; }
  catch (x) { console.error(x); S.memoDraft = D; toast("Enregistrement impossible" + (x.code ? " · " + x.code : "")); throw x; }
}
function memoHtml(tab) {
  const ctx = memoCtx(), C = memoCoach(ctx), M = memoMine(ctx), D = S.memoDraft && S.memoDraft.ctx === ctx ? S.memoDraft : null, m = S.memo || {};
  const head = (col, t, right) => `<div class="pb-h"><span class="pb-n"><i style="background:${col}"></i>${t}</span>${right || ""}</div>`;
  const ol = a => a.length ? `<ol class="pb-ol">${a.map((x, i) => `<li${i < 3 ? ' class="p"' : ""}>${esc(x)}</li>`).join("")}</ol>` : `<p class="xs muted" style="margin:4px 0">Aucun point pour l'instant.</p>`;
  const ul = a => `<ul class="pb-ul">${a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;
  const lab = ctx === "partie" ? "" : " · " + ctx.toLowerCase();
  let mine;
  if (D) mine = `<div class="pb-b pb-ed">${head("#0f2340", "À travailler" + lab, `<span class="xs muted">les 3 premiers = priorités</span>`)}
    <ol class="pb-eol">${D.list.map((x, i) => `<li${i < 3 ? ' class="p"' : ""}><textarea rows="2" data-memo-i="${i}" aria-label="Point ${i + 1}">${esc(x)}</textarea>
      <span class="pb-arw"><button type="button" data-act="memo-mv" data-i="${i}" data-d="-1" aria-label="Monter"${i ? "" : " disabled"}>▲</button><button type="button" data-act="memo-mv" data-i="${i}" data-d="1" aria-label="Descendre"${i < D.list.length - 1 ? "" : " disabled"}>▼</button></span>
      <button type="button" class="pb-x" data-act="memo-del" data-i="${i}" aria-label="Supprimer ce point">×</button></li>`).join("")}</ol>
    <button type="button" class="btn ghost sm" data-act="memo-add">${icon("plus", "width:14px;height:14px")} Ajouter un point</button>
    <div class="memo-btns"><button type="button" class="btn navy sm" data-act="memo-save">Enregistrer</button><button type="button" class="btn ghost sm" data-act="memo-cancel">Annuler</button>${M.mine ? `<button type="button" class="btn ghost sm" data-act="memo-reset">Points du coach</button>` : ""}</div></div>`;
  else mine = `<div class="pb-b">${head("#0f2340", "À travailler" + lab, canEdit() ? `<button type="button" class="pb-ed-btn" data-act="memo-edit">${icon("pen", "width:13px;height:13px")} Modifier</button>` : "")}${ol(M.list)}</div>`;
  const coach = C.coach.length ? `<div class="pb-b">${head("#2f6b45", "Conseil du coach" + lab, m.updated ? `<span class="xs muted">mis à jour le ${fmtDs(m.updated)}</span>` : "")}
    ${D ? `<ul class="pb-ul">${C.coach.map((x, i) => `<li class="pb-add"><span>${esc(x)}</span><button type="button" data-act="memo-take" data-i="${i}"${D.list.includes(x) ? " disabled" : ""}>${D.list.includes(x) ? "ajouté" : "+ à mes points"}</button></li>`).join("")}</ul>` : ul(C.coach)}</div>` : "";
  const strat = ctx === "partie" && (C.strategie.length || C.avant) ? `<div class="pb-b">${head("#a8861c", "Stratégie")}${ul(C.strategie)}${C.avant ? `<p class="memo-avant small">${icon("dumb", "width:16px;height:16px;flex:none")}<span>${esc(C.avant)}</span></p>` : ""}</div>` : "";
  const types = tab === "train" ? `<div class="pb-types" role="group" aria-label="Type d'entraînement">${MEMO_TYPES.map(t => `<button type="button" data-act="memo-type" data-v="${t}" aria-pressed="${t === ctx}">${t}</button>`).join("")}</div>` : "";
  const feel = [
    ...S.data.sessions.filter(x => x.notes).map(x => ({ d: x.date, t: x.notes, w: "Entraînement", h: "#/entrainement/" + x._id })),
    ...S.data.rounds.filter(x => x.notes).map(x => ({ d: x.date, t: x.notes, w: x.course || "Partie", h: "#/partie/" + x._id })),
    ...completions().filter(c => !c.free && c.feedback).map(c => ({ d: c.date, t: c.feedback, w: "Séance", h: "#/seance/" + c.session }))
  ].sort((a, b) => String(b.d).localeCompare(String(a.d))).slice(0, 3);
  return `<div class="memo"><div class="seg memo-tabs"><button type="button" data-act="memo-tab" data-v="round" aria-pressed="${tab !== "train"}">${icon("flag", "width:15px;height:15px")} Avant la partie</button><button type="button" data-act="memo-tab" data-v="train" aria-pressed="${tab === "train"}">${icon("dumb", "width:15px;height:15px")} Avant l'entraînement</button></div>
    ${types}${mine}${coach}${strat}
    ${feel.length && !D ? `<span class="lbl">Tes derniers ressentis</span><ul class="memo-f">${feel.map(f => `<li><a href="${f.h}" data-act="close-go"><span class="xs muted">${fmtDs(f.d)} · ${esc(f.w)}</span><span>${esc(String(f.t).replace(/\s+/g, " ").slice(0, 160))}</span><span class="memo-go" aria-hidden="true">›</span></a></li>`).join("")}</ul>` : ""}
    ${!D ? `<p class="xs muted" style="margin:6px 0 0">${M.mine ? `Tes points modifiés le ${fmtD(String(M.at || "").slice(0, 10))}` : "Points proposés par le coach"} · conseils du ${fmtD(m.updated)}</p>` : ""}</div>`;
}
function openAddMenu() {
  const it = (act, kind, href, ic, col, t, s) => href ? `<a href="${href}" data-act="close-go"><span class="ic" style="background:${col}">${icon(ic)}</span><span>${t}<small>${s}</small></span></a>` : `<button data-act="${act}" data-kind="${kind}"><span class="ic" style="background:${col}">${icon(ic)}</span><span>${t}<small>${s}</small></span></button>`;
  editing = null;
  openSheet("Ajouter", `<div class="menu">
    ${it(null, null, "#/partie/new", "flag", "#0f2340", S.draft && !S.draft.id ? "Reprendre la carte en cours" : "Nouvelle carte", S.draft && !S.draft.id ? "Terminer ou abandonner depuis Parties" : "Saisie trou par trou")}
    ${it("form", "session", null, "dumb", "#2c5aa0", "Entraînement libre", "Séance hors plan")}
    ${it("form", "lesson", null, "user", "#a0612f", "Cours avec le pro", "Constats, consignes, à travailler")}
    ${it(null, null, "#/videos", "video", "#c8372d", "Vidéo", "Filmer ou envoyer un swing")}
    ${it("form", "index", null, "target", "#2f6b45", "Index", "Nouvelle révision")}</div>`);
}
function openForm(kind, id) {
  const F = FORMS[kind]; editing = { kind, id };
  let cur = id ? (S.data[F.col] || []).find(x => x._id === id) || {} : {};
  if (!cur.date) cur = { ...cur, date: iso() };
  openSheet((id ? "Modifier · " : "") + F.title, `<form id="sheet-form"><div class="grid">${F.fields.map(f => { const v = cur[f.k] ?? ""; const fid = "sf-" + f.k; let inp;
    if (f.type === "tags") { const cur2 = Array.isArray(v) ? v : (cur._id ? freeTags(cur) : []); inp = `<div class="chips tagchips" id="${fid}" data-tags="${f.k}">${TAGS.map(t => `<button type="button" data-act="tag-pick" data-v="${t}" aria-pressed="${cur2.includes(t)}" style="--c:${TAG_COLOR[t]}">${t}</button>`).join("")}</div>`; }
    else if (f.type === "textarea") inp = `<textarea id="${fid}" name="${f.k}" placeholder="${esc(f.ph || "")}">${esc(v)}</textarea>`;
    else if (f.type === "select") inp = `<select id="${fid}" name="${f.k}">${f.opts.map(o => `<option ${String(v) === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
    else inp = `<input id="${fid}" name="${f.k}" type="${f.type === "number" ? "text" : f.type}" ${f.type === "number" ? 'inputmode="decimal"' : ""} value="${esc(v)}" placeholder="${esc(f.ph || "")}">`;
    return `<div class="f ${f.full ? "full" : ""}"><label for="${fid}">${esc(f.label)}${f.req ? " *" : ""}</label>${inp}</div>`; }).join("")}</div>
    <div class="actions"><div>${id ? `<button type="button" class="btn danger sm" data-act="sheet-del">Supprimer</button>` : ""}</div><button type="submit" class="btn">Enregistrer</button></div>
    <p class="small muted" id="sheet-err" style="margin-top:10px" hidden></p></form>`);
  $("#sheet-form").addEventListener("submit", submitSheet);
}
function closeSheet() { if (S.memoDraft && document.querySelector("#sheet-body [data-memo-i]")) memoSave().catch(() => {}); $("#sheet").hidden = true; editing = null; }
const sheetErr = m => { const e = $("#sheet-err"); e.textContent = m; e.hidden = false; };
async function submitSheet(e) {
  e.preventDefault(); const { kind, id } = editing; const F = FORMS[kind]; const fd = new FormData(e.target); const data = {};
  for (const f of F.fields) {
    if (f.type === "tags") { data[f.k] = [...e.target.querySelectorAll(`[data-tags="${f.k}"] [aria-pressed="true"]`)].map(b => b.dataset.v); if (!data[f.k].length) return sheetErr("Choisis au moins un type d'entraînement."); continue; }
    const v = String(fd.get(f.k) ?? "").trim(); if (f.req && !v) return sheetErr("Champ obligatoire : " + f.label); data[f.k] = NUMERIC.has(f.k) ? num(v) : v; }
  if (kind === "session" && !data.content) data.content = data.tags.join(" · ") + (data.notes ? " — " + data.notes.split("\n")[0].slice(0, 80) : "");
  try {
    if (kind === "index") { const h = ((S.profile && S.profile.indexHistory) || []).filter(x => x.date !== data.date); h.push({ date: data.date, value: data.value }); h.sort((a, b) => a.date.localeCompare(b.date)); await Store.set("profile", "main", { indexHistory: h }, true); }
    else if (id) await Store.set(F.col, id, data, true); else await Store.add(F.col, data);
    closeSheet(); toast("Enregistré");
  } catch (x) { console.error(x); sheetErr("Enregistrement impossible pour le moment."); }
}

/* ---------- Envois de fichiers ---------- */
async function submitNote(form) {
  const ref = form.dataset.ref; const text = form.text.value.trim(); const files = [...(form.files.files || [])];
  if (!text && !files.length) { toast("Écris une note ou joins un fichier."); return; }
  const big = files.find(f => f.size > 20 * 1048576); if (big) { toast(big.name + " dépasse 20 Mo."); return; }
  const btn = form.querySelector("button[type=submit]"); btn.disabled = true; const pg = form.querySelector(".progress"); pg.hidden = false;
  try {
    const out = []; let i = 0;
    for (const f of files) { const r = await Store.upload(`notes/${ref.replace(":", "_")}/${Date.now()}-${safeName(f.name)}`, f, x => pg.firstElementChild.style.width = ((i + x) / files.length * 100) + "%"); out.push({ name: f.name, type: f.type, size: f.size, path: r.path, url: r.url }); i++; }
    const ta = document.getElementById(form.text.id); if (ta) ta.value = ""; form.files.value = "";
    await Store.add("notes", { ref, date: iso(), text, files: out }); toast("Enregistré");
  } catch (e) { console.error(e); const ta = document.getElementById(form.text.id); if (ta && !ta.value) ta.value = text; toast(upErr(e)); }
  btn.disabled = false; pg.hidden = true;
}
function upErr(e) { const c = (e && e.code) || "";
  if (c === "storage/unauthorized" || c === "permission-denied") return "Envoi refusé par Firebase (droits). Code : " + c;
  if (c === "storage/canceled") return "Envoi annulé.";
  if (c === "storage/retry-limit-exceeded" || c === "storage/unknown") return "Connexion interrompue pendant l'envoi. Réessaie en Wi-Fi. Code : " + c;
  return "Envoi impossible" + (c ? " · " + c : "") + (e && e.message ? " · " + String(e.message).slice(0, 120) : ""); }
async function submitVideo(form) {
  const f = form.file.files[0] || form.fileCam.files[0]; if (!f) { toast("Choisis une vidéo."); return; }
  if (f.size > 500 * 1048576) { toast("La vidéo dépasse 500 Mo : coupe-la ou exporte-la en 1080p."); return; }
  const btn = form.querySelector("button[type=submit]"); btn.disabled = true; const box = form.querySelector(".upl"), bar = box.querySelector(".progress span"), txt = box.querySelector(".upl-t"), hint = box.querySelector(".upl-h"); box.hidden = false;
  const mo = n => (n / 1048576).toFixed(1).replace(".", ","); let last = Date.now(), lastB = -1;
  txt.textContent = `0 / ${mo(f.size)} Mo · 0 %`; hint.textContent = "Garde l'app ouverte pendant l'envoi.";
  const watch = setInterval(() => { if (Date.now() - last > 20000) hint.textContent = "Connexion lente ou coupée : l'envoi reprend dès que le réseau revient. En Wi-Fi c'est plus rapide."; }, 5000);
  try {
    const d = iso(); const r = await Store.upload(`videos/${d.slice(0, 7)}/${Date.now()}-${safeName(f.name)}`, f, (x, b, t) => { bar.style.width = (x * 100) + "%"; if (b !== lastB) { lastB = b; last = Date.now(); hint.textContent = x >= 1 ? "Enregistrement…" : "Garde l'app ouverte pendant l'envoi."; } txt.textContent = `${mo(b || 0)} / ${mo(t || f.size)} Mo · ${Math.round(x * 100)} %`; });
    await Store.add("videos", { ref: form.dataset.ref, date: d, name: f.name, type: f.type, size: f.size, path: r.path, url: r.url, angle: form.angle.value, club: form.club.value.trim(), comment: form.comment.value.trim(),
      analysis: form.ask.checked ? { status: "requested", requestedAt: d } : null });
    form.reset(); form.querySelectorAll("[data-keep]").forEach(el => el.value = ""); form.querySelector(".vname").textContent = ""; bar.style.width = "0"; toast("Vidéo envoyée");
  } catch (e) { console.error(e); toast(upErr(e)); }
  clearInterval(watch); btn.disabled = false; box.hidden = true;
}

/* ---------- Glisser à gauche / à droite sur une carte : partie suivante / précédente ---------- */
(() => {
  let x0 = null, y0 = 0, t0 = 0;
  const scrollsX = el => { for (let e = el; e && e !== document.body; e = e.parentElement) if (e.scrollWidth > e.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(e).overflowX)) return true; return false; };
  document.addEventListener("touchstart", e => { const v = e.target.closest && e.target.closest('[data-swipe="round"]'); if (!v || e.touches.length > 1 || scrollsX(e.target)) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); }, { passive: true });
  document.addEventListener("touchend", e => {
    if (x0 == null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
    if (Date.now() - t0 > 700 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
    const n = document.querySelector(".rnav"); if (!n) return; const id = dx < 0 ? n.dataset.next : n.dataset.prev;
    if (id) location.hash = "#/partie/" + id;
  }, { passive: true });
})();


/* ---------- Analyse vidéo : ralenti, image par image, luminosité, formes et angles ---------- */
const VA_TOOLS = [["line", "sh_line", "Ligne (angle avec l'horizontale)"], ["v", "sh_v", "Verticale"], ["h", "sh_h", "Horizontale"], ["angle", "sh_angle", "Angle (3 points)"], ["arrow", "sh_arrow", "Flèche"], ["circle", "sh_circle", "Cercle"], ["rect", "sh_rect", "Rectangle"]];
const VA_COLORS = ["#facc15", "#ef4444", "#ffffff", "#22c55e"];
const VA_SPEEDS = [0.1, 0.25, 0.5, 1];
function vaHtml(v) {
  const st = VA.st(v._id);
  return `<div class="va" data-vid="${v._id}">
  <div class="va-stage"><video id="va-video" src="${esc(v.url)}" preload="metadata" playsinline></video><canvas id="va-canvas"></canvas></div>
  <div class="va-seek"><input type="range" id="va-seek" min="0" max="1000" step="1" value="0" aria-label="Position dans la vidéo"><span id="va-time" class="xs muted">0,00 s</span></div>
  <div class="va-row">
    <button type="button" class="va-b" data-va="step" data-d="-1" aria-label="Image précédente">${icon("stepb")}</button>
    <button type="button" class="va-b va-play" data-va="play" aria-label="Lecture / pause">${icon("play")}</button>
    <button type="button" class="va-b" data-va="step" data-d="1" aria-label="Image suivante">${icon("stepf")}</button>
    <span class="va-sep"></span>
    ${VA_SPEEDS.map(r => `<button type="button" class="va-s" data-va="rate" data-v="${r}" aria-pressed="${st.rate === r}">${String(r).replace(".", ",")}×</button>`).join("")}
  </div>
  <div class="va-row">
    ${VA_TOOLS.map(([k, ic, l]) => `<button type="button" class="va-b" data-va="tool" data-v="${k}" aria-pressed="${st.tool === k}" aria-label="${l}" title="${l}">${icon(ic)}</button>`).join("")}
    <span class="va-sep"></span>
    <button type="button" class="va-b" data-va="undo" aria-label="Annuler la dernière forme">${icon("undo")}</button>
    <button type="button" class="va-b" data-va="clear" aria-label="Effacer les formes">${icon("trash")}</button>
  </div>
  <div class="va-row">
    <span class="va-ic" aria-hidden="true">${icon("sun")}</span><input type="range" id="va-bright" min="60" max="260" step="5" value="${st.bright}" aria-label="Luminosité"><span id="va-bv" class="xs muted">${st.bright} %</span>
    <span class="va-sep"></span>
    ${VA_COLORS.map(c => `<button type="button" class="va-c" data-va="color" data-v="${c}" aria-pressed="${st.color === c}" aria-label="Couleur" style="--c:${c}"></button>`).join("")}
  </div>
  <p class="xs muted va-help" id="va-help">${vaHelp(st.tool)}</p>
</div>`;
}
function vaHelp(t) {
  return { line: "Glisse sur la vidéo pour tracer une ligne : son angle avec l'horizontale s'affiche.", v: "Touche la vidéo pour poser une verticale (axe de la tête, ligne des fesses…).", h: "Touche la vidéo pour poser une horizontale (hauteur de la tête…).", angle: "Glisse du sommet vers le 1er point, puis touche le 2e point : l'angle s'affiche.", arrow: "Glisse pour tracer une flèche.", circle: "Glisse depuis le centre pour tracer un cercle.", rect: "Glisse d'un coin à l'autre." }[t] || "Glisse le doigt sur la vidéo pour avancer ou reculer finement, touche-la pour lecture / pause. Choisis une forme pour dessiner : elles restent enregistrées sur ce téléphone pour cette vidéo.";
}
const VA = {
  S: {}, keep: null, raf: 0,
  st(id) { if (!this.S[id]) { let shapes = []; try { shapes = JSON.parse(localStorage.getItem("golf-va-" + id) || "[]"); } catch (e) {} this.S[id] = { rate: 1, bright: 100, tool: null, color: VA_COLORS[0], shapes, draft: null }; } return this.S[id]; },
  persist(id) { try { localStorage.setItem("golf-va-" + id, JSON.stringify(this.S[id].shapes)); } catch (e) {} },
  save() { const v = document.getElementById("va-video"), w = v && v.closest(".va"); this.keep = v ? { id: w.dataset.vid, t: v.currentTime, paused: v.paused } : null; cancelAnimationFrame(this.raf); },
  mount() {
    const w = document.querySelector(".va"); if (!w) return;
    const id = w.dataset.vid, st = this.st(id), v = w.querySelector("#va-video"), cv = w.querySelector("#va-canvas"), stage = w.querySelector(".va-stage"), seek = w.querySelector("#va-seek"), tm = w.querySelector("#va-time");
    const keep = this.keep && this.keep.id === id ? this.keep : null; this.keep = null;
    const fmt = t => (Math.round(t * 100) / 100).toFixed(2).replace(".", ",") + " s";
    const size = () => {
      const r = v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : 16 / 9, maxH = Math.min(innerHeight * 0.62, 560), maxW = stage.parentElement.clientWidth;
      let W = maxW, H = W / r; if (H > maxH) { H = maxH; W = H * r; }
      stage.style.width = W + "px"; stage.style.height = H + "px";
      const dpr = devicePixelRatio || 1; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); this.draw(id);
    };
    const sync = () => { if (v.duration) { seek.value = Math.round(v.currentTime / v.duration * 1000); tm.textContent = fmt(v.currentTime) + " / " + fmt(v.duration); } };
    const loop = () => { sync(); if (!v.paused) this.raf = requestAnimationFrame(loop); };
    const playIc = () => { w.querySelector(".va-play").innerHTML = icon(v.paused ? "play" : "pause"); };
    v.playbackRate = st.rate; v.style.filter = `brightness(${st.bright / 100})`;
    v.addEventListener("loadedmetadata", () => { size(); if (keep) { v.currentTime = keep.t; if (!keep.paused) v.play().catch(() => {}); } sync(); });
    v.addEventListener("play", () => { playIc(); cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(loop); });
    v.addEventListener("pause", () => { playIc(); sync(); });
    v.addEventListener("seeked", sync); v.addEventListener("ended", playIc);
    seek.addEventListener("input", () => { if (v.duration) { v.pause(); v.currentTime = seek.value / 1000 * v.duration; } });
    w.querySelector("#va-bright").addEventListener("input", e => { st.bright = Number(e.target.value); v.style.filter = `brightness(${st.bright / 100})`; w.querySelector("#va-bv").textContent = st.bright + " %"; });
    w.addEventListener("click", e => {
      const b = e.target.closest("[data-va]"); if (!b) return; const a = b.dataset.va;
      if (a === "play") { if (v.paused) v.play().catch(() => {}); else v.pause(); }
      else if (a === "step") { v.pause(); v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + Number(b.dataset.d) / 30)); }
      else if (a === "rate") { st.rate = Number(b.dataset.v); v.playbackRate = st.rate; w.querySelectorAll('[data-va="rate"]').forEach(x => x.setAttribute("aria-pressed", String(x === b))); }
      else if (a === "tool") { st.tool = st.tool === b.dataset.v ? null : b.dataset.v; st.draft = null; w.querySelectorAll('[data-va="tool"]').forEach(x => x.setAttribute("aria-pressed", String(x.dataset.v === st.tool))); cv.style.pointerEvents = st.tool ? "auto" : "none"; w.querySelector("#va-help").textContent = vaHelp(st.tool); this.draw(id); }
      else if (a === "color") { st.color = b.dataset.v; w.querySelectorAll('[data-va="color"]').forEach(x => x.setAttribute("aria-pressed", String(x === b))); }
      else if (a === "undo") { st.draft = null; st.shapes.pop(); this.persist(id); this.draw(id); }
      else if (a === "clear") { st.draft = null; st.shapes = []; this.persist(id); this.draw(id); }
    });
    // Glisser sur la vidéo (sans forme active) : défilement fin, toute la largeur = 2 s ; simple toucher = lecture / pause
    let sc = null;
    v.addEventListener("pointerdown", e => { if (st.tool) return; sc = { x: e.clientX, t: v.currentTime, moved: false, was: !v.paused }; v.setPointerCapture(e.pointerId); });
    v.addEventListener("pointermove", e => { if (!sc || !v.duration) return; const dx = e.clientX - sc.x; if (!sc.moved && Math.abs(dx) < 6) return; if (!sc.moved) { sc.moved = true; v.pause(); }
      v.currentTime = Math.max(0, Math.min(v.duration, sc.t + dx / stage.clientWidth * Math.min(2, v.duration))); sync(); });
    v.addEventListener("pointerup", () => { if (!sc) return; if (!sc.moved) { if (v.paused) v.play().catch(() => {}); else v.pause(); } sc = null; });
    v.addEventListener("pointercancel", () => { sc = null; });
    // Appui long sur image précédente / suivante : défilement continu
    w.querySelectorAll('[data-va="step"]').forEach(btn => { let tmr = null, rep2 = null;
      const stop = () => { clearTimeout(tmr); clearInterval(rep2); };
      btn.addEventListener("pointerdown", () => { stop(); tmr = setTimeout(() => { rep2 = setInterval(() => { v.pause(); v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + Number(btn.dataset.d) / 30)); }, 90); }, 350); });
      ["pointerup", "pointerleave", "pointercancel"].forEach(ev => btn.addEventListener(ev, stop)); });
    cv.style.pointerEvents = st.tool ? "auto" : "none";
    const pt = e => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; };
    let drag = null;
    cv.addEventListener("pointerdown", e => {
      if (!st.tool) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); const p0 = pt(e);
      if (st.tool === "angle" && st.draft && st.draft.stage === 2) { st.draft.c = p0; drag = "angle2"; this.draw(id); return; }
      if (st.tool === "v" || st.tool === "h") { st.shapes.push({ t: st.tool, a: p0, col: st.color }); this.persist(id); this.draw(id); return; }
      st.draft = { t: st.tool, a: p0, b: p0, col: st.color, stage: 1 }; drag = "new"; this.draw(id);
    });
    cv.addEventListener("pointermove", e => { if (!drag || !st.draft) return; const p1 = pt(e); if (drag === "angle2") st.draft.c = p1; else st.draft.b = p1; this.draw(id); });
    cv.addEventListener("pointerup", () => {
      if (!drag || !st.draft) { drag = null; return; } const d = st.draft;
      if (drag === "angle2") { st.shapes.push({ t: "angle", a: d.a, b: d.b, c: d.c, col: d.col }); st.draft = null; }
      else if (d.t === "angle") { if (Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]) > 0.01) { d.stage = 2; d.c = d.b; } else st.draft = null; }
      else { if (Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]) > 0.01) st.shapes.push({ t: d.t, a: d.a, b: d.b, col: d.col }); st.draft = null; }
      drag = null; this.persist(id); this.draw(id);
    });
    addEventListener("resize", () => { if (document.body.contains(stage)) size(); }, { once: true });
    if (v.readyState >= 1) { size(); if (keep) v.currentTime = keep.t; sync(); }
    playIc();
  },
  draw(id) {
    const cv = document.getElementById("va-canvas"); if (!cv) return; const st = this.st(id), g = cv.getContext("2d"), W = cv.width, H = cv.height, k = W / (cv.clientWidth || W);
    g.clearRect(0, 0, W, H); g.lineCap = "round"; g.lineJoin = "round";
    const X = p => [p[0] * W, p[1] * H];
    const label = (x, y, t, col) => { g.font = `${600} ${13 * k}px "IBM Plex Sans", system-ui, sans-serif`; const m = g.measureText(t).width; g.fillStyle = "rgba(15,23,42,.78)"; g.fillRect(x - 4 * k, y - 15 * k, m + 8 * k, 20 * k); g.fillStyle = col; g.fillText(t, x, y); };
    const deg = (u, v2) => { const a = Math.atan2(u[1], u[0]) - Math.atan2(v2[1], v2[0]); let d = Math.abs(a * 180 / Math.PI) % 360; return d > 180 ? 360 - d : d; };
    const one = s => {
      g.strokeStyle = s.col; g.fillStyle = s.col; g.lineWidth = 3 * k; g.setLineDash([]);
      const [ax, ay] = X(s.a);
      if (s.t === "v") { g.setLineDash([10 * k, 7 * k]); g.beginPath(); g.moveTo(ax, 0); g.lineTo(ax, H); g.stroke(); return; }
      if (s.t === "h") { g.setLineDash([10 * k, 7 * k]); g.beginPath(); g.moveTo(0, ay); g.lineTo(W, ay); g.stroke(); return; }
      const [bx, by] = X(s.b);
      if (s.t === "line" || s.t === "arrow" || s.t === "angle") { g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
      if (s.t === "line") { const a = Math.abs(Math.atan2(-(by - ay), bx - ax) * 180 / Math.PI); const d = a > 90 ? 180 - a : a; label((ax + bx) / 2 + 8 * k, (ay + by) / 2 - 8 * k, Math.round(d) + "°", s.col); }
      if (s.t === "arrow") { const an = Math.atan2(by - ay, bx - ax), L = 14 * k; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - L * Math.cos(an - 0.45), by - L * Math.sin(an - 0.45)); g.lineTo(bx - L * Math.cos(an + 0.45), by - L * Math.sin(an + 0.45)); g.closePath(); g.fill(); }
      if (s.t === "circle") { g.beginPath(); g.arc(ax, ay, Math.hypot(bx - ax, by - ay), 0, Math.PI * 2); g.stroke(); }
      if (s.t === "rect") { g.strokeRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay)); }
      if (s.t === "angle") {
        g.beginPath(); g.arc(ax, ay, 4 * k, 0, Math.PI * 2); g.fill();
        if (s.c) { const [cx, cy] = X(s.c); g.beginPath(); g.moveTo(ax, ay); g.lineTo(cx, cy); g.stroke();
          const a1 = Math.atan2(by - ay, bx - ax), a2 = Math.atan2(cy - ay, cx - ax), r = 26 * k; let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
          g.lineWidth = 2 * k; g.beginPath(); g.arc(ax, ay, r, a1, a1 + d, d < 0); g.stroke();
          const mid = a1 + d / 2; label(ax + Math.cos(mid) * (r + 10 * k), ay + Math.sin(mid) * (r + 10 * k) + 5 * k, Math.round(deg([bx - ax, by - ay], [cx - ax, cy - ay])) + "°", s.col); }
      }
    };
    st.shapes.forEach(one); if (st.draft) one(st.draft);
  }
};

/* ---------- Infobulle des graphiques (survol souris ou appui au doigt) ---------- */
(() => {
  let tip = null, cur = null;
  const show = (el, e) => {
    if (!tip) { tip = document.createElement("div"); tip.style.cssText = "position:fixed;z-index:9999;pointer-events:none;max-width:260px;padding:7px 9px;border-radius:8px;background:#0f2340;color:#f3ead8;font:12px/1.45 'IBM Plex Sans',system-ui,sans-serif;white-space:pre-line;box-shadow:0 4px 14px rgba(0,0,0,.18)"; document.body.appendChild(tip); }
    if (cur !== el) { if (cur) cur.setAttribute("fill", "transparent"); cur = el; el.setAttribute("fill", "rgba(15,35,64,.07)"); tip.textContent = el.dataset.tip; }
    tip.style.display = "block"; const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, e.clientX + 12)) + "px"; tip.style.top = (e.clientY - h - 12 < 8 ? e.clientY + 16 : e.clientY - h - 12) + "px";
  };
  const hide = () => { if (cur) cur.setAttribute("fill", "transparent"); cur = null; if (tip) tip.style.display = "none"; };
  document.addEventListener("pointermove", e => { const el = e.target.closest && e.target.closest("[data-tip]"); if (el) show(el, e); else if (cur) hide(); });
  document.addEventListener("pointerdown", e => { const el = e.target.closest && e.target.closest("[data-tip]"); if (el) show(el, e); else hide(); });
  addEventListener("scroll", hide, { passive: true }); addEventListener("hashchange", hide);
})();

/* ---------- Événements ---------- */
document.addEventListener("click", async e => {
  const tr = e.target.closest("tr[data-href]"); if (tr && !e.target.closest("a")) { location.hash = tr.dataset.href; return; }
  const seg = e.target.closest(".seg button[data-v]:not([data-act])");
  if (seg) { seg.parentElement.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === seg))); return; }
  const b = e.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (b.tagName === "A" && a !== "close-go") e.preventDefault();
  if (T && a.startsWith("t-") && T.act(a, b)) return;
  const d = S.draft;
  switch (a) {
    case "logout": if (!DEMO) firebase.auth().signOut(); break;
    case "back": if (S.draft && S.draft.stage === "finish" && parts()[0] === "partie") { S.draft.stage = "holes"; saveDraft(); render(); break; } if (history.length > 1) history.back(); else location.hash = "#/plan"; break;
    case "close": closeSheet(); break;
    case "close-go": closeSheet(); break;
    case "add-menu": openAddMenu(); break;
    case "upload-cancel": if (S.uploadTask) S.uploadTask.cancel(); break;
    case "plan-yes": case "plan-no": { const m = S.data.messages.find(x => x._id === id); if (!m) break; const yes = a === "plan-yes"; b.disabled = true;
      try { await Store.add("messages", { ref: m.ref, role: "user", text: yes ? "Oui, ajoute ces exercices à mon plan d'entraînement." : "Non merci, pas dans le plan pour l'instant.", at: new Date().toISOString(), status: yes ? "open" : "answered", planReply: m._id, planAdd: yes, drills: m.drills || [] }); toast(yes ? "Demande d'ajout au plan envoyée" : "Noté"); }
      catch (x) { console.error(x); toast("Envoi impossible"); b.disabled = false; } break; }
    case "memo": S.memoTab = S.memoTab || "round"; S.memoDraft = null; openSheet("Pense-bête", memoHtml(S.memoTab)); break;
    case "memo-tab": if (S.memoDraft) { try { await memoSave(); } catch (x) { break; } } S.memoTab = b.dataset.v; $("#sheet-body").innerHTML = memoHtml(S.memoTab); break;
    case "memo-type": if (S.memoDraft) { try { await memoSave(); } catch (x) { break; } } S.memoType = b.dataset.v; lsSet("golf-memo-type", b.dataset.v); $("#sheet-body").innerHTML = memoHtml(S.memoTab); break;
    case "memo-edit": { const c = memoCtx(); S.memoDraft = { ctx: c, list: [...memoMine(c).list] }; $("#sheet-body").innerHTML = memoHtml(S.memoTab); break; }
    case "memo-add": { memoSync(); S.memoDraft.list.push(""); $("#sheet-body").innerHTML = memoHtml(S.memoTab); const t = [...document.querySelectorAll("#sheet-body [data-memo-i]")].pop(); if (t) t.focus(); break; }
    case "memo-del": memoSync(); S.memoDraft.list.splice(Number(b.dataset.i), 1); $("#sheet-body").innerHTML = memoHtml(S.memoTab); break;
    case "memo-mv": { memoSync(); const L = S.memoDraft.list, i = Number(b.dataset.i), j = i + Number(b.dataset.d); if (j < 0 || j >= L.length) break; [L[i], L[j]] = [L[j], L[i]]; $("#sheet-body").innerHTML = memoHtml(S.memoTab); const btn = document.querySelector(`#sheet-body [data-act="memo-mv"][data-i="${j}"][data-d="${b.dataset.d}"]`); if (btn && !btn.disabled) btn.focus(); break; }
    case "memo-take": { memoSync(); const x = memoCoach(S.memoDraft.ctx).coach[Number(b.dataset.i)]; if (x && !S.memoDraft.list.includes(x)) S.memoDraft.list.push(x); $("#sheet-body").innerHTML = memoHtml(S.memoTab); break; }
    case "memo-cancel": S.memoDraft = null; $("#sheet-body").innerHTML = memoHtml(S.memoTab); break;
    case "memo-save": b.disabled = true; try { await memoSave(); } catch (x) { b.disabled = false; break; } $("#sheet-body").innerHTML = memoHtml(S.memoTab); break;
    case "memo-reset": if (!confirm("Remplacer tes points par ceux du coach ?")) break; S.memoDraft.list = [...memoCoach(S.memoDraft.ctx).travail]; $("#sheet-body").innerHTML = memoHtml(S.memoTab); break;
    case "imp-reset": S.imp = null; render(); break;
    case "act-per": lsSet("golf-per", b.dataset.v); render(); break;
    case "imp-hist-clear": if (!confirm("Effacer tout l'historique de jeu sans carte ? Les cartes ne sont pas touchées.")) break; await Store.set("profile", "main", { playHistory: [] }, true); toast("Historique effacé"); break;
    case "imp-go": { const I = S.imp; if (!I || I.saving) break; I.saving = true; b.disabled = true; b.textContent = "Import en cours…"; let r = 0, s2 = 0;
      try { for (const g of I.rounds.filter(g => !g.errs.length && !g.dup)) { await saveImportedRound(g); r++; }
        for (const x of I.sessions.filter(x => !x.errs.length && !x.dup)) { await Store.add("sessions", { date: x.date, duration: x.duration, tags: x.tags, content: x.content, result: x.result, rating: x.rating, notes: x.notes, imported: true }); s2++; }
        const okH = (I.hist || []).filter(x => !x.errs.length && !x.dup);
        if (okH.length) { const h = ((S.profile && S.profile.playHistory) || []).concat(okH.map(x => ({ date: x.date, holes: x.holes, course: x.course, notes: x.notes }))).sort((a, b) => a.date.localeCompare(b.date)); await Store.set("profile", "main", { playHistory: h }, true); }
        S.imp = { done: { r, s: s2, h: okH.length } }; toast("Import terminé"); }
      catch (e) { console.error(e); S.imp = { done: { r, s: s2 } }; toast(`Import interrompu après ${r + s2} élément(s)` + (e.code ? " · " + e.code : "")); }
      render(); break; }
    case "j-more": S.jMax += 60; render(); break;
    case "dd": { const k = b.dataset.k, arr = k === "type" ? S.tagSel : k === "jk" ? S.jSel : S.statusSel, v = b.dataset.v, i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); S.ddOpen = k; render(); break; }
    case "dd-all": { const k = b.dataset.k; if (k === "type") S.tagSel = []; else if (k === "jk") S.jSel = []; else S.statusSel = []; S.ddOpen = null; render(); break; }
    case "sess-check": { const x = S.plan.sessions.find(y => y.id === b.dataset.sid); if (x) { b.disabled = true; try { await markSession(x); } catch (e) { console.error(e); toast("Enregistrement impossible" + (e.code ? " · " + e.code : "")); b.disabled = false; } } break; }
    case "del-completion": if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Confirmer"; break; } await Store.del("completions", id); toast("Supprimée"); break;
    case "ex-toggle": { const s = S.plan.sessions.find(x => x.id === b.dataset.sid); if (!s) break; const d = doneOf(s).slice(); d[Number(b.dataset.i)] = !d[Number(b.dataset.i)]; const dt = doneToday(s.id);
      if (dt) { const n = d.filter(Boolean).length; await Store.set("completions", dt._id, { blocksDone: d, status: n && n < s.blocks.length ? "Partielle" : "Faite" }, true); } else { lsSet("golf-done-" + s.id, { date: iso(), d }); render(); } break; }
    case "setup-club": { const c = S.catalog.find(x => x.id === b.dataset.v); S.setup.club = c.id; S.setup.course = c.courses.length === 1 ? c.courses[0].id : null; S.setup.tee = null; if (S.setup.course) defaultTee(); refreshPicker(); break; }
    case "setup-course": S.setup.course = b.dataset.v; S.setup.tee = null; defaultTee(); refreshPicker(); break;
    case "setup-tee": S.setup.tee = b.dataset.v; refreshPicker(); break;
    case "setup-mine": S.setup.course = b.dataset.v; S.setup.club = null; refreshPicker(); break;
    case "setup-pending": S.setup.q = b.dataset.v; S.setup.newName = b.dataset.v; S.setup.course = null; S.setup.club = null; refreshPicker(); break;
    case "setup-new": S.setup.newName = S.setup.q.trim(); S.setup.course = null; S.setup.club = null; refreshPicker(); break;
    case "setup-clear": S.setup = { q: "", club: null, course: null, tee: null }; refreshPicker(); const i = document.getElementById("ed-search"); i && i.focus(); break;

    case "form": openForm(b.dataset.kind, id); break;
    case "sheet-del": if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Confirmer la suppression"; break; }
      try { await Store.del(FORMS[editing.kind].col, editing.id); const k = editing.kind; closeSheet(); toast("Supprimé"); if (k === "session" && location.hash.startsWith("#/entrainement/")) location.hash = "#/entrainements"; } catch (x) { sheetErr("Suppression impossible."); } break;
    case "pf": S.planFilter = b.dataset.f; render(); break;
    case "tf": S.tagFilter = b.dataset.f || null; render(); break;
    case "tag-pick": b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); break;
    case "vf": S.vidFilter = b.dataset.f; render(); break;
    case "unvalidate": if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Confirmer"; break; } await Store.del("validations", id); toast("Validation annulée"); break;
    case "del-note": case "del-video": case "del-link": case "del-round": case "del-result": {
      if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Confirmer"; break; }
      const col = { "del-note": "notes", "del-video": "videos", "del-link": "drillLinks", "del-round": "rounds", "del-result": "drillResults" }[a];
      const doc = S.data[col].find(x => x._id === id);
      try { if (doc && doc.path) await Store.removeFile(doc.path); if (doc && doc.files) for (const f of doc.files) await Store.removeFile(f.path); await Store.del(col, id); toast("Supprimé"); if (a === "del-round") location.hash = "#/parties"; } catch (x) { toast("Suppression impossible."); }
      break; }
    case "chat-retry": { const m = S.data.messages.find(x => x._id === id); if (!m) break; b.disabled = true;
      try { await Store.del("messages", id); await Store.add("messages", { ref: m.ref, role: "user", text: m.text, at: new Date().toISOString(), status: "open" }); } catch (x) { console.error(x); toast("Nouvel essai impossible"); } break; }
    case "chat-sugg": case "chat-about": { const ta = document.getElementById("cq-" + id); if (ta) { ta.value = a === "chat-about" ? `À propos de « ${b.dataset.t} » : ` : b.dataset.t; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); ta.scrollIntoView({ block: "center", behavior: "smooth" }); } break; }
    case "vid-angle": await Store.set("videos", id, { angle: b.dataset.v }, true); break;
    case "ask-analysis": await Store.set("videos", id, { analysis: { status: "requested", requestedAt: iso() } }, true); toast("Analyse demandée"); break;
    case "draft-finish": if (!d) break; if (!d.holes.some(h => h.score != null)) { toast("Aucun trou saisi."); break; } d.stage = "finish"; saveDraft(); if (location.hash !== "#/partie/new") location.hash = "#/partie/new"; else render(); window.scrollTo(0, 0); break;
    case "draft-new": if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Confirmer : abandonner la carte en cours"; break; } S.draft = null; saveDraft(); S.setup = { q: "", club: null, course: null, tee: null }; location.hash = "#/partie/new"; render(); break;
    case "draft-discard": if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Confirmer l'abandon"; break; } S.draft = null; saveDraft(); toast("Carte abandonnée"); if (location.hash !== "#/parties") location.hash = "#/parties"; else render(); break;
    case "h-go": S.hole = Math.max(0, Math.min(d.holes.length - 1, Number(b.dataset.i))); render(); break;
    case "h-score": { const h = d.holes[S.hole]; const v = Number(b.dataset.v); h.score = h.score === v ? null : v; saveDraft(); render(); break; }
    case "scr-flip-round": { const n = Number(b.dataset.n);
      if (id === "draft") { const h = d && d.holes.find(x => x.n === n); if (h && flipScr(h)) { saveDraft(); render(); } break; }
      const r = S.data.rounds.find(x => x._id === id); if (!r) break; const hd = (r.holesData || []).map(x => ({ ...x })), h = hd.find(x => x.n === n);
      if (!h || !flipScr(h)) break; b.disabled = true;
      try { await Store.set("rounds", id, roundFields(hd), true); toast(`Trou ${n} : scrambling ${holeScr(h) ? "réussi" : "raté"}`); } catch (x) { console.error(x); toast("Modification impossible"); b.disabled = false; }
      break; }
    case "scr-flip": { const h = d.holes[S.hole]; if (flipScr(h)) { saveDraft(); render(); } break; }
    case "h-set": { const h = d.holes[S.hole]; const k = b.dataset.k; let v = b.dataset.v;
      if (k === "par") { v = Number(v); h.par = v; if (v === 3) h.fw = null; } else if (k === "putts") { v = Number(v); h.putts = h.putts === v ? null : v; } else h[k] = h[k] === v ? null : v;
      saveDraft(); render(); break; }
    case "h-step": { const h = d.holes[S.hole]; const k = b.dataset.k; const base = h[k] ?? (k === "score" ? (h.par || 4) + 2 : 0); h[k] = Math.max(k === "score" ? 1 : 0, base + Number(b.dataset.d)); saveDraft(); render(); break; }
    case "h-next": case "h-finish": { const h = d.holes[S.hole]; if (h.score == null) h.score = h.par || 4; if (h.putts == null) h.putts = 2; if (a === "h-next") S.hole++; else d.stage = "finish"; saveDraft(); render(); window.scrollTo(0, 0); break; }
  }
});
function refreshPicker() { const el = document.getElementById("setup-picker"); if (el) el.innerHTML = setupPicker();
  const f = S.setup.course && findCourse(S.setup.course), seg = document.querySelector('[data-seg="holesCount"]');
  if (f && seg && f.course.par.length === 9 && S.setup._nine !== f.course.id) { S.setup._nine = f.course.id; seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.v === "9"))); } }
function defaultTee() { const f = findCourse(S.setup.course); if (!f) return; const saved = lsGet("golf-tee-" + f.course.id, null);
  const t = f.course.tees.find(x => x.name === saved) || f.course.tees.find(x => x.name === "Blanc" && x.gender === "M") || f.course.tees.find(x => x.gender === "M") || f.course.tees[0]; S.setup.tee = t ? t.name : null; }
// Pense-bête : enregistrer dès l'appui, avant que la fermeture du clavier ne déplace le bouton (sinon il faut toucher deux fois)
document.addEventListener("pointerdown", async e => {
  const b = e.target.closest('[data-act="memo-save"]'); if (!b || b.disabled) return; e.preventDefault();
  b.disabled = true; try { await memoSave(); } catch (x) { b.disabled = false; return; }
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  const sb = $("#sheet-body"); if (sb && !$("#sheet").hidden) sb.innerHTML = memoHtml(S.memoTab);
});
document.addEventListener("input", e => { if (e.target.id === "ed-search") { S.setup.q = e.target.value; S.setup.newName = null; const el = document.getElementById("course-sugg"); if (el) el.innerHTML = suggList(S.setup.q); } });
document.addEventListener("change", e => {
  if (e.target.id === "imp-file") { const f = e.target.files && e.target.files[0]; if (f) readImportFile(f); return; }
  const el = e.target.closest("[data-act-change]"); if (!el) return;
  if (el.dataset.actChange === "perf-course") { S.perf.course = el.value; S.perf.round = "all"; }
  if (el.dataset.actChange === "perf-round") S.perf.round = el.value;
  render();
});
document.addEventListener("submit", async e => {
  const form = e.target.closest("form[data-form]"); if (!form) return; e.preventDefault();
  const t = form.dataset.form;
  if (t === "setup") return startDraft(form);
  if (t === "finish") { S.draft.cost = form.cost.value; S.draft.notes = form.notes.value; saveDraft(); return saveRound(); }
  if (t === "note") return submitNote(form);
  if (t === "video") return submitVideo(form);
  if (t === "result") { const d = S.drills[form.dataset.drill]; const values = {}; let bad = null;
    for (const m of d.measure || []) { const raw = form["v_" + m.key].value.trim().replace(",", "."); if (raw === "") continue; const v = Number(raw);
      if (!isFinite(v) || v < 0 || (m.max && v > m.max)) { bad = m; break; } values[m.key] = v; }
    if (bad) { toast(`${bad.label} : valeur entre 0 et ${bad.max || "…"}`); return; }
    const note = form.note.value.trim(); if (!Object.keys(values).length && !note) { toast("Saisis au moins un résultat."); return; }
    const btn = form.querySelector("button[type=submit]"); btn.disabled = true;
    const date = form.date.value || iso(), kept = [...form.querySelectorAll("[data-keep]")].map(el => [el.id, el.value]); kept.forEach(([id]) => document.getElementById(id).value = "");
    try { await Store.add("drillResults", { drill: d.id, date, session: form.dataset.sid || null, values, note, at: new Date().toISOString() }); toast("Résultat enregistré"); }
    catch (x) { console.error(x); kept.forEach(([id, v]) => { const el = document.getElementById(id); if (el) el.value = v; }); toast("Enregistrement impossible" + (x.code ? " · " + x.code : "")); }
    btn.disabled = false; return; }
  if (t === "chat") { const text = form.text.value.trim(); if (!text) { toast("Écris ta question."); return; } const btn = form.querySelector("button[type=submit]"); btn.disabled = true;
    const ta = form.text; ta.value = "";
    try { await Store.add("messages", { ref: "video:" + form.dataset.id, role: "user", text, at: new Date().toISOString(), status: "open" }); toast("Question envoyée"); } catch (x) { console.error(x); const t2 = document.getElementById(ta.id); if (t2) t2.value = text; toast("Envoi impossible" + (x.code ? " · " + x.code : "")); }
    btn.disabled = false; return; }
  if (t === "link") { const url = form.url.value.trim(); if (!/^https?:\/\//.test(url)) { toast("Colle un lien complet (https://…)."); return; } await Store.add("drillLinks", { drill: form.dataset.drill, url, label: form.label.value.trim() }); form.reset(); toast("Vidéo ajoutée"); return; }
  if (t === "completion") { const rt = form.querySelector('[data-seg="rating"] [aria-pressed="true"]')?.dataset.v;
    try { await Store.set("completions", form.dataset.id, { rating: rt ? Number(rt) : null, feedback: form.feedback.value.trim() }, true); toast("Ressenti enregistré"); } catch (x) { console.error(x); toast("Enregistrement impossible."); } return; }
  if (t === "validate") {
    const st = form.querySelector('[data-seg="status"] [aria-pressed="true"]')?.dataset.v || "Faite";
    const rt = form.querySelector('[data-seg="rating"] [aria-pressed="true"]')?.dataset.v;
    try { await Store.set("validations", form.dataset.id, { status: st, blocksDone: (() => { const s = S.plan.sessions.find(x => x.id === form.dataset.id); return s ? doneOf(s) : null; })(), rating: rt ? Number(rt) : null, actualMin: num(form.actualMin.value), measure: form.measure.value.trim(), feedback: form.feedback.value.trim(), validatedAt: iso() }); lsSet("golf-done-" + form.dataset.id, null); toast("Séance validée"); }
    catch (x) { console.error(x); toast("Enregistrement impossible."); }
  }
});
document.addEventListener("toggle", e => { const d = e.target; if (d.classList && d.classList.contains("goal")) S.goalOpen = d.open; if (d.classList && d.classList.contains("dd")) { if (d.open) { S.ddOpen = d.dataset.dd; document.querySelectorAll("details.dd[open]").forEach(o => { if (o !== d) o.open = false; }); } else if (S.ddOpen === d.dataset.dd) S.ddOpen = null; } }, true);
document.addEventListener("click", e => { if (!e.target.closest("details.dd")) document.querySelectorAll("details.dd[open]").forEach(o => { o.open = false; }); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#sheet").hidden) closeSheet(); });
boot();
})();
