// « Le village » : notre chemin, de village en village (un grand sujet chacun).
// À l'entrée d'un village le chemin se sépare en deux (le sujet nous sépare), à la sortie il se rejoint
// (on a trouvé un chemin commun). De loin, tous ces chemins sont les fissures d'un vase, que l'or recolle
// à mesure qu'on avance (kintsugi).
// Données : table duo_villages (traversé ? + « notre chemin commun »), via duo_villages / duo_village_put.

export const VILLAGES = [
  { name: "Les projets", q: ["Quels types de projets aimons-nous, et lesquels nous voyons-nous faire ?", "Comment chacun de nous agit-il dans un projet ?"] },
  { name: "La famille", q: ["Quelle importance donnons-nous à la famille ?", "Famille nombreuse ou petite famille ?", "Comment vivre la famille au milieu des projets ?"] },
  { name: "Les finances", q: ["Qu'est-ce que vivre financièrement dépendants de Dieu ?", "Quelle place donnons-nous au fait de prévoir, de mettre de côté ?"] },
  { name: "La stabilité", q: ["Qu'est-ce qui est stable, instable ? Qu'est-ce qu'une vie d'aventure ?", "Combien d'années rester au même endroit ?"] },
  { name: "La mission", q: ["Partir en mission, c'est quoi ?", "Être en mission, c'est quoi, et quand ?", "Où partir, et pour combien de temps ?", "Quel appel Dieu nous donne-t-il, à chacun et à deux ?"] },
  { name: "La pratique de la foi", q: ["Dans quel type d'église aimons-nous aller ?", "Quelles sont nos doctrines ?", "Les dons spirituels…"] },
  { name: "Le travail", q: ["Quelle vie de travail voulons-nous avoir ?"] },
  { name: "La vie simple, la vie réfléchie", q: ["Vie simple ou vie réfléchie ?"] },
];

// Thèmes à travailler (pas encore des villages du chemin)
export const THEMES = [
  { name: "La réalité spirituelle", note: "Formation en ligne" },
  { name: "La consécration" },
  { name: "La situation familiale" },
];

export function viewThemes(root, { esc, hero, tabs }) {
  root.innerHTML = hero("", tabs("themes")) + `<main>
    <section class="card"><p class="kicker">À venir</p><h2 class="h2">Thèmes à travailler</h2>
      <p class="muted">Des sujets à prendre le temps de travailler ensemble.</p>
      <ul class="themes">${THEMES.map((t) => `<li><strong>${esc(t.name)}</strong>${t.note ? `<span>${esc(t.note)}</span>` : ""}</li>`).join("")}</ul>
    </section></main>`;
}

// ------------------------------------------------------------------ géométrie de la carte
const W = 400, TOP = 70, GAP = 250;
const H = TOP + 120 + (VILLAGES.length - 1) * GAP + 220;
const VX = [130, 270, 150, 262, 128, 268, 146, 240];
const center = (i) => ({ x: VX[i % VX.length], y: TOP + 140 + i * GAP });
const ent = (i) => { const c = center(i); return { x: c.x, y: c.y - 82 }; };
const ext = (i) => { const c = center(i); return { x: c.x, y: c.y + 82 }; };
const curve = (a, b) => { const d = (b.y - a.y) * 0.55; return `M${a.x} ${a.y}C${a.x} ${a.y + d} ${b.x} ${b.y - d} ${b.x} ${b.y}`; };
const START = { x: 200, y: 20 }, END = { x: 205, y: H - 10 };
// segments du chemin principal : S0 départ→entrée 0, Si sortie i-1→entrée i, Sn sortie n-1→fin
const SEGS = VILLAGES.map((_, i) => curve(i ? ext(i - 1) : START, ent(i))).concat(curve(ext(VILLAGES.length - 1), END));
const fork = (i, side) => { const c = center(i), e = ent(i), x = ext(i), b = side * 98;
  return `M${e.x} ${e.y}C${c.x + b * .35} ${e.y + 18} ${c.x + b} ${c.y - 44} ${c.x + b} ${c.y}S${c.x + b * .35} ${x.y - 18} ${x.x} ${x.y}`; };

// petit hasard reproductible pour le décor
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function clearOf(x, y, r) {
  for (let i = 0; i < VILLAGES.length; i++) { const c = center(i); if (Math.hypot(c.x - x, c.y - y) < 132 + r) return false; }
  for (let i = 0; i <= VILLAGES.length; i++) {
    const a = i ? ext(i - 1) : START, b = i < VILLAGES.length ? ent(i) : END;
    for (let t = 0; t <= 1; t += 0.05) {   // approximation de la courbe
      const u = 1 - t, d = (b.y - a.y) * 0.55;
      const px = u ** 3 * a.x + 3 * u * u * t * a.x + 3 * u * t * t * b.x + t ** 3 * b.x;
      const py = u ** 3 * a.y + 3 * u * u * t * (a.y + d) + 3 * u * t * t * (b.y - d) + t ** 3 * b.y;
      if (Math.hypot(px - x, py - y) < 26 + r) return false;
    }
  }
  return true;
}

// ------------------------------------------------------------------ dessins
const defs = `<defs>
  <radialGradient id="vg-tree" cx=".38" cy=".35" r=".7"><stop offset="0" stop-color="#7DA453"/><stop offset=".55" stop-color="#4E7A35"/><stop offset="1" stop-color="#2F5224"/></radialGradient>
  <radialGradient id="vg-tree2" cx=".38" cy=".35" r=".7"><stop offset="0" stop-color="#93B25E"/><stop offset=".6" stop-color="#5F8A3C"/><stop offset="1" stop-color="#3B6129"/></radialGradient>
  <radialGradient id="vg-thatch" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#E9C98A"/><stop offset=".7" stop-color="#C49A55"/><stop offset="1" stop-color="#8E6A35"/></radialGradient>
  <radialGradient id="vg-glow" r=".5"><stop offset="0" stop-color="#FFD27A" stop-opacity=".95"/><stop offset=".35" stop-color="#FF9A3D" stop-opacity=".45"/><stop offset="1" stop-color="#FF7A1A" stop-opacity="0"/></radialGradient>
  <radialGradient id="vg-fog" r=".5"><stop offset="0" stop-color="#F4F1E8" stop-opacity=".62"/><stop offset=".7" stop-color="#F4F1E8" stop-opacity=".4"/><stop offset="1" stop-color="#F4F1E8" stop-opacity="0"/></radialGradient>
  <linearGradient id="vg-gold" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#8A5A12"/><stop offset=".3" stop-color="#E9B949"/><stop offset=".5" stop-color="#FFF1B8"/><stop offset=".7" stop-color="#E2A93A"/><stop offset="1" stop-color="#8A5A12"/>
    <animate attributeName="x1" values="-1;1" dur="5s" repeatCount="indefinite"/><animate attributeName="x2" values="0;2" dur="5s" repeatCount="indefinite"/></linearGradient>
  <filter id="vg-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .18  0 0 0 0 .25  0 0 0 0 .1  0 0 0 .22 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  <filter id="vg-soft"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="vg-rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="turbulence" baseFrequency=".09" numOctaves="2" seed="5" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="5"/></filter>
  <filter id="vg-shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="2" dy="4" stdDeviation="2.5" flood-color="#1E2A12" flood-opacity=".35"/></filter>
</defs>`;

function tree(x, y, s, alt) {
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})">
    <ellipse cx="5" cy="7" rx="15" ry="11" fill="#1E2A12" opacity=".22"/>
    <circle cx="-5" cy="2" r="9" fill="url(#${alt ? "vg-tree2" : "vg-tree"})"/><circle cx="6" cy="-2" r="10" fill="url(#${alt ? "vg-tree2" : "vg-tree"})"/><circle cx="0" cy="-8" r="9" fill="url(#${alt ? "vg-tree2" : "vg-tree"})"/>
  </g>`;
}
function roundHut(x, y, r) {
  const rays = Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * Math.PI * 2; return `<path d="M0 0L${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}" stroke="#8E6A35" stroke-width=".6" opacity=".55"/>`; }).join("");
  return `<g transform="translate(${x} ${y})" filter="url(#vg-shadow)"><circle r="${r}" fill="url(#vg-thatch)"/><circle r="${r * .66}" fill="none" stroke="#A97F42" stroke-width=".7" opacity=".6"/>${rays}<circle r="2" fill="#6B4A22"/></g>`;
}
function cabin(x, y, w, h, rot) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#vg-shadow)">
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="1.5" fill="#8B5A33"/>
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h / 2}" fill="#A66E40"/>
    ${Array.from({ length: Math.floor(w / 4) }, (_, k) => `<path d="M${-w / 2 + 4 + k * 4} ${-h / 2}V${h / 2}" stroke="#5E3A1E" stroke-width=".5" opacity=".5"/>`).join("")}
    <path d="M${-w / 2} 0H${w / 2}" stroke="#4A2C15" stroke-width="1.2"/></g>`;
}
function campfire(x, y, k) {
  return `<g transform="translate(${x} ${y})">
    <circle r="${34 * k}" fill="url(#vg-glow)" class="vg-glow"/>
    <path d="M-7 3L7 -3M-7 -3L7 3" stroke="#5B3A1E" stroke-width="2.4" stroke-linecap="round"/>
    <g class="vg-flame"><path d="M0 -9C4 -4 5 0 0 3C-5 0 -4 -4 0 -9Z" fill="#FF9A3D"/><path d="M0 -5C2 -2 2.5 0 0 2C-2.5 0 -2 -2 0 -5Z" fill="#FFE08A"/></g>
    ${[0, 1, 2].map((s) => `<circle class="vg-spark" style="animation-delay:${s * .7}s" cx="${(s - 1) * 3}" cy="-8" r=".9" fill="#FFD27A"/>`).join("")}
  </g>`;
}
function villageMap(i, state) {
  const c = center(i), done = state === "done", soon = state === "soon";
  const huts = [roundHut(c.x - 40, c.y - 28, 16), cabin(c.x + 40, c.y - 26, 28, 20, 12), roundHut(c.x + 38, c.y + 34, 14), cabin(c.x - 38, c.y + 32, 24, 18, -18), roundHut(c.x, c.y - 54, 11)];
  const nx = i < VILLAGES.length - 1 ? center(i + 1).x : END.x, side = nx > c.x ? -1 : 1;
  const tw = VILLAGES[i].name.length * 7.4 + 28, sx = Math.max(tw / 2 + 6, Math.min(W - tw / 2 - 6, c.x + side * 62));
  return `<g class="vg-village vg-village--${state}" data-v="${i}" tabindex="0" role="button" aria-label="Village : ${VILLAGES[i].name}">
    <path d="${fork(i, -1)}" class="vg-path vg-path--fork"/><path d="${fork(i, 1)}" class="vg-path vg-path--fork"/>
    <circle cx="${c.x}" cy="${c.y}" r="62" fill="#C9B47E" opacity=".35"/>
    ${huts.join("")}${campfire(c.x, c.y + 2, done ? 1.15 : soon ? .55 : .9)}
    ${done ? `<circle cx="${c.x}" cy="${c.y + 2}" r="70" fill="none" stroke="url(#vg-gold)" stroke-width="2" opacity=".9"/>` : ""}
    ${soon ? `<circle cx="${c.x}" cy="${c.y}" r="118" fill="url(#vg-fog)"/>` : ""}
    <g transform="translate(${sx.toFixed(0)} ${c.y + 118})"><rect x="${-tw / 2}" y="-15" width="${tw}" height="30" rx="7" fill="#FFF7EE" stroke="#8B5A33" stroke-width="1.5" filter="url(#vg-shadow)"/>
      <text text-anchor="middle" y="5" class="vg-label">${VILLAGES[i].name}</text></g>
    <circle cx="${c.x}" cy="${c.y}" r="120" fill="transparent"/>
  </g>`;
}
// nos deux personnages, vus d'en haut, main dans la main
function couple(x, y, rot = 0, s = 1, apart = 0) {
  const one = (dx, hair, cloth, long) => `<g transform="translate(${dx} 0)">
    <g class="vg-legs"><rect class="vg-leg vg-leg--a" x="-3.2" y="2" width="2.6" height="8" rx="1.3" fill="#3A3040"/><rect class="vg-leg vg-leg--b" x=".6" y="2" width="2.6" height="8" rx="1.3" fill="#3A3040"/></g>
    <ellipse cx="0" cy="1" rx="6.2" ry="4.6" fill="${cloth}"/>
    ${long ? `<ellipse cx="0" cy="-1.6" rx="5.2" ry="6" fill="${hair}"/>` : ""}<circle cx="0" cy="-3.2" r="3.8" fill="#E9B993"/>
    <path d="${long ? "M-4.2 -3.6C-4 -8 4 -8 4.2 -3.6C3 -6 -3 -6 -4.2 -3.6Z" : "M-3.8 -3.8C-3.6 -7.4 3.6 -7.4 3.8 -3.8C2.6 -5.6 -2.6 -5.6 -3.8 -3.8Z"}" fill="${hair}"/></g>`;
  return `<g class="vg-couple" transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
    ${apart ? `<ellipse cx="${-7 - apart}" cy="9" rx="7" ry="3" fill="#1E2A12" opacity=".25"/><ellipse cx="${7 + apart}" cy="9" rx="7" ry="3" fill="#1E2A12" opacity=".25"/>` : `<ellipse cx="0" cy="9" rx="15" ry="4" fill="#1E2A12" opacity=".25"/>`}
    ${apart ? "" : `<path d="M-2.5 2Q0 5 2.5 2" stroke="#E9B993" stroke-width="2" fill="none" stroke-linecap="round"/>`}
    ${one(-7 - apart, "#3B2A20", "#3F5B78", false)}${one(7 + apart, "#2A1B14", "#C85A6A", true)}</g>`;
}

const css = `<style>
.vg-wrap{position:relative;border-radius:22px;overflow:hidden;box-shadow:0 20px 40px -24px rgba(40,30,10,.6);background:#6E9248}
.vg-map{display:block;width:100%;height:auto;transition:transform 1.4s cubic-bezier(.6,0,.2,1),opacity 1.1s}
.vg-path{fill:none;stroke:#D9C28E;stroke-width:15;stroke-linecap:round}
.vg-path--fork{stroke-width:9}
.vg-path-edge{fill:none;stroke:#A88B55;stroke-width:19;stroke-linecap:round;opacity:.55}
.vg-village{cursor:pointer;outline:none}
.vg-village:focus-visible .vg-label{text-decoration:underline}
.vg-village--soon > *:not(text){filter:saturate(.45)}
.vg-label{font:800 13px var(--text, system-ui);fill:#5C2013}
.vg-glow{animation:vg-pulse 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
.vg-flame{animation:vg-flick .35s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}
.vg-spark{animation:vg-spark 2.1s linear infinite}
@keyframes vg-pulse{50%{opacity:.7;transform:scale(.92)}}
@keyframes vg-flick{to{transform:scale(.88,1.12) skewX(4deg)}}
@keyframes vg-spark{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(-26px);opacity:0}}
.vg-walk .vg-leg--a{animation:vg-step .5s ease-in-out infinite alternate}
.vg-walk .vg-leg--b{animation:vg-step .5s ease-in-out infinite alternate-reverse}
@keyframes vg-step{from{transform:translateY(-2.5px)}to{transform:translateY(2.5px)}}
.vg-bar{display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center;margin:0 0 14px}
.vg-vase{position:absolute;inset:0;display:grid;place-items:center;background:radial-gradient(circle at 50% 35%,#3A2B24,#16100D);opacity:0;pointer-events:none;transition:opacity 1.1s .5s}
.vg-wrap{transition:height 1.2s cubic-bezier(.6,0,.2,1)}.vg-map{transform-origin:50% 0}
.vg-wrap.is-far .vg-map{transform:scale(.25);opacity:0}
.vg-wrap.is-far .vg-vase{opacity:1;pointer-events:auto}
.vg-vase svg{width:min(100%,520px);height:auto;max-height:100%}
.vg-crack{fill:none;stroke:#0E0A08;stroke-width:2.2;stroke-linecap:round}
.vg-goldline{fill:none;stroke:url(#vg-gold);stroke-width:3.2;stroke-linecap:round;filter:drop-shadow(0 0 3px rgba(255,210,120,.7))}
.vg-wrap.is-far .vg-goldline{animation:vg-draw 3s 1.2s both ease-out}
@keyframes vg-draw{from{stroke-dashoffset:var(--len)}to{stroke-dashoffset:0}}
.vg-vase__cap{position:absolute;bottom:18px;left:0;right:0;text-align:center;color:#F3DFA8;font-weight:700;padding:0 20px}
.vg-scene svg{display:block;width:100%;height:auto;border-radius:18px}
.vg-q{margin:6px 0 14px;padding-left:1.2em}.vg-q li{margin:4px 0}
.vg-common{white-space:pre-wrap;margin:0;padding:14px 16px;border-radius:14px;background:#FFF4D6;border-left:4px solid #E2A93A}
@media (prefers-reduced-motion:reduce){.vg-map,.vg-vase{transition:none}.vg-glow,.vg-flame,.vg-spark,.vg-walk *{animation:none!important}}
</style>`;

// ------------------------------------------------------------------ la carte
function mapSVG(V) {
  const n = VILLAGES.length, doneN = V.filter((v) => v.done).length;
  const cur = Math.min(n, VILLAGES.findIndex((_, i) => !V[i]?.done) === -1 ? n : VILLAGES.findIndex((_, i) => !V[i]?.done));
  seed = 7;
  let deco = "";
  for (let k = 0; k < 260; k++) {
    const x = rnd() * (W + 40) - 20, y = rnd() * H, s = .7 + rnd() * .9;
    if (clearOf(x, y, 12 * s)) deco += tree(x, y, s, rnd() > .5);
  }
  for (let k = 0; k < 120; k++) {
    const x = rnd() * W, y = rnd() * H;
    if (clearOf(x, y, 4)) deco += rnd() > .25 ? `<path d="M${x.toFixed(0)} ${y.toFixed(0)}l-2 -5m2 5l0 -6m0 6l2 -5" stroke="#4E7A35" stroke-width="1" opacity=".7"/>`
      : `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="1.8" fill="${rnd() > .5 ? "#F4D35E" : "#F7F1E6"}"/>`;
  }
  const states = VILLAGES.map((_, i) => (V[i]?.done ? "done" : i === cur ? "now" : "soon"));
  return `<svg class="vg-map" viewBox="0 0 ${W} ${H}" role="img" aria-label="Notre chemin entre les villages">${defs}
    <rect width="${W}" height="${H}" fill="#7FA157"/>
    <rect width="${W}" height="${H}" fill="#C9D98F" opacity=".25" filter="url(#vg-grain)"/>
    ${Array.from({ length: 9 }, () => `<ellipse cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * H).toFixed(0)}" rx="${60 + rnd() * 90}" ry="${30 + rnd() * 50}" fill="${rnd() > .5 ? "#9AB868" : "#6F9447"}" opacity=".45" filter="url(#vg-soft)"/>`).join("")}
    ${SEGS.map((d) => `<path d="${d}" class="vg-path-edge"/>`).join("")}${VILLAGES.map((_, i) => `<path d="${fork(i, -1)}" class="vg-path-edge" style="stroke-width:12"/><path d="${fork(i, 1)}" class="vg-path-edge" style="stroke-width:12"/>`).join("")}
    ${SEGS.map((d, i) => `<path d="${d}" class="vg-path" id="vg-seg-${i}"/>`).join("")}
    ${deco}
    ${VILLAGES.map((_, i) => villageMap(i, states[i])).join("")}
    <g id="vg-walkers" class="vg-walk">${couple(0, 0)}</g>
  </svg>`;
}

// ------------------------------------------------------------------ le vase (de très loin)
function vaseSVG(V) {
  const n = VILLAGES.length, cur = (() => { const k = VILLAGES.findIndex((_, i) => !V[i]?.done); return k === -1 ? n : k; })();
  const sx = 0.5, sy = 380 / H, tx = 100, ty = 120;
  const vase = "M150 92C150 76 162 70 200 70C238 70 250 76 250 92C250 108 236 114 236 132C236 160 312 196 318 300C324 400 280 468 248 492L250 508L150 508L152 492C120 468 76 400 82 300C88 196 164 160 164 132C164 114 150 108 150 92Z";
  const parts = [];
  SEGS.forEach((d, i) => parts.push({ d, gold: i < cur ? 1 : i === cur ? .5 : 0 }));
  VILLAGES.forEach((_, i) => { const g = V[i]?.done ? 1 : 0; parts.push({ d: fork(i, -1), gold: g }, { d: fork(i, 1), gold: g }); });
  return `<svg viewBox="0 0 400 560" role="img" aria-label="Le vase : nos chemins sont ses fissures, l'or les recolle">${defs}
    <defs><clipPath id="vg-clip"><path d="${vase}"/></clipPath>
      <linearGradient id="vg-glaze" x1="0" x2="1"><stop offset="0" stop-color="#1B2B3A"/><stop offset=".35" stop-color="#36586E"/><stop offset=".55" stop-color="#4C7489"/><stop offset="1" stop-color="#14202C"/></linearGradient></defs>
    <ellipse cx="200" cy="514" rx="96" ry="12" fill="#000" opacity=".45"/>
    <path d="${vase}" fill="url(#vg-glaze)"/>
    <path d="${vase}" fill="#fff" opacity=".07" filter="url(#vg-grain)"/>
    <path d="M128 230C120 290 124 360 150 420" stroke="#fff" stroke-width="10" opacity=".08" fill="none" stroke-linecap="round"/>
    <g clip-path="url(#vg-clip)"><g filter="url(#vg-rough)"><g transform="translate(${tx} ${ty}) scale(${sx} ${sy})">
      ${parts.map((p) => `<path d="${p.d}" class="vg-crack" vector-effect="non-scaling-stroke"/>`).join("")}
      ${parts.filter((p) => p.gold).map((p) => `<path d="${p.d}" class="vg-goldline" vector-effect="non-scaling-stroke" pathLength="100" style="--len:100;stroke-dasharray:${p.gold * 100} 100"/>`).join("")}
    </g></g></g>
    <path d="${vase}" fill="none" stroke="#0B1219" stroke-width="2" opacity=".6"/>
  </svg>`;
}

// ------------------------------------------------------------------ un village de près
function sceneSVG(i, state) {
  const cx = 200, cy = 250;
  const hut = (x, y, s, kind) => kind === "round"
    ? `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="30" rx="34" ry="9" fill="#1E2A12" opacity=".25"/>
        <path d="M-28 30V4H28V30Z" fill="#8B5A33"/>${[-20, -10, 0, 10, 20].map((k) => `<path d="M${k} 4V30" stroke="#5E3A1E" stroke-width="1" opacity=".55"/>`).join("")}
        <path d="M-6 30V14Q0 9 6 14V30Z" fill="#3A2412"/>
        <path d="M-36 8Q0 -46 36 8Q0 0 -36 8Z" fill="url(#vg-thatch)"/><path d="M-36 8Q0 0 36 8" stroke="#8E6A35" stroke-width="1.4" fill="none"/>
        ${[-22, -11, 0, 11, 22].map((k) => `<path d="M${k * .6} -24L${k} 6" stroke="#A97F42" stroke-width=".8" opacity=".6"/>`).join("")}</g>`
    : `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="30" rx="36" ry="9" fill="#1E2A12" opacity=".25"/>
        <path d="M-30 30V2H30V30Z" fill="#9A6539"/>${[-4, 4, 12, 20].map((k) => `<path d="M-30 ${k + 8}H30" stroke="#5E3A1E" stroke-width="1" opacity=".5"/>`).join("")}
        <rect x="-20" y="10" width="11" height="9" fill="#FFC86B" opacity=".85"/><path d="M8 30V12H20V30Z" fill="#3A2412"/>
        <path d="M-36 4L0 -24L36 4Z" fill="#6B3F22"/><path d="M-36 4L0 -24L36 4" stroke="#4A2C15" stroke-width="2" fill="none"/>
        <path d="M-18 -10L18 -10" stroke="#4A2C15" stroke-width="1" opacity=".5"/></g>`;
  const fire = `<g transform="translate(${cx} ${cy})">
    <circle r="90" fill="url(#vg-glow)" class="vg-glow"/>
    ${Array.from({ length: 9 }, (_, k) => { const a = k / 9 * Math.PI * 2; return `<ellipse cx="${(Math.cos(a) * 22).toFixed(1)}" cy="${(Math.sin(a) * 11 + 6).toFixed(1)}" rx="6" ry="4" fill="#7D7468"/>`; }).join("")}
    <path d="M-18 10L18 -2M-18 -2L18 10" stroke="#5B3A1E" stroke-width="6" stroke-linecap="round"/>
    <g class="vg-flame"><path d="M0 -40C14 -22 18 -6 0 6C-18 -6 -14 -22 0 -40Z" fill="#FF7A1A"/><path d="M-6 -24C2 -14 4 -4 -4 4C-12 -4 -12 -14 -6 -24Z" fill="#FF9A3D"/><path d="M2 -26C10 -16 10 -6 2 2C-6 -6 -4 -16 2 -26Z" fill="#FFB347"/><path d="M0 -14C5 -8 5 -2 0 4C-5 -2 -5 -8 0 -14Z" fill="#FFE08A"/></g>
    ${Array.from({ length: 7 }, (_, s) => `<circle class="vg-spark" style="animation-delay:${(s * .33).toFixed(2)}s" cx="${(s - 3) * 4}" cy="-34" r="1.6" fill="#FFD27A"/>`).join("")}</g>`;
  const people = state === "done" ? couple(cx + 4, 478, 0, 2.6)
    : state === "now" ? couple(cx, 122, 0, 2.6, 30) : "";
  return `<svg viewBox="0 0 400 540" role="img" aria-label="Le village : ${VILLAGES[i].name}">${defs}
    <rect width="400" height="540" fill="#76994F"/><rect width="400" height="540" fill="#C9D98F" opacity=".3" filter="url(#vg-grain)"/>
    <path d="M200 -10C200 40 200 60 200 90" class="vg-path-edge" style="stroke-width:30"/><path d="M200 -10C200 40 200 60 200 90" class="vg-path" style="stroke-width:24"/>
    <path d="M200 90C120 120 70 190 74 250S120 380 200 412" class="vg-path-edge" style="stroke-width:24"/><path d="M200 90C280 120 330 190 326 250S280 380 200 412" class="vg-path-edge" style="stroke-width:24"/>
    <path d="M200 90C120 120 70 190 74 250S120 380 200 412" class="vg-path" style="stroke-width:18"/><path d="M200 90C280 120 330 190 326 250S280 380 200 412" class="vg-path" style="stroke-width:18"/>
    <path d="M200 412C200 450 200 500 200 560" class="vg-path-edge" style="stroke-width:30"/><path d="M200 412C200 450 200 500 200 560" class="vg-path${state === "done" ? "" : ""}" style="stroke-width:24"/>
    ${state === "done" ? `<path d="M200 412C200 450 200 500 200 560" fill="none" stroke="url(#vg-gold)" stroke-width="3" opacity=".9"/>` : ""}
    ${[[30, 40], [372, 60], [24, 470], [380, 440], [356, 520], [40, 300], [366, 300], [60, 110]].map(([x, y], k) => tree(x, y, 2.1, k % 2)).join("")}
    <ellipse cx="${cx}" cy="${cy + 6}" rx="118" ry="70" fill="#C9B47E" opacity=".45"/>
    ${hut(cx - 74, cy - 88, 1, "round")}${hut(cx + 76, cy - 84, 1, "cabin")}${hut(cx - 128, cy - 8, .9, "cabin")}${hut(cx + 128, cy - 4, .9, "round")}
    ${fire}
    ${hut(cx - 76, cy + 70, 1.05, "cabin")}${hut(cx + 78, cy + 74, 1.05, "round")}
    ${people}
    ${state === "soon" ? `<rect width="400" height="540" fill="#F4F1E8" opacity=".45"/>` : ""}
  </svg>`;
}

// ------------------------------------------------------------------ vues
export async function viewVillage(root, h, sub) {
  const { rpc, KEY, esc, toast, hero, tabs } = h;
  let V = [];
  try { V = (await rpc("duo_villages", { p_key: KEY })) || []; } catch (e) { toast(e.message, true); }
  const byIdx = []; V.forEach((v) => (byIdx[v.idx] = v));
  const firstOpen = (() => { const k = VILLAGES.findIndex((_, i) => !byIdx[i]?.done); return k === -1 ? VILLAGES.length : k; })();

  if (sub !== null && sub !== undefined && VILLAGES[sub]) {
    const v = byIdx[sub] || { done: false, common: "" }, state = v.done ? "done" : sub === firstOpen ? "now" : "soon";
    root.innerHTML = css + hero(`<a class="back" href="#/village">← Le chemin</a>`) + `<main>
      <section class="card vg-scene">${sceneSVG(sub, state)}</section>
      <section class="card"><p class="kicker">${state === "done" ? "Village traversé" : state === "now" ? "Le village où nous arrivons" : "Un village plus loin"}</p>
        <h2 class="h2">${esc(VILLAGES[sub].name)}</h2>
        <ul class="vg-q">${VILLAGES[sub].q.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>
        <p class="muted">À l'entrée du village, le chemin se sépare : chacun arrive avec son regard. À la sortie, on repart sur un chemin commun.</p>
      </section>
      <section class="card"><p class="kicker">Notre chemin commun</p>
        <form id="vg-f"><div class="field"><textarea class="input" name="c" maxlength="6000" style="min-height:140px" placeholder="Ce qu'on a trouvé ensemble en sortant de ce village…">${esc(v.common || "")}</textarea></div>
          <div class="row"><button class="btn btn--rose" type="submit">Enregistrer</button>
            <button class="btn btn--ghost" type="button" id="vg-done">${v.done ? "Pas encore traversé" : "Nous avons traversé ce village ♥"}</button></div></form>
      </section>
      <nav class="day-nav">${sub > 0 ? `<a class="btn btn--ghost" href="#/village/${sub - 1}">← ${esc(VILLAGES[sub - 1].name)}</a>` : "<span></span>"}
        ${sub < VILLAGES.length - 1 ? `<a class="btn btn--ghost" href="#/village/${sub + 1}">${esc(VILLAGES[sub + 1].name)} →</a>` : "<span></span>"}</nav>
    </main>`;
    const f = document.getElementById("vg-f");
    const dkey = `notre-avent-village-${sub}`;
    try { const dr = localStorage.getItem(dkey); if (dr && dr !== (v.common || "")) { f.c.value = dr; toast("Ton brouillon a été retrouvé"); } } catch {}
    f.c.addEventListener("input", () => { try { localStorage.setItem(dkey, f.c.value); } catch {} });
    const save = async (done) => {
      await rpc("duo_village_put", { p_key: KEY, p_idx: sub, p_done: done, p_common: f.c.value.trim() });
      try { localStorage.removeItem(dkey); } catch {}
    };
    f.onsubmit = async (e) => { e.preventDefault(); try { await save(!!v.done); toast("Enregistré ♥"); } catch (err) { toast(err.message, true); } };
    document.getElementById("vg-done").onclick = async () => {
      try { await save(!v.done); toast(v.done ? "Village rouvert" : "Village traversé ♥ L'or avance"); location.hash = "#/village"; }
      catch (err) { toast(err.message, true); }
    };
    scrollTo(0, 0);
    return;
  }

  const doneN = VILLAGES.filter((_, i) => byIdx[i]?.done).length;
  root.innerHTML = css + hero("", tabs("village")) + `<main>
    <section class="card"><p class="kicker">Notre chemin</p>
      <h2 class="h2">${doneN ? `${doneN} village${doneN > 1 ? "s" : ""} traversé${doneN > 1 ? "s" : ""}` : "Le chemin commence"}${firstOpen < VILLAGES.length ? `, prochain : ${esc(VILLAGES[firstOpen].name)}` : ""}</h2>
      <p class="muted">Touchez un village pour y entrer. Et prenez du recul pour voir tout le chemin.</p>
      <div class="vg-bar"><button class="btn btn--ghost" id="vg-far">Prendre du recul</button></div>
      <div class="vg-wrap" id="vg-wrap">${mapSVG(byIdx)}
        <div class="vg-vase">${vaseSVG(byIdx)}<p class="vg-vase__cap">De loin, nos chemins sont les fissures d'un vase. À chaque village traversé, l'or les recolle.</p></div></div>
    </section></main>`;
  const wrap = document.getElementById("vg-wrap");
  wrap.addEventListener("click", (e) => { const g = e.target.closest("[data-v]"); if (g && !wrap.classList.contains("is-far")) location.hash = `#/village/${g.dataset.v}`; });
  wrap.addEventListener("keydown", (e) => { const g = e.target.closest("[data-v]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); location.hash = `#/village/${g.dataset.v}`; } });
  document.getElementById("vg-far").onclick = (e) => {
    const goFar = !wrap.classList.contains("is-far"), farH = Math.min(innerHeight * .8, 640);
    if (goFar) wrap.dataset.full = wrap.offsetHeight;
    wrap.style.height = (goFar ? wrap.offsetHeight : farH) + "px";
    void wrap.offsetHeight;
    wrap.classList.toggle("is-far", goFar);
    wrap.style.height = (goFar ? farH : +wrap.dataset.full) + "px";
    if (!goFar) setTimeout(() => { if (!wrap.classList.contains("is-far")) wrap.style.height = ""; }, 1300);
    e.currentTarget.textContent = goFar ? "Revenir au chemin" : "Prendre du recul";
    wrap.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  // les deux marcheurs : ils avancent sur le segment qui mène au prochain village
  const seg = document.getElementById(`vg-seg-${Math.min(firstOpen, SEGS.length - 1)}`), walkers = document.getElementById("vg-walkers");
  if (seg && walkers) {
    const L = seg.getTotalLength(), stop = firstOpen >= VILLAGES.length ? .5 : .62;
    const place = (t) => {
      const p = seg.getPointAtLength(L * t), q = seg.getPointAtLength(Math.min(L, L * t + 2));
      const ang = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI - 90;
      walkers.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(2.1)`);
    };
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { place(stop); walkers.classList.remove("vg-walk"); }
    else {
      const t0 = performance.now(), dur = 3200;
      (function anim(now) {
        if (!walkers.isConnected) return;
        const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 2;
        place(0.05 + (stop - 0.05) * e);
        if (k < 1) requestAnimationFrame(anim); else walkers.classList.remove("vg-walk");
      })(t0);
      // on montre où ils sont
      setTimeout(() => { const r = walkers.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) scrollTo({ top: scrollY + r.top - innerHeight / 2, behavior: "smooth" }); }, 400);
    }
  }
}
