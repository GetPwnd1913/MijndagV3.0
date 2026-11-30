// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- "Jouw reis" met echte filmbeelden (film/reis*.mp4) ----------
// Per seizoen een eigen film (gratis beelden van Pexels, zie film/BRONNEN.txt); het seizoen van de mijlpaaldatum kiest welke
// (december–februari winter, maart–mei lente, juni–augustus zomer, september–november herfst). Elke film begint met dezelfde
// nacht (melkweg tussen de bomen, sterren die overgaan in de ochtend), dan een tocht door het seizoen, en eindigt met een
// zonsopkomst. Het persoonlijke deel ligt er als HTML overheen: je keytags die op je af vliegen, teksten per stuk van de reis
// (reisSegmentTeksten) en aan het eind de nieuwe keytag met de titel. Muziek: reisMuziek (reis.js); de video heeft geen geluid.
// Het bestand wordt in zijn geheel opgehaald (blob), zodat spoelen ook op de iPhone en offline (cache van sw.js) werkt.
// Alleen de film van het seizoen dat je nodig hebt wordt gedownload.
// De speler zelf (filmSpelen) wordt ook gebruikt voor "Jouw jaar" (jaar-film.js).
// Lukt laden of afspelen niet, dan gooit filmSpelen een fout en neemt reisStart de 3D-versie (reis3d.js).
// Testhaakje: window.__reisFilm = {zetTijd(sec), door(), duur(), vakken(), seizoen}.
const REIS_FILM_MAP = "film/";   // bouw-artifact.py vervangt dit door het CDN
// introTot: einde van de intro; eindVan: begin van de zonsopkomst aan het eind; lengte: hele film (s)
const REIS_FILMS = {
  zomer:  {bestand: "reis.mp4",        introTot: 3.4, eindVan: 45.6, lengte: 55.6},   // mist, bosweg, velden, zon boven de bergen
  winter: {bestand: "reis-winter.mp4", introTot: 3.4, eindVan: 52.4, lengte: 62.4},   // besneeuwde boswegen, zonsopkomst boven sneeuw
  lente:  {bestand: "reis-lente.mp4",  introTot: 3.4, eindVan: 52.4, lengte: 62.4},   // jong groen, tulpen, koolzaad
  herfst: {bestand: "reis-herfst.mp4", introTot: 3.4, eindVan: 52.4, lengte: 62.4},   // gekleurde bossen, gouden licht
  // "Jouw jaar": nacht, dan per seizoen twee beelden (winter vanaf 11,6 s, lente 23,2, zomer 34,8, herfst 46,4), slot: vuurwerk
  jaar:   {bestand: "jaar.mp4",        introTot: 3.4, eindVan: 58.0, lengte: 70.0}
};
function reisFilmSeizoen(key){ const m = +String(key).slice(5, 7); return m === 12 || m <= 2 ? "winter" : m <= 5 ? "lente" : m <= 8 ? "zomer" : "herfst"; }
const reisFilmBlobs = {};   // eenmaal geladen blijft een film in het geheugen (opnieuw openen gaat meteen)
// in twee stappen: eerst of het bestand er is (snel, vóór er een scherm verschijnt), daarna de hele film
async function reisFilmOphalen(rf){
  if(reisFilmBlobs[rf.bestand]) return {klaar: () => Promise.resolve(reisFilmBlobs[rf.bestand])};
  const ctrl = window.AbortController ? new AbortController() : null;
  const tm = setTimeout(() => { if(ctrl) ctrl.abort(); }, 25000);
  let r;
  try{ r = await fetch(REIS_FILM_MAP + rf.bestand, ctrl ? {signal: ctrl.signal} : {}); }catch(e){ clearTimeout(tm); throw e; }
  if(!r.ok){ clearTimeout(tm); throw new Error("film " + r.status); }
  return {klaar: async () => {
    try{
      const b = await r.blob(); if(b.size < 100000) throw new Error("film te klein");
      return (reisFilmBlobs[rf.bestand] = URL.createObjectURL(b.type ? b : new Blob([b], {type: "video/mp4"})));
    }finally{ clearTimeout(tm); }
  }};
}

// ---- de mijlpaalfilm: van je begin tot deze mijlpaal ----
async function openReisFilm(key, muziek){
  const since = settings.since; if(!since || !key || reisOpen) return;
  const s = mpSoort(since, key); if(!s) return;
  const seizoen = reisFilmSeizoen(key);
  return filmSpelen({
    rf: REIS_FILMS[seizoen], haak: {seizoen},
    aria: vt("Jouw reis naar ", "Your journey to ") + mpTitel(s).replace(/!$/, ""),
    introT: vt("Jouw reis", "Your journey"), introD: shortDate(since) + "  →  " + shortDate(key),
    titelT: mpTitel(s), titelDatum: vt("Behaald op ", "Achieved on ") + shortDate(key) + vt(" · één dag tegelijk", " · one day at a time"),
    eindTag: mpKeytag(since, key, s),
    gegevens: () => reisGegevens(key),
    opbouw: (geg, T_INTRO, FILM_REIS) => {
      const {tags, eigen, segmenten} = geg, n = tags.length;
      const T_REIS = Math.max(FILM_REIS / 1.4, Math.min(FILM_REIS / .6, 4 + n * 10)), T_EIND = T_INTRO + T_REIS;
      const tagT = i => T_INTRO + .6 + (T_REIS - .6) * i / Math.max(1, n);
      const vliegers = tags.map((tg, i) => ({tg, naam: tg.key === since ? vt("Je begin", "Your start") : tg.label, datum: shortDate(tg.key), t: tagT(i)}));
      const blokken = [];
      segmenten.forEach((seg, k) => {
        const tA = tagT(k) + FILM_VLUCHT + 2.3, tB = (k < n - 1 ? tagT(k + 1) + .4 : T_EIND) - .2, duur = tB - tA; if(duur < 2.8) return;
        const items = [];
        if(seg.dagen > 0){
          const g = [[seg.dagen, vt("dagbeschouwing", "daily reflection"), vt("dagbeschouwingen", "daily reflections")]];
          if(seg.meetings) g.push([seg.meetings, "meeting", "meetings"]);
          items.push({soort: "getal", kop: seg.vanLabel + "  →  " + seg.totLabel, getallen: g});
        }
        reisSegmentTeksten(seg, k).filter(tx => tx.soort !== "eigen").forEach(tx => {
          const m = /^(.*?):\s*‘(.*)’$/.exec(tx.t);
          items.push(m ? {soort: "citaat", kop: m[1], tekst: m[2]} : {soort: "zin", tekst: tx.t});
        });
        // past er maar één: afwisselend het getal en je eigen woorden/een mooie zin
        const keuze = duur >= 8 ? items.slice(0, 2) : [items[k % items.length]], vak = duur / keuze.length;
        keuze.forEach((it, j) => blokken.push(Object.assign(it, {van: tA + j * vak, lang: Math.min(vak - .35, 5)})));
      });
      // slotzin: een compliment dat nog niet in het filmpje stond
      const gebruikt = blokken.map(b => b.tekst), kies = i => { const c = REIS_TEKST.compliment[i % REIS_TEKST.compliment.length]; return vt(c[0], c[1]); };
      let sub = kies(eigen.length + n); for(let i = 1; i <= REIS_TEKST.compliment.length && gebruikt.includes(sub); i++) sub = kies(eigen.length + n + i);
      return {T_REIS, vliegers, blokken, sub, sr: [mpTitel(s), vt("Van ", "From ") + shortDate(since) + vt(" tot ", " to ") + shortDate(key)].concat(eigen).join(". ")};
    }
  }, muziek);
}

// ---- de filmspeler (ook voor "Jouw jaar", jaar-film.js) ----
// o: {rf, aria, introT, introD, titelT, titelDatum, eindTag?, eindGetallen?: [[getal, enkelvoud, meervoud]], vuurwerk?: [[r,g,b], …], gegevens(), opbouw(geg, T_INTRO, FILM_REIS), haak}
// vuurwerk: pijlen die opstijgen en uiteenspatten in die kleuren (één bij de intro, een hele show bij het eindbeeld)
// opbouw geeft {T_REIS, vliegers: [{tg, naam, datum, t}], blokken: [{soort: "getal"|"citaat"|"zin", kop?, getallen?, tekst?, van, lang}], sub, sr}
// Lukt laden of afspelen niet, dan gooit hij een fout (de beller valt terug op iets anders), zonder dat er een scherm blijft staan.
const FILM_VLUCHT = 2.9;
async function filmSpelen(o, muziek){
  const RF = o.rf;
  const film = await reisFilmOphalen(RF);   // geen film (bijv. op claude.ai)? Dan meteen een fout, nog zonder scherm
  if(reisOpen) return;
  const back = el("div", "reisfilm reis3d reisvideo"); back.id = "reisFilm"; reisOpen = back;
  back.setAttribute("role", "dialog"); back.setAttribute("aria-modal", "true"); back.setAttribute("aria-label", o.aria);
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
  const intro = el("div", "r3intro"); intro.appendChild(el("div", "r3introt", o.introT)); intro.appendChild(el("div", "r3introd", o.introD));
  const laden = el("div", "rvladen", vt("Even laden…", "Loading…"));
  const titel = el("div", "r3titel"); titel.appendChild(el("div", "r3titelt", o.titelT));
  const titelSub = el("div", "r3titels"), titelDatum = el("div", "r3titeld", o.titelDatum);
  titel.appendChild(titelSub); titel.appendChild(titelDatum);
  const eindKaart = el("div", o.eindGetallen ? "rveind rveindgetal" : "rveind");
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
  const mislukt = err => { gesloten = true; if(reisOpen === back) reisOpen = null; document.removeEventListener("keydown", toets); back.remove(); document.body.classList.remove("reisopen"); throw err; };

  // ---- laden: film en gegevens ----
  let geg;
  try{
    const [url, g] = await Promise.all([film.klaar(), o.gegevens()]); geg = g;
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

  // ---- tijdlijn: intro, reis (film sneller of trager afgespeeld), eind (zonsopkomst) ----
  const T_INTRO = RF.introTot, FILM_REIS = RF.eindVan - RF.introTot;
  const ob = o.opbouw(geg, T_INTRO, FILM_REIS);
  const T_REIS = ob.T_REIS, T_EIND = T_INTRO + T_REIS, snelheid = FILM_REIS / T_REIS;
  sr.textContent = ob.sr || ""; titelSub.textContent = ob.sub || "";
  const filmOp = t => t <= T_INTRO ? t : t < T_EIND ? T_INTRO + (t - T_INTRO) * snelheid : Math.min(RF.lengte - .05, RF.eindVan + (t - T_EIND));
  const sm = (a, b, v) => { const q = Math.max(0, Math.min(1, (a === b ? 1 : (v - a) / (b - a)))); return q * q * (3 - 2 * q); };

  // keytags vliegen op je af: eerst klein in de verte, dan steeds groter en langs je heen (afstand z: 16 → 0,45),
  // met een lichtflits en vonken als hij langskomt; daarna staat de naam groot in beeld
  const VLUCHT = FILM_VLUCHT, Z_VER = 16, Z_DICHT = .45;
  const vonkCv = document.createElement("canvas"); vonkCv.className = "rvvonken"; vonkCv.setAttribute("aria-hidden", "true"); laag.appendChild(vonkCv);
  const vctx = vonkCv.getContext("2d"); let VW = 0, VH = 0;
  const vmaat = () => { const d = Math.min(2, window.devicePixelRatio || 1); VW = innerWidth; VH = innerHeight; vonkCv.width = VW * d; vonkCv.height = VH * d; vctx.setTransform(d, 0, 0, d, 0, 0); };
  vmaat(); window.addEventListener("resize", vmaat); opruim = () => window.removeEventListener("resize", vmaat);
  const flits = el("div", "rvflits"); laag.appendChild(flits);
  const vonken = [], raketten = [];
  let volgendeRaket = o.vuurwerk ? .5 : Infinity;
  const lanceer = (x, hoog) => { const kl = o.vuurwerk[Math.floor(Math.random() * o.vuurwerk.length)];
    raketten.push({x, y: VH + 10, vx: (Math.random() - .5) * 40, vy: -Math.sqrt(2 * 260 * (VH + 10 - hoog)), hoog, kl}); };
  const spat = (r) => { const n = 150 + Math.floor(Math.random() * 70), kl2 = Math.random() < .5 ? r.kl : [255, 222, 160], kracht = 220 + Math.random() * 160;
    for(let k = 0; k < n; k++){ const hk = Math.random() * 6.283, sn = kracht * Math.sqrt(Math.random()) * (.6 + Math.random() * .4);   // vol, niet alleen een ring
      vonken.push({x: r.x, y: r.y, vx: Math.cos(hk) * sn, vy: Math.sin(hk) * sn, l: 1, r: 1.1 + Math.random() * 1.8, kl: k % 3 ? r.kl : kl2, g: 90, d: .45 + Math.random() * .25, rem: .985}); } };
  const vliegers = ob.vliegers.map((vl, i, alle) => {
    const tg = vl.tg, kant = i % 2 ? 1 : -1, kl = ktFeestKleuren(tg.c || "#2f6f62")[0];
    const v = el("div", "rvvlieg"); v.style.setProperty("--kl", "rgb(" + kl.join(",") + ")");
    const plaat = el("div", "rvtagbeeld"); let svg = null; try{ svg = keytagSvg(tg, true, 160); plaat.appendChild(svg); }catch(e){} v.appendChild(plaat); laag.appendChild(v);
    const naam = el("div", "rvnaam"); naam.style.setProperty("--kl", "rgb(" + kl.join(",") + ")");
    naam.appendChild(el("div", "rvnaamt", vl.naam)); naam.appendChild(el("div", "rvnaamd", vl.datum));
    laag.appendChild(naam);
    const langs = vl.t + VLUCHT;   // moment dat hij langs je heen schiet
    return {v, svg, naam, kant, kl, van: vl.t, langs, naamLang: Math.min(2.3, (i < alle.length - 1 ? alle[i + 1].t + VLUCHT : T_EIND + .4) - langs - .3), geknald: false};
  });
  // teksten: "getal" (kopje en oplopende getallen), "citaat" (je eigen woorden), "zin" (motivatie/compliment)
  const woorden = (tekst, cls) => { const d = el("div", cls); const w = []; tekst.split(/\s+/).forEach((s2, j) => { if(j) d.appendChild(document.createTextNode(" ")); const sp = el("span", "rvw", s2); d.appendChild(sp); w.push(sp); }); return {d, w}; };
  const getallen = lijst => { const inh = el("div", "rvgetallen"), tellers = [];
    lijst.forEach(([getal, enk, mv]) => { const r = el("div", "rvrij"), g = el("span", "rvgetal", "0"); r.appendChild(g); r.appendChild(el("span", "rveenheid", getal === 1 ? enk : mv)); inh.appendChild(r); tellers.push({g, tot: getal}); });
    return {inh, tellers}; };
  const tekstVakken = ob.blokken.map(b => {
    const n2 = el("div", "rvtekst rv" + b.soort); if(b.kop) n2.appendChild(el("div", "rvkop", b.kop));
    let w = [], tellers = null;
    if(b.soort === "getal"){ const g = getallen(b.getallen); n2.appendChild(g.inh); tellers = g.tellers; }
    else { const wd = woorden(b.soort === "citaat" ? "“" + b.tekst + "”" : b.tekst, b.soort === "citaat" ? "rvciteer" : "rvzin"); n2.appendChild(wd.d); w = wd.w; }
    laag.appendChild(n2); return {n: n2, w, tellers, van: b.van, lang: b.lang};
  });
  // eindbeeld: de nieuwe keytag, of grote getallen (jaaroverzicht)
  let eindTellers = null;
  if(o.eindGetallen){ const g = getallen(o.eindGetallen); eindKaart.appendChild(g.inh); eindTellers = g.tellers; }
  else if(o.eindTag){ const p = el("div", "rvtagbeeld"); try{ p.appendChild(keytagSvg(o.eindTag, true, 150)); }catch(e){} eindKaart.style.setProperty("--kl", o.eindTag.c || "#2f6f62"); eindKaart.appendChild(p); }

  let t0 = performance.now(), sprong = 0, stil = null, klaarGezet = false, muziekT = -1, muziekEind = false;
  const tel = (lijst, t, u0) => lijst.forEach((c, j) => { const f = sm(u0 + j * .5, u0 + 1.6 + j * .5, t); c.g.textContent = String(Math.round(c.tot * (1 - Math.pow(1 - f, 3)))); });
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
      if(doel < RF.lengte - .1 && Math.abs(vid.currentTime - doel) > .4) vid.currentTime = doel;
      if(vid.paused && doel < RF.lengte - .1){ const pr = vid.play(); if(pr && pr.catch) pr.catch(() => {}); }
    }
    // vliegende keytags: z loopt gelijkmatig af, op het scherm geeft dat het versnellende "op je af komen"
    const F = Math.min(VW, VH * .75) * .5, hor = VH * .47;
    let flitsA = 0;
    vliegers.forEach(v => {
      const u = (t - v.van) / VLUCHT;
      if(u < 0 || u > 1){ if(v.v.style.opacity !== "0") v.v.style.opacity = "0"; }
      else {
        const z = Z_VER + (Z_DICHT - Z_VER) * u, sx = VW / 2 + v.kant * .62 * F / z, sy = hor + .1 * F / z, sc = 1.25 / z;
        v.v.style.opacity = (sm(0, .1, u) * (1 - sm(.93, 1, u))).toFixed(3);
        // echte grootte (breedte) in plaats van een vergroot plaatje: zo blijft de keytag op elke afstand scherp
        if(v.svg) v.svg.style.width = (160 * sc).toFixed(1) + "px";
        v.v.style.transform = "translate(" + sx.toFixed(1) + "px," + sy.toFixed(1) + "px) translate(-50%,-50%) rotate(" + (v.kant * 18 * u * u + Math.sin(t * 2.4) * 3).toFixed(1) + "deg)";
        v.v.style.filter = sc > 1.9 ? "blur(" + ((sc - 1.9) * 2).toFixed(1) + "px)" : "none";   // alleen vlak langs je heen: bewegingsonscherpte
        if(!v.geknald && z < 1.6){ v.geknald = true; if(stil == null){ for(let k = 0; k < 90; k++){ const hk = Math.random() * 6.283, sn = 120 + Math.random() * 520;
          vonken.push({x: sx, y: sy, vx: Math.cos(hk) * sn + v.kant * 260, vy: Math.sin(hk) * sn - 80, l: 1, r: 1 + Math.random() * 2.6, kl: Math.random() < .5 ? v.kl : [255, 222, 160]}); } } }
      }
      flitsA = Math.max(flitsA, sm(-.35, 0, t - v.langs) * (1 - sm(0, .9, t - v.langs)) * .38);
      const un = t - v.langs - .15;
      if(un < 0 || un > v.naamLang){ if(v.naam.style.opacity !== "0") v.naam.style.opacity = "0"; }
      else { const inn = sm(0, .6, un), uit = sm(v.naamLang - .6, v.naamLang, un);
        v.naam.style.opacity = (inn * (1 - uit)).toFixed(3);
        v.naam.style.transform = "translate(-50%,-50%) scale(" + (1.25 - .25 * sm(0, .9, un) + .04 * un).toFixed(3) + ")";
        v.naam.style.letterSpacing = (.14 - .12 * sm(0, 1.4, un)).toFixed(3) + "em";
        v.naam.style.filter = "blur(" + ((1 - inn + uit) * 6).toFixed(1) + "px)"; }
    });
    flits.style.opacity = flitsA.toFixed(3);
    if(flitsA > .01){ const kl = (vliegers.find(v => Math.abs(t - v.langs) < 1) || {}).kl; if(kl) flits.style.setProperty("--kl", "rgb(" + kl.join(",") + ")"); }
    // vonken
    const dtv = Math.min(.05, (nu - (frame.vorige || nu)) / 1000) || .016; frame.vorige = nu;
    vctx.clearRect(0, 0, VW, VH);
    // vuurwerk: één pijl bij de intro, een show bij het eindbeeld (eerst snel achter elkaar, daarna af en toe)
    if(t >= volgendeRaket){
      if(t < T_EIND){ lanceer(VW * (.35 + Math.random() * .3), VH * (.2 + Math.random() * .08)); volgendeRaket = T_EIND + .6; }
      else { lanceer(VW * (.12 + Math.random() * .76), VH * (.1 + Math.random() * .3)); volgendeRaket = t + (eindT < 9 ? .35 + Math.random() * .45 : 1.2 + Math.random() * 1.4); }
    }
    vctx.globalCompositeOperation = "lighter";
    for(let k = raketten.length - 1; k >= 0; k--){ const r = raketten[k]; r.vy += 260 * dtv; r.x += r.vx * dtv; r.y += r.vy * dtv;
      if(r.vy >= -30 || r.y <= r.hoog){ raketten.splice(k, 1); spat(r); continue; }
      const sp = vctx.createLinearGradient(r.x, r.y, r.x - r.vx * .06, r.y - r.vy * .06); sp.addColorStop(0, "rgba(255,240,210,.95)"); sp.addColorStop(1, "rgba(255,200,120,0)");
      vctx.strokeStyle = sp; vctx.lineWidth = 2.2; vctx.beginPath(); vctx.moveTo(r.x, r.y); vctx.lineTo(r.x - r.vx * .06, r.y - r.vy * .06); vctx.stroke(); }
    vctx.globalCompositeOperation = "source-over";
    if(vonken.length){
      vctx.globalCompositeOperation = "lighter";
      for(let k = vonken.length - 1; k >= 0; k--){ const p = vonken[k]; p.vy += (p.g || 260) * dtv; const rem = Math.pow(p.rem || .985, dtv * 60); p.vx *= rem; p.vy *= p.rem ? rem : 1; p.x += p.vx * dtv; p.y += p.vy * dtv; p.l -= dtv * (p.d || .7);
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
      if(tx.tellers) tel(tx.tellers, t, tx.van + .4);
    });
    const ia = sm(.3, 1.3, t) * (1 - sm(2.6, 3.8, t));
    intro.style.opacity = ia.toFixed(3); intro.style.transform = "translate(-50%,-50%) scale(" + (1 + t * .015).toFixed(3) + ")";
    const ea = sm(1.2, 3.2, eindT);
    eindKaart.style.opacity = ea.toFixed(3); eindKaart.style.transform = "translate(-50%,0) translateY(" + Math.round((1 - ea) * 24) + "px) scale(" + (.94 + .06 * ea).toFixed(3) + ")";
    if(eindTellers) tel(eindTellers, t, T_EIND + 1.4);
    const ta = sm(.6, 2.2, eindT);
    titel.style.opacity = ta.toFixed(3); titel.style.transform = "translateX(-50%) translateY(" + Math.round((1 - ta) * 18) + "px)";
    titelSub.style.opacity = sm(1.8, 3, eindT).toFixed(3); titelDatum.style.opacity = sm(2.3, 3.4, eindT).toFixed(3);
    sluier.style.opacity = (o.eindGetallen ? 1 : 1 - .35 * sm(0, 3, eindT)).toFixed(3);
    if(!klaarGezet && eindT > 4){ klaarGezet = true; knoppen.classList.add("toon"); if(muziek && muziek.echt) bron.classList.add("toon"); hint.classList.add("weg"); dicht.focus({preventScroll: true}); }
    requestAnimationFrame(frame);
  };
  opnieuw.onclick = () => { t0 = performance.now(); sprong = 0; stil = null; muziekEind = false; klaarGezet = false; vid.currentTime = 0; vliegers.forEach(v => v.geknald = false); vonken.length = 0; raketten.length = 0; volgendeRaket = o.vuurwerk ? .5 : Infinity; if(muziek) muziek.start(); knoppen.classList.remove("toon"); bron.classList.remove("toon"); hint.classList.remove("weg"); };
  const naarEind = () => { const nuT = (performance.now() - t0) / 1000 + sprong; if(nuT < T_EIND){ sprong += T_EIND - nuT; if(o.vuurwerk) volgendeRaket = T_EIND + .6; } };
  vid.addEventListener("click", naarEind); sluier.addEventListener("click", naarEind);
  window.__reisFilm = Object.assign({zetTijd: sec => { stil = sec; }, door: () => { stil = null; }, duur: () => T_EIND + 6, vakken: () => tekstVakken.map(v => [+v.van.toFixed(1), +v.lang.toFixed(1), v.n.textContent])}, o.haak || {});
  t0 = performance.now(); if(muziek) muziek.start();
  requestAnimationFrame(frame);
}
