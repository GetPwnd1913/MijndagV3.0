// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- "Jouw reis" met echte filmbeelden (film/reis.mp4) ----------
// Eén videobestand van 55,6 s, gemaakt van gratis beelden van Pexels (zie film/BRONNEN.txt): melkweg tussen de bomen,
// sterren die overgaan in de ochtend, mist boven de hei, een mistige bosweg, een groene bosweg, een bosweg van bovenaf,
// velden bij zonsopkomst en tot slot de zon die opkomt boven de bergen. Het persoonlijke deel ligt er als HTML overheen:
// je keytags (plaatje, naam, datum) op het moment dat je ze "passeert", teksten per stuk van de reis (reisSegmentTeksten)
// en aan het eind de nieuwe keytag met de titel. Muziek: reisMuziek (reis.js); de video zelf heeft geen geluid.
// Het bestand wordt in zijn geheel opgehaald (blob), zodat spoelen ook op de iPhone en offline (cache van sw.js) werkt.
// Lukt laden of afspelen niet, dan gooit openReisFilm een fout en neemt reisStart de 3D-versie (reis3d.js).
// Testhaakje: window.__reisFilm = {zetTijd(sec), door(), duur(), vakken()}.
const REIS_FILM = {url: "film/reis.mp4", introTot: 3.4, eindVan: 45.6, lengte: 55.6};   // bouw-artifact.py kan url vervangen
let reisFilmBlob = null;   // eenmaal geladen blijft hij in het geheugen (opnieuw openen gaat meteen)
// in twee stappen: eerst of het bestand er is (snel, vóór er een scherm verschijnt), daarna de hele film
async function reisFilmOphalen(){
  if(reisFilmBlob) return {klaar: () => Promise.resolve(reisFilmBlob)};
  const ctrl = window.AbortController ? new AbortController() : null;
  const tm = setTimeout(() => { if(ctrl) ctrl.abort(); }, 25000);
  let r;
  try{ r = await fetch(REIS_FILM.url, ctrl ? {signal: ctrl.signal} : {}); }catch(e){ clearTimeout(tm); throw e; }
  if(!r.ok){ clearTimeout(tm); throw new Error("film " + r.status); }
  return {klaar: async () => {
    try{
      const b = await r.blob(); if(b.size < 100000) throw new Error("film te klein");
      reisFilmBlob = URL.createObjectURL(b.type ? b : new Blob([b], {type: "video/mp4"}));
      return reisFilmBlob;
    }finally{ clearTimeout(tm); }
  }};
}

async function openReisFilm(key, muziek){
  const since = settings.since; if(!since || !key || reisOpen) return;
  const s = mpSoort(since, key); if(!s) return;
  const eind = mpKeytag(since, key, s);
  const film = await reisFilmOphalen();   // geen film (bijv. op claude.ai)? Dan meteen een fout, nog zonder scherm
  if(reisOpen) return;
  const back = el("div", "reisfilm reis3d reisvideo"); back.id = "reisFilm"; reisOpen = back;
  back.setAttribute("role", "dialog"); back.setAttribute("aria-modal", "true"); back.setAttribute("aria-label", vt("Jouw reis naar ", "Your journey to ") + mpTitel(s).replace(/!$/, ""));
  const vid = document.createElement("video");
  vid.muted = true; vid.defaultMuted = true; vid.playsInline = true; vid.setAttribute("playsinline", ""); vid.setAttribute("muted", ""); vid.preload = "auto"; vid.setAttribute("aria-hidden", "true");
  const sluier = el("div", "rvsluier");   // vignet en wat donker voor leesbare tekst
  const laag = el("div", "r3laag");
  const x = el("button", "reisx"); x.type = "button"; x.appendChild(icon("x", 22)); x.setAttribute("aria-label", vt("Sluiten", "Close"));
  const knoppen = el("div", "reisknoppen");
  const opnieuw = el("button", "ghost", "↻ " + vt("Opnieuw", "Replay")); opnieuw.type = "button";
  const dicht = el("button", "primary", vt("Sluiten", "Close")); dicht.type = "button";
  knoppen.appendChild(opnieuw); knoppen.appendChild(dicht);
  const hint = el("div", "reishint", vt("Tik om door te gaan naar het eind", "Tap to skip to the end"));
  const intro = el("div", "r3intro"); intro.appendChild(el("div", "r3introt", vt("Jouw reis", "Your journey"))); intro.appendChild(el("div", "r3introd", shortDate(since) + "  →  " + shortDate(key)));
  const laden = el("div", "rvladen", vt("Even laden…", "Loading…"));
  const titel = el("div", "r3titel"); titel.appendChild(el("div", "r3titelt", mpTitel(s)));
  const titelSub = el("div", "r3titels"), titelDatum = el("div", "r3titeld", vt("Behaald op ", "Achieved on ") + shortDate(key) + vt(" · één dag tegelijk", " · one day at a time"));
  titel.appendChild(titelSub); titel.appendChild(titelDatum);
  const eindKaart = el("div", "rveind");
  const bron = el("div", "reisbron", vt("Muziek: ", "Music: ") + "‘Ascension’ by Scott Buckley – CC BY 4.0 · www.scottbuckley.com.au · " + vt("Beelden: Pexels", "Footage: Pexels"));
  const sr = el("div", "sr-only");
  [vid, sluier, laag, eindKaart, intro, laden, titel, bron, x, knoppen, hint, sr].forEach(n => back.appendChild(n));
  const gk = reisGeluidKnop(muziek); if(gk) back.appendChild(gk);
  document.body.appendChild(back); document.body.classList.add("reisopen");
  requestAnimationFrame(() => back.classList.add("show"));
  let gesloten = false, opruim = () => {};
  const toets = e => { if(e.key === "Escape") sluit(); };
  const sluit = () => {
    if(gesloten) return; gesloten = true; if(reisOpen === back) reisOpen = null; if(muziek) muziek.stop();
    document.removeEventListener("keydown", toets); opruim();
    try{ vid.pause(); }catch(e){}
    back.classList.remove("show"); document.body.classList.remove("reisopen");
    setTimeout(() => { back.remove(); vid.removeAttribute("src"); try{ vid.load(); }catch(e){} }, 400);
  };
  document.addEventListener("keydown", toets);
  x.onclick = sluit; dicht.onclick = sluit;
  // mislukt: scherm stil weghalen, reisStart neemt de 3D-versie
  const mislukt = err => { gesloten = true; if(reisOpen === back) reisOpen = null; document.removeEventListener("keydown", toets); back.remove(); document.body.classList.remove("reisopen"); throw err; };

  // ---- laden: film, gegevens, plaatjes ----
  let geg;
  try{
    const [url, g] = await Promise.all([film.klaar(), reisGegevens(key)]); geg = g;
    if(gesloten) return;
    vid.src = url;
    await new Promise((res, rej) => {
      if(vid.readyState >= 2) return res();
      const tm = setTimeout(() => rej(new Error("film laadt niet")), 12000);
      vid.addEventListener("loadeddata", () => { clearTimeout(tm); res(); }, {once: true});
      vid.addEventListener("error", () => { clearTimeout(tm); rej(new Error("film kan niet afspelen")); }, {once: true});
    });
    await vid.play();
  }catch(err){ if(gesloten) return; mislukt(err); }
  if(gesloten) return;
  laden.remove();
  const {tags, eigen, segmenten} = geg;
  sr.textContent = [mpTitel(s), vt("Van ", "From ") + shortDate(since) + vt(" tot ", " to ") + shortDate(key)].concat(eigen).join(". ");
  const n = tags.length;
  const kies = (l, i) => vt(l[i % l.length][0], l[i % l.length][1]);
  titelSub.textContent = kies(REIS_TEKST.compliment, eigen.length + n);

  // ---- tijdlijn: intro (film 0–3,4 s), reis (film tot 45,6 s, sneller of trager afgespeeld), eind (zonsopkomst) ----
  const T_INTRO = REIS_FILM.introTot, FILM_REIS = REIS_FILM.eindVan - REIS_FILM.introTot;
  const T_REIS = Math.max(FILM_REIS / 1.4, Math.min(FILM_REIS / .6, 4 + n * 10)), T_EIND = T_INTRO + T_REIS;
  const snelheid = FILM_REIS / T_REIS;
  const filmOp = t => t <= T_INTRO ? t : t < T_EIND ? T_INTRO + (t - T_INTRO) * snelheid : Math.min(REIS_FILM.lengte - .05, REIS_FILM.eindVan + (t - T_EIND));
  const tagT = i => T_INTRO + .6 + (T_REIS - .6) * i / Math.max(1, n);
  const sm = (a, b, v) => { const q = Math.max(0, Math.min(1, (a === b ? 1 : (v - a) / (b - a)))); return q * q * (3 - 2 * q); };

  // keytags vliegen op je af: eerst een lichtpuntje aan de horizon, dan steeds groter en langs je heen (afstand z: 26 → 0,45),
  // met een lichtflits en vonken als hij langskomt; daarna staat de naam groot in beeld
  const VLUCHT = 2.9, Z_VER = 16, Z_DICHT = .45;
  const vonkCv = document.createElement("canvas"); vonkCv.className = "rvvonken"; vonkCv.setAttribute("aria-hidden", "true"); laag.appendChild(vonkCv);
  const vctx = vonkCv.getContext("2d"); let VW = 0, VH = 0;
  const vmaat = () => { const d = Math.min(2, window.devicePixelRatio || 1); VW = innerWidth; VH = innerHeight; vonkCv.width = VW * d; vonkCv.height = VH * d; vctx.setTransform(d, 0, 0, d, 0, 0); };
  vmaat(); window.addEventListener("resize", vmaat); opruim = () => window.removeEventListener("resize", vmaat);
  const flits = el("div", "rvflits"); laag.appendChild(flits);
  const vonken = [];
  const hexRgb = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if(!m) return [120, 200, 170]; const v = parseInt(m[1], 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
  const vliegers = tags.map((tg, i) => {
    const kant = i % 2 ? 1 : -1, kl = ktFeestKleuren(tg.c || "#2f6f62")[0];
    const v = el("div", "rvvlieg"); v.style.setProperty("--kl", "rgb(" + kl.join(",") + ")");
    const plaat = el("div", "rvtagbeeld"); let svg = null; try{ svg = keytagSvg(tg, true, 160); plaat.appendChild(svg); }catch(e){} v.appendChild(plaat); laag.appendChild(v);
    const naam = el("div", "rvnaam"); naam.style.setProperty("--kl", "rgb(" + kl.join(",") + ")");
    naam.appendChild(el("div", "rvnaamt", tg.key === since ? vt("Je begin", "Your start") : tg.label)); naam.appendChild(el("div", "rvnaamd", shortDate(tg.key)));
    laag.appendChild(naam);
    const langs = tagT(i) + VLUCHT;   // moment dat hij langs je heen schiet
    return {v, svg, naam, kant, kl, van: tagT(i), langs, naamLang: Math.min(2.3, (i < n - 1 ? tagT(i + 1) + VLUCHT : T_EIND + .4) - langs - .3), geknald: false};
  });
  // teksten per stuk van de reis: na de naam van de keytag, één tegelijk, mooi opgemaakt
  //  "getal": een kopje (van … naar …) en oplopende getallen;  "citaat": je eigen woorden van toen;  "zin": motivatie/compliment
  const blok = (soort, kop, inhoud) => { const b = el("div", "rvtekst rv" + soort); if(kop) b.appendChild(el("div", "rvkop", kop)); if(inhoud) b.appendChild(inhoud); laag.appendChild(b); return b; };
  const woorden = (tekst, cls) => { const d = el("div", cls); const w = []; tekst.split(/\s+/).forEach((s2, j) => { if(j) d.appendChild(document.createTextNode(" ")); const sp = el("span", "rvw", s2); d.appendChild(sp); w.push(sp); }); return {d, w}; };
  const tekstVakken = [];
  segmenten.forEach((seg, k) => {
    const tA = tagT(k) + VLUCHT + 2.3, tB = (k < n - 1 ? tagT(k + 1) + .4 : T_EIND) - .2, duur = tB - tA; if(duur < 2.8) return;
    const items = [];
    if(seg.dagen > 0){
      const inh = el("div", "rvgetallen"), tellers = [];
      const rij = (getal, enk, mv) => { const r = el("div", "rvrij"), g = el("span", "rvgetal", "0"); r.appendChild(g); r.appendChild(el("span", "rveenheid", getal === 1 ? enk : mv)); inh.appendChild(r); tellers.push({g, tot: getal}); };
      rij(seg.dagen, vt("dagbeschouwing", "daily reflection"), vt("dagbeschouwingen", "daily reflections"));
      if(seg.meetings) rij(seg.meetings, "meeting", "meetings");
      items.push({n: blok("getal", seg.vanLabel + "  →  " + seg.totLabel, inh), tellers, w: []});
    }
    reisSegmentTeksten(seg, k).filter(tx => tx.soort !== "eigen").forEach(tx => {
      const m = /^(.*?):\s*‘(.*)’$/.exec(tx.t);
      if(m){ const wd = woorden("“" + m[2] + "”", "rvciteer"); items.push({n: blok("citaat", m[1], wd.d), w: wd.w}); }
      else { const wd = woorden(tx.t, "rvzin"); items.push({n: blok("zin", null, wd.d), w: wd.w}); }
    });
    // past er maar één: afwisselend het getal en je eigen woorden/een mooie zin
    const keuze = duur >= 8 ? items.slice(0, 2) : [items[k % items.length]], vak = duur / keuze.length;
    items.filter(it => !keuze.includes(it)).forEach(it => it.n.remove());
    keuze.forEach((it, j) => tekstVakken.push(Object.assign(it, {van: tA + j * vak, lang: Math.min(vak - .35, 5)})));
  });
  // slotzin: een compliment dat nog niet in het filmpje stond
  { const gebruikt = tekstVakken.map(v => v.n.textContent); for(let i = 0; i < REIS_TEKST.compliment.length && gebruikt.includes(titelSub.textContent); i++) titelSub.textContent = kies(REIS_TEKST.compliment, eigen.length + n + i + 1); }
  // de nieuwe keytag aan het eind
  if(eind){ const p = el("div", "rvtagbeeld"); try{ p.appendChild(keytagSvg(eind, true, 150)); }catch(e){} eindKaart.style.setProperty("--kl", eind.c || "#2f6f62"); eindKaart.appendChild(p); }

  let t0 = performance.now(), sprong = 0, stil = null, klaarGezet = false, muziekT = -1, muziekEind = false;
  const frame = nu => {
    if(gesloten) return;
    const t = stil != null ? stil : (nu - t0) / 1000 + sprong;
    const eindT = Math.max(0, t - T_EIND), reis = Math.max(0, Math.min(1, (t - T_INTRO) / T_REIS));
    if(muziek){ if(t - muziekT > .5){ muziekT = t; muziek.voortgang(reis); } if(eindT > 0 && !muziekEind){ muziekEind = true; muziek.finale(); } }
    // video gelijk houden met de klok
    const doel = filmOp(t), rate = t > T_INTRO && t < T_EIND ? snelheid : 1;
    if(stil != null){ if(!vid.paused) vid.pause(); if(Math.abs(vid.currentTime - doel) > .05) vid.currentTime = doel; }
    else {
      if(Math.abs(vid.playbackRate - rate) > .01) vid.playbackRate = rate;
      if(doel < REIS_FILM.lengte - .1 && Math.abs(vid.currentTime - doel) > .4) vid.currentTime = doel;
      if(vid.paused && doel < REIS_FILM.lengte - .1){ const pr = vid.play(); if(pr && pr.catch) pr.catch(() => {}); }
    }
    // vliegende keytags: z loopt gelijkmatig af, op het scherm geeft dat het versnellende "op je af komen"
    const F = Math.min(VW, VH * .75) * .5, hor = VH * .47;
    let flitsA = 0;
    vliegers.forEach(o => {
      const u = (t - o.van) / VLUCHT;
      if(u < 0 || u > 1){ if(o.v.style.opacity !== "0") o.v.style.opacity = "0"; }
      else {
        const z = Z_VER + (Z_DICHT - Z_VER) * u, sx = VW / 2 + o.kant * .62 * F / z, sy = hor + .1 * F / z, sc = 1.25 / z;
        const a = sm(0, .1, u) * (1 - sm(.93, 1, u));
        o.v.style.opacity = a.toFixed(3);
        // echte grootte (breedte) in plaats van een vergroot plaatje: zo blijft de keytag op elke afstand scherp
        if(o.svg) o.svg.style.width = (160 * sc).toFixed(1) + "px";
        o.v.style.transform = "translate(" + sx.toFixed(1) + "px," + sy.toFixed(1) + "px) translate(-50%,-50%) rotate(" + (o.kant * 18 * u * u + Math.sin(t * 2.4) * 3).toFixed(1) + "deg)";
        o.v.style.filter = sc > 1.9 ? "blur(" + ((sc - 1.9) * 2).toFixed(1) + "px)" : "none";   // alleen vlak langs je heen: bewegingsonscherpte
        if(!o.geknald && z < 1.6){ o.geknald = true; if(stil == null){ for(let k = 0; k < 90; k++){ const hk = Math.random() * 6.283, sn = 120 + Math.random() * 520;
          vonken.push({x: sx, y: sy, vx: Math.cos(hk) * sn + o.kant * 260, vy: Math.sin(hk) * sn - 80, l: 1, r: 1 + Math.random() * 2.6, kl: Math.random() < .5 ? o.kl : [255, 222, 160]}); } } }
      }
      flitsA = Math.max(flitsA, sm(-.35, 0, t - o.langs) * (1 - sm(0, .9, t - o.langs)) * .38);
      const un = t - o.langs - .15;
      if(un < 0 || un > o.naamLang){ if(o.naam.style.opacity !== "0") o.naam.style.opacity = "0"; }
      else { const inn = sm(0, .6, un), uit = sm(o.naamLang - .6, o.naamLang, un);
        o.naam.style.opacity = (inn * (1 - uit)).toFixed(3);
        o.naam.style.transform = "translate(-50%,-50%) scale(" + (1.25 - .25 * sm(0, .9, un) + .04 * un).toFixed(3) + ")";
        o.naam.style.letterSpacing = (.14 - .12 * sm(0, 1.4, un)).toFixed(3) + "em";
        o.naam.style.filter = "blur(" + ((1 - inn + uit) * 6).toFixed(1) + "px)"; }
    });
    flits.style.opacity = flitsA.toFixed(3);
    if(flitsA > .01){ const kl = (vliegers.find(o => Math.abs(t - o.langs) < 1) || {}).kl; if(kl) flits.style.setProperty("--kl", "rgb(" + kl.join(",") + ")"); }
    // vonken
    const dtv = Math.min(.05, (nu - (frame.vorige || nu)) / 1000) || .016; frame.vorige = nu;
    vctx.clearRect(0, 0, VW, VH);
    if(vonken.length){
      vctx.globalCompositeOperation = "lighter";
      for(let k = vonken.length - 1; k >= 0; k--){ const p = vonken[k]; p.vy += 260 * dtv; p.vx *= .985; p.x += p.vx * dtv; p.y += p.vy * dtv; p.l -= dtv * .7;
        if(p.l <= 0){ vonken.splice(k, 1); continue; }
        vctx.fillStyle = "rgba(" + p.kl[0] + "," + p.kl[1] + "," + p.kl[2] + "," + (p.l * .9).toFixed(3) + ")";
        vctx.beginPath(); vctx.arc(p.x, p.y, p.r * (.5 + p.l), 0, 6.283); vctx.fill(); }
      vctx.globalCompositeOperation = "source-over";
    }
    // teksten: het blok komt zacht in beeld, woorden één voor één (van vaag naar scherp), getallen tellen op
    tekstVakken.forEach(tx => {
      const u = t - tx.van;
      if(u < 0 || u > tx.lang){ if(tx.n.style.opacity !== "0") tx.n.style.opacity = "0"; return; }
      const inn = sm(0, .8, u), uit = sm(tx.lang - .8, tx.lang, u);
      tx.n.style.opacity = (inn * (1 - uit)).toFixed(3);
      tx.n.style.transform = "translate(-50%,-50%) translateY(" + Math.round((1 - inn) * 18 - uit * 18) + "px) scale(" + (1 + .025 * u / tx.lang).toFixed(4) + ")";
      tx.n.style.filter = uit > .01 ? "blur(" + (uit * 6).toFixed(1) + "px)" : "none";
      tx.w.forEach((w, j) => { const a = sm(.25 + j * .13, .85 + j * .13, u); w.style.opacity = a.toFixed(3); w.style.filter = a < .99 ? "blur(" + ((1 - a) * 8).toFixed(1) + "px)" : "none"; w.style.transform = "translateY(" + ((1 - a) * 10).toFixed(1) + "px)"; });
      if(tx.tellers) tx.tellers.forEach((c, j) => { const f = sm(.4 + j * .5, 2 + j * .5, u); c.g.textContent = String(Math.round(c.tot * (1 - Math.pow(1 - f, 3)))); });
    });
    const ia = sm(.3, 1.3, t) * (1 - sm(2.6, 3.8, t));
    intro.style.opacity = ia.toFixed(3); intro.style.transform = "translate(-50%,-50%) scale(" + (1 + t * .015).toFixed(3) + ")";
    const ea = sm(1.2, 3.2, eindT);
    eindKaart.style.opacity = ea.toFixed(3); eindKaart.style.transform = "translate(-50%,0) translateY(" + Math.round((1 - ea) * 24) + "px) scale(" + (.94 + .06 * ea).toFixed(3) + ")";
    const ta = sm(.6, 2.2, eindT);
    titel.style.opacity = ta.toFixed(3); titel.style.transform = "translateX(-50%) translateY(" + Math.round((1 - ta) * 18) + "px)";
    titelSub.style.opacity = sm(1.8, 3, eindT).toFixed(3); titelDatum.style.opacity = sm(2.3, 3.4, eindT).toFixed(3);
    sluier.style.opacity = (1 - .35 * sm(0, 3, eindT)).toFixed(3);
    if(!klaarGezet && eindT > 4){ klaarGezet = true; knoppen.classList.add("toon"); if(muziek && muziek.echt) bron.classList.add("toon"); hint.classList.add("weg"); dicht.focus({preventScroll: true}); }
    requestAnimationFrame(frame);
  };
  opnieuw.onclick = () => { t0 = performance.now(); sprong = 0; stil = null; muziekEind = false; klaarGezet = false; vid.currentTime = 0; vliegers.forEach(o => o.geknald = false); vonken.length = 0; if(muziek) muziek.start(); knoppen.classList.remove("toon"); bron.classList.remove("toon"); hint.classList.remove("weg"); };
  const naarEind = () => { const nuT = (performance.now() - t0) / 1000 + sprong; if(nuT < T_EIND) sprong += T_EIND - nuT; };
  vid.addEventListener("click", naarEind); sluier.addEventListener("click", naarEind);
  window.__reisFilm = {zetTijd: sec => { stil = sec; }, door: () => { stil = null; }, duur: () => T_EIND + 6, vakken: () => tekstVakken.map(v => [+v.van.toFixed(1), +v.lang.toFixed(1), v.n.textContent])};
  t0 = performance.now(); if(muziek) muziek.start();
  requestAnimationFrame(frame);
}
