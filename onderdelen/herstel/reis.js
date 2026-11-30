// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- "Jouw reis": filmpje bij een mijlpaal (knop "Bekijk je reis" op de mijlpaalpagina, mijlpaal.js) ----------
// Alles getekend op één canvas (geen videobestand, werkt offline). De camera vliegt over een kronkelende weg (pseudo-3D,
// zoals een oude racegame: elke strook wordt met 1/afstand op het scherm gezet) van je welkomstag naar deze mijlpaal.
// - Lucht van nacht (sterren, maansikkel) naar zonsopkomst; noorderlicht in de kleur van de keytag tegen het eind.
// - Landschap en dwarrelende deeltjes volgen de echte seizoenen van je reis (sneeuw, bloesem, zomerpluis, herfstbladeren).
// - Je keytags staan langs de weg; bij het passeren lichten ze op met vonken, naam en datum.
// - Teksten zweven uit de verte op je af: motivatie, complimenten en je eigen cijfers/woorden (allDays, mpTelling).
// - Je nieuwe keytag is de hele reis het lichtpunt aan de horizon; aan het eind staat hij groot in beeld met stralen,
//   zonsopkomst, vonkenregen en de titel. Daarna "Opnieuw" / "Sluiten".
// Tik = door naar het eind. Bij "minder beweging" (KT_RUSTIG) meteen het rustige eindbeeld zonder vliegende camera.
// Testhaakje: window.__reis = {open(key), zetTijd(sec), stil()}.
let reisOpen = null;
const REIS_SEIZOEN = {   // grond dichtbij, grond ver, drie heuvelruggen (ver → dichtbij), deeltjes
  winter: {g: [[226, 236, 246], [168, 186, 212]], h: [[150, 166, 196], [182, 198, 222], [214, 226, 240]], p: "sneeuw"},
  lente:  {g: [[112, 176, 98], [84, 136, 100]], h: [[92, 136, 120], [110, 160, 112], [140, 192, 118]], p: "bloesem"},
  zomer:  {g: [[150, 186, 84], [104, 146, 78]], h: [[96, 138, 102], [126, 170, 90], [170, 200, 98]], p: "pluis"},
  herfst: {g: [[198, 128, 62], [150, 96, 64]], h: [[132, 92, 84], [170, 112, 70], [206, 146, 78]], p: "blad"}
};
const REIS_TEKST = {
  motivatie: [["Eén dag tegelijk", "One day at a time"], ["Alleen voor vandaag", "Just for today"], ["Het werkt als je eraan werkt", "It works if you work it"],
              ["Blijf terugkomen", "Keep coming back"], ["Je hoeft het niet alleen te doen", "You don't have to do it alone"], ["Stap voor stap", "Step by step"]],
  compliment: [["Je bent er elke dag weer voor gegaan", "You showed up, every single day"], ["Kijk eens hoe ver je bent gekomen", "Look how far you've come"],
               ["Dit heb jij gedaan", "You did this"], ["Je mag trots zijn op jezelf", "You can be proud of yourself"], ["Wat ben je sterk", "You are so strong"],
               ["Elke dag een goede keuze", "A good choice, every day"]]
};
const reisMix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const reisRgb = (c, a) => "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + (a == null ? 1 : Math.max(0, Math.min(1, a))).toFixed(3) + ")";
const reisSmooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// seizoenskleuren voor een datum, vloeiend van het ene seizoen naar het volgende (midden van elk seizoen = puur)
function reisSeizoenOp(ms){
  const d = new Date(ms), m = d.getMonth() + d.getDate() / 31;
  const mid = [["winter", .5], ["lente", 3.5], ["zomer", 6.5], ["herfst", 9.5], ["winter", 12.5]];
  let i = 0; while(i < mid.length - 1 && m > mid[i + 1][1]) i++;
  const a = REIS_SEIZOEN[mid[i][0]], b = REIS_SEIZOEN[mid[Math.min(i + 1, mid.length - 1)][0]];
  const t = mid[i + 1] ? reisSmooth(0, 1, (m - mid[i][1]) / 3) : 0;
  return {g: [reisMix(a.g[0], b.g[0], t), reisMix(a.g[1], b.g[1], t)], h: a.h.map((c, k) => reisMix(c, b.h[k], t)), p: t < .5 ? a.p : b.p, naam: t < .5 ? mid[i][0] : mid[i + 1][0]};
}
// keytag als plaatje (eenmalig), zodat hij snel op het canvas kan
function reisTagBeeld(tag){
  return new Promise(res => {
    try{
      const s = keytagSvg(tag, true, 240);
      s.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      s.querySelectorAll("text").forEach(t => t.setAttribute("font-family", "Figtree, Helvetica, Arial, sans-serif"));
      const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(s));
      const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null); img.src = url;
      setTimeout(() => res(img.complete ? img : null), 2500);
    }catch(e){ res(null); }
  });
}
// gloeiend stipje / sterretje / blaadje één keer als plaatje
function reisSprite(vorm, rgb){
  const z = 64, o = document.createElement("canvas"); o.width = o.height = z; const g = o.getContext("2d"), m = z / 2;
  if(vorm === "gloed"){ const gl = g.createRadialGradient(m, m, 0, m, m, m); gl.addColorStop(0, reisRgb(rgb, .95)); gl.addColorStop(.2, reisRgb(rgb, .5)); gl.addColorStop(1, reisRgb(rgb, 0)); g.fillStyle = gl; g.fillRect(0, 0, z, z); return o; }
  const gl = g.createRadialGradient(m, m, 0, m, m, m); gl.addColorStop(0, reisRgb(rgb, .8)); gl.addColorStop(.3, reisRgb(rgb, .3)); gl.addColorStop(1, reisRgb(rgb, 0));
  g.fillStyle = gl; g.fillRect(0, 0, z, z);
  g.fillStyle = reisRgb(rgb.map(v => Math.min(255, v + 80)), 1);
  if(vorm === "ster"){ g.beginPath(); for(let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5 : 14; g.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r); } g.closePath(); g.fill(); }
  else { g.beginPath(); g.arc(m, m, 4.5, 0, Math.PI * 2); g.fill(); }
  return o;
}

// gegevens voor het filmpje (ook gebruikt door de 3D-versie, reis3d.js): keytags onderweg en eigen cijfers/woorden
async function reisGegevens(key){
  const since = settings.since;
  const tags = keytagList(since).filter(t => t.key < key && t.years === undefined);
  const map = await allDays();
  const telling = mpTelling(map, key);
  const dagen = Object.values(map).filter(e => e && e.date && e.date <= key && hasContent(e));
  const eerste = (lijst) => { const t = tally(lijst); return t.length ? vItem(t[0][0]) : ""; };
  const dankbaar = eerste(dagen.map(e => picked(e, "q10", 0))), goed = eerste(dagen.map(e => picked(e, "q7", 0)));
  const trots = eerste(dagen.map(e => picked(e, "trots", 0).filter(x => !/clean$/.test(x))));
  const eigen = [];
  if(telling.dagen > 1) eigen.push(vt(telling.dagen + " dagbeschouwingen geschreven", telling.dagen + " daily reflections written"));
  if(telling.meetings > 0) eigen.push(vt(telling.meetings + (telling.meetings === 1 ? " keer" : " keer") + " naar een meeting", telling.meetings + (telling.meetings === 1 ? " meeting" : " meetings") + " attended"));
  if(telling.sponsor > 0) eigen.push(vt(telling.sponsor + " keer je sponsor gebeld", "Called your sponsor " + telling.sponsor + (telling.sponsor === 1 ? " time" : " times")));
  if(dankbaar) eigen.push(vt("Dankbaar voor: ", "Grateful for: ") + dankbaar.toLowerCase());
  if(trots) eigen.push(vt("Trots op: ", "Proud of: ") + trots.toLowerCase());
  if(goed) eigen.push(vt("Wat goed ging: ", "What went well: ") + goed.toLowerCase());
  if(telling.service > 0) eigen.push(vt(telling.service + " keer service gedaan", "Did service " + telling.service + (telling.service === 1 ? " time" : " times")));
  // per stuk van de reis (van de ene keytag naar de volgende): wat je in díe periode deed
  const s2 = mpSoort(since, key), eindTag = s2 ? mpKeytag(since, key, s2) : null;
  const punten = tags.map(t => t.key).concat([key]), segmenten = [];
  for(let k = 0; k < tags.length; k++){
    const van = punten[k], tot = punten[k + 1], laatste = k === tags.length - 1;
    const ds = dagen.filter(e => e.date >= van && (laatste ? e.date <= tot : e.date < tot));
    const meet = ds.reduce((n, e) => { const pl = meetingPlacesOf(e); return n + (pl === null ? 0 : pl.length || 1); }, 0);
    segmenten.push({vanLabel: k === 0 ? vt("je begin", "your start") : tags[k].label, totLabel: laatste ? (eindTag ? eindTag.label : mpTitel(s2).replace(/ clean!$|!$/, "")) : tags[k + 1].label,
      dagen: ds.length, meetings: meet, dankbaar: eerste(ds.map(e => picked(e, "q10", 0))), goed: eerste(ds.map(e => picked(e, "q7", 0)))});
  }
  return {tags, eigen, segmenten};
}
// de teksten voor één stuk van de reis: eerst wat je toen deed, dan iets uit je eigen woorden van toen;
// geen gegevens in die periode: een motiverende zin of een compliment (afwisselend)
function reisSegmentTeksten(seg, k){
  const uit = [], kl = s => s.charAt(0).toLowerCase() + s.slice(1);
  if(seg.dagen > 0){
    const m = seg.meetings;
    uit.push({soort: "eigen", t: vt("Van " + seg.vanLabel + " tot " + seg.totLabel + ": " + seg.dagen + (seg.dagen === 1 ? " dagbeschouwing" : " dagbeschouwingen") + (m ? " en " + m + (m === 1 ? " meeting" : " meetings") : ""),
      "From " + seg.vanLabel + " to " + seg.totLabel + ": " + seg.dagen + (seg.dagen === 1 ? " daily reflection" : " daily reflections") + (m ? " and " + m + (m === 1 ? " meeting" : " meetings") : ""))});
  }
  // je eigen woorden van toen, als citaat (de knopjes zijn in de ik-vorm: "mijn sponsor", "Ik ben naar buiten geweest")
  if(seg.dankbaar) uit.push({soort: "compliment", t: vt("Toen schreef je: ‘Ik ben dankbaar voor ", "Back then you wrote: ‘I am grateful for ") + kl(seg.dankbaar) + "’"});
  else if(seg.goed) uit.push({soort: "compliment", t: vt("Toen schreef je: ‘", "Back then you wrote: ‘") + seg.goed.charAt(0).toUpperCase() + seg.goed.slice(1) + "’"});
  const reserve = [REIS_TEKST.motivatie, REIS_TEKST.compliment];
  while(uit.length < 2){ const l = reserve[(k + uit.length) % 2], x = l[(k * 2 + uit.length) % l.length]; uit.push({soort: l === REIS_TEKST.motivatie ? "motivatie" : "compliment", t: vt(x[0], x[1])}); }
  return uit;
}
async function openReis(key, muziek){
  const since = settings.since; if(!since || !key || reisOpen) return;
  const s = mpSoort(since, key); if(!s) return;
  const eind = mpKeytag(since, key, s);
  try{ localStorage.setItem("dagbeschouwing:reis:" + key, "1"); }catch(e){}
  // ---- gegevens: keytags onderweg, cijfers en eigen woorden tot deze mijlpaal ----
  const {tags, eigen, segmenten} = await reisGegevens(key);
  const kies = (l, i) => vt(l[i % l.length][0], l[i % l.length][1]);
  const rust = KT_RUSTIG();

  // ---- scherm ----
  const back = el("div", "reisfilm"); back.id = "reisFilm"; reisOpen = back;
  back.setAttribute("role", "dialog"); back.setAttribute("aria-modal", "true"); back.setAttribute("aria-label", vt("Jouw reis naar ", "Your journey to ") + mpTitel(s).replace(/!$/, ""));
  const cv = document.createElement("canvas"); cv.setAttribute("aria-hidden", "true"); back.appendChild(cv);
  const x = el("button", "reisx"); x.type = "button"; x.appendChild(icon("x", 22)); x.setAttribute("aria-label", vt("Sluiten", "Close")); back.appendChild(x);
  const knoppen = el("div", "reisknoppen");
  const opnieuw = el("button", "ghost", "↻ " + vt("Opnieuw", "Replay")); opnieuw.type = "button";
  const dicht = el("button", "primary", vt("Sluiten", "Close")); dicht.type = "button";
  knoppen.appendChild(opnieuw); knoppen.appendChild(dicht); back.appendChild(knoppen);
  const hint = el("div", "reishint", vt("Tik om door te gaan naar het eind", "Tap to skip to the end")); back.appendChild(hint);
  const gk = typeof reisGeluidKnop === "function" ? reisGeluidKnop(muziek) : null; if(gk) back.appendChild(gk);
  // schermlezer: de hele reis als tekst
  const sr = el("div", "sr-only"); sr.textContent = [mpTitel(s), vt("Van ", "From ") + shortDate(since) + vt(" tot ", " to ") + shortDate(key)].concat(eigen).join(". "); back.appendChild(sr);
  document.body.appendChild(back); document.body.classList.add("reisopen");
  const ctx = cv.getContext("2d");
  let W = 0, H = 0, dpr = 1;
  const maat = () => { dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + "px"; cv.style.height = H + "px"; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  maat(); window.addEventListener("resize", maat);

  // plaatjes en lettertypes laden (kort; zonder plaatje tekenen we een gloeiend bolletje)
  const beelden = await Promise.all(tags.concat(eind ? [eind] : []).map(reisTagBeeld));
  try{ await Promise.race([Promise.all([document.fonts.load("600 40px Fraunces"), document.fonts.load("700 20px Figtree")]), new Promise(r => setTimeout(r, 1200))]); }catch(e){}
  if(reisOpen !== back) return;
  const kleur = ktFeestKleuren(eind ? eind.c : "#2f6f62"), tagRgb = kleur[0], goud = [255, 214, 140], wit = [255, 255, 255];
  const spr = {gloed: reisSprite("gloed", wit), goudgloed: reisSprite("gloed", goud), taggloed: reisSprite("gloed", tagRgb), ster: reisSprite("ster", goud), sterTag: reisSprite("ster", tagRgb), stip: reisSprite("stip", wit)};
  // maansikkel: schijf met een uitgesneden schijf (doorzichtig, geen zwart rondje)
  spr.maan = (() => { const o = document.createElement("canvas"); o.width = o.height = 80; const g = o.getContext("2d");
    g.fillStyle = "#f8f1da"; g.beginPath(); g.arc(40, 40, 30, 0, 6.29); g.fill();
    g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(54, 32, 27, 0, 6.29); g.fill(); return o; })();

  // ---- de wereld: weg, keytags en teksten op een afstand d langs de weg ----
  const SEG = 22, n = tags.length;
  const D_END = Math.max(3, n) * SEG + SEG * .4;
  const wx = d => 2.6 * Math.sin(d * .045) + 1.3 * Math.sin(d * .11 + 1.3);   // bochten
  const we = d => .55 * Math.sin(d * .06 + .4) + .25 * Math.sin(d * .17);    // heuveltjes
  const tagD = i => n <= 1 ? SEG * .7 : SEG * .7 + (D_END - SEG * 1.6) * i / (n - 1);
  const C0 = -6, C_END = D_END - 6.2;
  const ms0 = parseKey(since).getTime(), msEnd = parseKey(key).getTime();
  const msOp = d => { // datum bij afstand d: tussen de keytags in de echte tijd
    const pts = tags.map((t, i) => [tagD(i), parseKey(t.key).getTime()]).concat([[D_END, msEnd]]);
    if(d <= pts[0][0]) return ms0 + (pts[0][1] - ms0) * Math.max(0, d - C0) / (pts[0][0] - C0);
    for(let i = 0; i < pts.length - 1; i++) if(d <= pts[i + 1][0]) return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (d - pts[i][0]) / (pts[i + 1][0] - pts[i][0]);
    return msEnd;
  };
  // teksten: tussen de keytags, afwisselend eigen woorden, motivatie en complimenten
  // teksten per stuk van de reis (van keytag naar keytag): wat je in díe periode deed
  const teksten = [];
  segmenten.forEach((seg, k) => {
    const a = tagD(k), b = k < n - 1 ? tagD(k + 1) : D_END - 9, lijst = reisSegmentTeksten(seg, k);
    lijst.forEach((tx, j) => teksten.push({d: a + (b - a) * (lijst.length === 1 ? .5 : .3 + j * .42), t: tx.t, soort: tx.soort, kant: (teksten.length % 2) ? 1 : -1}));
  });
  // tijd: intro, reis, eindbeeld
  const T_INTRO = rust ? 0 : 3.2, T_REIS = rust ? 0 : Math.max(14, Math.min(26, 5 + n * 2.4)), T_EIND = T_INTRO + T_REIS;
  const camOp = t => {
    if(t <= T_INTRO) return C0;
    if(t >= T_EIND) return C_END;
    const u = (t - T_INTRO) / T_REIS;
    // zacht optrekken, gelijkmatig rijden, rustig uitrollen
    const a = .14, b = .26, v = 1 / (1 - a / 2 - b / 2);
    const s2 = u < a ? v * u * u / (2 * a) : u < 1 - b ? v * (u - a / 2) : 1 - v * (1 - u) * (1 - u) / (2 * b);
    return C0 + (C_END - C0) * s2;
  };

  // vaste dingen in de lucht
  let zaad = 7; const rnd = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647;
  const sterren = Array.from({length: 220}, () => ({x: rnd(), y: rnd() * .62, r: .4 + rnd() * 1.3, f: rnd() * 6.28, v: .6 + rnd() * 1.8}));
  const deeltjes = [];   // seizoen (scherm)
  const vonken = [];     // knallen bij keytags en het eind
  const knal = (x0, y0, aantal, kracht, soorten) => { for(let i = 0; i < aantal; i++){ const a = rnd() * 6.28, sn = (.3 + rnd()) * kracht; vonken.push({x: x0, y: y0, vx: Math.cos(a) * sn, vy: Math.sin(a) * sn - kracht * .3, l: 1, lv: .008 + rnd() * .012, s: 6 + rnd() * 12, b: soorten[Math.floor(rnd() * soorten.length)]}); } };
  const gepasseerd = new Set();
  let eindKnal = false, t0 = performance.now(), sprong = 0, stil = null, klaarGezet = false, vorige = 0, muziekT = -1, muziekEind = false;

  // ---- tekenen ----
  const lucht = p => {   // p = 0 (nacht) … 1 (zonsopkomst)
    const st = [[0, [5, 8, 24], [24, 30, 70]], [.45, [16, 20, 56], [86, 62, 116]], [.8, [38, 56, 120], [232, 146, 108]], [1, [46, 78, 150], [246, 178, 128]]];
    let i = 0; while(i < st.length - 2 && p > st[i + 1][0]) i++;
    const t = reisSmooth(st[i][0], st[i + 1][0], p);
    return {top: reisMix(st[i][1], st[i + 1][1], t), hor: reisMix(st[i][2], st[i + 1][2], t)};
  };
  const frame = nu => {
    if(reisOpen !== back) return;
    const dt = Math.min(.05, (nu - (vorige || nu)) / 1000) || .016; vorige = nu;
    const t = stil != null ? stil : (nu - t0) / 1000 + sprong;
    const cam = camOp(t), reis = Math.max(0, Math.min(1, (cam - C0) / (C_END - C0)));
    const eindT = Math.max(0, t - T_EIND);
    const p = Math.min(1, reis * .86 + reisSmooth(0, 3.5, eindT) * .14);
    if(muziek){ if(t - muziekT > .5){ muziekT = t; muziek.voortgang(reis); } if(eindT > 0 && !muziekEind){ muziekEind = true; muziek.finale(); } }
    const L = lucht(p), seiz = reisSeizoenOp(msOp(cam + 6));
    const licht = .32 + .68 * reisSmooth(.15, 1, p);
    const HOR = H * .42, F = Math.min(W * 1.05, H * .8), CH = 1.55;
    const kijk = reisSmooth(.82, 1, reis), camX = wx(cam + 2.5) + (wx(D_END) - wx(cam + 2.5)) * kijk, camE = we(cam);
    const proj = (d, off, hoog) => { const z = d - cam; return {z, x: W / 2 + (wx(d) + off - camX) * F / z, y: HOR + (CH + camE - we(d) - (hoog || 0)) * F / z, s: F / z}; };
    const mist = z => 1 - Math.exp(-z / 48);

    // lucht
    const lg = ctx.createLinearGradient(0, 0, 0, HOR + 2);
    lg.addColorStop(0, reisRgb(L.top)); lg.addColorStop(1, reisRgb(L.hor));
    ctx.fillStyle = lg; ctx.fillRect(0, 0, W, HOR + 2);
    // sterren en maan (verdwijnen bij het licht worden)
    const sa = 1 - reisSmooth(.42, .9, p);
    if(sa > .01){
      sterren.forEach(o => { const fl = .55 + .45 * Math.sin(o.f + t * o.v); ctx.fillStyle = reisRgb(wit, sa * fl * (o.r > 1.2 ? 1 : .75)); ctx.fillRect(o.x * W, o.y * HOR, o.r, o.r); });
      // melkweg: zachte band
      ctx.save(); ctx.globalAlpha = sa * .22; ctx.translate(W * .5, HOR * .35); ctx.rotate(-.45);
      const mw = ctx.createLinearGradient(0, -HOR * .12, 0, HOR * .12); mw.addColorStop(0, "rgba(180,190,255,0)"); mw.addColorStop(.5, "rgba(200,205,255,.9)"); mw.addColorStop(1, "rgba(180,190,255,0)");
      ctx.fillStyle = mw; ctx.fillRect(-W, -HOR * .12, W * 2, HOR * .24); ctx.restore();
      const mx = W * .22 - (camX * 4), my = HOR * .28 - reis * HOR * .15;
      ctx.save(); ctx.globalAlpha = sa * .7; ctx.globalCompositeOperation = "lighter"; ctx.drawImage(spr.gloed, mx - 70, my - 70, 140, 140);
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = sa; ctx.drawImage(spr.maan, mx - 20, my - 20, 40, 40); ctx.restore();
    }
    // noorderlicht in de kleur van de keytag (tegen het eind)
    const na = reisSmooth(.55, .95, reis) * (1 - reisSmooth(2.5, 6, eindT) * .5);
    if(na > .01){
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for(let b = 0; b < 3; b++){
        const y0 = HOR * (.18 + b * .12);
        ctx.beginPath(); ctx.moveTo(0, y0);
        for(let xx = 0; xx <= W + 20; xx += 20) ctx.lineTo(xx, y0 + Math.sin(xx * .008 + t * .6 + b * 2) * 26 + Math.sin(xx * .021 - t * .4 + b) * 10);
        ctx.lineTo(W, y0 + 90); ctx.lineTo(0, y0 + 90); ctx.closePath();
        const ag = ctx.createLinearGradient(0, y0 - 30, 0, y0 + 90); ag.addColorStop(0, reisRgb(tagRgb, 0)); ag.addColorStop(.3, reisRgb(b === 1 ? [120, 255, 200] : tagRgb, na * .28)); ag.addColorStop(1, reisRgb(tagRgb, 0));
        ctx.fillStyle = ag; ctx.fill();
      }
      ctx.restore();
    }
    // zon komt op achter de bestemming
    const zon = reisSmooth(.55, 1, p);
    const doel = proj(D_END, 0, 0);
    if(zon > .01){
      const zy = HOR + 34 - zon * 70;
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = zon * .6; ctx.drawImage(spr.goudgloed, doel.x - 240, zy - 240, 480, 480);
      ctx.globalAlpha = Math.min(1, zon * 1.2); ctx.fillStyle = "#fff4d6"; ctx.beginPath(); ctx.arc(doel.x, zy, 26, 0, 6.29); ctx.fill(); ctx.restore();
    }
    // heuvelruggen (ver → dichtbij), met parallax
    [[.62, 34, .9, 4], [.42, 22, 1.6, 9], [.22, 12, 2.6, 16]].forEach(([mistF, hoog, fr, par], k) => {
      const c = reisMix(seiz.h[k].map(v => v * licht), L.hor, mistF);
      ctx.beginPath(); ctx.moveTo(0, HOR + 2);
      for(let xx = 0; xx <= W + 16; xx += 16){ const w2 = (xx + camX * par * 6 + k * 300) / W; ctx.lineTo(xx, HOR - hoog * (H / 800) * (1.2 + Math.sin(w2 * fr * 3.1 + k) * .6 + Math.sin(w2 * fr * 7.3 + k * 2) * .25)); }
      ctx.lineTo(W, HOR + 2); ctx.closePath(); ctx.fillStyle = reisRgb(c); ctx.fill();
    });
    // grond
    const gg = ctx.createLinearGradient(0, HOR, 0, H);
    gg.addColorStop(0, reisRgb(reisMix(seiz.g[1].map(v => v * licht), L.hor, .55))); gg.addColorStop(1, reisRgb(seiz.g[0].map(v => v * licht)));
    ctx.fillStyle = gg; ctx.fillRect(0, HOR, W, H - HOR);

    // de weg: stroken van ver naar dichtbij (zacht grind, nachts donker, met de dageraad lichter)
    const N = 130, NEAR = 1.1, FAR = 150, RW = 1.45;
    let vorigeRij = null;
    const rijen = [];
    for(let j = N; j >= 0; j--){
      const z = NEAR * Math.pow(FAR / NEAR, j / N), d = cam + z;
      if(d > D_END + 1.5) continue;
      rijen.push({z, d, pl: proj(d, -RW), pr: proj(d, RW), pc: proj(d, 0), bl: proj(d, -RW - .5), br: proj(d, RW + .5)});
    }
    const grind = [168, 152, 132].map(v => v * licht), grind2 = [160, 145, 126].map(v => v * licht);   // heel zacht verschil: je ziet de beweging, geen schaakbord
    rijen.forEach(r => {
      if(vorigeRij){
        const f = mist(r.z), band = Math.floor(r.d * .9) % 2;
        // berm: een iets lichtere strook langs de weg
        ctx.fillStyle = reisRgb(reisMix(seiz.g[0].map(v => v * licht * 1.08), L.hor, f * .9));
        ctx.beginPath(); ctx.moveTo(vorigeRij.bl.x, vorigeRij.bl.y); ctx.lineTo(vorigeRij.br.x, vorigeRij.br.y); ctx.lineTo(r.br.x, r.br.y + 1.2); ctx.lineTo(r.bl.x, r.bl.y + 1.2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = reisRgb(reisMix(band ? grind : grind2, L.hor, f * .9));
        ctx.beginPath(); ctx.moveTo(vorigeRij.pl.x, vorigeRij.pl.y); ctx.lineTo(vorigeRij.pr.x, vorigeRij.pr.y); ctx.lineTo(r.pr.x, r.pr.y + 1.2); ctx.lineTo(r.pl.x, r.pl.y + 1.2); ctx.closePath(); ctx.fill();
      }
      vorigeRij = r;
    });
    // gouden lichtlijn in het midden: jouw gelopen pad (zachte gloed + dunne kern), vlak voor je voeten zacht weg
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "butt";
    for(let k = 1; k < rijen.length; k++){
      const a = rijen[k - 1], b = rijen[k], f = mist(b.z), wegZ = reisSmooth(1.2, 3.5, b.z) * (1 - f);
      if(wegZ < .01) continue;
      ctx.strokeStyle = reisRgb(goud, wegZ * .3); ctx.lineWidth = Math.max(2, Math.min(18, .2 * b.pc.s));
      ctx.beginPath(); ctx.moveTo(a.pc.x, a.pc.y); ctx.lineTo(b.pc.x, b.pc.y); ctx.stroke();
      ctx.strokeStyle = reisRgb([255, 244, 214], wegZ * .95); ctx.lineWidth = Math.max(.7, Math.min(3.2, .035 * b.pc.s));
      ctx.beginPath(); ctx.moveTo(a.pc.x, a.pc.y); ctx.lineTo(b.pc.x, b.pc.y); ctx.stroke();
    }
    ctx.restore();

    // alles langs de weg, van ver naar dichtbij: bomen, lantaarns, keytags en teksten
    const items = [];
    const hash = k => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    for(let k = Math.floor((cam - 2) / 3.4); k * 3.4 < cam + 95; k++){
      if(k * 3.4 > D_END - 4) break;
      const kant = hash(k) < .5 ? -1 : 1;
      items.push({soort: "boom", d: k * 3.4 + hash(k + 9) * 2, kant, off: RW + 2.6 + hash(k + 3) * 6, h: 2 + hash(k + 5) * 2.2, v: hash(k + 7)});
    }
    for(let k = Math.max(0, Math.floor((cam - 2) / 9)); k * 9 < cam + 110 && k * 9 < D_END - 6; k++) items.push({soort: "lamp", d: k * 9 + 4.5, kant: k % 2 ? 1 : -1});
    tags.forEach((tg, i) => items.push({soort: "tag", i, d: tagD(i), kant: i % 2 ? 1 : -1}));
    teksten.forEach(tx => items.push(Object.assign({soort: "tekst"}, tx)));
    items.sort((a, b) => b.d - a.d);
    const lampA = 1 - reisSmooth(.62, 1, p) * .75;
    items.forEach(it => {
      const z = it.d - cam; if(z < .9 || z > 115) return;
      const f = mist(z);
      if(it.soort === "boom"){
        const b = proj(it.d, it.kant * it.off), hb = it.h * b.s, bb = hb * .42;
        const naam = reisSeizoenOp(msOp(it.d)).naam;
        const c = reisMix(seiz.h[1].map(v => v * licht * .62), L.hor, f * .92), c2 = reisMix(seiz.h[2].map(v => v * licht * .8), L.hor, f * .92);
        ctx.fillStyle = reisRgb(reisMix([70, 52, 40].map(v => v * licht), L.hor, f * .92));
        ctx.fillRect(b.x - bb * .06, b.y - hb * .28, bb * .12, hb * .28);
        if(it.v < .55 || naam === "winter"){   // dennetje (in de winter met sneeuw)
          for(let l = 0; l < 3; l++){
            const yy = b.y - hb * (.22 + l * .26), br = bb * (1 - l * .26);
            ctx.fillStyle = reisRgb(l === 2 ? c2 : c); ctx.beginPath(); ctx.moveTo(b.x - br / 2, yy); ctx.lineTo(b.x + br / 2, yy); ctx.lineTo(b.x, yy - hb * .36); ctx.closePath(); ctx.fill();
            if(naam === "winter"){ ctx.fillStyle = reisRgb(reisMix([240, 246, 255].map(v => v * licht), L.hor, f * .9)); ctx.beginPath(); ctx.moveTo(b.x - br * .18, yy - hb * .26); ctx.lineTo(b.x + br * .18, yy - hb * .26); ctx.lineTo(b.x, yy - hb * .36); ctx.closePath(); ctx.fill(); }
          }
        } else {                                   // loofboom; in de lente met bloesem, in de herfst oranje
          const kr = naam === "lente" ? [236, 170, 190] : naam === "herfst" ? [214, 120, 52] : seiz.h[2];
          const ck = reisMix(kr.map(v => v * licht * .85), L.hor, f * .92);
          ctx.fillStyle = reisRgb(c); ctx.beginPath(); ctx.ellipse(b.x, b.y - hb * .62, bb * .62, hb * .4, 0, 0, 6.29); ctx.fill();
          ctx.fillStyle = reisRgb(ck); ctx.beginPath(); ctx.ellipse(b.x - bb * .12, b.y - hb * .7, bb * .42, hb * .28, 0, 0, 6.29); ctx.fill();
        }
        return;
      }
      if(it.soort === "lamp"){
        const b = proj(it.d, it.kant * (RW + .85)), hl = 1.35 * b.s, a = (1 - f) * lampA;
        ctx.strokeStyle = reisRgb(reisMix([40, 36, 44], L.hor, f * .9), .95); ctx.lineWidth = Math.max(.8, .045 * b.s);
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, b.y - hl); ctx.stroke();
        ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = a;
        const gs = Math.min(220, 1.6 * b.s); ctx.drawImage(spr.goudgloed, b.x - gs / 2, b.y - hl - gs / 2, gs, gs);
        const ps = Math.min(260, 2.4 * b.s); ctx.globalAlpha = a * .35; ctx.drawImage(spr.goudgloed, b.x - ps / 2 - it.kant * ps * .2, b.y - ps * .18, ps, ps * .36);   // lichtplas op de grond
        ctx.globalAlpha = a; ctx.fillStyle = "#fff3d0"; ctx.beginPath(); ctx.arc(b.x, b.y - hl, Math.max(.8, .06 * b.s), 0, 6.29); ctx.fill();
        ctx.restore();
        return;
      }
      if(it.soort === "tag"){
        const off = it.kant * (RW + 1.9), basis = proj(it.d, off), hT = 1.7 * basis.s, bT = hT * 60 / 104, paal = hT * .42;
        const tx = basis.x, ty = basis.y - paal - hT;
        ctx.strokeStyle = reisRgb([230, 225, 210], (1 - f) * .9); ctx.lineWidth = Math.max(1, .05 * basis.s);
        ctx.beginPath(); ctx.moveTo(tx, basis.y); ctx.lineTo(tx, basis.y - paal); ctx.stroke();
        const dicht2 = 1 - reisSmooth(4, 26, z);
        ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = (1 - f) * (.35 + .65 * dicht2);
        const gs = hT * 2.6; ctx.drawImage(spr.taggloed, tx - gs / 2, ty + hT * .45 - gs / 2, gs, gs); ctx.restore();
        ctx.save(); ctx.globalAlpha = 1 - f * .85;
        ctx.translate(tx, ty); ctx.rotate(Math.sin(t * 2.2 + it.i) * .06);
        if(beelden[it.i]) ctx.drawImage(beelden[it.i], -bT / 2, 0, bT, hT);
        else { ctx.fillStyle = tags[it.i].c; ctx.beginPath(); ctx.arc(0, hT / 2, bT / 2, 0, 6.29); ctx.fill(); }
        ctx.restore();
        if(z < 7 && !gepasseerd.has(it.i)){ gepasseerd.add(it.i); if(!rust) knal(tx, ty + hT * .5, 30, 5.5, ["ster", "sterTag", "stip"]); }
        const la = reisSmooth(18, 11, z) * (1 - reisSmooth(5, 2.4, z));
        if(la > .01){
          const fs = Math.max(15, Math.min(28, hT * .17)), lx = tx - it.kant * (bT / 2 + 12);
          ctx.save(); ctx.globalAlpha = la; ctx.textAlign = it.kant > 0 ? "right" : "left"; ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 12;
          ctx.fillStyle = "#fff"; ctx.font = "600 " + fs + "px Fraunces, Georgia, serif"; ctx.fillText(tags[it.i].key === since ? vt("Je begin", "Your start") : tags[it.i].label, lx, ty + hT * .42);
          ctx.fillStyle = "rgba(255,255,255,.88)"; ctx.font = "600 " + Math.round(fs * .6) + "px Figtree, Helvetica, Arial, sans-serif"; ctx.fillText(shortDate(tags[it.i].key), lx, ty + hT * .42 + fs * .95);
          ctx.restore();
        }
        return;
      }
      // tekst die uit de verte op je af zweeft: groeit, stijgt op en vervaagt als hij voorbij is
      const a = reisSmooth(27, 18, z) * (1 - reisSmooth(6.5, 2.6, z));
      if(a < .01) return;
      const nb = reisSmooth(27, 4, z);
      const fs = W * .088 * (.5 + .5 * nb);
      const font = it.soort === "eigen" ? "700 " + Math.round(fs * .78) + "px Figtree, Helvetica, Arial, sans-serif" : "600 " + Math.round(fs) + "px Fraunces, Georgia, serif";
      ctx.save(); ctx.font = font; ctx.textAlign = "center";
      const maxB = W * .84, woorden = it.t.split(" "), regels = []; let r = "";
      woorden.forEach(w2 => { const p2 = r ? r + " " + w2 : w2; if(ctx.measureText(p2).width > maxB && r){ regels.push(r); r = w2; } else r = p2; }); if(r) regels.push(r);
      const lh = fs * (it.soort === "eigen" ? 1.08 : 1.15), yM = HOR - 14 - (HOR - H * .2) * nb, y0 = yM - (regels.length - 1) * lh / 2;
      ctx.globalAlpha = a; ctx.shadowColor = it.soort === "compliment" ? "rgba(255,196,110,.95)" : it.soort === "eigen" ? reisRgb(tagRgb, .95) : "rgba(150,190,255,.9)"; ctx.shadowBlur = Math.min(30, fs * .7);
      ctx.fillStyle = it.soort === "compliment" ? "#fff3d6" : "#ffffff";
      const breedst = Math.max.apply(null, regels.map(rg => ctx.measureText(rg).width));
      const xx = Math.max(breedst / 2 + 14, Math.min(W - breedst / 2 - 14, W / 2 + it.kant * W * .04 * (1 - nb)));
      regels.forEach((rg, k) => ctx.fillText(rg, xx, y0 + k * lh));
      if(it.soort === "eigen"){ ctx.shadowBlur = 0; ctx.globalAlpha = a * .8; ctx.fillStyle = reisRgb(tagRgb.map(v => Math.min(255, v + 60))); ctx.fillRect(xx - breedst * .18, y0 + (regels.length - 1) * lh + fs * .3, breedst * .36, 2); }
      ctx.restore();
    });

    // de nieuwe keytag op de bestemming: de hele reis het lichtpunt aan de horizon, aan het eind groot in beeld
    if(eind){
      const zE = D_END - cam, bp = proj(D_END, 0, 1.15), gp = proj(D_END, 0, 0);
      // eindbeeld altijd op dezelfde plek: de keytag glijdt naar het midden, op een vaste grootte, onder de titel
      const komp = rust ? 1 : reisSmooth(0, 1.6, eindT), hDoel = Math.min(H * .25, W * .4 * 104 / 60);
      const hE = 2.4 * bp.s + (hDoel - 2.4 * bp.s) * komp, bE = hE * 60 / 104;
      const zweef = Math.sin(t * 1.6) * hE * .03, ex = bp.x + (W / 2 - bp.x) * komp, ey = (bp.y - hE * .55) + (H * .52 - (bp.y - hE * .55)) * komp + zweef;
      // lichtplas op de grond onder de keytag
      { const py = gp.y + (ey + hE * .62 - gp.y) * komp, pw = Math.max(5 * gp.s * (1 - komp), hE * 2.2 * komp), ph = pw * .22;
        ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = (1 - mist(zE)) * (.35 + .5 * komp);
        ctx.drawImage(spr.goudgloed, ex - pw / 2, py - ph / 2, pw, ph); ctx.drawImage(spr.taggloed, ex - pw / 3, py - ph / 3, pw / 1.5, ph / 1.5); ctx.restore(); }
      const naE = reisSmooth(0, 1.2, eindT);
      // draaiende lichtstralen achter de keytag
      const sa2 = naE * (rust ? .6 : 1);
      if(sa2 > .01){
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, HOR + 6); ctx.clip();   // alleen in de lucht: zonnestralen achter de keytag
        ctx.translate(ex, ey); ctx.globalCompositeOperation = "lighter";
        const R = Math.hypot(W, H) * .7;
        for(let k = 0; k < 12; k++){   // smalle bundels die naar buiten toe uitdoven
          const hoek = k * Math.PI / 6 + (rust ? 0 : t * .14), br = Math.PI / (k % 2 ? 40 : 26);
          const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, R); sg.addColorStop(0, reisRgb(k % 2 ? goud : tagRgb, .2 * sa2)); sg.addColorStop(.45, reisRgb(k % 2 ? goud : tagRgb, .07 * sa2)); sg.addColorStop(.8, reisRgb(tagRgb, 0));
          ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, hoek - br, hoek + br); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
      // gloed (ook ver weg: het lichtpunt)
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      const gS = Math.max(70, hE * 2.4) * (1 + .06 * Math.sin(t * 3)); ctx.globalAlpha = .45 - .1 * naE;
      ctx.drawImage(spr.taggloed, ex - gS / 2, ey - gS / 2, gS, gS);
      ctx.globalAlpha = .35; ctx.drawImage(spr.gloed, ex - gS / 5, ey - gS / 5, gS / 2.5, gS / 2.5);
      ctx.restore();
      if(zE < 120){
        ctx.save(); ctx.globalAlpha = Math.min(1, (1 - mist(zE)) * 1.6);
        if(beelden[tags.length]) ctx.drawImage(beelden[tags.length], ex - bE / 2, ey - hE / 2, bE, hE);
        ctx.restore();
      }
      if(eindT > .25 && !eindKnal){ eindKnal = true; knal(ex, ey, rust ? 0 : 90, 9, ["ster", "sterTag", "stip", "ster"]); }
      if(!rust && eindT > .4 && Math.random() < .35) knal(ex + (Math.random() - .5) * hE, ey + hE * .3, 1, 1.5, ["ster", "sterTag"]);
    }

    // seizoensdeeltjes
    if(!rust){
      const wil = seiz.p === "pluis" ? 40 : 70;
      while(deeltjes.length < wil) deeltjes.push({x: Math.random() * W, y: -10 - Math.random() * H, v: .4 + Math.random(), r: Math.random() * 6.28, s: .6 + Math.random() * 1.2, p: seiz.p});
      ctx.save();
      deeltjes.forEach(o => {
        if(o.p !== seiz.p && o.y > H) o.p = seiz.p;
        const zij = Math.sin(t * 1.3 + o.r * 3) * .6;
        if(o.p === "pluis"){ o.y -= o.v * 18 * dt; o.x += (zij + .2) * 14 * dt; if(o.y < -10){ o.y = H + 10; o.x = Math.random() * W; } }
        else { o.y += o.v * (o.p === "sneeuw" ? 42 : 34) * dt; o.x += zij * 22 * dt + (o.x - W / 2) * .12 * dt; if(o.y > H + 12){ o.y = -12; o.x = Math.random() * W; o.p = seiz.p; } }
        o.r += dt * (o.p === "blad" ? 2.4 : 1.2);
        const sz = o.s * (o.p === "sneeuw" ? 2.6 : 4.2);
        ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.r);
        if(o.p === "sneeuw"){ ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.arc(0, 0, sz, 0, 6.29); ctx.fill(); }
        else if(o.p === "bloesem"){ ctx.fillStyle = "rgba(255,196,214,.9)"; ctx.beginPath(); ctx.ellipse(0, 0, sz, sz * .55, 0, 0, 6.29); ctx.fill(); }
        else if(o.p === "blad"){ ctx.fillStyle = ["rgba(226,120,46,.92)", "rgba(196,64,40,.9)", "rgba(240,176,60,.92)"][Math.floor(o.s * 10) % 3]; ctx.beginPath(); ctx.moveTo(-sz, 0); ctx.quadraticCurveTo(0, -sz * .9, sz, 0); ctx.quadraticCurveTo(0, sz * .9, -sz, 0); ctx.fill(); }
        else { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = .7; ctx.drawImage(spr.goudgloed, -sz * 1.6, -sz * 1.6, sz * 3.2, sz * 3.2); }
        ctx.restore();
      });
      ctx.restore();
    }
    // vonken
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for(let k = vonken.length - 1; k >= 0; k--){
      const o = vonken[k]; o.x += o.vx * dt * 60; o.y += o.vy * dt * 60; o.vy += .06 * dt * 60; o.vx *= .985; o.l -= o.lv * dt * 60;
      if(o.l <= 0){ vonken.splice(k, 1); continue; }
      ctx.globalAlpha = o.l; const sz = o.s * (.5 + o.l * .5); ctx.drawImage(spr[o.b] || spr.stip, o.x - sz, o.y - sz, sz * 2, sz * 2);
    }
    ctx.restore();

    // intro: titel
    const ia = rust ? 0 : reisSmooth(.2, 1.2, t) * (1 - reisSmooth(2.4, 3.6, t));
    if(ia > .01){
      ctx.save(); ctx.globalAlpha = ia; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(140,170,255,.8)"; ctx.shadowBlur = 24;
      const fs = Math.min(W * .13, 58);
      ctx.font = "600 " + fs + "px Fraunces, Georgia, serif"; ctx.fillText(vt("Jouw reis", "Your journey"), W / 2, H * .3 + (1 - ia) * 10);
      ctx.shadowBlur = 8; ctx.font = "600 " + Math.round(fs * .32) + "px Figtree, Helvetica, Arial, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.9)";
      ctx.fillText(shortDate(since) + "  →  " + shortDate(key), W / 2, H * .3 + fs * .75);
      ctx.restore();
    }
    // eindbeeld: titel en compliment
    const ta = rust ? 1 : reisSmooth(.9, 2.2, eindT);
    if(ta > .01){
      const fs = Math.min(W * .12, 60);
      ctx.save(); ctx.textAlign = "center";
      // zachte donkere waas achter de tekst, zodat hij altijd leesbaar is
      const ty = H * .16 + (1 - ta) * 14;
      const wg = ctx.createRadialGradient(W / 2, ty, 0, W / 2, ty, W * .6); wg.addColorStop(0, "rgba(10,12,30," + (.5 * ta).toFixed(3) + ")"); wg.addColorStop(1, "rgba(10,12,30,0)");
      ctx.fillStyle = wg; ctx.fillRect(0, ty - W * .6, W, W * 1.2);
      ctx.globalAlpha = ta; ctx.shadowColor = "rgba(20,16,50,.55)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 2; ctx.fillStyle = "#fff";
      ctx.font = "600 " + fs + "px Fraunces, Georgia, serif"; ctx.fillText(mpTitel(s), W / 2, ty);
      ctx.shadowBlur = 10; ctx.shadowColor = "rgba(0,0,0,.6)";
      const ca = rust ? 1 : reisSmooth(1.8, 3, eindT);
      ctx.globalAlpha = ca; ctx.font = "600 " + Math.round(Math.min(W * .05, 21)) + "px Figtree, Helvetica, Arial, sans-serif"; ctx.fillStyle = "#fff6e2";
      ctx.fillText(kies(REIS_TEKST.compliment, eigen.length + n), W / 2, ty + fs * .78);
      ctx.globalAlpha = ca * .85; ctx.font = "600 " + Math.round(Math.min(W * .04, 16)) + "px Figtree, Helvetica, Arial, sans-serif"; ctx.fillStyle = "#ffffff";
      ctx.fillText(vt("Behaald op ", "Achieved on ") + shortDate(key) + vt(" · één dag tegelijk", " · one day at a time"), W / 2, ty + fs * 1.25);
      if(rust && eigen.length){ ctx.globalAlpha = .92; ctx.font = "600 " + Math.round(Math.min(W * .042, 17)) + "px Figtree, Helvetica, Arial, sans-serif"; eigen.slice(0, 3).forEach((r, k) => ctx.fillText(r, W / 2, H * .72 + k * 26)); }
      ctx.restore();
    }
    // knoppen aan het eind
    if(!klaarGezet && (rust || eindT > 3.2)){ klaarGezet = true; knoppen.classList.add("toon"); hint.classList.add("weg"); dicht.focus({preventScroll: true}); }
    // zachte vignet
    const vg = ctx.createRadialGradient(W / 2, H * .55, Math.min(W, H) * .35, W / 2, H * .55, Math.hypot(W, H) * .62);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.42)"); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    requestAnimationFrame(frame);
  };

  const sluit = () => {
    if(reisOpen !== back) return; reisOpen = null; if(muziek) muziek.stop();
    window.removeEventListener("resize", maat); document.removeEventListener("keydown", toets);
    back.classList.remove("show"); document.body.classList.remove("reisopen");
    setTimeout(() => back.remove(), 350);
  };
  const toets = e => { if(e.key === "Escape") sluit(); };
  document.addEventListener("keydown", toets);
  x.onclick = sluit; dicht.onclick = sluit;
  opnieuw.onclick = () => { t0 = performance.now(); sprong = 0; stil = null; muziekEind = false; if(muziek) muziek.start(); gepasseerd.clear(); eindKnal = false; vonken.length = 0; klaarGezet = false; knoppen.classList.remove("toon"); hint.classList.remove("weg"); };
  cv.onclick = () => { const nuT = (performance.now() - t0) / 1000 + sprong; if(nuT < T_EIND) sprong += T_EIND - nuT; };   // tik = door naar het eind
  requestAnimationFrame(() => back.classList.add("show"));
  t0 = performance.now(); if(muziek) muziek.start();
  requestAnimationFrame(frame);
  window.__reis = {zetTijd: sec => { stil = sec; }, door: () => { stil = null; }, duur: () => T_EIND + 4};
}
window.__reis = {open: k => openReis(k)};
// ---- muziek bij "Jouw reis": rustig en hoopvol, door de app zelf gemaakt (Web Audio, geen bestanden) ----
// Warme akkoorden in D groot (D, Bm, G, A) met galm, een zachte bas en losse pianotonen. Hoe verder de reis, hoe helderder
// de klank (het filter gaat open, zoals de zon opkomt). Bij de mijlpaal: G, A en een lang D-akkoord met klokjes.
// Moet beginnen vanuit een tik (anders mag de iPhone geen geluid maken): reisStart maakt hem meteen aan.
// Aan/uit wordt onthouden (dagbeschouwing:reisGeluid).
const REIS_MUZIEK = "film/muziek.m4a";   // bouw-artifact.py kan dit vervangen
function reisMuziek(){
  const AC = window.AudioContext || window.webkitAudioContext; if(!AC) return null;
  let ctx; try{ ctx = new AC(); }catch(e){ return null; }
  let gestopt = false;
  const hervat = () => { if(gestopt) return; try{ const pr = ctx.resume(); if(pr && pr.catch) pr.catch(() => {}); }catch(e){} };   // na sluiten niets meer
  hervat();
  let aan = true; try{ aan = localStorage.getItem("dagbeschouwing:reisGeluid") !== "uit"; }catch(e){}
  const VOL = .34;
  const master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  // galm: een kunstmatige zaal (ruis die langzaam uitsterft)
  const conv = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 3.4), buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for(let ch = 0; ch < 2; ch++){ const d = buf.getChannelData(ch); for(let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
  conv.buffer = buf;
  const nat = ctx.createGain(); nat.gain.value = .5; conv.connect(nat); nat.connect(master);
  const droog = ctx.createGain(); droog.gain.value = .55; droog.connect(master);
  const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 650; filter.Q.value = .5; filter.connect(droog); filter.connect(conv);
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const pad = (m, t0, dur, vol) => {
    [["triangle", -7], ["sine", 7], ["sawtooth", 0]].forEach(([type, det], i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = hz(m); o.detune.value = det;
      const v = vol * (i === 2 ? .12 : 1);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + 1.4); g.gain.setValueAtTime(v, t0 + dur - .1); g.gain.linearRampToValueAtTime(0, t0 + dur + 1.6);
      o.connect(g); g.connect(filter); o.start(t0); o.stop(t0 + dur + 1.7);
    });
  };
  const piano = (m, t0, vol, lang) => {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain(), d = lang || 2.6;
    o.type = "sine"; o2.type = "triangle"; o.frequency.value = hz(m); o2.frequency.value = hz(m) * 2.001; g2.gain.value = .16;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0006, t0 + d);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(droog); g.connect(conv);
    o.start(t0); o2.start(t0); o.stop(t0 + d + .05); o2.stop(t0 + d + .05);
  };
  const bas = (m, t0, dur, vol) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = hz(m);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .6); g.gain.setValueAtTime(vol, t0 + dur - .2); g.gain.linearRampToValueAtTime(0, t0 + dur + .8);
    o.connect(g); g.connect(droog); o.start(t0); o.stop(t0 + dur + .9);
  };
  // D, Bm, G, A (I, vi, IV, V): open liggende akkoorden en wat bij elk akkoord mooi klinkt in de melodie
  const AKK = [{pad: [57, 62, 66, 69], bas: 38, mel: [74, 76, 78, 81, 86]}, {pad: [54, 59, 62, 66], bas: 35, mel: [71, 74, 76, 78, 83]},
               {pad: [55, 59, 62, 67], bas: 31, mel: [71, 74, 79, 81, 83]}, {pad: [57, 61, 64, 69], bas: 33, mel: [73, 76, 78, 81, 85]}];
  const MAAT = 4.2;
  // melodie: per maat een paar tonen op vaste plekken (steeds iets anders), zacht en ruim
  const PATROON = [[0, 2], [.75, 1], [1.5, 3], [2.5, 2], [3.25, 4]];
  let start = 0, maat = 0, timer = null, finale = false;
  // echte muziek (film/muziek.m4a: "Ascension" van Scott Buckley, CC BY 4.0, zie film/BRONNEN.txt; een orkeststuk over het
  // overwinnen van tegenslag). Het bestand is ingekort: 0–100 s het rustige begin (tijdens de reis), daarna het slot van het
  // stuk; het hoogtepunt valt op 106 s. Bij finale() vloeien we 3 s ervoor in, zodat het losbarst als de mijlpaal in beeld komt.
  // Niet (op tijd) geladen? Dan de zelfgemaakte muziek hieronder; komt het bestand later binnen, dan schakelen we alsnog over.
  const SPOOR_SLOT = 106, SPOOR_AANLOOP = 3;
  let synthVan = 0;
  let spoor = null, spoorBron = null, spoorGain = null, echt = false, spoorMislukt = false, wachtTimer = null;
  try{
    fetch(REIS_MUZIEK).then(r => { if(!r.ok) throw new Error("muziek " + r.status); return r.arrayBuffer(); })
      .then(ab => new Promise((res, rej) => { const pr = ctx.decodeAudioData(ab, res, rej); if(pr && pr.then) pr.then(res, rej); }))
      .then(b => { spoor = b;
        // de zelfgemaakte muziek speelde al: alsnog overvloeien naar de echte muziek
        if(!gestopt && !echt && synthVan){ echt = true; clearInterval(timer);
          if(finale) spoorSpeel(SPOOR_SLOT - .5, 2.5); else spoorSpeel(Math.min(90, ctx.currentTime - synthVan), 2.5); }
      }).catch(() => { spoorMislukt = true; });
  }catch(e){ spoorMislukt = true; }
  const spoorSpeel = (vanaf, inVloei) => {
    const t = ctx.currentTime;
    if(spoorBron){ const oud = spoorBron, og = spoorGain; og.gain.cancelScheduledValues(t); og.gain.setValueAtTime(og.gain.value, t); og.gain.linearRampToValueAtTime(0, t + inVloei); try{ oud.stop(t + inVloei + .1); }catch(e){} }
    const b = ctx.createBufferSource(), g = ctx.createGain(); b.buffer = spoor;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.25, t + inVloei);
    b.connect(g); g.connect(master); b.start(t, vanaf); spoorBron = b; spoorGain = g;
  };
  const plan = () => {
    if(gestopt || finale || echt) return;
    while(start + maat * MAAT < ctx.currentTime + 2.5){
      const t0 = start + maat * MAAT, a = AKK[maat % 4];
      a.pad.forEach(m => pad(m, t0, MAAT, .05));
      bas(a.bas, t0, MAAT, .11);
      if(maat > 0) PATROON.forEach(([tel, idx], j) => { if((maat + j) % 3 !== 2) piano(a.mel[(idx + maat) % a.mel.length], t0 + tel * MAAT / 4, .06 + .02 * Math.sin(maat + j)); });
      maat++;
    }
  };
  const zetGeluid = () => { const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(aan && !gestopt ? VOL : 0, t + (aan ? 1.8 : .4)); };
  return {
    get aan(){ return aan; },
    get echt(){ return echt; },   // speelt de echte muziek (dan naamsvermelding tonen)
    start(){
      if(gestopt) return; hervat(); finale = false; clearInterval(timer); clearTimeout(wachtTimer);
      if(spoor){ echt = true; spoorSpeel(0, .8); zetGeluid(); return; }
      // nog aan het laden: maximaal 6 s wachten (het begin van het filmpje is stil), anders de zelfgemaakte muziek
      if(!spoorMislukt && !this._gewacht){ this._gewacht = Date.now(); const m = this; wachtTimer = setTimeout(function kijk(){ if(gestopt || finale) return;
        if(spoor || spoorMislukt || Date.now() - m._gewacht > 6000) m.start(); else wachtTimer = setTimeout(kijk, 150); }, 150); return; }
      this._gewacht = 0;
      start = ctx.currentTime + .15; synthVan = start; maat = 0; filter.frequency.setValueAtTime(650, ctx.currentTime); plan(); timer = setInterval(plan, 400); zetGeluid();
    },
    voortgang(p){ if(!finale && !gestopt && !echt) filter.frequency.setTargetAtTime(650 + 2600 * p * p, ctx.currentTime, .8); },
    finale(){
      if(finale || gestopt) return; finale = true; clearInterval(timer); clearTimeout(wachtTimer);
      if(spoor){ echt = true; zetGeluid(); spoorSpeel(SPOOR_SLOT - SPOOR_AANLOOP, SPOOR_AANLOOP); return; }
      const t0 = Math.max(ctx.currentTime + .05, start + maat * MAAT - MAAT * .5);   // sluit aan op de lopende maat
      filter.frequency.setTargetAtTime(4200, ctx.currentTime, .6);
      [[55, 59, 62, 67], [57, 61, 64, 69]].forEach((ak, i) => { ak.forEach(m => pad(m, t0 + i * 2.1, 2.1, .055)); bas(i ? 33 : 31, t0 + i * 2.1, 2.1, .12); });
      const tD = t0 + 4.2;
      [50, 57, 62, 66, 69, 74].forEach(m => pad(m, tD, 7.5, .05)); bas(38, tD, 7.5, .14);
      [74, 78, 81, 86, 90, 93, 86, 90, 93, 98].forEach((m, i) => piano(m, tD + .1 + i * .19, .07 - i * .004, 3.6));   // klokjes
      piano(62, tD, .1, 4);
    },
    zetAan(v){ aan = !!v; try{ localStorage.setItem("dagbeschouwing:reisGeluid", aan ? "aan" : "uit"); }catch(e){} if(gestopt) return; hervat(); zetGeluid(); },
    stop(){ if(gestopt) return; gestopt = true; clearInterval(timer); const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0, t + .6); setTimeout(() => { try{ const pr = ctx.close(); if(pr && pr.catch) pr.catch(() => {}); }catch(e){} }, 900); }
  };
}
// knop rechtsboven naast het kruisje: geluid aan/uit
function reisGeluidKnop(muziek){
  if(!muziek) return null;
  const b = el("button", "reisgeluid"); b.type = "button";
  const zet = () => { const a = muziek.aan; b.setAttribute("aria-pressed", a ? "true" : "false"); b.setAttribute("aria-label", a ? vt("Muziek uitzetten", "Turn music off") : vt("Muziek aanzetten", "Turn music on"));
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>' + (a ? '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' : '<path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>') + '</svg>'; };
  zet(); b.onclick = () => { muziek.zetAan(!muziek.aan); zet(); };
  return b;
}
