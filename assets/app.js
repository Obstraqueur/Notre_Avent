// Notre Avent — calendrier de l'Avent à deux, sans connexion.
// Chacun a son lien personnel (…/Notre_Avent/?k=CLÉ) : il dit qui on est, sans mot de passe.
// Chaque jour, l'un prépare un cadeau pour l'autre (photo, mot doux, verset), chacun son tour ;
// et la méditation sur Ruth du jour, à lire ensemble.
// Données : Supabase (projet « Cadeaux de Noël »), règles dans
// Cadeaux_de_Noel/supabase/migrations/20261201130000_notre_avent_liens.sql.

import { viewVillage, viewThemes } from "./village.js";

const SUPABASE_URL = "https://ekcpvezajijhrpgwgqwh.supabase.co";
const SUPABASE_KEY = "sb_publishable_PKSl-Jbjvz-Rd2OhF1GTNQ_dZbUlCkC";
const RUTH_FAMILY = "ab75c2ee-abae-4dfe-b8ba-a8d5e0a8581a";   // calendrier Ruth de la Famille Jean
// À partir de ce jour (et jusqu'à la veille du dernier jour), les cadeaux encore vides deviennent
// « un passage + un défi ». Le dernier jour (le 24), on s'offre tous les deux : 24 raisons + l'album du repas.
const DEFI_FROM = "2026-12-17";

// ---------------------------------------------------------------- outils
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const asDate = (d) => new Date(d + "T12:00:00");
const frDate = (d, o = { weekday: "long", day: "numeric", month: "long" }) => asDate(d).toLocaleDateString("fr-FR", o);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const frTime = (t) => new Date(t).toLocaleString("fr-FR", { weekday: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).replace(":", " h ");
const parisToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());

let toastTimer;
function toast(msg, error = false) {
  const t = $("#toast");
  t.textContent = msg; t.className = "toast" + (error ? " toast--error" : ""); t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 3200);
}
async function rpc(name, args) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST", cache: "no-store",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(args || {}),
  }).catch(() => { throw new Error("Pas de connexion internet."); });
  const data = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) throw new Error(data?.message || "Une erreur est survenue.");
  return data;
}
function busy(btn, on) { if (!btn) return; btn.disabled = on; if (on) { btn.dataset.label = btn.textContent; btn.textContent = "Un instant…"; } else if (btn.dataset.label) btn.textContent = btn.dataset.label; }

// Texte balisé des méditations : ^ centré, **gras**, _italique_, {b|…} couleurs.
function richText(text) {
  return (text || "").split(/\n\s*\n/).filter((p) => p.trim()).map((p) => {
    let center = false;
    if (p.startsWith("^")) { center = true; p = p.slice(1); }
    const h = esc(p.trim())
      .replace(/\{([brgos])\|([\s\S]+?)\}/g, '<span class="hl hl--$1">$2</span>')
      .replace(/\*\*([\s\S]+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[\s(«>])_([\s\S]+?)_(?=$|[\s.,;:!?)»<])/g, "$1<em>$2</em>")
      .replace(/\n/g, "<br>");
    return `<p${center ? ' class="is-center"' : ""}>${h}</p>`;
  }).join("");
}

// Photos : réduites dans le navigateur, puis rangées dans la base (photo + vignette).
async function toJpeg(file, max, quality) {
  const bmp = await createImageBitmap(file).catch(() => { throw new Error("Cette image ne peut pas être lue."); });
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", quality);
}
async function preparePhoto(file) {
  let photo = await toJpeg(file, 1400, 0.82);
  if (photo.length > 1400000) photo = await toJpeg(file, 1000, 0.75);
  return { photo, thumb: await toJpeg(file, 260, 0.7) };
}
const photoCache = {};
async function photoOf(day) {
  if (!(day in photoCache)) photoCache[day] = (await rpc("duo_photo", { p_key: KEY, p_day: day })) || "";
  return photoCache[day];
}


// Vraies pages du livret (publiées chiffrées avec le calendrier public ; clé donnée le jour venu).
const BOOK_SITE = "https://obstraqueur.github.io/Calendrier_Avent/";
let bookCards = null;
const bookCache = {};
async function bookPages(day) {
  if (!day || !crypto.subtle) return null;
  bookCards ||= rpc("advent_cards", { p_lang: "fr" }).catch(() => []);
  const c = (await bookCards).find((x) => x.day === day && x.key);
  if (!c) return null;
  if (bookCache[day]) return bookCache[day];
  const key = await crypto.subtle.importKey("raw", Uint8Array.from(atob(c.key), (ch) => ch.charCodeAt(0)), "AES-GCM", false, ["decrypt"]);
  const urls = [];
  for (let n = 1; n <= c.pages; n++) {
    const raw = new Uint8Array(await (await fetch(`${BOOK_SITE}assets/avent/${day.slice(0, 4)}/fr/${day}-${n}.bin`)).arrayBuffer());
    const img = await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw.slice(0, 12) }, key, raw.slice(12));
    urls.push(URL.createObjectURL(new Blob([img], { type: "image/webp" })));
  }
  return (bookCache[day] = urls);
}
async function fillBook(el, day, title) {
  const pages = await bookPages(day).catch(() => null);
  if (!pages || !el.isConnected) return;
  el.className = "book";
  el.innerHTML = pages.map((u, n) => `<img class="book__page" src="${u}" alt="${esc(title)} — ${n + 1}/${pages.length}">`).join("");
}

// Album du 24 : photos réduites dans le navigateur, vidéos telles quelles (50 Mo au plus).
const MEDIA_URL = (p) => `${SUPABASE_URL}/storage/v1/object/public/duo-media/${p}`;
function upload(path, blob, type, onProgress) {
  return new Promise((ok, ko) => {
    const x = new XMLHttpRequest();
    x.open("POST", `${SUPABASE_URL}/storage/v1/object/duo-media/${path}`);
    x.setRequestHeader("apikey", SUPABASE_KEY);
    x.setRequestHeader("Content-Type", type);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    x.onload = () => (x.status < 300 ? ok() : ko(new Error(x.status === 413 ? "Fichier trop lourd (50 Mo au plus)." : "L'envoi a échoué.")));
    x.onerror = () => ko(new Error("Pas de connexion internet."));
    x.send(blob);
  });
}
async function sendMedia(file, onProgress) {
  const id = crypto.randomUUID(), tok = state.duo.media_token;
  if (file.type.startsWith("image/")) {
    const blob = await (await fetch(await toJpeg(file, 2000, 0.85))).blob();
    const path = `${tok}/${id}.jpg`;
    await upload(path, blob, "image/jpeg", onProgress);
    await rpc("duo_add_media", { p_key: KEY, p_path: path, p_kind: "image" });
  } else if (file.type.startsWith("video/")) {
    if (file.size > 50 * 1024 * 1024) throw new Error(`« ${file.name} » fait plus de 50 Mo : raccourcis-la ou envoie-la en qualité réduite.`);
    const ext = (/\.(mp4|mov|webm|m4v)$/i.exec(file.name)?.[1] || (file.type.includes("quicktime") ? "mov" : file.type.includes("webm") ? "webm" : "mp4")).toLowerCase();
    const path = `${tok}/${id}.${ext}`;
    await upload(path, file, file.type || "video/mp4", onProgress);
    await rpc("duo_add_media", { p_key: KEY, p_path: path, p_kind: "video" });
  } else throw new Error(`« ${file.name} » n'est ni une photo ni une vidéo.`);
}

// ---------------------------------------------------------------- clé personnelle
const params = new URLSearchParams(location.search);
let KEY = params.get("k") || "";
try {
  if (KEY) localStorage.setItem("notre-avent-cle", KEY);
  else KEY = localStorage.getItem("notre-avent-cle") || "";
} catch {}

// ---------------------------------------------------------------- état
const state = { duo: null, ruth: [], loaded: false, editing: false, justOpened: new Set() };
const root = $("#root");
const ruthCover = (d) => d?.cover ? "assets/ruth/" + d.cover.split("/").pop() : "";
const ruthOf = (day) => state.ruth.find((r) => r.day === day);

async function loadRuth() { try { state.ruth = (await rpc("advent_public", { p_family: RUTH_FAMILY })) || []; } catch { state.ruth = []; } }
async function loadDuo() { state.duo = KEY ? await rpc("duo_page", { p_key: KEY }) : null; }

// ---------------------------------------------------------------- routes
async function route() {
  if (!state.duo) return viewNoKey();
  if (!state.duo.me.name) return viewName();
  if (location.hash === "#/themes") return viewThemes(root, { esc, hero, tabs });
  const v = location.hash.match(/^#\/village(?:\/(\d+))?$/);
  if (v) return viewVillage(root, { rpc, KEY, esc, toast, hero, tabs }, v[1] === undefined ? null : +v[1]);
  const m = location.hash.match(/^#\/jour\/(\d{4}-\d{2}-\d{2})$/);
  return m ? viewDay(m[1]) : viewHome();
}
window.addEventListener("hashchange", () => route().catch(fail));
function fail(e) { console.error(e); toast(e.message || "Une erreur est survenue.", true); }

function hero(inner = "", after = "") {
  const d = state.duo;
  const names = d && d.me.name ? [d.me.name, d.partner?.name].filter(Boolean).map(esc).join(" & ") : "";
  const left = Math.round((asDate(`${parisToday().slice(0, 4)}-12-25`) - asDate(parisToday())) / 864e5);
  return `<header class="hero">${inner}
    <p class="hero__heart">♥</p>
    <h1>${esc(d?.name || "Notre Avent")}</h1>
    <p class="hero__names">${names || "Un cadeau chacun son tour, jusqu'à Noël."}</p>
    ${left > 0 && left < 40 ? `<span class="pill">${left === 1 ? "Noël, c'est demain !" : `Plus que ${left} jours avant Noël`}</span>` : ""}${after}
  </header>`;
}

const tabs = (on) => `<nav class="tabs"><a href="#" class="${on === "cal" ? "is-on" : ""}">Calendrier</a><a href="#/village" class="${on === "village" ? "is-on" : ""}">Le village</a><a href="#/themes" class="${on === "themes" ? "is-on" : ""}">Thèmes</a></nav>`;

function viewNoKey() {
  root.innerHTML = hero() + `<main><section class="card auth">
    <h2 class="h2">Ouvre ton lien personnel</h2>
    <p>Ce calendrier se partage à deux : chacun a son propre lien. Ouvre celui qu'on t'a envoyé ; ensuite, cette page s'en souviendra.</p>
    ${KEY ? `<p class="error">Ce lien n'est pas (ou plus) valide.</p>` : ""}
  </section></main>`;
}

function viewName() {
  root.innerHTML = hero() + `<main><section class="card auth">
    <p class="kicker">Bienvenue</p><h2 class="h2">${state.duo.partner?.name ? `${esc(state.duo.partner.name)} t'a préparé un calendrier de l'Avent` : "Un calendrier de l'Avent rien que pour vous deux"}</h2>
    <p>Chaque jour, l'un de vous deux prépare un petit cadeau pour l'autre : une photo, un mot doux et un verset. Et vous lisez ensemble la méditation du jour sur Ruth.</p>
    <form id="f-name"><div class="field"><label for="n">Ton prénom</label><input class="input" id="n" name="n" required maxlength="40" autocomplete="given-name"></div>
      <button class="btn btn--rose btn--block" type="submit">Entrer</button></form>
  </section></main>`;
  $("#f-name").onsubmit = async (e) => {
    e.preventDefault();
    const btn = $("button", e.target); busy(btn, true);
    try { await rpc("duo_set_name", { p_key: KEY, p_name: e.target.n.value }); await loadDuo(); await route(); }
    catch (err) { busy(btn, false); fail(err); }
  };
}

// ---------------------------------------------------------------- accueil
function ruthCard(day) {
  const r = ruthOf(day);
  if (!r || !r.open) return "";
  return `<section class="card ruth">
    <button class="ruth__cover" data-ruth="${r.day}" aria-label="Lire la méditation">${ruthCover(r) ? `<img src="${ruthCover(r)}" alt="">` : ""}</button>
    <div><p class="kicker">À lire ensemble</p><h2 class="h2">${esc(r.title)}</h2>
      <button class="btn btn--ghost" data-ruth="${r.day}">Lire la méditation</button></div></section>`;
}
const who = (slot) => { const d = state.duo; return slot === d.me.slot ? d.me.name : (d.partner?.name || "l'autre"); };
const partnerName = () => state.duo.partner?.name || "l'autre";
const isLast = (x) => x && x.day === state.duo.end;
const isDefi = (x) => x && x.day >= DEFI_FROM && x.day < state.duo.end;
const reasonsCount = (a) => (a || []).filter((r) => r && r.trim()).length;
const focusDay = () => { const d = state.duo; return d.today < d.start ? d.start : d.today > d.end ? d.end : d.today; };

async function viewHome() {
  const d = state.duo, today = d.today, focus = focusDay();
  const fd = d.days.find((x) => x.day === focus);
  root.innerHTML = hero("", tabs("cal")) + `<main>
    <div class="today">
      ${isLast(fd) ? `<section class="card last-card"><p class="kicker">${focus === today ? "Aujourd'hui" : "Dernier jour"} · ${esc(frDate(focus))}</p>
          <h2 class="h2">Le 24, on s'offre tous les deux</h2><p class="muted">Nos 24 raisons, et l'album du repas de famille.</p>
          <a class="btn btn--rose" href="#/jour/${fd.day}">Ouvrir notre 24</a></section>`
        : `<section class="card" id="gift-zone"><p class="kicker">${focus === today ? "Aujourd'hui" : today < d.start ? "Premier jour" : "Dernier jour"} · ${esc(frDate(focus))}</p>${await giftBlock(fd)}</section>`}
      ${ruthCard(focus)}
      ${!isLast(fd) && today >= DEFI_FROM && today < d.end ? lastTeaser() : ""}
    </div>
    <h2 class="section-title">Nos jours</h2>
    <p class="legend"><span class="l-me">${esc(d.me.name)} prépare</span><span class="l-you">${esc(partnerName())} prépare</span></p>
    <ol class="days">${d.days.map(dayTile).join("")}</ol>
  </main><footer>Fait avec ♥ pour vous deux.</footer>`;
  bindGift(fd);
}

function lastTeaser() {
  const d = state.duo, n = reasonsCount(d.reasons?.mine);
  return `<section class="card last-card"><p class="kicker">Le ${+d.end.slice(8)} se prépare</p>
    <h2 class="h2">24 raisons pour ${esc(partnerName())}</h2>
    <p class="muted">${n ? `Tu en as écrit ${n} sur 24.` : `Écris, petit à petit, 24 raisons pour lesquelles tu te sens bien avec ${esc(partnerName())}.`} ${esc(partnerName())} les découvrira le ${+d.end.slice(8)}.</p>
    <a class="btn btn--ghost" href="#/jour/${d.end}">${n ? "Continuer" : "Commencer"}</a></section>`;
}

function dayTile(x) {
  if (isLast(x)) {
    const d = state.duo, n = +x.day.slice(8), done = reasonsCount(d.reasons?.mine) >= 24;
    const lbl = `${frDate(x.day)} — on s'offre tous les deux`;
    return `<li class="day day--both ${x.day === d.today ? "day--today" : ""}"><a href="#/jour/${x.day}" aria-label="${esc(lbl)}"><span class="day__ico">${done ? "♥" : "✎"}</span><span class="day__n">${n}</span><span class="day__who">Nous deux</span></a></li>`;
  }
  const d = state.duo, today = d.today, n = +x.day.slice(8);
  const past = x.day <= today, thumb = x.gift?.thumb;
  let ico = "";
  if (x.mine) ico = x.gift ? (x.gift.opened_at ? "♥" : "✓") : (x.day >= today ? "✎" : "");
  else if (past) ico = x.gift ? (x.gift.opened_at || state.justOpened.has(x.day) ? "♥" : "🎁") : "…";
  const hideThumb = !x.mine && !x.gift?.opened_at && !state.justOpened.has(x.day);   // pas de spoiler avant ouverture
  const showPhoto = thumb && !hideThumb;
  const cls = ["day", x.mine ? "day--mine" : "day--theirs", x.day === today ? "day--today" : "", !past && !x.mine ? "day--future" : "", showPhoto ? "day--photo" : ""].join(" ");
  const label = `${frDate(x.day)} — ${x.mine ? "ton cadeau" : `cadeau de ${who(x.author_slot)}`}`;
  const inner = `${showPhoto ? `<img src="${thumb}" alt="">` : ""}<span class="day__ico">${ico}</span><span class="day__n">${n}</span><span class="day__who">${esc(who(x.author_slot))}</span>`;
  return `<li class="${cls}">${x.mine || past ? `<a href="#/jour/${x.day}" aria-label="${esc(label)}">${inner}</a>` : `<span aria-label="${esc(label)}, à venir">${inner}</span>`}</li>`;
}

// ---------------------------------------------------------------- cadeau d'un jour
async function giftContent(x, fromName) {
  const g = x.gift, photo = g.has_photo ? await photoOf(x.day) : "";
  return `<div class="gift">
    ${photo ? `<figure class="gift__photo" style="margin:0"><img src="${photo}" alt="Photo du ${esc(frDate(x.day))}"></figure>` : ""}
    ${g.message ? `<p class="gift__msg">${esc(g.message)}</p>` : ""}
    ${g.verse || g.verse_ref ? `<blockquote class="verse">${g.verse ? `<p>${esc(g.verse)}</p>` : ""}${g.verse_ref ? `<cite>${esc(g.verse_ref)}</cite>` : ""}</blockquote>` : ""}
    ${g.challenge ? `<div class="defi"><p class="defi__k">Le défi du jour</p><p class="defi__t">${esc(g.challenge)}</p></div>` : ""}
    <p class="gift__from">— ${esc(fromName)} ♥</p></div>`;
}

async function giftBlock(x) {
  const d = state.duo, today = d.today;
  if (!x) return `<p class="muted">Ce jour ne fait pas partie du calendrier.</p>`;
  const author = who(x.author_slot);
  if (x.mine) {
    if (x.gift && !state.editing) {
      const st = x.gift.opened_at ? `<span class="status status--ok">♥ Ouvert ${esc(frTime(x.gift.opened_at))}</span>`
        : x.day > today ? `<span class="status">Prêt — ${esc(partnerName())} le découvrira le ${esc(frDate(x.day, { day: "numeric", month: "long" }))}</span>`
        : `<span class="status">Pas encore ouvert</span>`;
      return `<h2 class="h2">Ton cadeau pour ${esc(partnerName())}</h2>
        <div class="row" style="margin-bottom:14px">${st}</div>
        ${await giftContent(x, d.me.name)}
        <div class="row" style="margin-top:16px"><button class="btn btn--ghost" data-act="edit">Modifier</button></div>`;
    }
    return editor(x);
  }
  if (x.day > today) return `<h2 class="h2">Le cadeau de ${esc(author)}</h2><p class="muted">Patience… il s'ouvrira le ${esc(frDate(x.day))}.</p>`;
  if (!x.gift) return `<h2 class="h2">${esc(author)} prépare ton cadeau…</h2>
    <p class="muted">Il n'est pas encore prêt. Reviens un peu plus tard ♥</p><div class="row"><button class="btn btn--ghost" data-act="reload">Actualiser</button></div>`;
  if (!x.gift.opened_at && !state.justOpened.has(x.day)) return `<div class="gift-wrap">
      <h2 class="h2">Un cadeau de ${esc(author)} t'attend</h2>
      <button class="box" data-act="unwrap" data-day="${x.day}" aria-label="Ouvrir le cadeau">
        <span class="box__body"></span><span class="box__ribbon-v"></span><span class="box__lid"></span><span class="box__bow"></span></button>
      <button class="btn btn--rose" data-act="unwrap" data-day="${x.day}">Ouvrir mon cadeau</button></div>`;
  return `<h2 class="h2">Ton cadeau de ${esc(author)}</h2>${await giftContent(x, author)}`;
}

function editor(x) {
  const g = x.gift || {}, d = state.duo;
  if (isDefi(x)) return `<h2 class="h2">${x.day === d.today ? "C'est ton tour" : "Préparer ce jour"} : un passage et un défi pour ${esc(partnerName())}</h2>
    <p class="muted" style="margin-top:-4px">Une photo, un passage biblique, puis un défi : une façon concrète de le vivre aujourd'hui. ${x.day > d.today ? `Il restera caché jusqu'au ${esc(frDate(x.day, { day: "numeric", month: "long" }))}.` : `Dès que tu l'enregistres, ${esc(partnerName())} peut l'ouvrir.`}</p>
    <form id="f-gift">
      <div class="field"><span class="field__label">Photo</span>
        <div class="imgpick"><img id="pv" alt="" src="${g.has_photo ? photoCache[x.day] || g.thumb : ""}" ${g.has_photo ? "" : "hidden"}>
          <div class="row"><label class="btn btn--ghost" style="cursor:pointer"><span id="pick-label">${g.has_photo ? "Changer la photo" : "Choisir une photo"}</span><input type="file" accept="image/*" id="file" hidden></label>
            <button type="button" class="btn btn--ghost" id="rm" ${g.has_photo ? "" : "hidden"}>Retirer</button></div>
          <p class="help">Elle apparaît aussi sur la case du jour, dans la vue d'ensemble.</p></div></div>
      <div class="field"><label for="vr">Passage</label><input class="input" id="vr" name="vr" maxlength="120" placeholder="Philippiens 2:3-4" value="${esc(g.verse_ref || "")}"></div>
      <div class="field"><label for="vs">Texte du passage</label><textarea class="input" id="vs" name="vs" maxlength="2000" style="min-height:110px" placeholder="« Ne faites rien par esprit de rivalité… »">${esc(g.verse || "")}</textarea></div>
      <div class="field"><label for="defi">Le défi</label><textarea class="input" id="defi" name="defi" maxlength="2000" style="min-height:90px" placeholder="Aujourd'hui, je te propose de…">${esc(g.challenge || "")}</textarea></div>
      <div class="row"><button class="btn btn--rose" type="submit">${x.gift ? "Enregistrer" : "Offrir ce défi"}</button>
        ${x.gift ? `<button type="button" class="btn btn--ghost" data-act="cancel-edit">Annuler</button>` : ""}</div>
    </form>`;
  const pv = g.has_photo ? photoCache[x.day] || g.thumb : "";
  return `<h2 class="h2">${x.day === d.today ? "C'est ton tour" : "Préparer ce cadeau"} : un cadeau pour ${esc(partnerName())}</h2>
    <p class="muted" style="margin-top:-4px">Une photo, un mot doux, un verset. ${x.day > d.today ? `Il restera caché jusqu'au ${esc(frDate(x.day, { day: "numeric", month: "long" }))}.` : `Dès que tu l'enregistres, ${esc(partnerName())} peut l'ouvrir.`}</p>
    <form id="f-gift">
      <div class="field"><span class="field__label">Photo</span>
        <div class="imgpick"><img id="pv" alt="" src="${pv}" ${pv ? "" : "hidden"}>
          <div class="row"><label class="btn btn--ghost" style="cursor:pointer"><span id="pick-label">${pv ? "Changer la photo" : "Choisir une photo"}</span><input type="file" accept="image/*" id="file" hidden></label>
            <button type="button" class="btn btn--ghost" id="rm" ${pv ? "" : "hidden"}>Retirer</button></div>
          <p class="help">Depuis ton téléphone, ou colle une image avec Ctrl+V.</p></div></div>
      <div class="field"><label for="msg">Mot doux</label><textarea class="input" id="msg" name="msg" maxlength="4000" placeholder="Écris-lui quelque chose…">${esc(g.message || "")}</textarea></div>
      <div class="field"><label for="vs">Verset</label><textarea class="input" id="vs" name="vs" maxlength="2000" style="min-height:80px" placeholder="« L'amour est patient, il est plein de bonté… »">${esc(g.verse || "")}</textarea></div>
      <div class="field"><label for="vr">Référence</label><input class="input" id="vr" name="vr" maxlength="120" placeholder="1 Corinthiens 13:4" value="${esc(g.verse_ref || "")}"></div>
      <div class="row"><button class="btn btn--rose" type="submit">${x.gift ? "Enregistrer" : "Offrir ce cadeau"}</button>
        ${x.gift ? `<button type="button" class="btn btn--ghost" data-act="cancel-edit">Annuler</button>` : ""}</div>
    </form>`;
}

let photoState = null;   // { photo, thumb } nouvelle photo, { removed: true } retirée, null inchangée
function bindGift(x) {
  const zone = $("#gift-zone"), form = zone && $("#f-gift", zone);
  photoState = null;
  if (!form) return;
  const setPhoto = async (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    try {
      photoState = await preparePhoto(file);
      const pv = $("#pv", zone); pv.src = photoState.photo; pv.hidden = false;
      $("#rm", zone).hidden = false; $("#pick-label", zone).textContent = "Changer la photo";
    } catch (e) { fail(e); }
  };
  if ($("#file", zone)) $("#file", zone).onchange = (e) => { setPhoto(e.target.files[0]); e.target.value = ""; };
  const F = (n) => form[n] || { value: "" };
  // Brouillon : le texte est gardé dans ce navigateur à chaque frappe, jusqu'à l'envoi du cadeau.
  const dkey = `notre-avent-brouillon-${x.day}`;
  try {
    const dr = JSON.parse(localStorage.getItem(dkey) || "null");
    if (dr && (dr.msg || dr.vs || dr.vr || dr.defi)) {
      F("msg").value = dr.msg || ""; F("vs").value = dr.vs || ""; F("vr").value = dr.vr || ""; F("defi").value = dr.defi || "";
      toast("Ton brouillon a été retrouvé");
    }
  } catch {}
  form.addEventListener("input", () => {
    try { localStorage.setItem(dkey, JSON.stringify({ msg: F("msg").value, vs: F("vs").value, vr: F("vr").value, defi: F("defi").value })); } catch {}
  });
  form.addEventListener("paste", (e) => {
    const f = [...(e.clipboardData?.files || [])].find((f) => f.type.startsWith("image/"));
    if (f) { e.preventDefault(); setPhoto(f); }
  });
  if ($("#rm", zone)) $("#rm", zone).onclick = () => { photoState = { removed: true }; $("#pv", zone).hidden = true; $("#rm", zone).hidden = true; $("#pick-label", zone).textContent = "Choisir une photo"; };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = $("button[type=submit]", form); busy(btn, true);
    try {
      await rpc("duo_put", { p_key: KEY, p_day: x.day, p_message: form.msg ? F("msg").value.trim() : (x.gift?.message || ""), p_verse: F("vs").value.trim(), p_verse_ref: F("vr").value.trim(),
        p_photo: photoState?.photo || "", p_thumb: photoState?.thumb || "", p_keep_photo: !photoState, p_challenge: F("defi").value.trim() });
      delete photoCache[x.day];
      if (photoState?.photo) photoCache[x.day] = photoState.photo;
      const was = !!x.gift;
      state.editing = false;
      try { localStorage.removeItem(`notre-avent-brouillon-${x.day}`); } catch {}
      toast(was ? "Cadeau modifié" : "Cadeau prêt ♥");
      await loadDuo(); await route();
    } catch (err) { busy(btn, false); fail(err); }
  };
}

async function viewDay(day) {
  const d = state.duo, x = d.days.find((y) => y.day === day);
  if (!x || (!x.mine && !isLast(x) && day > d.today)) { location.hash = ""; return; }
  const i = d.days.indexOf(x), prev = d.days[i - 1], next = d.days[i + 1];
  const reachable = (y) => y && (y.mine || y.day <= d.today);
  const r = ruthOf(day);
  root.innerHTML = hero(`<a class="back" href="#">← Retour</a>`) + `<main>
    ${isLast(x) ? await lastDay(x) : `<section class="card" id="gift-zone"><p class="kicker">${esc(cap(frDate(day)))}</p>${await giftBlock(x)}</section>`}
    ${r?.open ? `<section class="card"><p class="kicker">La méditation du jour</p><h2 class="h2">${esc(r.title)}</h2><div class="meditation" id="day-book">${richText(r.text)}</div></section>` : ""}
    <nav class="day-nav">${reachable(prev) ? `<a class="btn btn--ghost" href="#/jour/${prev.day}">← ${+prev.day.slice(8)}</a>` : "<span></span>"}
      ${reachable(next) ? `<a class="btn btn--ghost" href="#/jour/${next.day}">${+next.day.slice(8)} →</a>` : "<span></span>"}</nav>
  </main>`;
  if (isLast(x)) bindLast(); else bindGift(x);
  if (r?.open && $("#day-book")) fillBook($("#day-book"), day, r.title);
  scrollTo(0, 0);
}

// ---------------------------------------------------------------- le 24 : on s'offre tous les deux
async function lastDay(x) {
  const d = state.duo, R = d.reasons || {}, mine = R.mine || [], reached = d.today >= d.end;
  const old = x.gift ? `<section class="card" id="gift-zone"><p class="kicker">${esc(cap(frDate(x.day)))}</p>${await giftBlock(x)}</section>` : "";
  const theirs = reached && R.theirs ? R.theirs.filter((r) => r && r.trim()) : null;
  const tc = R.theirs_count || 0;
  return `${old}
    <section class="card last-head"><p class="kicker">${esc(cap(frDate(x.day)))}</p>
      <h2 class="h2">Le ${+x.day.slice(8)}, on s'offre tous les deux</h2>
      <p class="muted">Chacun écrit 24 raisons pour lesquelles il se sent bien avec l'autre, et on remplit ensemble l'album du repas de famille.</p></section>

    <section class="card"><p class="kicker">Ses raisons</p>
      ${theirs && theirs.length ? (state.reasonsOpen
        ? `<h2 class="h2">Les ${theirs.length} raisons de ${esc(partnerName())}</h2><ol class="reasons reasons--show">${theirs.map((r, i) => `<li style="animation-delay:${i * 90}ms">${esc(r)}</li>`).join("")}</ol>`
        : `<div class="gift-wrap"><h2 class="h2">${esc(partnerName())} t'a écrit ${theirs.length} raison${theirs.length > 1 ? "s" : ""}</h2>
            <button class="box" data-act="open-reasons" aria-label="Découvrir ses raisons"><span class="box__body"></span><span class="box__ribbon-v"></span><span class="box__lid"></span><span class="box__bow"></span></button>
            <button class="btn btn--rose" data-act="open-reasons">Découvrir ses raisons</button></div>`)
        : reached ? `<h2 class="h2">${esc(partnerName())} écrit encore…</h2><p class="muted">Reviens un peu plus tard ♥</p><div class="row"><button class="btn btn--ghost" data-act="reload">Actualiser</button></div>`
        : `<h2 class="h2">${esc(partnerName())} prépare ses raisons</h2><p class="muted">${tc ? `${tc} sur 24 déjà écrites. ` : ""}Tu les découvriras le ${+d.end.slice(8)}.</p>`}
    </section>

    <section class="card"><p class="kicker">Tes raisons</p>
      <h2 class="h2">24 raisons pour ${esc(partnerName())}</h2>
      <p class="muted" style="margin-top:-4px">Pourquoi tu te sens bien avec ${esc(partnerName())}. ${reached ? `${esc(partnerName())} les voit dès que tu enregistres.` : `Elles restent cachées jusqu'au ${+d.end.slice(8)}.`} Tu peux les écrire petit à petit.</p>
      <form id="f-reasons"><ol class="reasons reasons--edit">${Array.from({ length: 24 }, (_, i) => `<li><input class="input" name="r${i}" maxlength="400" value="${esc(mine[i] || "")}" aria-label="Raison ${i + 1}"></li>`).join("")}</ol>
        <div class="row"><button class="btn btn--rose" type="submit">Enregistrer mes raisons</button><span class="muted" id="r-count">${reasonsCount(mine)} / 24</span></div></form>
    </section>

    <section class="card"><p class="kicker">L'album</p>
      <h2 class="h2">Le repas de famille</h2>
      <p class="muted" style="margin-top:-4px">Ajoutez vos photos et vidéos, tous les deux. Vidéos : 50 Mo au plus chacune.</p>
      <div class="album">${(d.media || []).map((m) => `<figure class="album__item">${m.kind === "video"
        ? `<video src="${MEDIA_URL(esc(m.path))}" controls playsinline preload="metadata"></video>`
        : `<a href="${MEDIA_URL(esc(m.path))}" target="_blank" rel="noopener"><img src="${MEDIA_URL(esc(m.path))}" alt="" loading="lazy"></a>`}
        ${m.slot === d.me.slot ? `<button class="album__del" data-act="del-media" data-id="${m.id}" aria-label="Retirer">✕</button>` : ""}</figure>`).join("")}</div>
      <div id="up-list"></div>
      <label class="btn btn--ghost" style="cursor:pointer;margin-top:12px">Ajouter des photos ou vidéos<input type="file" accept="image/*,video/*" multiple id="media-file" hidden></label>
    </section>`;
}

function bindLast() {
  const form = $("#f-reasons");
  if (form) {
    const dkey = "notre-avent-raisons";
    const vals = () => Array.from({ length: 24 }, (_, i) => form[`r${i}`].value);
    try {
      const dr = JSON.parse(localStorage.getItem(dkey) || "null");
      if (dr && dr.some((v, i) => v && v !== form[`r${i}`].value)) { dr.forEach((v, i) => { if (v) form[`r${i}`].value = v; }); toast("Ton brouillon a été retrouvé"); }
    } catch {}
    const count = () => ($("#r-count").textContent = `${reasonsCount(vals())} / 24`);
    count();
    form.addEventListener("input", () => { count(); try { localStorage.setItem(dkey, JSON.stringify(vals())); } catch {} });
    form.onsubmit = async (e) => {
      e.preventDefault();
      const btn = $("button[type=submit]", form); busy(btn, true);
      try {
        await rpc("duo_put_reasons", { p_key: KEY, p_reasons: vals().map((v) => v.trim()) });
        try { localStorage.removeItem(dkey); } catch {}
        toast("Tes raisons sont enregistrées ♥"); await loadDuo(); busy(btn, false);
      } catch (err) { busy(btn, false); fail(err); }
    };
  }
  const input = $("#media-file");
  if (input) input.onchange = async (e) => {
    const files = [...e.target.files]; e.target.value = "";
    const list = $("#up-list");
    let okN = 0;
    for (const f of files) {
      const row = document.createElement("div"); row.className = "up";
      row.innerHTML = `<span class="up__name"></span><span class="up__bar"><i></i></span>`;
      $(".up__name", row).textContent = f.name; list.append(row);
      try { await sendMedia(f, (p) => ($("i", row).style.width = Math.round(p * 100) + "%")); okN++; row.remove(); }
      catch (err) { row.classList.add("up--err"); $(".up__name", row).textContent = err.message; }
    }
    if (okN) { toast(okN > 1 ? `${okN} fichiers ajoutés` : "Ajouté à l'album ♥"); await loadDuo(); await route(); }
  };
}

// ---------------------------------------------------------------- actions
document.addEventListener("click", async (e) => {
  const r = e.target.closest("[data-ruth]");
  if (r) return openReader(r.dataset.ruth);
  const a = e.target.closest("[data-act]");
  if (!a) return;
  try {
    const act = a.dataset.act;
    if (act === "edit") { state.editing = true; await route(); state.editing = false; }
    else if (act === "cancel-edit") { state.editing = false; await route(); }
    else if (act === "reload") { await loadDuo(); await route(); }
    else if (act === "open-reasons") { $(".box")?.classList.add("is-open"); state.reasonsOpen = true; setTimeout(() => route().catch(fail), 650); }
    else if (act === "del-media") { a.disabled = true; await rpc("duo_del_media", { p_key: KEY, p_id: +a.dataset.id }); toast("Retiré de l'album"); await loadDuo(); await route(); }
    else if (act === "unwrap") {
      const day = a.dataset.day, x = state.duo.days.find((y) => y.day === day);
      const box = $(".box"); box?.classList.add("is-open");
      state.justOpened.add(day);
      rpc("duo_opened", { p_key: KEY, p_day: day }).catch(() => {});
      const html = await giftBlock(x);   // la photo se charge pendant l'animation
      setTimeout(() => {
        $("#gift-zone").innerHTML = `<p class="kicker">${esc(cap(frDate(day)))}</p>${html}`;
        const tile = document.querySelector(`.days a[href="#/jour/${day}"]`);
        if (tile) tile.parentElement.outerHTML = dayTile(x);
      }, box ? 650 : 0);
    }
  } catch (err) { fail(err); }
});

// Lecteur plein écran de la méditation
let readerDay = null;
function openReader(day) {
  const open = state.ruth.filter((r) => r.open), i = open.findIndex((r) => r.day === day), r = open[i];
  if (!r) return;
  readerDay = day;
  $("#reader-date").textContent = frDate(r.day);
  $("#reader-title").textContent = r.title;
  $("#reader-text").className = "meditation"; $("#reader-text").innerHTML = richText(r.text);
  fillBook($("#reader-text"), r.day, r.title);
  $("#r-prev").disabled = i <= 0; $("#r-next").disabled = i >= open.length - 1;
  $("#reader-scroll").scrollTop = 0;
  if (!$("#reader").open) $("#reader").showModal();
}
const step = (n) => { const open = state.ruth.filter((r) => r.open), i = open.findIndex((r) => r.day === readerDay); if (open[i + n]) openReader(open[i + n].day); };
$("#r-prev").onclick = () => step(-1);
$("#r-next").onclick = () => step(1);
$("#r-close").onclick = () => $("#reader").close();
$("#reader").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
document.addEventListener("keydown", (e) => { if ($("#reader").open && e.key === "ArrowLeft") step(-1); if ($("#reader").open && e.key === "ArrowRight") step(1); });

// ---------------------------------------------------------------- démarrage
(async () => {
  try {
    await Promise.all([loadRuth(), loadDuo()]);
    if (params.get("k")) history.replaceState(null, "", location.pathname + location.hash);   // la clé ne reste pas dans la barre d'adresse
    state.loaded = true;
    await route();
  } catch (e) { root.innerHTML = `<p class="state">Le site n'a pas pu se charger. Vérifiez votre connexion puis rechargez la page.</p>`; console.error(e); }
})();
// Retour sur la page un autre jour : on recharge (nouvelle case, nouveau cadeau).
let loadedOn = parisToday();
document.addEventListener("visibilitychange", async () => {
  if (document.hidden || !state.loaded || parisToday() === loadedOn) return;
  loadedOn = parisToday();
  await Promise.all([loadRuth(), loadDuo()]).catch(() => {});
  route().catch(() => {});
});

// Neige légère
(() => {
  const c = $(".snow"), g = c.getContext("2d");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let w, h, fl;
  const size = () => { w = c.width = innerWidth; h = c.height = innerHeight;
    fl = Array.from({ length: Math.min(60, Math.round(w / 20)) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 2, s: .3 + Math.random() * .6, d: Math.random() * 6 })); };
  size(); addEventListener("resize", size);
  (function tick(t) {
    g.clearRect(0, 0, w, h); g.fillStyle = "rgba(217,87,107,.28)";
    for (const f of fl) { f.y += f.s; f.x += Math.sin(t / 1600 + f.d) * .3; if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
      g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill(); }
    requestAnimationFrame(tick);
  })(0);
})();
