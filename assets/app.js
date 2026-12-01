// Notre Avent — calendrier de l'Avent à deux.
// Chaque jour, l'un prépare un cadeau pour l'autre (photo, mot doux, verset), chacun son tour ;
// et la méditation sur Ruth du jour, à lire ensemble.
// Données : Supabase (même projet que le site « Cadeaux de Noël »), règles dans
// Cadeaux_de_Noel/supabase/migrations/20261201120000_notre_avent.sql.

const SUPABASE_URL = "https://ekcpvezajijhrpgwgqwh.supabase.co";
const SUPABASE_KEY = "sb_publishable_PKSl-Jbjvz-Rd2OhF1GTNQ_dZbUlCkC";
const RUTH_FAMILY = "ab75c2ee-abae-4dfe-b8ba-a8d5e0a8581a";   // calendrier Ruth de la Famille Jean
const BUCKET = "duo";

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: "notre-avent" },
});

// ---------------------------------------------------------------- outils
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const asDate = (d) => new Date(d + "T12:00:00");
const frDate = (d, o = { weekday: "long", day: "numeric", month: "long" }) => asDate(d).toLocaleDateString("fr-FR", o);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const frTime = (t) => new Date(t).toLocaleString("fr-FR", { weekday: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).replace(":", " h ");
const parisToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
const uuid4 = () => crypto.randomUUID?.() || "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
  (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));

let toastTimer;
function toast(msg, error = false) {
  const t = $("#toast");
  t.textContent = msg; t.className = "toast" + (error ? " toast--error" : ""); t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 3200);
}
async function rpc(name, args) {
  const { data, error } = await sb.rpc(name, args);
  if (error) throw new Error(error.message.replace(/^.*?:\s(?=[A-ZÀ-Ý])/, "") || "Une erreur est survenue.");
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

// Photos : réduites à 1600 px avant l'envoi, affichées par liens temporaires.
async function shrink(file) {
  const bmp = await createImageBitmap(file).catch(() => { throw new Error("Cette image ne peut pas être lue."); });
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.86));
}
const urlCache = {};
async function photoUrls(paths) {
  const need = [...new Set(paths.filter((p) => p && !urlCache[p]))];
  if (need.length) {
    const { data } = await sb.storage.from(BUCKET).createSignedUrls(need, 3600);
    for (const x of data || []) if (x.signedUrl) urlCache[x.path] = x.signedUrl;
  }
  return urlCache;
}

// ---------------------------------------------------------------- état
const state = { session: null, duo: null, ruth: [], loaded: false };
const root = $("#root");
const ruthCover = (d) => d?.cover ? "assets/ruth/" + d.cover.split("/").pop() : "";
const ruthOf = (day) => state.ruth.find((r) => r.day === day);

async function loadRuth() {
  try { state.ruth = (await rpc("advent_public", { p_family: RUTH_FAMILY })) || []; } catch { state.ruth = []; }
}
async function loadDuo() { state.duo = state.session ? await rpc("duo_mine") : null; }

// ---------------------------------------------------------------- routes
async function route() {
  const h = location.hash || "#/";
  let m;
  if ((m = h.match(/^#\/rejoindre\/([0-9a-f]+)$/))) return viewJoin(m[1]);
  if (!state.session) return viewLogin();
  if (!state.duo) return viewCreate();
  if ((m = h.match(/^#\/jour\/(\d{4}-\d{2}-\d{2})$/))) return viewDay(m[1]);
  return viewHome();
}
window.addEventListener("hashchange", () => route().catch(fail));
function fail(e) { console.error(e); toast(e.message || "Une erreur est survenue.", true); }

function hero(inner = "") {
  const d = state.duo;
  const names = d ? (d.partner ? `${esc(d.me.name)} & ${esc(d.partner.name)}` : esc(d.me.name)) : "";
  const left = Math.round((asDate(`${parisToday().slice(0, 4)}-12-25`) - asDate(parisToday())) / 864e5);
  return `<header class="hero">
    ${state.session ? `<div class="hero__top"><button class="linkbtn" data-act="logout">Se déconnecter</button></div>` : ""}
    ${inner}
    <p class="hero__heart">♥</p>
    <h1>${esc(d?.name || "Notre Avent")}</h1>
    ${names ? `<p class="hero__names">${names}</p>` : `<p class="hero__names">Un cadeau chacun son tour, jusqu'à Noël.</p>`}
    ${left > 0 && left < 40 ? `<span class="pill">${left === 1 ? "Noël, c'est demain !" : `Plus que ${left} jours avant Noël`}</span>` : ""}
  </header>`;
}

// ---------------------------------------------------------------- connexion
function viewLogin(msg = "") {
  root.innerHTML = hero() + `<main><section class="card auth">
    <h2 class="h2">Connexion</h2>
    ${msg ? `<p class="error">${esc(msg)}</p>` : ""}
    <form id="f-login">
      <div class="field"><label for="u">Prénom</label><input class="input" id="u" name="u" autocomplete="username" required></div>
      <div class="field"><label for="p">Mot de passe</label><input class="input" id="p" name="p" type="password" autocomplete="current-password" required></div>
      <button class="btn btn--block" type="submit">Se connecter</button>
    </form>
    <p class="help" style="margin-top:14px">Même prénom et même mot de passe que sur le site Cadeaux de Noël. Pas encore de compte ? Ouvrez le lien d'invitation reçu.</p>
  </section></main>`;
  $("#f-login").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target, btn = $("button", f);
    busy(btn, true);
    try {
      const email = await rpc("login_email", { p_username: f.u.value });
      if (!email) throw new Error("Prénom inconnu.");
      const { error } = await sb.auth.signInWithPassword({ email, password: f.p.value });
      if (error) throw new Error("Mot de passe incorrect.");
    } catch (err) { busy(btn, false); viewLogin(err.message); $("#u").value = f.u.value; }
  };
}

async function viewJoin(code) {
  const info = await rpc("duo_invite_info", { p_code: code }).catch(() => null);
  if (!info) { root.innerHTML = hero() + `<main><section class="card auth"><h2 class="h2">Lien inconnu</h2><p>Ce lien d'invitation n'existe pas. Vérifiez qu'il est complet.</p><a class="btn" href="#/">Accueil</a></section></main>`; return; }
  if (state.duo && state.session) { location.hash = "#/"; return; }
  if (info.full && !state.session) { root.innerHTML = hero() + `<main><section class="card auth"><h2 class="h2">Déjà complet</h2><p>Ce calendrier a déjà ses deux personnes. Connectez-vous.</p><a class="btn" href="#/">Se connecter</a></section></main>`; return; }
  const intro = `<p class="kicker">Invitation</p><h2 class="h2">${esc(info.from)} t'invite dans « ${esc(info.name)} »</h2>
    <p>Chaque jour, l'un de vous deux prépare un petit cadeau à l'autre : une photo, un mot doux et un verset. Et vous lisez ensemble la méditation du jour sur Ruth.</p>`;
  if (state.session) {
    root.innerHTML = hero() + `<main><section class="card auth">${intro}<button class="btn btn--block" id="b-join">Rejoindre</button></section></main>`;
    $("#b-join").onclick = async (e) => {
      busy(e.target, true);
      try { await rpc("duo_join", { p_code: code }); await loadDuo(); location.hash = "#/"; await route(); }
      catch (err) { busy(e.target, false); fail(err); }
    };
    return;
  }
  root.innerHTML = hero() + `<main><section class="card auth">${intro}
    <form id="f-join">
      <div class="field"><label for="n">Ton prénom</label><input class="input" id="n" name="n" required minlength="2" maxlength="40" autocomplete="given-name"></div>
      <div class="field"><label for="p1">Choisis un mot de passe</label><input class="input" id="p1" name="p1" type="password" minlength="6" required autocomplete="new-password"><p class="help">Au moins 6 caractères.</p></div>
      <div class="field"><label for="p2">Confirmation</label><input class="input" id="p2" name="p2" type="password" minlength="6" required autocomplete="new-password"></div>
      <button class="btn btn--rose btn--block" type="submit">Créer mon compte et entrer</button>
    </form>
    <p class="help" style="margin-top:14px">Tu as déjà un compte sur le site Cadeaux de Noël ? <a href="#/" id="a-login">Connecte-toi</a>, puis rouvre ce lien.</p>
  </section></main>`;
  $("#a-login").onclick = () => sessionStorage.setItem("na-after-login", code);
  $("#f-join").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target, btn = $("button", f);
    if (f.p1.value !== f.p2.value) return toast("Les deux mots de passe ne sont pas identiques.", true);
    busy(btn, true);
    try {
      const email = await rpc("duo_signup", { p_code: code, p_name: f.n.value, p_password: f.p1.value });
      history.replaceState(null, "", "#/");
      const { error } = await sb.auth.signInWithPassword({ email, password: f.p1.value });
      if (error) throw new Error("Compte créé, mais la connexion a échoué : réessayez depuis l'accueil.");
      toast(`Bienvenue ${f.n.value.trim()} ♥`);
    } catch (err) { busy(btn, false); fail(err); }
  };
}

function viewCreate() {
  const t = parisToday();
  const end = `${t.slice(0, 4)}-12-24`;
  root.innerHTML = hero() + `<main><section class="card auth">
    <p class="kicker">C'est parti</p><h2 class="h2">Créer notre calendrier</h2>
    <p>Tu prépares le cadeau d'aujourd'hui, l'autre celui de demain, et ainsi de suite jusqu'au 24 décembre.</p>
    <form id="f-create">
      <div class="field"><label for="nm">Nom du calendrier</label><input class="input" id="nm" name="nm" value="Notre Avent" maxlength="40"></div>
      <div class="field"><label for="st">Premier jour (c'est toi qui commences)</label><input class="input" id="st" name="st" type="date" value="${t}" required></div>
      <div class="field"><label for="en">Dernier jour</label><input class="input" id="en" name="en" type="date" value="${end < t ? t : end}" required></div>
      <button class="btn btn--block" type="submit">Créer</button>
    </form></section></main>`;
  $("#f-create").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target, btn = $("button", f);
    busy(btn, true);
    try { await rpc("duo_create", { p_name: f.nm.value, p_start: f.st.value, p_end: f.en.value, p_me: null }); await loadDuo(); route(); }
    catch (err) { busy(btn, false); fail(err); }
  };
}

// ---------------------------------------------------------------- accueil
function inviteCard() {
  const d = state.duo;
  if (d.partner || !d.invite) return "";
  const link = `${location.origin}${location.pathname}#/rejoindre/${d.invite}`;
  return `<section class="card invite"><p class="kicker">Il manque quelqu'un</p>
    <h2 class="h2">Envoie ce lien à ta moitié</h2>
    <p>En l'ouvrant, elle choisit son prénom et son mot de passe, et vous partagez le calendrier.</p>
    <code>${esc(link)}</code>
    <div class="row"><button class="btn btn--rose" data-act="share" data-link="${esc(link)}">Envoyer le lien</button>
      <button class="btn btn--ghost" data-act="copy" data-link="${esc(link)}">Copier</button></div></section>`;
}

function ruthCard(day, compact = false) {
  const r = ruthOf(day);
  if (!r || !r.open) return "";
  return `<section class="card ruth">
    <button class="ruth__cover" data-ruth="${r.day}" aria-label="Lire la méditation">${ruthCover(r) ? `<img src="${ruthCover(r)}" alt="">` : ""}</button>
    <div><p class="kicker">${compact ? "La méditation du jour" : "À lire ensemble"}</p>
      <h2 class="h2">${esc(r.title)}</h2>
      <button class="btn btn--ghost" data-ruth="${r.day}">Lire la méditation</button></div></section>`;
}

function who(slot) { const d = state.duo; return slot === d.me.slot ? d.me.name : (d.partner?.name || "l'autre"); }

async function viewHome() {
  const d = state.duo, today = d.today;
  const inRange = today >= d.start && today <= d.end;
  const focus = inRange ? today : (today < d.start ? d.start : d.end);
  const fd = d.days.find((x) => x.day === focus);
  await photoUrls(d.days.map((x) => x.gift?.photo));
  root.innerHTML = hero() + `<main>
    ${inviteCard()}
    <div class="today">
      <section class="card" id="gift-zone">
        <p class="kicker">${focus === today ? "Aujourd'hui" : today < d.start ? "Premier jour" : "Dernier jour"} · ${esc(frDate(focus))}</p>
        ${giftBlock(fd)}
      </section>
      ${ruthCard(focus)}
    </div>
    <h2 class="section-title">Nos jours</h2>
    <p class="legend"><span class="l-me">${esc(d.me.name)} prépare</span><span class="l-you">${esc(d.partner?.name || "L'autre")} prépare</span></p>
    <ol class="days">${d.days.map(dayTile).join("")}</ol>
  </main><footer>Fait avec ♥ pour vous deux.</footer>`;
  bindGift(fd);
}

function dayTile(x) {
  const d = state.duo, today = d.today, n = +x.day.slice(8);
  const past = x.day <= today, photo = x.gift?.photo && urlCache[x.gift.photo];
  let ico = "";
  if (x.mine) ico = x.gift ? (x.gift.opened_at ? "♥" : "✓") : (x.day >= today ? "✎" : "");
  else if (past) ico = x.gift ? (x.gift.opened_at ? "♥" : "🎁") : "…";
  const cls = ["day", x.mine ? "day--mine" : "day--theirs", x.day === today ? "day--today" : "", !past && !x.mine ? "day--future" : "", photo ? "day--photo" : ""].join(" ");
  const label = `${frDate(x.day)} — ${x.mine ? "ton cadeau" : `cadeau de ${who(x.author_slot)}`}`;
  const inner = `${photo ? `<img src="${photo}" alt="">` : ""}<span class="day__ico">${ico}</span><span class="day__n">${n}</span><span class="day__who">${esc(who(x.author_slot))}</span>`;
  const clickable = x.mine || past;
  return `<li class="${cls}">${clickable ? `<a href="#/jour/${x.day}" aria-label="${esc(label)}">${inner}</a>` : `<span aria-label="${esc(label)}, à venir">${inner}</span>`}</li>`;
}

// ---------------------------------------------------------------- cadeau d'un jour
function giftContent(x, fromName) {
  const g = x.gift, url = g.photo && urlCache[g.photo];
  return `<div class="gift">
    ${url ? `<figure class="gift__photo" style="margin:0"><img src="${url}" alt="Photo du ${esc(frDate(x.day))}"></figure>` : ""}
    ${g.message ? `<p class="gift__msg">${esc(g.message)}</p>` : ""}
    ${g.verse || g.verse_ref ? `<blockquote class="verse">${g.verse ? `<p>${esc(g.verse)}</p>` : ""}${g.verse_ref ? `<cite>${esc(g.verse_ref)}</cite>` : ""}</blockquote>` : ""}
    <p class="gift__from">— ${esc(fromName)} ♥</p></div>`;
}

function giftBlock(x) {
  const d = state.duo, today = d.today;
  if (!x) return `<p class="muted">Ce jour ne fait pas partie du calendrier.</p>`;
  const author = who(x.author_slot);
  if (x.mine) {
    if (x.gift && !state.editing) {
      const st = x.gift.opened_at ? `<span class="status status--ok">♥ Ouvert ${esc(frTime(x.gift.opened_at))}</span>`
        : x.day > today ? `<span class="status">Prêt — ${esc(d.partner?.name || "l'autre")} le découvrira le ${esc(frDate(x.day, { day: "numeric", month: "long" }))}</span>`
        : `<span class="status">Pas encore ouvert</span>`;
      return `<h2 class="h2">Ton cadeau pour ${esc(d.partner?.name || "l'autre")}</h2>
        <div class="row" style="margin-bottom:14px">${st}</div>
        ${giftContent(x, d.me.name)}
        <div class="row" style="margin-top:16px"><button class="btn btn--ghost" data-act="edit">Modifier</button></div>`;
    }
    return editor(x);
  }
  // cadeau de l'autre
  if (x.day > today) return `<h2 class="h2">Le cadeau de ${esc(author)}</h2><p class="muted">Patience… il s'ouvrira le ${esc(frDate(x.day))}.</p>`;
  if (!x.gift) return `<h2 class="h2">${esc(author)} prépare ton cadeau…</h2>
    <p class="muted">Il n'est pas encore prêt. Reviens un peu plus tard ♥</p><div class="row"><button class="btn btn--ghost" data-act="reload">Actualiser</button></div>`;
  if (!x.gift.opened_at && !state.justOpened?.has(x.day)) return `<div class="gift-wrap">
      <h2 class="h2">Un cadeau de ${esc(author)} t'attend</h2>
      <button class="box" data-act="unwrap" aria-label="Ouvrir le cadeau">
        <span class="box__body"></span><span class="box__ribbon-v"></span><span class="box__lid"></span><span class="box__bow"></span></button>
      <button class="btn btn--rose" data-act="unwrap">Ouvrir mon cadeau</button></div>`;
  return `<h2 class="h2">Ton cadeau de ${esc(author)}</h2>${giftContent(x, author)}`;
}

function editor(x) {
  const g = x.gift || {}, d = state.duo;
  const url = g.photo && urlCache[g.photo];
  return `<h2 class="h2">${x.day === d.today ? "C'est ton tour" : "Préparer ce cadeau"} : un cadeau pour ${esc(d.partner?.name || "l'autre")}</h2>
    <p class="muted" style="margin-top:-4px">Une photo, un mot doux, un verset. ${x.day > d.today ? `Il restera caché jusqu'au ${esc(frDate(x.day, { day: "numeric", month: "long" }))}.` : "Dès que tu l'enregistres, il peut l'ouvrir."}</p>
    <form id="f-gift">
      <div class="field"><span class="field__label">Photo</span>
        <div class="imgpick"><img id="pv" alt="" src="${url || ""}" ${url ? "" : "hidden"}>
          <div class="row"><label class="btn btn--ghost" style="cursor:pointer"><span id="pick-label">${url ? "Changer la photo" : "Choisir une photo"}</span><input type="file" accept="image/*" id="file" hidden></label>
            <button type="button" class="btn btn--ghost" id="rm" ${url ? "" : "hidden"}>Retirer</button></div>
          <p class="help">Depuis ton téléphone, ou colle une image avec Ctrl+V.</p></div></div>
      <div class="field"><label for="msg">Mot doux</label><textarea class="input" id="msg" name="msg" maxlength="4000" placeholder="Écris-lui quelque chose…">${esc(g.message || "")}</textarea></div>
      <div class="field"><label for="vs">Verset</label><textarea class="input" id="vs" name="vs" maxlength="2000" style="min-height:80px" placeholder="« L'amour est patient, il est plein de bonté… »">${esc(g.verse || "")}</textarea></div>
      <div class="field"><label for="vr">Référence</label><input class="input" id="vr" name="vr" maxlength="120" placeholder="1 Corinthiens 13:4" value="${esc(g.verse_ref || "")}"></div>
      <div class="row"><button class="btn btn--rose" type="submit">${x.gift ? "Enregistrer" : "Offrir ce cadeau"}</button>
        ${x.gift ? `<button type="button" class="btn btn--ghost" data-act="cancel-edit">Annuler</button>` : ""}</div>
    </form>`;
}

let photoState = null;   // { blob } nouvelle photo, { removed: true } retirée, null inchangée
function bindGift(x) {
  const zone = $("#gift-zone");
  if (!zone || !x) return;
  photoState = null;
  const form = $("#f-gift", zone);
  if (form) {
    const setPhoto = async (file) => {
      if (!file || !file.type.startsWith("image/")) return;
      try {
        const blob = await shrink(file);
        photoState = { blob };
        const pv = $("#pv", zone); pv.src = URL.createObjectURL(blob); pv.hidden = false;
        $("#rm", zone).hidden = false; $("#pick-label", zone).textContent = "Changer la photo";
      } catch (e) { fail(e); }
    };
    $("#file", zone).onchange = (e) => { setPhoto(e.target.files[0]); e.target.value = ""; };
    form.addEventListener("paste", (e) => {
      const f = [...(e.clipboardData?.files || [])].find((f) => f.type.startsWith("image/"));
      if (f) { e.preventDefault(); setPhoto(f); }
    });
    $("#rm", zone).onclick = () => { photoState = { removed: true }; $("#pv", zone).hidden = true; $("#rm", zone).hidden = true; $("#pick-label", zone).textContent = "Choisir une photo"; };
    form.onsubmit = async (e) => {
      e.preventDefault();
      const btn = $("button[type=submit]", form);
      busy(btn, true);
      try {
        const old = x.gift?.photo || "";
        let photo = old;
        if (photoState?.blob) {
          const path = `${state.duo.id}/${x.day}/${uuid4()}.jpg`;
          const { error } = await sb.storage.from(BUCKET).upload(path, photoState.blob, { contentType: "image/jpeg" });
          if (error) throw new Error("La photo n'a pas pu être envoyée.");
          photo = path;
        } else if (photoState?.removed) photo = "";
        await rpc("duo_save", { p_duo: state.duo.id, p_day: x.day, p_photo: photo,
          p_message: form.msg.value.trim(), p_verse: form.vs.value.trim(), p_verse_ref: form.vr.value.trim() });
        if (old && old !== photo) sb.storage.from(BUCKET).remove([old]).catch(() => {});
        state.editing = false;
        toast(x.gift ? "Cadeau modifié" : "Cadeau prêt ♥");
        await loadDuo(); await route();
      } catch (err) { busy(btn, false); fail(err); }
    };
  }
}

async function viewDay(day) {
  const d = state.duo;
  const x = d.days.find((y) => y.day === day);
  if (!x) { location.hash = "#/"; return; }
  await photoUrls([x.gift?.photo]);
  const i = d.days.indexOf(x), prev = d.days[i - 1], next = d.days[i + 1];
  const reachable = (y) => y && (y.mine || y.day <= d.today);
  const r = ruthOf(day);
  root.innerHTML = hero(`<a class="back" href="#/">← Retour</a>`) + `<main>
    <section class="card" id="gift-zone"><p class="kicker">${esc(cap(frDate(day)))}</p>${giftBlock(x)}</section>
    ${r?.open ? `<section class="card"><p class="kicker">La méditation du jour</p><h2 class="h2">${esc(r.title)}</h2><div class="meditation">${richText(r.text)}</div></section>` : ""}
    <nav class="day-nav">${reachable(prev) ? `<a class="btn btn--ghost" href="#/jour/${prev.day}">← ${+prev.day.slice(8)}</a>` : "<span></span>"}
      ${reachable(next) ? `<a class="btn btn--ghost" href="#/jour/${next.day}">${+next.day.slice(8)} →</a>` : "<span></span>"}</nav>
  </main>`;
  bindGift(x);
  scrollTo(0, 0);
}

// ---------------------------------------------------------------- actions
document.addEventListener("click", async (e) => {
  const r = e.target.closest("[data-ruth]");
  if (r) return openReader(r.dataset.ruth);
  const a = e.target.closest("[data-act]");
  if (!a) return;
  const act = a.dataset.act;
  try {
    if (act === "logout") { await sb.auth.signOut(); location.hash = "#/"; }
    else if (act === "copy") { await navigator.clipboard.writeText(a.dataset.link); toast("Lien copié"); }
    else if (act === "share") {
      if (navigator.share) await navigator.share({ title: "Notre Avent", text: "Rejoins notre calendrier de l'Avent ♥", url: a.dataset.link }).catch(() => {});
      else { await navigator.clipboard.writeText(a.dataset.link); toast("Lien copié : envoie-le-lui"); }
    }
    else if (act === "edit") { state.editing = true; await route(); state.editing = false; }
    else if (act === "cancel-edit") { state.editing = false; await route(); }
    else if (act === "reload") { await loadDuo(); await route(); }
    else if (act === "unwrap") {
      const day = (location.hash.match(/\d{4}-\d{2}-\d{2}/) || [])[0] || focusDay();
      const box = $(".box"); box?.classList.add("is-open");
      (state.justOpened ||= new Set()).add(day);
      rpc("duo_open", { p_duo: state.duo.id, p_day: day }).catch(() => {});
      const gx = state.duo.days.find((y) => y.day === day);
      if (gx?.gift && !gx.gift.opened_at) gx.gift.opened_at = new Date().toISOString();
      const tile = document.querySelector(`.days a[href="#/jour/${day}"] .day__ico`);
      if (tile) tile.textContent = "♥";
      setTimeout(() => { const x = state.duo.days.find((y) => y.day === day); $("#gift-zone").innerHTML = `<p class="kicker">${esc(cap(frDate(day)))}</p>${giftBlock(x)}`; }, box ? 700 : 0);
    }
  } catch (err) { fail(err); }
});
function focusDay() { const d = state.duo; return d.today < d.start ? d.start : d.today > d.end ? d.end : d.today; }

// Lecteur plein écran de la méditation
let readerDay = null;
function openReader(day) {
  const open = state.ruth.filter((r) => r.open);
  const i = open.findIndex((r) => r.day === day);
  const r = open[i];
  if (!r) return;
  readerDay = day;
  $("#reader-date").textContent = frDate(r.day);
  $("#reader-title").textContent = r.title;
  $("#reader-text").innerHTML = richText(r.text);
  $("#r-prev").disabled = i <= 0; $("#r-next").disabled = i >= open.length - 1;
  $("#reader-scroll").scrollTop = 0;
  if (!$("#reader").open) $("#reader").showModal();
}
const step = (n) => { const open = state.ruth.filter((r) => r.open); const i = open.findIndex((r) => r.day === readerDay); if (open[i + n]) openReader(open[i + n].day); };
$("#r-prev").onclick = () => step(-1);
$("#r-next").onclick = () => step(1);
$("#r-close").onclick = () => $("#reader").close();
$("#reader").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
document.addEventListener("keydown", (e) => { if ($("#reader").open && e.key === "ArrowLeft") step(-1); if ($("#reader").open && e.key === "ArrowRight") step(1); });

// ---------------------------------------------------------------- démarrage
sb.auth.onAuthStateChange(async (ev, session) => {
  const changed = !!session !== !!state.session || session?.user?.id !== state.session?.user?.id;
  state.session = session;
  if (!state.loaded || !changed) return;
  try {
    await loadDuo();
    const pending = sessionStorage.getItem("na-after-login");
    if (session && pending && !state.duo) { sessionStorage.removeItem("na-after-login"); location.hash = `#/rejoindre/${pending}`; }
    await route();
  } catch (e) { fail(e); }
});
(async () => {
  try {
    state.session = (await sb.auth.getSession()).data.session;
    await Promise.all([loadRuth(), loadDuo().catch(() => { state.duo = null; })]);
    state.loaded = true;
    await route();
  } catch (e) { root.innerHTML = `<p class="state">Le site n'a pas pu se charger. Vérifiez votre connexion puis rechargez la page.</p>`; console.error(e); }
})();
// Retour sur la page un autre jour : on recharge (nouvelle case, nouveau cadeau).
let loadedOn = parisToday();
document.addEventListener("visibilitychange", async () => {
  if (document.hidden || !state.loaded) return;
  if (parisToday() !== loadedOn) { loadedOn = parisToday(); await Promise.all([loadRuth(), loadDuo()]).catch(() => {}); route().catch(() => {}); }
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
