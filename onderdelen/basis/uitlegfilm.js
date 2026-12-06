// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- filmpje "Zo werkt Mijn dag" (film/uitleg-nl.mp4 en film/uitleg-en.mp4) ----------
// TV-commercial van 80 seconden, staand, zonder stem: tekst in beeld met eigen muziek. Gemaakt met HyperFrames, gemonteerd met ffmpeg; de bron staat in filmpje/ (buiten de app).
// Komt één keer vanzelf bij het opstarten (vóór de uitleg in stappen en "Wat is er nieuw?"), daarna via menu › Over de app.
// settings.uitlegFilm = true zodra hij een keer in beeld is geweest (ook bij Overslaan).
// Het bestand wordt in zijn geheel opgehaald (blob), net als reis-film.js: zo werkt spoelen ook op de iPhone en offline.
// Afspelen met geluid mag op de iPhone alleen na een tik: lukt het niet meteen, dan staat de afspeelknop er weer.
const UITLEG_FILM_MAP = "film/";   // bouw-los-bestand.py vervangt dit door het CDN
let uitlegFilmOpen = null, uitlegFilmWacht = null;
const uitlegFilmBlobs = {};
function uitlegFilmNodig(){ return !settings.uitlegFilm; }
async function uitlegFilmGezien(){
  if(settings.uitlegFilm) return;
  settings = Object.assign({}, settings, {uitlegFilm: true, updated: Date.now()});
  local.set("settings", settings);
  if(setDoc){ try{ await setDoc.set(JSON.parse(JSON.stringify(settings))); }catch(e){} }
}
function uitlegFilmOphalen(bestand){
  if(uitlegFilmBlobs[bestand]) return Promise.resolve(uitlegFilmBlobs[bestand]);
  return fetch(UITLEG_FILM_MAP + bestand)
    .then(r => { if(!r.ok) throw new Error("film " + r.status); return r.blob(); })
    .then(b => { if(b.size < 100000) throw new Error("film te klein"); return (uitlegFilmBlobs[bestand] = URL.createObjectURL(b.type ? b : new Blob([b], {type: "video/mp4"}))); });
}
// meteen: direct afspelen (vanuit het menu); anders eerst een beginscherm met Afspelen en Overslaan. naSluiten: wordt na sluiten aangeroepen.
function openUitlegFilm(meteen, naSluiten){
  if(uitlegFilmOpen){ if(naSluiten) naSluiten(); return; }
  uitlegFilmGezien();
  const taal = settings.taal === "en" ? "en" : "nl", bestand = "uitleg-" + taal + ".mp4";
  const terugFocus = document.activeElement;
  const back = el("div", "uitlegfilm"); back.id = "uitlegFilm"; uitlegFilmOpen = back;
  back.setAttribute("role", "dialog"); back.setAttribute("aria-modal", "true"); back.setAttribute("aria-label", vt("Filmpje: zo werkt Mijn dag", "Video: how My day works"));
  const speelSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  const vid = document.createElement("video");
  vid.playsInline = true; vid.setAttribute("playsinline", ""); vid.preload = "auto"; vid.poster = UITLEG_FILM_MAP + "uitleg-" + taal + ".jpg";
  const x = el("button", "reisx uitlegfilmsluit"); x.type = "button"; x.appendChild(icon("x", 22)); x.setAttribute("aria-label", vt("Sluiten", "Close"));
  const start = el("div", "uffstart");
  const speel = el("button", "uffspeel"); speel.type = "button"; speel.setAttribute("aria-label", vt("Afspelen", "Play")); speel.innerHTML = speelSvg;
  const over = el("button", "ghost uffover", vt("Overslaan", "Skip")); over.type = "button";
  start.appendChild(speel);
  start.appendChild(el("div", "ufftitel", vt("Zo werkt Mijn dag", "How My day works")));
  start.appendChild(el("div", "uffsub", vt("Een filmpje van ruim een minuut, met muziek.", "A video of just over a minute, with music.")));
  start.appendChild(over);
  const pauze = el("div", "uffpauze"); pauze.setAttribute("aria-hidden", "true"); pauze.innerHTML = speelSvg;
  const balk = el("div", "uffbalk"); balk.setAttribute("aria-hidden", "true"); const vul = el("i"); balk.appendChild(vul);
  const laden = el("div", "uffladen", vt("Even laden…", "Loading…")); laden.setAttribute("role", "status");
  const knoppen = el("div", "reisknoppen");
  const opnieuw = el("button", "ghost", "↻ " + vt("Opnieuw afspelen", "Play again")); opnieuw.type = "button";
  const dicht = el("button", "primary", vt("Sluiten", "Close")); dicht.type = "button";
  knoppen.appendChild(opnieuw); knoppen.appendChild(dicht);
  [vid, pauze, balk, laden, start, knoppen, x].forEach(n => back.appendChild(n));
  document.body.appendChild(back); document.body.classList.add("reisopen");
  requestAnimationFrame(() => back.classList.add("show"));

  let gesloten = false, url = null, laadFout = false, wilSpelen = false;
  const toets = e => { if(e.key === "Escape") sluit(); };
  const sluit = () => {
    if(gesloten) return; gesloten = true; if(uitlegFilmOpen === back) uitlegFilmOpen = null;
    document.removeEventListener("keydown", toets);
    try{ vid.pause(); }catch(e){}
    back.classList.remove("show"); document.body.classList.remove("reisopen");
    setTimeout(() => { back.remove(); vid.removeAttribute("src"); try{ vid.load(); }catch(e){} }, 400);
    if(terugFocus && terugFocus.focus) try{ terugFocus.focus({preventScroll: true}); }catch(e){}
    if(naSluiten) naSluiten();
  };
  document.addEventListener("keydown", toets);
  x.onclick = sluit; dicht.onclick = sluit; over.onclick = sluit;

  const toonStart = () => { start.classList.remove("weg"); speel.focus({preventScroll: true}); };
  const spelen = () => {
    wilSpelen = true; start.classList.add("weg"); knoppen.classList.remove("toon");
    if(!url){ if(!laadFout) laden.classList.add("toon"); return; }
    laden.classList.remove("toon");
    const p = vid.play(); if(p && p.catch) p.catch(() => { wilSpelen = false; toonStart(); });
  };
  speel.onclick = spelen;
  opnieuw.onclick = () => { try{ vid.currentTime = 0; }catch(e){} spelen(); };
  vid.addEventListener("click", () => { if(!start.classList.contains("weg") || vid.ended) return; if(vid.paused){ const p = vid.play(); if(p && p.catch) p.catch(() => {}); } else vid.pause(); });
  vid.addEventListener("pause", () => { if(!vid.ended) back.classList.add("gepauzeerd"); });
  vid.addEventListener("play", () => back.classList.remove("gepauzeerd"));
  vid.addEventListener("timeupdate", () => { vul.style.width = (vid.duration ? vid.currentTime / vid.duration * 100 : 0).toFixed(2) + "%"; });
  vid.addEventListener("ended", () => { back.classList.remove("gepauzeerd"); knoppen.classList.add("toon"); dicht.focus({preventScroll: true}); });

  uitlegFilmOphalen(bestand).then(u => {
    if(gesloten) return;
    url = u; vid.src = u;
    if(wilSpelen) spelen();
  }).catch(() => {
    laadFout = true; if(gesloten) return;
    laden.textContent = vt("Het filmpje kan nu niet laden. Probeer het later nog eens via het menu › Over de app.", "The video can't load right now. Try again later via the menu › About the app.");
    laden.classList.add("toon", "fout"); start.classList.add("weg"); knoppen.classList.add("toon"); opnieuw.classList.add("hidden"); dicht.focus({preventScroll: true});
  });
  if(meteen) spelen(); else toonStart();
  window.__uitlegFilm = {sluit, video: vid};
}
// bij het opstarten: het filmpje gaat vóór alle andere vensters (uitleg, Wat is er nieuw?, ochtendpop-up, mijlpaalfeest).
// Alleen het openingsscherm en het slotscherm (pincode) gaan voor. De andere wachten op uitlegFilmWacht/#uitlegFilm,
// het mijlpaalfeest op uitlegFilmNodig() (keytags.js, wegVrij); na sluiten gaat de rest verder via verder().
function uitlegFilmWanneerVrij(verder){
  let n = 0;
  const kijk = () => {
    uitlegFilmWacht = null;
    const bezig = document.getElementById("splash") || document.getElementById("vergrendel");
    if(bezig && n++ < 3000){ uitlegFilmWacht = setTimeout(kijk, 200); return; }
    if(uitlegFilmNodig()) openUitlegFilm(false, verder); else verder();
  };
  kijk();
}
$("menuOverApp").onclick = () => { closeMenu(); openUitlegFilm(true); };
