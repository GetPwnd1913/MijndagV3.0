// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- "Jouw jaar": een filmpje over oud en nieuw ----------
// Alles wordt door de app zelf getekend (canvas) en de muziek zelf gemaakt (Web Audio): geen bestanden van internet, werkt offline.
// Beeld: winternacht met noorderlicht-nevels, Melkweg, maan, besneeuwde heuvels en sneeuw; een sporenlaag (staartjes van vuurwerk en vonken)
// en een gloed-laag (bloom: verkleind en weer vergroot) zodat al het licht straalt.
// Vier delen (tijden in seconden, JF_T):
//   1. 365 lichtjes: voor elke dag met een dagbeschouwing gaat een lichtje aan (eerst langzaam, dan steeds sneller), met een teller;
//      daarna één voor één: meetings, mijlpalen van dit jaar en je langste reeks.
//   2. Loslaten: papiertjes met korte woorden uit de zware dagen (triggers en gevoelens die vaak terugkwamen) dwarrelen in een vuurtje.
//   3. Meenemen: mooie momenten (potMomenten, mooie-momenten.js) verschijnen als warme kaartjes en gaan in een koffer die dichtgaat.
//   4. Middernacht: alle lichtjes vormen het jaartal, aftellen 10…1, het getal springt om naar het nieuwe jaar, vuurwerk in de
//      kleuren van je keytags en "Welkom <nieuw jaar>".
// Daarna: "Wat wens je jezelf?" Je wens gaat in een wensballon de lucht in en wordt bewaard in settings.jaarWens = {"2027": {tekst, datum}}
// (gaat mee in de back-up). In januari staat hij op het beginscherm (in plaats van de filmkaart), op 1 juli komt hij één keer terug
// (settings.jaarWensJuli = "2027" na wegtikken).
// Met "minder beweging" aan: een rustige versie zonder flitsen (geen vuurpijlen, alles vervaagt in plaats van te vliegen).
// Openen: de kaart op het beginscherm in december en januari (renderJaarKaart) en knoppen in Eerdere dagen (jaarKnoppen).
// Testhaakje: window.__jaar = {open, gegevens, tags, tijd(sec), stand()}.
const JAAR_MIN = 1;
const JF_T = {licht: 5, lichtTot: 22, feiten: 22.5, los: 35.5, mee: 57.5, samen: 80, aftel: 87, middernacht: 97, wens: 111};
const JF_LOS_ALGEMEEN = [["zorgen", "worries"], ["twijfel", "doubt"], ["oude gewoontes", "old habits"], ["onrust", "restlessness"], ["schaamte", "shame"]];
const JF_MEE_ALGEMEEN = [["Elke dag dat je er gewoon was", "Every day you simply showed up"], ["De mensen die er voor je waren", "The people who were there for you"], ["Alles wat je hebt geleerd", "Everything you learned"]];
const JF_POSITIEF = ["opgelucht", "rustig", "blij", "dankbaar", "hoopvol", "trots"];

// de mijlpalen (keytags) die je in dit jaar haalde, tot vandaag; ook 2, 3, … jaar
function jaarKeytags(jaar){
  const since = settings.since; if(!since) return [];
  const lijst = keytagList(since), zwart = lijst[lijst.length - 1];
  const tags = lijst.filter(t => t.years === undefined);
  for(let n = 2; n < 80; n++){ const k = addMonthsKey(since, 12 * n); if(k.slice(0, 4) > jaar) break;
    tags.push(Object.assign({}, zwart, {big: String(n), label: n + vt(" jaar", " years"), key: k, years: undefined})); }
  const vandaag = todayKey();
  return tags.filter(t => t.key.slice(0, 4) === String(jaar) && t.key <= vandaag).sort((a, b) => a.key < b.key ? -1 : 1);
}
// jaren met dagbeschouwingen (nieuwste eerst)
function jaarMetGegevens(){
  const tel = {}; local.days().forEach(e => { if(e && e.date && hasContent(e)) tel[e.date.slice(0, 4)] = (tel[e.date.slice(0, 4)] || 0) + 1; });
  return Object.keys(tel).filter(j => tel[j] >= JAAR_MIN).sort().reverse();
}
async function jaarGegevens(jaar){
  const map = await allDays(), J = String(jaar);
  const dagen = Object.values(map).filter(e => e && e.date && e.date.slice(0, 4) === J && hasContent(e)).sort((a, b) => a.date < b.date ? -1 : 1);
  const meetings = dagen.reduce((n, e) => { const pl = meetingPlacesOf(e); return n + (pl === null ? 0 : pl.length || 1); }, 0);
  const dienst = dagen.filter(e => dienstVan(e) !== null).length;   // dagen met service
  let reeks = 0, nu = 0, vorige = null;
  dagen.forEach(e => { nu = vorige && addDaysKey(vorige, 1) === e.date ? nu + 1 : 1; reeks = Math.max(reeks, nu); vorige = e.date; });
  // loslaten: korte woorden uit de zware dagen (triggers en gevoelens die het vaakst terugkwamen)
  const zwaar = tally(dagen.map(e => [].concat(picked(e, "q6", 0), picked(e, "q6", 1), picked(e, "q3", 1),
    picked(e, "q12", 0).filter(x => SCORE_ZWAAR.indexOf(x) >= 0))))
    .filter(([w]) => w && JF_POSITIEF.indexOf(w) < 0 && !/^ik /.test(w) && w.length <= 20);
  let los = zwaar.filter(p => p[1] >= 2).slice(0, 5).map(p => vItem(p[0]));
  if(los.length < 3) los = los.concat(zwaar.filter(p => p[1] < 2).map(p => vItem(p[0]))).slice(0, 5);
  JF_LOS_ALGEMEEN.forEach(p => { const w = vt(p[0], p[1]); if(los.length < 3 && los.indexOf(w) < 0) los.push(w); });
  // meenemen: mooie momenten, liefst dankbaar of trots, kort, verspreid over het jaar
  const m2 = {}; dagen.forEach(e => { m2[e.date] = e; });
  const alle = potMomenten(m2).filter(x => x.tekst.length <= 70).sort((a, b) => a.date < b.date ? -1 : 1);
  const voorkeur = alle.filter(x => x.soort !== "goed"), pool = voorkeur.length >= 3 ? voorkeur : alle;
  const mee = [];
  if(pool.length){ const n = Math.min(5, pool.length); for(let i = 0; i < n; i++){ const m = pool[Math.floor((i + .5) * pool.length / n)]; if(mee.every(x => x.tekst !== m.tekst)) mee.push({tekst: m.tekst, datum: m.date}); } }
  JF_MEE_ALGEMEEN.forEach(p => { if(mee.length < 3) mee.push({tekst: vt(p[0], p[1])}); });
  const tags = jaarKeytags(J);
  const kleuren = tags.map(t => ktFeestKleuren(t.c || "#2f6f62")[0]);
  return {jaar: J, dagen: dagen.length, datums: dagen.map(e => e.date), meetings, dienst, reeks, tags, los, mee, kleuren};
}

// ---- zelfgemaakte filmmuziek (Web Audio, geen bestanden): een eigen thema in D, strijkers, koor, drums en een groot slot ----
// Opbouw (filmtijd): intro met zware klap · lichtjes: celesta-arpeggio dat steeds sneller gaat en een hartslag ·
// feiten: het thema met beat · loslaten: ingetogen in mineur met cello en vuur-geknetter · meenemen: opgewekt, voller ·
// opbouw: riser en roffel · aftellen: taiko-slag per tel · middernacht: enorme klap, koperstoot, koor, bekkens ·
// slot: feestelijk volkslied-thema met vier-op-de-vloer · de wens: rustige reprise.
// Een lijst noten op filmtijd; de speler plant ze steeds een stukje vooruit in (zo werken pauze en terugspoelen).
// ctx wordt al bij de tik gemaakt (anders blijft hij op de iPhone stil).
function jfMuziek(ctx, lichtTijden){
  if(!ctx) return null;
  const hoofd = ctx.createGain(); hoofd.gain.value = .85;
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .2;
  hoofd.connect(lim); lim.connect(ctx.destination);
  const droog = ctx.createGain(); droog.connect(hoofd);
  const galm = ctx.createConvolver(), galmG = ctx.createGain(); galmG.gain.value = .45; galm.connect(galmG); galmG.connect(hoofd);
  try{ const len = Math.floor(ctx.sampleRate * 3.6), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for(let c = 0; c < 2; c++){ const d = b.getChannelData(c); for(let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2); }
    galm.buffer = b; }catch(e){}
  // echo voor de melodie
  const echo = ctx.createDelay(1); echo.delayTime.value = .375; const echoT = ctx.createGain(); echoT.gain.value = .32; const echoF = ctx.createBiquadFilter(); echoF.type = "lowpass"; echoF.frequency.value = 2600;
  echo.connect(echoF); echoF.connect(echoT); echoT.connect(echo); echoT.connect(galm); echoT.connect(droog);
  const ruisBuf = (() => { try{ const len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); for(let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; return b; }catch(e){ return null; } })();
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const env = (g, t, a, top, dur, rel) => { top = Math.max(.0002, top); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(top, t + a); g.gain.setValueAtTime(top, t + Math.max(a, dur)); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a, dur) + rel); };
  const naar = (g, galmDeel, metEcho) => { g.connect(droog); if(galmDeel) { const gg = ctx.createGain(); gg.gain.value = galmDeel; g.connect(gg); gg.connect(galm); } if(metEcho) g.connect(echo); };
  const osc = (type, f, t, stop, det) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; if(det) o.detune.value = det; o.start(t); o.stop(stop); return o; };
  // ---- instrumenten ----
  const strijkers = (noten, t, dur, vol, att) => noten.forEach(n => { const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = "lowpass"; f.frequency.value = 1400 + (n - 60) * 20; f.Q.value = .5;
    env(g, t, att || .8, vol / noten.length, dur, 1.4); f.connect(g); naar(g, 1);
    [-12, -4, 5, 11].forEach(d => osc("sawtooth", hz(n), t, t + dur + 1.6, d).connect(f)); });
  const koor = (noten, t, dur, vol) => noten.forEach(n => { const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = "bandpass"; f.frequency.value = 900; f.Q.value = .7;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5; lg.gain.value = 6; lfo.connect(lg); lfo.start(t); lfo.stop(t + dur + 2.5);
    env(g, t, 1.6, vol / noten.length, dur, 2); f.connect(g); naar(g, 1.3);
    [-7, 0, 8].forEach(d => { const o = osc("sawtooth", hz(n), t, t + dur + 2.5, d); lg.connect(o.detune); o.connect(f); }); });
  const koper = (noten, t, dur, vol) => noten.forEach(n => { const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = "lowpass"; f.Q.value = 2;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3200, t + .12); f.frequency.exponentialRampToValueAtTime(1200, t + dur);
    env(g, t, .03, vol / noten.length, dur, .6); f.connect(g); naar(g, .8); [-6, 6].forEach(d => osc("sawtooth", hz(n), t, t + dur + .8, d).connect(f)); });
  const bel = (n, t, vol, galmDeel) => [[1, 1], [2.76, .3], [5.4, .09]].forEach(([m, a]) => { const g = ctx.createGain(); env(g, t, .004, vol * a, .01, 2.2 / m); naar(g, galmDeel == null ? 1 : galmDeel); osc("sine", hz(n) * m, t, t + 2.6).connect(g); });
  const tokkel = (n, t, vol) => { const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(5000, t); f.frequency.exponentialRampToValueAtTime(700, t + .25);
    env(g, t, .004, vol, .02, .35); f.connect(g); naar(g, .6); osc("triangle", hz(n), t, t + .6).connect(f); osc("square", hz(n), t, t + .6, 7).connect(f); };
  const melodie = (n, t, dur, vol) => { const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 3200;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(14, t + Math.min(.4, dur)); lfo.connect(lg); lfo.start(t); lfo.stop(t + dur + .6);
    env(g, t, .03, vol, dur * .92, .35); f.connect(g); naar(g, .9, true);
    [["triangle", 0, 1], ["sine", 12, .5], ["sawtooth", 0, .18]].forEach(([ty, oct, a]) => { const o = osc(ty, hz(n + oct), t, t + dur + .6), og = ctx.createGain(); og.gain.value = a; lg.connect(o.detune); o.connect(og); og.connect(f); }); };
  const bas = (n, t, dur, vol) => { const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420; env(g, t, .01, vol, dur, .25); f.connect(g); naar(g, 0);
    osc("sawtooth", hz(n), t, t + dur + .4).connect(f); osc("sine", hz(n - 12), t, t + dur + .4).connect(g); };
  const kick = (t, vol) => { const g = ctx.createGain(), o = ctx.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .12);
    env(g, t, .002, vol, .02, .38); o.connect(g); naar(g, .05); o.start(t); o.stop(t + .5); };
  const ruis = (t, dur, vol, type, freq, q, galmDeel) => { if(!ruisBuf) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruisBuf; s.loop = true;
    f.type = type; f.frequency.value = freq; f.Q.value = q || .7; env(g, t, .002, vol, .005, dur); s.connect(f); f.connect(g); naar(g, galmDeel || 0); s.start(t, Math.random()); s.stop(t + dur + .1); return f; };
  const klap = (t, vol) => { ruis(t, .16, vol, "bandpass", 1600, .9, .4); const g = ctx.createGain(); env(g, t, .002, vol * .4, .005, .08); naar(g, .2); osc("triangle", 190, t, t + .15).connect(g); };
  const hihat = (t, vol, open) => ruis(t, open ? .28 : .05, vol, "highpass", 8000, .7, .1);
  const bekken = (t, vol) => { ruis(t, 2.6, vol, "highpass", 4500, .5, .9); ruis(t, 1.2, vol * .6, "bandpass", 9000, .8, .5); };
  const tom = (n, t, vol) => { const g = ctx.createGain(), o = ctx.createOscillator(); o.frequency.setValueAtTime(hz(n) * 1.6, t); o.frequency.exponentialRampToValueAtTime(hz(n), t + .08);
    env(g, t, .003, vol, .02, .5); o.connect(g); naar(g, .5); o.start(t); o.stop(t + .7); };
  const taiko = (t, vol) => { const g = ctx.createGain(), o = ctx.createOscillator(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(48, t + .35);
    env(g, t, .003, vol, .05, 1.3); o.connect(g); naar(g, .8); o.start(t); o.stop(t + 1.6); ruis(t, .25, vol * .35, "lowpass", 700, .6, .6); };
  const subval = (t, dur, vol) => { const g = ctx.createGain(), o = ctx.createOscillator(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(24, t + dur);
    env(g, t, .005, vol, dur * .4, dur * .6); o.connect(g); naar(g, .2); o.start(t); o.stop(t + dur + .2); };
  const riser = (t, dur, vol) => { if(!ruisBuf) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruisBuf; s.loop = true; f.type = "bandpass"; f.Q.value = 1.2;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(9000, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + .08);
    s.connect(f); f.connect(g); naar(g, .8); s.start(t); s.stop(t + dur + .2);
    const g2 = ctx.createGain(), o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(880, t + dur); const f2 = ctx.createBiquadFilter(); f2.type = "lowpass"; f2.frequency.value = 2000;
    g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(vol * .35, t + dur); g2.gain.exponentialRampToValueAtTime(0.0001, t + dur + .08); o.connect(f2); f2.connect(g2); naar(g2, .6); o.start(t); o.stop(t + dur + .2); };
  const knetter = (t, vol) => ruis(t, .03, vol * (.3 + Math.random()), "bandpass", 2500 + Math.random() * 3000, 3, .2);

  // ---- akkoorden en het thema ----
  const AK = {D: [62, 66, 69, 74], Bm: [59, 62, 66, 71], G: [59, 62, 67, 71], A: [57, 61, 64, 69], Em: [55, 59, 64, 67], Fm: [57, 61, 66, 69]};
  const GROND = {D: 38, Bm: 35, G: 31, A: 33, Em: 28, Fm: 30};
  // thema: [noot, duur in tellen] over 8 maten van 4 tellen
  const THEMA = [[74, 1], [76, 1], [78, 2], [81, 1.5], [78, .5], [76, 2], [74, 1], [76, 1], [78, 1], [81, 1], [83, 3], [81, 1],
                 [86, 2], [85, 1], [83, 1], [81, 2], [78, 2], [79, 1], [81, 1], [83, 2], [81, 2], [78, 1], [76, 1]];
  const ev = [], T = JF_T, E = (t, d) => ev.push({t, d});
  const thema = (van, tel, oct, vol, maxT, harmonie) => { let t = van; for(const [n, d] of THEMA){ if(t >= maxT - .1) break; const nn = n + oct, dd = d * tel;
    E(t, s => { melodie(nn, s, dd, vol); if(harmonie) melodie(nn - ({2: 3, 4: 3, 6: 4, 7: 3, 9: 4, 11: 4, 1: 4}[n % 12] || 3), s, dd, vol * .45);   /* terts eronder, in D groot */ }); t += dd; } };
  const akkoorden = (van, tot, prog, maat, fn) => { let i = 0; for(let t = van; t < tot - .2; t += maat, i++){ const k = prog[i % prog.length]; fn(k, t, Math.min(maat, tot - t), i); } };

  // intro: zware klap, koor, belletjes-motief
  E(.15, s => { subval(s, 3, .5); taiko(s, .5); bekken(s, .07); koor([50, 57, 62, 66], s, 4.6, .14); strijkers([50, 57, 62], s, 4.6, .12, 1.5); });
  [74, 78, 81, 86, 90].forEach((n, i) => E(1.2 + i * .28, s => bel(n, s, .09)));
  // 1. de lichtjes: strijkers, celesta-arpeggio steeds sneller, hartslag
  akkoorden(T.licht, T.feiten, ["D", "Bm", "G", "A"], 2.4, (k, t, d) => { E(t, s => { strijkers(AK[k], s, d, .13, .9); bas(GROND[k] + 12, s, d * .95, .05); }); });
  for(let t = T.licht + .3, i = 0; t < T.feiten - .2; i++){ const u = (t - T.licht) / (T.feiten - T.licht), stap = u < .4 ? .6 : u < .75 ? .3 : .15, k = ["D", "Bm", "G", "A"][Math.floor((t - T.licht) / 2.4) % 4];
    const noten = AK[k].map(n => n + 12); const n = noten[i % 4] + (Math.floor(i / 4) % 2 ? 12 : 0); E(t, s => bel(n, s, .05 + .03 * u, .8)); t += stap; }
  for(let t = 12; t < T.feiten - .2; t += 1.2){ E(t, s => { kick(s, .35); }); E(t + .3, s => kick(s, .18)); }
  let laatst = -1; lichtTijden.forEach(t => { if(t - laatst >= .35){ laatst = t; E(t, s => bel(98, s, .025, 1)); } });
  E(T.feiten - 1.8, s => riser(s, 1.8, .12));
  // 2. de feiten: het thema met beat (120 slagen per minuut)
  E(T.feiten, s => { bekken(s, .16); taiko(s, .4); kick(s, .7); });
  akkoorden(T.feiten, T.los, ["D", "Bm", "G", "A"], 2, (k, t, d) => E(t, s => { strijkers(AK[k], s, d, .12, .25); bas(GROND[k] + 12, s, .45, .1); bas(GROND[k] + 12, s + 1, .45, .08); }));
  for(let t = T.feiten; t < T.los - .3; t += .5){ const tel = Math.round((t - T.feiten) / .5) % 4; E(t, s => { if(tel % 2 === 0) kick(s, .55); else klap(s, .22); hihat(s + .25, .05); }); }
  thema(T.feiten + .02, .5, 0, .11, T.los, false);
  [0, 1, 2].forEach(i => E(T.feiten + i * 4.2, s => { bekken(s, .09); bel(86, s, .07); }));
  E(T.los - 1.2, s => { tom(50, s, .3); tom(45, s + .3, .32); tom(40, s + .6, .35); });
  // 3. loslaten: ingetogen, mineur, cello, geknetter van het vuur
  E(T.los, s => { subval(s, 2, .3); bekken(s, .08); });
  akkoorden(T.los, T.mee, ["Bm", "G", "D", "A"], 2.4, (k, t, d) => E(t, s => { strijkers(AK[k].map(n => n - 12), s, d, .14, .9); koor(AK[k].slice(0, 3), s, d, .06); bas(GROND[k], s, d * .95, .1); }));
  thema(T.los + 2.4, .62, -12, .085, T.mee - 2, false);
  for(let t = T.los + 1; t < T.mee - 1; t += .09 + Math.random() * .25) E(t, s => knetter(s, .04));
  for(let t = T.los + 9.6; t < T.mee - 1; t += 9.6) E(t, s => { tom(43, s, .18); tom(40, s + .6, .2); });
  E(T.mee - 2.2, s => riser(s, 2.2, .14));
  // 4. meenemen: opgewekt, tokkel-arpeggio in achtsten, thema hoog met strijkers
  E(T.mee, s => { bekken(s, .18); taiko(s, .45); kick(s, .7); });
  akkoorden(T.mee, T.samen, ["G", "D", "A", "Bm"], 2, (k, t, d) => E(t, s => { strijkers(AK[k], s, d, .13, .3); koor(AK[k].map(n => n + 12).slice(0, 3), s, d, .05); bas(GROND[k] + 12, s, .3, .1); bas(GROND[k] + 12, s + .5, .3, .07); bas(GROND[k] + 12, s + 1, .3, .1); bas(GROND[k] + 12, s + 1.5, .3, .07); }));
  for(let t = T.mee, i = 0; t < T.samen - .3; t += .25, i++){ const k = ["G", "D", "A", "Bm"][Math.floor((t - T.mee) / 2) % 4], n = AK[k][[0, 1, 2, 3, 2, 1][i % 6]] + 12, tel = i % 4;
    E(t, s => { tokkel(n, s, .045); if(tel === 0) kick(s, .5); if(i % 8 === 4) klap(s, .2); hihat(s, i % 2 ? .035 : .055); }); }
  thema(T.mee + 2, .5, 0, .12, T.samen - .5, true);
  for(let t = T.mee + 8; t < T.samen - 1; t += 8) E(t, s => bekken(s, .1));
  // 5. opbouw naar het aftellen: riser, roffel die steeds sneller gaat, strijkers-tremolo
  E(T.samen, s => { riser(s, T.aftel - T.samen, .16); subval(s, 4, .2); });
  akkoorden(T.samen, T.aftel, ["Em", "G", "A"], 2.4, (k, t, d) => E(t, s => { for(let x = 0; x < d; x += .25) strijkers([AK[k][0], AK[k][2]], s + x, .1, .06 + .05 * (t - T.samen) / 7, .01); koor(AK[k], s, d, .09); }));
  for(let t = T.samen + 1, stap = .5; t < T.aftel - .05; t += stap, stap = Math.max(.06, stap * .93)) { const u = (t - T.samen) / (T.aftel - T.samen); E(t, s => klap(s, .05 + .2 * u)); }
  // 6. aftellen: elke tel een taiko-slag, een tik en een akkoord dat steeds hoger klimt
  const klim = ["Em", "G", "A", "Fm", "Bm", "G", "A", "A", "A", "A"];
  for(let i = 0; i < 10; i++){ const t = T.aftel + i, u = i / 9, k = klim[i];
    E(t, s => { taiko(s, .35 + .3 * u); kick(s, .5); tom(76 + i, s, .05); strijkers(AK[k].map(n => n + (i >= 7 ? 12 : 0)), s, .8, .1 + .08 * u, .02); bel(81 + i, s, .04); });
    if(i >= 5) E(t + .5, s => { kick(s, .35 + .2 * u); tom(50 - i, s, .2); }); }
  E(T.middernacht - 3, s => riser(s, 2.85, .22));
  for(let t = T.middernacht - 2, stap = .12; t < T.middernacht - .15; t += stap, stap = Math.max(.045, stap * .9)) { const u = 1 - (T.middernacht - t) / 2; E(t, s => klap(s, .08 + .22 * u)); }
  // 7. middernacht: enorme klap, koperstoot, koor, bekkens, klokken
  E(T.middernacht, s => { subval(s, 2.6, .8); taiko(s, .8); kick(s, 1); bekken(s, .3); bekken(s + .02, .2);
    koper(AK.D.concat([50, 57]), s, 1.6, .32); koor([62, 66, 69, 74, 78], s, 6, .22); strijkers([50, 57, 62, 66, 69, 74], s, 6, .2, .08);
    [74, 78, 81, 86, 90, 93, 98, 102].forEach((n, j) => bel(n, s + .15 + j * .07, .08)); });
  // 8. het feestelijke slot: thema groot, vier-op-de-vloer, bas in achtsten, bekkens
  const S0 = T.middernacht + 2;
  akkoorden(S0, T.wens, ["D", "A", "Bm", "G"], 2, (k, t, d, i) => E(t, s => { strijkers(AK[k], s, d, .14, .1); if(i % 2 === 0) bekken(s, .12); koper(AK[k].slice(0, 3), s, .35, .12); for(let x = 0; x < d - .1; x += .25) bas(GROND[k] + 12, s + x, .18, x % .5 ? .06 : .1); }));
  for(let t = S0, i = 0; t < T.wens - .2; t += .25, i++){ const k = ["D", "A", "Bm", "G"][Math.floor((t - S0) / 2) % 4], n = AK[k][i % 4] + 12 + (i % 8 >= 4 ? 12 : 0);
    E(t, s => { if(i % 2 === 0) kick(s, .7); if(i % 4 === 2) klap(s, .26); hihat(s, i % 2 ? .07 : .04, i % 2 === 1); tokkel(n, s, .035); }); }
  thema(S0, .5, 12, .13, T.wens - .2, true);
  E(T.wens - .5, s => { bekken(s, .15); koor([62, 66, 69, 74], s, 5, .12); });
  // 9. de wens: rustige reprise van het thema (belletjes) met zachte strijkers
  akkoorden(T.wens, 420, ["D", "G", "Bm", "A"], 4.8, (k, t, d) => E(t, s => { strijkers(AK[k], s, d, .07, 1.5); koor(AK[k].slice(0, 3), s, d, .03); }));
  for(let r = 0; r < 6; r++){ let t = T.wens + 2.4 + r * 46; for(const [n, d] of THEMA){ const tt = t; E(tt, s => bel(n, s, .045, 1.2)); t += d * .75; } }
  ev.sort((a, b) => a.t - b.t);
  let i = 0, aan = true, laatsteT = 0;
  return {
    start(){ try{ if(ctx.state === "suspended") ctx.resume(); }catch(e){} },
    plan(t){ if(t < laatsteT - .3){ i = ev.findIndex(e => e.t >= t); if(i < 0) i = ev.length; } laatsteT = t;
      while(i < ev.length && ev[i].t < t + .3){ const e = ev[i++]; if(e.t >= t - .15) try{ e.d(ctx.currentTime + Math.max(0, e.t - t) + .03); }catch(err){} } },
    spring(t){ i = ev.findIndex(e => e.t >= t); if(i < 0) i = ev.length; laatsteT = t; },
    pauze(p){ try{ if(p) ctx.suspend(); else ctx.resume(); }catch(e){} },
    geluid(b){ aan = b; hoofd.gain.setTargetAtTime(b ? .85 : 0, ctx.currentTime, .08); },
    get aan(){ return aan; },
    stop(){ try{ hoofd.gain.setTargetAtTime(0, ctx.currentTime, .15); setTimeout(() => { try{ ctx.close(); }catch(e){} }, 700); }catch(e){} }
  };
}

// ---- het filmpje ----
let jfOpen = null;
async function openJaarFilm(jaar){
  if(jfOpen || (typeof reisOpen !== "undefined" && reisOpen)) return;
  jaar = String(jaar);
  const rustig = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  // geluid meteen aanzetten, nog binnen de tik (anders blijft het op de iPhone stil); de noten volgen als de gegevens er zijn
  const AC = window.AudioContext || window.webkitAudioContext; let actx = null;
  try{ if(AC){ actx = new AC(); const b = actx.createBuffer(1, 1, 22050), s = actx.createBufferSource(); s.buffer = b; s.connect(actx.destination); s.start(0); if(actx.resume) actx.resume(); } }catch(e){ actx = null; }
  const geg = await jaarGegevens(jaar);
  const T = JF_T, nieuw = String(+jaar + 1), N = geg.dagen;
  let zaad = +jaar * 7919 % 2147483647 || 7; const rnd = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647;
  const lichtDuur = Math.max(5, Math.min(T.lichtTot - T.licht, 3 + N * .06));
  const lichtT = i => T.licht + lichtDuur * Math.pow((i + 1) / Math.max(1, N), .5);
  const muziek = jfMuziek(actx, Array.from({length: N}, (_, i) => lichtT(i)));
  if(muziek) muziek.start();

  // ---- scherm en knoppen ----
  const back = el("div", "jfscherm"); back.id = "jaarFilm"; jfOpen = back;
  back.setAttribute("role", "dialog"); back.setAttribute("aria-modal", "true"); back.setAttribute("aria-label", vt("Jouw jaar ", "Your year ") + jaar);
  if(rustig) back.classList.add("rustig");
  const cv = document.createElement("canvas"); cv.className = "jfdoek"; cv.setAttribute("aria-hidden", "true");
  const flits = el("div", "jfflits");
  const tekst = el("div", "jftekst");
  const sr = el("div", "sr-only"); sr.setAttribute("aria-live", "polite");
  const balk = el("div", "jfbalk");
  const knop = (ic, lab, fn) => { const b = el("button", "jfknop"); b.type = "button"; b.setAttribute("aria-label", lab); b.innerHTML = ic; b.onclick = fn; return b; };
  const IC = {x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>', pauze: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',
    speel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>', aan: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
    uit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/></svg>'};
  let pauze = false;
  const kX = knop(IC.x, vt("Sluiten", "Close"), () => sluit());
  const kP = knop(IC.pauze, vt("Pauzeren", "Pause"), () => zetPauze(!pauze));
  const kG = knop(IC.aan, vt("Geluid uit", "Sound off"), () => { if(!muziek) return; muziek.geluid(!muziek.aan); kG.innerHTML = muziek.aan ? IC.aan : IC.uit; kG.setAttribute("aria-label", muziek.aan ? vt("Geluid uit", "Sound off") : vt("Geluid aan", "Sound on")); });
  if(!muziek) kG.classList.add("hidden");
  balk.appendChild(kX); const rechts = el("div", "jfrechts"); rechts.appendChild(kG); rechts.appendChild(kP); balk.appendChild(rechts);
  [cv, flits, tekst, balk, sr].forEach(n => back.appendChild(n));
  document.body.appendChild(back); document.body.classList.add("reisopen");
  requestAnimationFrame(() => back.classList.add("toon"));
  kP.focus({preventScroll: true});

  // ---- canvassen: beeld, sporen (vuurwerk, vonken) en gloed ----
  let ctx = cv.getContext("2d"); const hoofdCtx = ctx;
  // papiertjes en kaartjes op een eigen laag die ná de gloed komt (anders worden ze overbelicht en onleesbaar)
  const voorCv = document.createElement("canvas"), voorCtx = voorCv.getContext("2d");
  const spoorCv = document.createElement("canvas"), sctx = spoorCv.getContext("2d");
  const gloedCv = document.createElement("canvas"), gctx = gloedCv.getContext("2d");
  const gloedB = document.createElement("canvas"), gbctx = gloedB.getContext("2d");
  const gloed2 = document.createElement("canvas"), g2ctx = gloed2.getContext("2d");
  let W = 0, H = 0, S = 0, DPR = 1, decor = null, doelen = null;
  const maat = () => { DPR = Math.min(1.6, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; S = Math.min(W, H * .75);
    [cv, spoorCv, voorCv].forEach(c => { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); }); hoofdCtx.setTransform(DPR, 0, 0, DPR, 0, 0); sctx.setTransform(DPR, 0, 0, DPR, 0, 0); voorCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
    gloedCv.width = gloedB.width = Math.max(1, Math.round(W / 4)); gloedCv.height = gloedB.height = Math.max(1, Math.round(H / 4)); gloed2.width = Math.max(1, Math.round(W / 12)); gloed2.height = Math.max(1, Math.round(H / 12));
    decor = maakDecor(); doelen = null; };
  // gloed-plaatjes per kleur (één keer getekend)
  const sprites = {};
  const sprite = kl => { const k = kl.join(","); if(sprites[k]) return sprites[k];
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.16, "rgba(" + k + ",.95)"); r.addColorStop(.42, "rgba(" + k + ",.3)"); r.addColorStop(1, "rgba(" + k + ",0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return (sprites[k] = c); };
  const WARM = [255, 226, 170], GOUD = [255, 196, 92], VUUR = [255, 140, 50], ROOD = [230, 70, 30], WIT = [235, 240, 255];
  // decor: nevels (noorderlicht), de Melkweg, maan, besneeuwde heuvels met dennen
  function maakDecor(){
    const d = {};
    const nev = document.createElement("canvas"); nev.width = Math.max(1, Math.round(W / 3)); nev.height = Math.max(1, Math.round(H / 3)); const n = nev.getContext("2d");
    [[.25, .22, .5, [80, 200, 170], .22], [.7, .16, .45, [120, 120, 255], .2], [.55, .38, .55, [190, 90, 220], .14], [.1, .45, .4, [60, 140, 220], .12], [.85, .45, .35, [255, 120, 170], .08]].forEach(([x, y, r, k, a]) => {
      const g = n.createRadialGradient(x * nev.width, y * nev.height, 0, x * nev.width, y * nev.height, r * Math.max(nev.width, nev.height));
      g.addColorStop(0, "rgba(" + k.join(",") + "," + a + ")"); g.addColorStop(1, "rgba(" + k.join(",") + ",0)"); n.fillStyle = g; n.fillRect(0, 0, nev.width, nev.height); });
    d.nevel = nev;
    const mn = document.createElement("canvas"); mn.width = mn.height = 128; const mc = mn.getContext("2d");
    const mg = mc.createRadialGradient(56, 56, 0, 64, 64, 54); mg.addColorStop(0, "#fffbee"); mg.addColorStop(1, "#e8dcc0");
    mc.fillStyle = mg; mc.beginPath(); mc.arc(64, 64, 52, 0, 6.283); mc.fill();
    mc.globalCompositeOperation = "destination-out"; mc.beginPath(); mc.arc(88, 50, 48, 0, 6.283); mc.fill();
    d.maan = mn;
    const mw = document.createElement("canvas"); mw.width = Math.max(1, Math.round(W * DPR)); mw.height = Math.max(1, Math.round(H * .75 * DPR)); const m = mw.getContext("2d"); m.scale(DPR, DPR);
    let z = 4242; const r = () => (z = (z * 16807) % 2147483647) / 2147483647;
    const band = u => ({x: u * W, y: H * (.62 - .5 * u) });
    for(let i = 0; i < (rustig ? 900 : 1600); i++){ const u = r(), b = band(u), off = (r() + r() + r() - 1.5) * S * .16, a = .15 + r() * .5;
      m.fillStyle = "rgba(225,230,255," + a.toFixed(2) + ")"; m.fillRect(b.x + off * .45, b.y + off, r() < .1 ? 1.6 : .9, r() < .1 ? 1.6 : .9); }
    for(let i = 0; i < 26; i++){ const u = r(), b = band(u), g = m.createRadialGradient(b.x, b.y, 0, b.x, b.y, S * .18); g.addColorStop(0, "rgba(170,170,255,.035)"); g.addColorStop(1, "rgba(170,170,255,0)"); m.fillStyle = g; m.fillRect(b.x - S * .2, b.y - S * .2, S * .4, S * .4); }
    for(let i = 0; i < 140; i++){ const x = r() * W, y = r() * H * .72, a = .2 + r() * .5; m.fillStyle = "rgba(230,235,255," + a.toFixed(2) + ")"; m.fillRect(x, y, 1.1, 1.1); }
    d.melkweg = mw;
    // heuvels: twee lagen met sneeuwrand en dennen
    const hv = document.createElement("canvas"); hv.width = Math.max(1, Math.round(W * DPR)); hv.height = Math.max(1, Math.round(H * .4 * DPR)); const h = hv.getContext("2d"); h.scale(DPR, DPR);
    const HH = H * .4, laag = (basis, amp, frq, fase, kleur, sneeuw, bomen) => {
      const y = x => HH - basis + Math.sin(x / W * frq + fase) * amp + Math.sin(x / W * frq * 2.7 + fase * 1.7) * amp * .35;
      h.beginPath(); h.moveTo(0, HH); for(let x = 0; x <= W + 8; x += 8) h.lineTo(x, y(x)); h.lineTo(W, HH); h.closePath(); h.fillStyle = kleur; h.fill();
      h.strokeStyle = sneeuw; h.lineWidth = 2; h.beginPath(); for(let x = 0; x <= W + 8; x += 8) x ? h.lineTo(x, y(x) + 1) : h.moveTo(x, y(x) + 1); h.stroke();
      if(bomen){ for(let x = 4; x < W; x += 6 + r() * 26){ if(r() < .45) continue; const yy = y(x), bh = S * (.03 + r() * .05), bw = bh * .42;
        h.fillStyle = kleur; h.beginPath(); h.moveTo(x, yy - bh); h.lineTo(x + bw, yy + 2); h.lineTo(x - bw, yy + 2); h.closePath(); h.fill();
        h.fillStyle = sneeuw; h.beginPath(); h.moveTo(x, yy - bh); h.lineTo(x + bw * .3, yy - bh * .7); h.lineTo(x - bw * .3, yy - bh * .7); h.closePath(); h.fill(); } }
    };
    laag(HH * .62, HH * .1, 5, 1.3, "#141a3c", "rgba(190,205,255,.35)", true);
    laag(HH * .38, HH * .08, 3.4, 4.1, "#0b0f26", "rgba(210,220,255,.45)", true);
    d.heuvels = hv;
    // sneeuwvlokjes
    d.sneeuw = Array.from({length: rustig ? 40 : 110}, () => ({x: Math.random() * W, y: Math.random() * H, r: .6 + Math.random() * 1.8, v: 12 + Math.random() * 26, f: Math.random() * 6.28}));
    return d;
  }
  maat(); window.addEventListener("resize", maat);

  // ---- de lichtjes van je dagen (+ extra deeltjes voor een vol jaartal) ----
  const P = Math.min(700, Math.max(N, rustig ? 260 : 420));
  const deel = Array.from({length: P}, (_, i) => ({x: .06 + rnd() * .88, y: .07 + rnd() * .5, r: .7 + rnd() * .9, f: rnd() * 6.28,
    dag: i < N, t: i < N ? lichtT(i) : 0, vert: rnd(), kl: rnd() < .25 ? GOUD : WARM, aan: false, px: null, py: null, ex: 0, ey: 0}));
  // het pad van je jaar: een lijn van dag naar dag (alleen korte stukjes, zodat het een sterrenbeeld wordt)
  const lijnen = [];
  for(let i = 1; i < N; i++){ const a = deel[i - 1], b = deel[i]; if(Math.hypot((a.x - b.x) * 1.6, a.y - b.y) < .32) lijnen.push([i - 1, i]); }
  // jaartal: punten per cijfer (elk cijfer evenveel), zodat gelijke cijfers op hun plek blijven bij het omspringen
  const puntenVan = tekstJ => {
    const c = document.createElement("canvas"), fs = Math.min(W * .27, H * .24); c.width = Math.ceil(W); c.height = Math.ceil(fs * 1.3);
    const g = c.getContext("2d"); g.font = "700 " + fs + "px Georgia, 'Times New Roman', serif"; g.textBaseline = "middle"; g.fillStyle = "#fff";
    const breed = g.measureText(tekstJ).width; let x = (W - breed) / 2; const per = Math.floor(deel.length / tekstJ.length), uit = [];
    tekstJ.split("").forEach((ch, ci) => {
      g.clearRect(0, 0, c.width, c.height); g.fillText(ch, x, c.height / 2);
      const w = g.measureText(ch).width, bw = Math.ceil(w) + 2, d = g.getImageData(Math.max(0, Math.floor(x)), 0, bw, c.height).data, pix = [];
      for(let yy = 0; yy < c.height; yy += 3) for(let xx = 0; xx < bw; xx += 3) if(d[(yy * bw + xx) * 4 + 3] > 140) pix.push([Math.floor(x) + xx, yy]);
      const n = ci === tekstJ.length - 1 ? deel.length - per * ci : per;
      for(let k = 0; k < n; k++){ const p = pix.length ? pix[Math.floor(((k * .6180339887) % 1) * pix.length)] : [W / 2, c.height / 2];
        uit.push({x: p[0] + ((k * 37) % 7 - 3) * .5, y: H * .42 - c.height / 2 + p[1] + ((k * 53) % 7 - 3) * .5}); }
      x += w;
    });
    return uit;
  };

  // ---- teksten (HTML: scherp en goed leesbaar), letters komen één voor één ----
  const blokken = [];
  const zin = (cls, t, letters) => { const goud = letters && / jfgoud|^jfgoud/.test(cls), d = el("div", goud ? cls.replace(/\s*jfgoud/, "") + " jfgoudrij" : cls);
    if(letters){ String(t).split("").forEach((ch, i) => { const s = el("span", goud ? "jfl jfgoud" : "jfl", ch === " " ? " " : ch); s.style.setProperty("--i", i); d.appendChild(s); }); } else d.textContent = t; return d; };
  const blok = (van, tot, plek, maak) => { const n = el("div", "jfblok jf" + plek); maak(n); tekst.appendChild(n); blokken.push({n, van, tot, srT: n.textContent, aan: false}); return n; };
  blok(.8, 4.6, "midden", n => { n.appendChild(zin("jfklein", vt("Jouw jaar", "Your year"), true)); n.appendChild(zin("jfgroot jfgoud", jaar, true)); });
  const teller = el("div", "jfteller"); const tGetal = el("b", "jfgoud", "0"), tTekst = el("span", null, "");
  teller.appendChild(tGetal); teller.appendChild(tTekst); tekst.appendChild(teller);
  if(!N) blok(T.licht + .5, T.feiten - .4, "onder", n => n.appendChild(zin("jfzin", vt("Elke dag dat je stilstaat bij jezelf, gaat er hier een lichtje aan.", "Every day you pause to reflect, a light comes on here."))));
  const feiten = [];
  const dienstZin = geg.dienst ? (geg.dienst === 1 ? vt("en 1 dag service gedaan", "and 1 day of service") : vt("en " + geg.dienst + " dagen service gedaan", "and " + geg.dienst + " days of service")) : "";
  if(geg.meetings) feiten.push([geg.meetings, geg.meetings === 1 ? vt("meeting bezocht", "meeting attended") : vt("meetings bezocht", "meetings attended"), dienstZin]);
  else if(geg.dienst) feiten.push([geg.dienst, geg.dienst === 1 ? vt("dag service gedaan", "day of service") : vt("dagen service gedaan", "days of service"), vt("zo geef je het door", "that's how you pass it on")]);
  if(geg.tags.length) feiten.push([geg.tags.length, geg.tags.length === 1 ? vt("mijlpaal gehaald", "milestone reached") : vt("mijlpalen gehaald", "milestones reached"), geg.tags.map(t => t.label).join("  ·  ")]);
  if(geg.reeks >= 2) feiten.push([geg.reeks, vt("dagen achter elkaar", "days in a row"), vt("je langste reeks", "your longest streak")]);
  if(!feiten.length) feiten.push([null, vt("Eén dag tegelijk.", "One day at a time."), vt("Zo begint elk mooi jaar.", "That's how every good year begins.")]);
  const feitT = feiten.slice(0, 3).map((f, i) => T.feiten + i * 4.2);
  feiten.slice(0, 3).forEach(([g, l, s], i) => blok(feitT[i], feitT[i] + 3.9, "midden", n => { if(g !== null){ const b = el("b", "jfgetal jfgoud", "0"); b.dataset.tot = g; n.appendChild(b); } n.appendChild(zin(g === null ? "jfzin" : "jflabel", l)); if(s) n.appendChild(zin("jfsub", s)); }));
  blok(T.los + .4, T.mee - .8, "boven", n => n.appendChild(zin("jfkop", vt("Wat je achter je laat", "What you leave behind"), true)));
  blok(T.mee + .3, T.samen - .6, "boven", n => n.appendChild(zin("jfkop", vt("Wat je meeneemt", "What you take with you"), true)));
  const aftel = el("div", "jfaftel"); tekst.appendChild(aftel);
  blok(T.middernacht + 1.4, T.wens - .2, "onderwelkom", n => { n.appendChild(zin("jfklein", vt("Welkom", "Welcome"), true)); n.appendChild(zin("jfwelkom jfgoud", nieuw, true)); });

  // ---- deeltjes ----
  const vonken = [], ringen = [], vlammen = [], pijlen = [], ballonnen = [], confetti = [];
  const vonk = (x, y, kl, n, kracht, o) => { o = o || {}; if(rustig) n = Math.ceil(n / 4); for(let i = 0; i < n; i++){ const h = o.hoek != null ? o.hoek + (Math.random() - .5) * (o.spreid || 1) : Math.random() * 6.283, s = kracht * (rustig ? .3 : .35 + Math.random() * .65);
    vonken.push({x, y, vx: Math.cos(h) * s, vy: Math.sin(h) * s, l: 1, r: o.r || (.8 + Math.random() * 1.6), kl, g: o.g != null ? o.g : 80, d: o.d || (.5 + Math.random() * .5), rem: o.rem || .97, fl: o.fl}); } };
  const ring = (x, y, kl, max, duur) => { if(!rustig || max < S * .3) ringen.push({x, y, kl, max, duur: duur || .8, l: 0}); };
  // vuurwerk: verschillende soorten (pioen, gouden treurwilg, ring, glitter)
  const KL = geg.kleuren.length ? geg.kleuren.concat([[255, 214, 140]]) : [[255, 214, 140], [255, 150, 205], [140, 200, 255], [190, 150, 255], [140, 255, 200]];
  let volgendePijl = T.middernacht, hemelLicht = 0, hemelKl = WARM;
  const lanceer = (x, hoog, soort) => { const kl = KL[Math.floor(Math.random() * KL.length)];
    if(rustig){ ringen.push({x, y: hoog, kl, max: S * .35, duur: 3.5, l: 0, zacht: true}); return; }
    pijlen.push({x, y: H + 10, vx: (Math.random() - .5) * 50, vy: -Math.sqrt(2 * 260 * (H + 10 - hoog)), hoog, kl, soort: soort || ["pioen", "wilg", "ring", "glitter", "pioen"][Math.floor(Math.random() * 5)]}); };
  const spat = p => { const k = Math.max(.75, S / 420);
    hemelLicht = Math.min(1, hemelLicht + .35); hemelKl = p.kl;
    if(p.soort === "wilg"){ for(let i = 0; i < 120; i++){ const h = Math.random() * 6.283, s = (150 + Math.random() * 90) * k * Math.sqrt(Math.random());
      vonken.push({x: p.x, y: p.y, vx: Math.cos(h) * s, vy: Math.sin(h) * s, l: 1, r: 1.3, kl: GOUD, g: 55, d: .32, rem: .955}); } return; }
    if(p.soort === "ring"){ const n = 70; for(let i = 0; i < n; i++){ const h = i / n * 6.283, s = 230 * k; vonken.push({x: p.x, y: p.y, vx: Math.cos(h) * s, vy: Math.sin(h) * s * .7, l: 1, r: 1.6, kl: p.kl, g: 60, d: .55, rem: .975}); }
      for(let i = 0; i < 30; i++){ const h = Math.random() * 6.283, s = 60 * k * Math.random(); vonken.push({x: p.x, y: p.y, vx: Math.cos(h) * s, vy: Math.sin(h) * s, l: 1, r: 1.2, kl: WIT, g: 40, d: .7, rem: .97}); } return; }
    const n = 150 + Math.floor(Math.random() * 60), kracht = (200 + Math.random() * 140) * k, glit = p.soort === "glitter";
    for(let i = 0; i < n; i++){ const h = Math.random() * 6.283, s = kracht * Math.sqrt(Math.random()) * (.6 + Math.random() * .4);
      vonken.push({x: p.x, y: p.y, vx: Math.cos(h) * s, vy: Math.sin(h) * s, l: 1, r: 1.1 + Math.random() * 1.6, kl: i % 3 ? p.kl : WARM, g: 85, d: glit ? .38 : .5 + Math.random() * .2, rem: .975, fl: glit}); } };

  // ---- loslaten en meenemen: gegevens ----
  const LOS = geg.los.slice(0, 5), losT = k => T.los + 3.2 + k * (14.5 / Math.max(3, LOS.length));
  const papier = LOS.map((w, k) => ({w, t: losT(k), x0: (k % 2 ? 1 : -1) * (.08 + rnd() * .16), rot: (rnd() - .5) * .5, zw: rnd() * 6.28, brand: false}));
  const MEE = geg.mee.slice(0, 5), meeT = k => T.mee + 2.2 + k * (18 / Math.max(3, MEE.length));
  const kaart = MEE.map((m, k) => ({m, t: meeT(k), in: false}));

  // ---- wens en einde ----
  let fase = "film", wensTekst = "", ballon = null, ster = null;
  const oudeWens = ((settings.jaarWens || {})[nieuw] || {}).tekst || "";
  const wensBox = el("div", "jfwens hidden");
  wensBox.appendChild(zin("jfkop", vt("Wat wens je jezelf voor het nieuwe jaar?", "What do you wish for yourself this new year?")));
  const wensIn = el("textarea", "jfwensin"); wensIn.maxLength = 140; wensIn.rows = 2; wensIn.value = oudeWens;
  wensIn.placeholder = vt("Eén wens of voornemen, in je eigen woorden…", "One wish or intention, in your own words…"); wensIn.setAttribute("aria-label", vt("Mijn wens", "My wish"));
  const wensRij = el("div", "jfwensrij");
  const kOver = el("button", "jfknoptekst", vt("Overslaan", "Skip")); kOver.type = "button";
  const kLos = el("button", "jfknoptekst primair", vt("Laat mijn wens los", "Release my wish")); kLos.type = "button";
  wensRij.appendChild(kOver); wensRij.appendChild(kLos); wensBox.appendChild(wensIn); wensBox.appendChild(wensRij); back.appendChild(wensBox);
  const eind = el("div", "jfeind hidden");
  eind.appendChild(zin("jfzin", vt("Een goed nieuw jaar. Eén dag tegelijk.", "A good new year. One day at a time.")));
  const eindNoot = zin("jfsub", ""); eind.appendChild(eindNoot);
  const eindRij = el("div", "jfwensrij");
  const kOpn = el("button", "jfknoptekst", "↻ " + vt("Opnieuw", "Replay")); kOpn.type = "button";
  const kDicht = el("button", "jfknoptekst primair", vt("Sluiten", "Close")); kDicht.type = "button";
  eindRij.appendChild(kOpn); eindRij.appendChild(kDicht); eind.appendChild(eindRij); back.appendChild(eind);
  const naarEind = noot => { fase = "eind"; eindNoot.textContent = noot || ""; wensBox.classList.add("hidden"); eind.classList.remove("hidden"); sr.textContent = eind.textContent; kDicht.focus({preventScroll: true}); };
  kOver.onclick = () => naarEind("");
  kLos.onclick = async () => {
    const w = wensIn.value.trim().replace(/\s+/g, " "); if(!w){ wensIn.focus(); return; }
    wensTekst = w; wensBox.classList.add("hidden"); fase = "ballon"; ballon = {t: 0};
    settings.jaarWens = Object.assign({}, settings.jaarWens || {}); settings.jaarWens[nieuw] = {tekst: w, datum: todayKey()};
    await saveSettingsNow();
    sr.textContent = vt("Je wens gaat de lucht in: ", "Your wish rises into the sky: ") + w;
  };
  kDicht.onclick = () => sluit();
  kOpn.onclick = () => { filmT = 0; fase = "film"; ballon = null; ster = null; [vonken, ringen, vlammen, pijlen, ballonnen, confetti].forEach(l => l.length = 0); volgendePijl = T.middernacht;
    papier.forEach(p => p.brand = false); kaart.forEach(k => k.in = false); deel.forEach(p => { p.aan = false; p.px = null; }); sctx.clearRect(0, 0, W, H);
    eind.classList.add("hidden"); wensBox.classList.add("hidden"); if(muziek) muziek.spring(0); zetPauze(false); kP.focus({preventScroll: true}); };

  // ---- tijd, pauze, sluiten ----
  let filmT = 0, vorige = performance.now(), gesloten = false;
  const zetPauze = p => { pauze = p; kP.innerHTML = p ? IC.speel : IC.pauze; kP.setAttribute("aria-label", p ? vt("Verder afspelen", "Play") : vt("Pauzeren", "Pause")); back.classList.toggle("gepauzeerd", p); if(muziek) muziek.pauze(p); };
  const toets = e => { if(e.key === "Escape") sluit(); else if(e.key === " " && fase === "film" && e.target === document.body){ e.preventDefault(); zetPauze(!pauze); } };
  document.addEventListener("keydown", toets);
  const sluit = () => { if(gesloten) return; gesloten = true; jfOpen = null; if(muziek) muziek.stop(); else if(actx) try{ actx.close(); }catch(e){}
    document.removeEventListener("keydown", toets); window.removeEventListener("resize", maat);
    back.classList.remove("toon"); document.body.classList.remove("reisopen"); setTimeout(() => back.remove(), 450); if(typeof renderJaarKaart === "function") renderJaarKaart(); };

  // ---- tekenhulpjes ----
  const sm = (a, b, v) => { const q = Math.max(0, Math.min(1, a === b ? 1 : (v - a) / (b - a))); return q * q * (3 - 2 * q); };
  const rgba = (kl, a) => "rgba(" + kl[0] + "," + kl[1] + "," + kl[2] + "," + Math.max(0, Math.min(1, a)).toFixed(3) + ")";
  const meng = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));
  const regels = (t, maxW, font) => { ctx.font = font; const w = t.split(" "), out = []; let r = ""; w.forEach(x => { const p = r ? r + " " + x : x; if(ctx.measureText(p).width > maxW && r){ out.push(r); r = x; } else r = p; }); if(r) out.push(r); return out.slice(0, 4); };
  const rondR = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const licht = (c, x, y, r, kl, a) => { if(a <= .005 || r <= .2) return; const oud = c.globalAlpha; c.globalAlpha = oud * Math.min(1, a); c.drawImage(sprite(kl), x - r, y - r, r * 2, r * 2); c.globalAlpha = oud; };
  // camera: langzaam inzoomen bij de lichtjes en het aftellen
  let cam = {s: 1, x: 0, y: 0};
  const scr = (x, y) => [cam.x + (x - cam.x) * cam.s, cam.y + (y - cam.y) * cam.s];

  const koffer = (x, y, a, open, gloedA, t) => {
    if(a <= .01) return;
    const w = S * .34, h = S * .21, rr = S * .025;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y);
    // licht uit de koffer: stralen en gloed
    if(open > .02 || gloedA > .02){ ctx.globalCompositeOperation = "lighter";
      const sterk = Math.max(open * .8, gloedA);
      for(let i = 0; i < 7; i++){ const hk = -1.57 + (i - 3) * .2 + Math.sin(t * .6 + i) * .05, l = S * (.45 + .1 * Math.sin(t * 1.3 + i * 2));
        const g = ctx.createLinearGradient(0, -h, Math.cos(hk) * l, -h + Math.sin(hk) * l); g.addColorStop(0, rgba(GOUD, .22 * sterk)); g.addColorStop(1, rgba(GOUD, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-w * .08, -h); ctx.lineTo(Math.cos(hk - .06) * l, -h + Math.sin(hk - .06) * l); ctx.lineTo(Math.cos(hk + .06) * l, -h + Math.sin(hk + .06) * l); ctx.lineTo(w * .08, -h); ctx.closePath(); ctx.fill(); }
      licht(ctx, 0, -h, w * 1.1, GOUD, .55 * sterk); ctx.globalCompositeOperation = "source-over"; }
    // schaduw op de sneeuw
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(0, 4, w * .6, h * .12, 0, 0, 6.283); ctx.fill();
    const leer = ctx.createLinearGradient(0, -h, 0, 0); leer.addColorStop(0, "#9a5d37"); leer.addColorStop(1, "#5a311b");
    ctx.fillStyle = leer; rondR(ctx, -w / 2, -h, w, h, rr); ctx.fill();
    ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(255,225,180,.35)"; ctx.lineWidth = 1.2; rondR(ctx, -w / 2 + 6, -h + 6, w - 12, h - 12, rr * .7); ctx.stroke(); ctx.restore();
    // riemen met gespen en koperen hoeken
    const koper = ctx.createLinearGradient(0, -h, 0, 0); koper.addColorStop(0, "#ffe1a0"); koper.addColorStop(1, "#b07a2a");
    [-.28, .28].forEach(f => { ctx.fillStyle = "#4a2716"; ctx.fillRect(w * f - S * .012, -h, S * .024, h); ctx.fillStyle = koper; rondR(ctx, w * f - S * .018, -h * .62, S * .036, S * .03, 3); ctx.fill(); });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => { ctx.fillStyle = koper; ctx.beginPath(); const cx = sx * (w / 2 - 2), cy = sy > 0 ? -2 : -h + 2, k = S * .028;
      ctx.moveTo(cx, cy); ctx.lineTo(cx - sx * k, cy); ctx.lineTo(cx, cy - sy * k); ctx.closePath(); ctx.fill(); });
    // binnenkant als hij open is
    if(open > .01){ const g = ctx.createLinearGradient(0, -h, 0, -h + h * .3); g.addColorStop(0, rgba([255, 214, 140], .9 * open)); g.addColorStop(1, rgba([60, 30, 15], .0));
      ctx.fillStyle = g; rondR(ctx, -w / 2 + 5, -h + 3, w - 10, h * .3, rr * .6); ctx.fill(); }
    // handvat
    ctx.strokeStyle = "#3d2012"; ctx.lineWidth = S * .016; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-w * .13, -h); ctx.quadraticCurveTo(0, -h - S * .07, w * .13, -h); ctx.stroke();
    // deksel: draait om de achterste rand omhoog
    ctx.save(); ctx.translate(w / 2, -h); ctx.rotate(open * 1.2); const dh = S * .06;
    const dl = ctx.createLinearGradient(0, -dh, 0, 0); dl.addColorStop(0, "#a8663d"); dl.addColorStop(1, "#7a4426");
    ctx.fillStyle = dl; rondR(ctx, -w, -dh, w, dh, rr * .8); ctx.fill(); ctx.strokeStyle = "rgba(255,225,180,.3)"; ctx.lineWidth = 1.2; ctx.stroke();
    [-.22, -.78].forEach(f => { ctx.fillStyle = "#4a2716"; ctx.fillRect(w * f - S * .012, -dh, S * .024, dh); }); ctx.restore();
    // na het sluiten: licht door de kier
    if(open < .05 && gloedA > .02){ ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = rgba(GOUD, .9 * gloedA); ctx.fillRect(-w / 2 + 4, -h - 1, w - 8, 2.5); licht(ctx, 0, -h, w * .7, GOUD, .4 * gloedA); ctx.globalCompositeOperation = "source-over"; }
    ctx.restore();
  };
  const lantaarn = (c, x, y, sc, a, t, fl) => {
    c.save(); c.translate(x, y); c.scale(sc, sc); c.globalAlpha = a;
    const w = S * .12, h = S * .16, f = .85 + .15 * Math.sin(t * 9 + fl) * Math.sin(t * 5.3 + fl * 2);
    c.globalCompositeOperation = "lighter"; licht(c, 0, h * .1, h * 1.6 * f, [255, 160, 70], .55 * a); c.globalCompositeOperation = "source-over"; c.globalAlpha = a;
    const lg = c.createLinearGradient(0, -h / 2, 0, h / 2); lg.addColorStop(0, "#ffd99a"); lg.addColorStop(.6, "#ffa552"); lg.addColorStop(1, "#ff7a2e");
    c.fillStyle = lg; c.beginPath(); c.moveTo(-w * .62, -h / 2); c.quadraticCurveTo(0, -h * .64, w * .62, -h / 2); c.lineTo(w * .42, h / 2); c.lineTo(-w * .42, h / 2); c.closePath(); c.fill();
    const binnen = c.createRadialGradient(0, h * .35, 0, 0, h * .2, h * .7); binnen.addColorStop(0, "rgba(255,250,220," + (.85 * f).toFixed(2) + ")"); binnen.addColorStop(1, "rgba(255,200,120,0)");
    c.fillStyle = binnen; c.fill();
    c.strokeStyle = "rgba(255,240,210,.45)"; c.lineWidth = 1; [-.2, .2].forEach(q => { c.beginPath(); c.moveTo(w * q * 1.4, -h * .54); c.lineTo(w * q, h / 2); c.stroke(); });
    c.fillStyle = "rgba(255,255,235,.98)"; c.beginPath(); c.ellipse(0, h * .44, w * .07 * f, h * .08 * f, 0, 0, 6.283); c.fill();
    c.restore();
  };

  // ---- één beeld ----
  const frame = nu => {
    if(gesloten) return;
    const dt = Math.min(.05, (nu - vorige) / 1000) || .016; vorige = nu;
    const dtf = pauze ? 0 : dt;
    filmT += dtf;
    const t = filmT;
    if(muziek && !pauze) muziek.plan(t);
    if(!doelen && t > T.samen - 2) doelen = {oud: puntenVan(jaar), nieuw: puntenVan(nieuw)};
    const warm = sm(T.los + .5, T.los + 3, t) * (1 - sm(T.mee - 3, T.mee, t));
    const spanning = sm(T.aftel, T.middernacht, t) * (1 - sm(T.middernacht, T.middernacht + .3, t));
    // camera
    cam.x = W / 2; cam.y = H * (t > T.samen ? .42 : .35);
    cam.s = rustig ? 1 : 1 + .06 * sm(T.licht, T.feiten + 10, t) * (1 - sm(T.los - 1, T.los + 2, t)) + .14 * sm(T.aftel, T.middernacht, t) * (1 - sm(T.middernacht, T.middernacht + 1.2, t));
    // lucht
    const top = meng([1, 2, 10], [2, 2, 8], spanning), mid = meng(meng([6, 11, 38], [26, 14, 34], warm), [4, 5, 20], spanning), onder = meng(meng([18, 16, 50], [70, 30, 34], warm), [8, 7, 26], spanning);
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "rgb(" + top + ")"); bg.addColorStop(.6, "rgb(" + mid + ")"); bg.addColorStop(1, "rgb(" + onder + ")");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // noorderlicht-nevels (zacht ademend) en de Melkweg
    ctx.globalCompositeOperation = "lighter";
    const nevA = (.55 + .2 * Math.sin(t * .25)) * (1 - .6 * spanning) * (1 - .4 * warm);
    ctx.globalAlpha = nevA; ctx.drawImage(decor.nevel, -W * .05 + (rustig ? 0 : Math.sin(t * .05) * W * .03), 0, W * 1.1, H); ctx.globalAlpha = 1;
    ctx.globalAlpha = .6 * (1 - .5 * spanning); ctx.drawImage(decor.melkweg, 0, 0, W, H * .75); ctx.globalAlpha = 1;
    // maan (sikkel) met zachte halo
    const mx = W * .84, my = H * .12, mr = S * .045;
    licht(ctx, mx, my, mr * 5, [190, 200, 255], .22 * (1 - .5 * spanning));
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(decor.maan, mx - mr * 1.2, my - mr * 1.2, mr * 2.4, mr * 2.4);
    // vallende ster bij elk feit
    feitT.forEach((ft, i) => { const u = (t - ft - .1) / 1.1; if(u < 0 || u > 1 || rustig) return; const sx = W * (.15 + i * .3) + u * W * .35, sy = H * (.08 + i * .05) + u * H * .12;
      const g = ctx.createLinearGradient(sx, sy, sx - W * .12, sy - H * .04); g.addColorStop(0, rgba(WIT, (1 - u) * .9)); g.addColorStop(1, rgba(WIT, 0)); ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - W * .12, sy - H * .04); ctx.stroke(); });

    // ---- sporen-laag (vuurwerk, vonken): vervaagt per beeld, zo krijg je staartjes ----
    sctx.save(); sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.globalCompositeOperation = "destination-out"; sctx.fillStyle = "rgba(0,0,0," + (rustig ? .35 : 1 - Math.pow(.8, dt * 60)).toFixed(3) + ")"; sctx.fillRect(0, 0, spoorCv.width, spoorCv.height); sctx.restore();
    sctx.globalCompositeOperation = "lighter";

    // ---- de lichtjes / het jaartal ----
    const vaag = t < T.samen ? 1 - .6 * sm(T.los - .5, T.los + 1.5, t) * (1 - sm(T.samen - 1.5, T.samen, t)) : 1;
    const naWens = t > T.wens ? 1 - .9 * sm(T.wens, T.wens + 3, t) : 1;
    const M = T.middernacht;
    // pad van je jaar (sterrenbeeld)
    const padA = sm(T.lichtTot - 1, T.feiten + .5, t) * (1 - sm(T.los - 1, T.los + .5, t)) * .35;
    if(padA > .01 && lijnen.length){ ctx.strokeStyle = rgba(GOUD, padA); ctx.lineWidth = 1; ctx.beginPath();
      lijnen.forEach(([a, b]) => { const A2 = scr(deel[a].x * W, deel[a].y * H), B2 = scr(deel[b].x * W, deel[b].y * H); ctx.moveTo(A2[0], A2[1]); ctx.lineTo(B2[0], B2[1]); }); ctx.stroke(); }
    let zicht = 0;
    ctx.globalCompositeOperation = "lighter";
    const sterR = Math.max(5, S / 52);
    deel.forEach((p, i) => {
      let a = p.dag ? sm(p.t, p.t + .5, t) : 0;
      if(p.dag && t >= p.t){ zicht++; if(!p.aan && t - p.t < .3 && !pauze){ p.aan = true; const [sx, sy] = scr(p.x * W, p.y * H); ring(sx, sy, p.kl, S * .05, .7); vonk(sx, sy, p.kl, 6, 50, {g: 0, d: 1.2}); } }
      if(!p.dag) a = sm(T.samen, T.samen + 3, t) * .8;
      let x = p.x * W + (rustig ? 0 : Math.sin(t * .2 + p.f) * 3), y = p.y * H + (rustig ? 0 : Math.cos(t * .17 + p.f) * 2);
      let snel = 0;
      if(doelen && t >= T.samen - .1){
        const d0 = doelen.oud[i], d1 = doelen.nieuw[i];
        if(rustig){ const b = sm(T.samen, T.samen + 3, t); a = a * (1 - b) + b * .9; if(b > .5){ const d = t >= M ? d1 : d0; x = d.x; y = d.y; } else if(!p.dag) a = 0; }
        else {
          const v = sm(p.vert * 2.5, p.vert * 2.5 + 3, t - T.samen); x += (d0.x - x) * v; y += (d0.y - y) * v;
          // middernacht: het jaartal spat uiteen en vormt zich opnieuw
          if(t >= M){ const u = t - M, dx = d0.x - W / 2, dy = d0.y - H * .42, len = Math.hypot(dx, dy) || 1, uit = S * (.25 + p.vert * .35);
            const ex = d0.x + dx / len * uit + Math.cos(p.f) * S * .08, ey = d0.y + dy / len * uit + Math.sin(p.f) * S * .08;
            if(u < .6){ const q = 1 - Math.pow(1 - u / .6, 3); x = d0.x + (ex - d0.x) * q; y = d0.y + (ey - d0.y) * q; }
            else { const q = sm(.6, 2.4 + p.vert * .6, u); x = ex + (d1.x - ex) * q; y = ey + (d1.y - ey) * q; } }
        }
        if(t > T.aftel) a = Math.max(a, .8);
      }
      a *= (t >= T.samen ? 1 : vaag) * naWens;
      const [sx, sy] = scr(x, y);
      if(p.px !== null && !rustig && t > T.samen && !pauze){ snel = Math.hypot(sx - p.px, sy - p.py); if(snel > 1.5 && snel < 200){ sctx.strokeStyle = rgba(p.kl, .5 * a); sctx.lineWidth = 1.4; sctx.beginPath(); sctx.moveTo(p.px, p.py); sctx.lineTo(sx, sy); sctx.stroke(); } }
      p.px = sx; p.py = sy;
      if(a <= .01) return;
      const puls = t > T.aftel && t < M ? 1 + .35 * Math.pow(1 - ((t - T.aftel) % 1), 4) : 1;
      const tw = .8 + .2 * Math.sin(t * 2 + p.f), r = p.r * sterR * (p.dag ? 1 : .8) * (t > T.samen ? .48 : 1) * puls * cam.s;
      licht(ctx, sx, sy, r, p.kl, a * tw);
    });
    ctx.globalCompositeOperation = "source-over";
    // teller onderin
    const tA = N ? sm(T.licht, T.licht + 1, t) * (1 - sm(T.feiten - .3, T.feiten + .5, t)) : 0;
    teller.style.opacity = tA.toFixed(3);
    if(tA > 0){ tGetal.textContent = String(zicht); tTekst.textContent = zicht === 1 ? vt(" dag stilgestaan bij jezelf", " day you paused to reflect") : vt(" dagen stilgestaan bij jezelf", " days you paused to reflect"); }

    // ---- heuvels met sneeuw (voor de lucht, achter de rest) ----
    const hy = H * .6;
    ctx.drawImage(decor.heuvels, 0, hy, W, H * .4);
    // vuurgloed op de sneeuw
    const vuurK = sm(T.los + .8, T.los + 2.6, t) * (1 - sm(T.mee - 2.5, T.mee - .5, t));
    const fx = W / 2, fy = H * .84;
    if(vuurK > .01){ ctx.globalCompositeOperation = "lighter"; licht(ctx, fx, fy - S * .05, S * .75, [255, 120, 40], .35 * vuurK * (.9 + .1 * Math.sin(t * 13))); ctx.globalCompositeOperation = "source-over"; }

    // ---- loslaten: vuur (deeltjes), papiertjes die van onder naar boven verbranden ----
    if(vuurK > .01){
      // houtblokken
      ctx.fillStyle = rgba([60, 34, 22], vuurK); [[-1, .28], [1, -.28]].forEach(([s, r]) => { ctx.save(); ctx.translate(fx, fy + S * .01); ctx.rotate(r); rondR(ctx, -S * .08, -S * .014, S * .16, S * .028, S * .012); ctx.fill(); ctx.restore(); });
      if(!pauze){ const n = Math.round((rustig ? 22 : 80) * vuurK * dt * (1 + Math.random())); for(let i = 0; i < n; i++)
        vlammen.push({x: fx + (Math.random() - .5) * S * .1, y: fy - S * .01, vx: (Math.random() - .5) * 18, vy: -(S * (.4 + Math.random() * .4)), l: 1, d: 1 / (.6 + Math.random() * .5), r: S * (.03 + Math.random() * .03)}); }
    }
    ctx.globalCompositeOperation = "lighter";
    for(let k = vlammen.length - 1; k >= 0; k--){ const f = vlammen[k]; if(!pauze){ f.x += (f.vx + Math.sin(t * 6 + f.y * .05) * 12) * dt; f.y += f.vy * dt; f.l -= f.d * dt; }
      if(f.l <= 0){ vlammen.splice(k, 1); continue; }
      const kl = f.l > .75 ? [255, 214, 140] : f.l > .45 ? VUUR : ROOD; licht(ctx, f.x, f.y, f.r * (.35 + f.l * .8), kl, f.l * .3); }
    ctx.globalCompositeOperation = "source-over";
    voorCtx.save(); voorCtx.setTransform(1, 0, 0, 1, 0, 0); voorCtx.clearRect(0, 0, voorCv.width, voorCv.height); voorCtx.restore();
    ctx = voorCtx;
    papier.forEach(p => {
      const u = (t - p.t) / (rustig ? 4.2 : 3.4); if(u < 0 || u > 1.6) return;
      const val = Math.min(1, u), sx = fx + p.x0 * W * (1 - val) + (rustig ? 0 : Math.sin(u * 5 + p.zw) * S * .05 * (1 - val)), sy = H * .26 + (fy - S * .12 - H * .26) * (val * val * .5 + val * .5);
      const brand = Math.max(0, Math.min(1, (u - 1) / .55));
      if(u >= 1 && !p.brand){ p.brand = true; vonk(sx, sy, GOUD, 40, 130, {hoek: -1.57, spreid: 2.2, g: -30, d: .45}); }
      if(brand >= 1) return;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(p.rot + (rustig ? 0 : Math.sin(u * 4 + p.zw) * .25) * (1 - brand));
      const fnt = "italic " + Math.round(Math.max(16, S * .05)) + "px Georgia, serif"; ctx.font = fnt;
      const bw = ctx.measureText(p.w).width + S * .08, bh = S * .095;
      // alleen het deel dat nog niet verbrand is (van onder naar boven)
      const rest = bh * (1 - brand);
      ctx.beginPath(); ctx.rect(-bw / 2 - 4, -bh / 2 - 4, bw + 8, rest + 4); ctx.clip();
      ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 14; ctx.fillStyle = "#f6edd9"; rondR(ctx, -bw / 2, -bh / 2, bw, bh, 3); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = "#3a2c22"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(p.w, 0, 1);
      if(brand > 0){ const ey = -bh / 2 + rest; const g = ctx.createLinearGradient(0, ey - S * .03, 0, ey); g.addColorStop(0, "rgba(60,30,10,0)"); g.addColorStop(.7, "rgba(60,30,10,.85)"); g.addColorStop(1, "rgba(255,140,40,1)");
        ctx.fillStyle = g; ctx.fillRect(-bw / 2, ey - S * .03, bw, S * .03);
        ctx.restore();
        if(!pauze){ for(let i = 0; i < 3; i++){ const ox = (Math.random() - .5) * bw; vlammen.push({x: sx + ox, y: sy + ey, vx: 0, vy: -S * .25, l: 1, d: 2.2, r: S * .022}); }
          if(Math.random() < .5) vonken.push({x: sx + (Math.random() - .5) * bw, y: sy + ey, vx: (Math.random() - .5) * 30, vy: -60 - Math.random() * 60, l: 1, r: 1.2, kl: GOUD, g: -12, d: .35, rem: .99}); }
        return; }
      ctx.restore();
    });
    ctx = hoofdCtx;

    // ---- meenemen: kaartjes worden lichtbolletjes en vliegen in de koffer ----
    const kofA = sm(T.mee + .5, T.mee + 2, t) * (1 - sm(T.samen - 2.2, T.samen - .8, t));
    const kx = W / 2, ky = H * .86;
    const laatsteIn = kaart.length ? kaart[kaart.length - 1].t + 3.6 : T.mee + 3;
    const open = sm(T.mee + 1.2, T.mee + 2.4, t) * (1 - sm(laatsteIn + .2, laatsteIn + 1.2, t));
    let kofGloed = 0; kaart.forEach(k => { const v = t - k.t - 3.4; if(v > 0 && v < 1.2) kofGloed = Math.max(kofGloed, 1 - v / 1.2); });
    const naDicht = sm(laatsteIn + 1.2, laatsteIn + 1.8, t) * (1 - sm(T.samen - 2.2, T.samen - 1, t));
    koffer(kx, ky, kofA, open, Math.max(kofGloed, naDicht * (.6 + .4 * Math.sin(t * 3))), t);
    // de koffer lost op in gouden lichtjes die naar de lucht gaan
    if(!rustig && !pauze && t > T.samen - 2.2 && t < T.samen - 1 && Math.random() < .9) for(let i = 0; i < 6; i++) vonken.push({x: kx + (Math.random() - .5) * S * .34, y: ky - Math.random() * S * .2, vx: (Math.random() - .5) * 40, vy: -120 - Math.random() * 160, l: 1, r: 1.4, kl: GOUD, g: -20, d: .5, rem: .99});
    kaart.forEach(k => {
      const u = t - k.t; if(u < 0 || u > 3.5) return;
      const inn = sm(0, .7, u), krimp = sm(2.3, 2.7, u), vlieg = sm(2.6, 3.4, u);
      const a = inn * (rustig ? 1 - sm(2.6, 3.2, u) : 1);
      if(a <= .01) return;
      // kaartje (wordt een lichtbolletje)
      if(krimp < 1){ ctx = voorCtx;
        const cw = Math.min(W * .84, S * .8), fsz = Math.max(17, S * .055), fnt = fsz + "px Georgia, serif";
        const rg = regels(k.m.tekst, cw - S * .1, fnt), lh = fsz * 1.3, ch = rg.length * lh + S * .1 + (k.m.datum ? lh * .8 : 0);
        ctx.save(); ctx.translate(W / 2, H * .45 + (1 - inn) * 20); const sc = (1 - krimp * .9) * (.96 + .04 * inn); ctx.scale(sc, sc); ctx.globalAlpha = a * (1 - krimp);
        ctx.globalCompositeOperation = "lighter"; licht(ctx, 0, 0, cw * .7, GOUD, .22); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = a * (1 - krimp);
        ctx.shadowColor = "rgba(255,190,110,.35)"; ctx.shadowBlur = 18;
        const lg = ctx.createLinearGradient(0, -ch / 2, 0, ch / 2); lg.addColorStop(0, "#fff7e4"); lg.addColorStop(1, "#ffd99c"); ctx.fillStyle = lg; rondR(ctx, -cw / 2, -ch / 2, cw, ch, S * .03); ctx.fill(); ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = "#3b2a1e"; ctx.font = fnt; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        rg.forEach((r, j) => ctx.fillText(r, 0, -ch / 2 + S * .05 + lh * (j + .5)));
        if(k.m.datum){ ctx.font = Math.round(Math.max(13, S * .033)) + "px system-ui, sans-serif"; ctx.fillStyle = "rgba(59,42,30,.65)"; ctx.fillText(shortDate(k.m.datum), 0, ch / 2 - S * .045); }
        ctx.restore(); ctx = hoofdCtx;
      }
      if(!rustig && krimp > 0){
        // bolletje met staart in een boog naar de koffer
        const x0 = W / 2, y0 = H * .45, x1 = kx, y1 = ky - S * .23, cx = W * (k.t % 2 ? .82 : .18), cy = H * .3;
        const q = vlieg, bx = (1 - q) * (1 - q) * x0 + 2 * (1 - q) * q * cx + q * q * x1, by = (1 - q) * (1 - q) * y0 + 2 * (1 - q) * q * cy + q * q * y1;
        if(vlieg < 1){ ctx.globalCompositeOperation = "lighter"; licht(ctx, bx, by, S * .06, GOUD, .95); licht(ctx, bx, by, S * .02, WIT, 1); ctx.globalCompositeOperation = "source-over";
          if(!pauze){ sctx.fillStyle = rgba(GOUD, .8); sctx.beginPath(); sctx.arc(bx, by, 3, 0, 6.283); sctx.fill(); if(Math.random() < .6) vonken.push({x: bx, y: by, vx: (Math.random() - .5) * 40, vy: (Math.random() - .5) * 40, l: 1, r: 1, kl: GOUD, g: 20, d: 1.2, rem: .97}); } }
        if(vlieg >= 1 && !k.in){ k.in = true; ring(x1, y1, GOUD, S * .2, .8); vonk(x1, y1, GOUD, 40, 140, {hoek: -1.57, spreid: 2.5, g: 60}); }
      }
    });

    // ---- aftellen: pulsringen vanuit het jaartal ----
    const at = t - T.aftel;
    if(at >= 0 && at < 10){ const n = 10 - Math.floor(at), f = at % 1; aftel.textContent = String(n);
      aftel.style.opacity = (sm(0, .12, f) * (1 - sm(.7, 1, f))).toFixed(3); aftel.style.transform = "translate(-50%,-50%) scale(" + (rustig ? 1 : 1.35 - .35 * sm(0, .35, f)).toFixed(3) + ")";
      if(!pauze && f < dt * 1.5 && at > .05) ring(W / 2, H * .42, n <= 3 ? GOUD : WARM, S * (.45 + (10 - n) * .03), 1); }
    else if(aftel.style.opacity !== "0") aftel.style.opacity = "0";
    // ---- middernacht: flits, schokgolf, vuurwerkfinale, confetti ----
    if(t >= M && !jfMid){ jfMid = true; if(!pauze){
      if(!rustig){ flits.classList.remove("aan"); void flits.offsetWidth; flits.classList.add("aan"); ring(W / 2, H * .42, WIT, Math.max(W, H) * .9, 1.6); ring(W / 2, H * .42, GOUD, Math.max(W, H) * .6, 1.2); }
      for(let i = 0; i < (rustig ? 3 : 7); i++) lanceer(W * (.1 + i * .8 / 6), H * (.08 + Math.random() * .22), ["pioen", "wilg", "ring", "glitter"][i % 4]);
      if(!rustig) for(let i = 0; i < 160; i++) confetti.push({x: Math.random() * W, y: -Math.random() * H * .6, vy: 40 + Math.random() * 70, vx: (Math.random() - .5) * 30, r: Math.random() * 6.28, vr: (Math.random() - .5) * 8, kl: Math.random() < .6 ? GOUD : KL[Math.floor(Math.random() * KL.length)], s: 2 + Math.random() * 3}); } }
    if(t < M - .1) jfMid = false;
    if(t >= volgendePijl && t > M + .3 && (fase === "film" || t < T.wens + 30)){
      const druk = t < T.wens; const n = druk && Math.random() < .3 ? 2 : 1;
      for(let k = 0; k < n; k++) lanceer(W * (.1 + Math.random() * .8), H * (.06 + Math.random() * .3));
      volgendePijl = t + (rustig ? 1.8 + Math.random() : druk ? .3 + Math.random() * .45 : 1.6 + Math.random() * 1.8);
    }
    if(t < M) volgendePijl = M + .3;
    // hemel licht op bij elke knal
    if(hemelLicht > .01){ if(!rustig){ ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = rgba(hemelKl, .07 * hemelLicht); ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "source-over"; } hemelLicht *= Math.pow(.05, dt); }
    for(let k = pijlen.length - 1; k >= 0; k--){ const r = pijlen[k]; if(!pauze){ r.vy += 260 * dt; r.x += r.vx * dt; r.y += r.vy * dt; if(Math.random() < .7) vonken.push({x: r.x, y: r.y, vx: (Math.random() - .5) * 20, vy: 30, l: .7, r: 1, kl: WARM, g: 40, d: 1.4, rem: .95}); }
      if(r.vy >= -30 || r.y <= r.hoog){ pijlen.splice(k, 1); spat(r); continue; }
      sctx.strokeStyle = "rgba(255,225,180,.85)"; sctx.lineWidth = 1.8; sctx.beginPath(); sctx.moveTo(r.px == null ? r.x : r.px, r.py == null ? r.y + 6 : r.py); sctx.lineTo(r.x, r.y); sctx.stroke(); r.px = r.x; r.py = r.y; }
    for(let k = vonken.length - 1; k >= 0; k--){ const p = vonken[k];
      if(!pauze){ p.vy += (p.g || 0) * dt; const rem = Math.pow(p.rem || .99, dt * 60); p.vx *= rem; p.vy *= rem; p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt * p.d; }
      if(p.l <= 0){ vonken.splice(k, 1); continue; }
      const a = p.fl ? (Math.random() < .5 ? p.l : p.l * .15) : p.l;
      sctx.fillStyle = rgba(p.kl, a * .95); sctx.beginPath(); sctx.arc(p.x, p.y, p.r * (.5 + p.l), 0, 6.283); sctx.fill(); }
    for(let k = ringen.length - 1; k >= 0; k--){ const g = ringen[k]; if(!pauze) g.l += dt / g.duur; if(g.l >= 1){ ringen.splice(k, 1); continue; }
      if(g.zacht){ const r = g.max * (.25 + .75 * g.l), a = .4 * Math.sin(g.l * 3.14); const gr = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, r); gr.addColorStop(0, rgba(g.kl, a)); gr.addColorStop(1, rgba(g.kl, 0)); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = gr; ctx.fillRect(g.x - r, g.y - r, r * 2, r * 2); ctx.globalCompositeOperation = "source-over"; continue; }
      const e = 1 - Math.pow(1 - g.l, 3); sctx.strokeStyle = rgba(g.kl, (1 - g.l) * .5); sctx.lineWidth = 1.5 + 4 * (1 - g.l); sctx.beginPath(); sctx.arc(g.x, g.y, g.max * e, 0, 6.283); sctx.stroke(); }
    // sporen-laag op het beeld
    ctx.globalCompositeOperation = "lighter"; ctx.drawImage(spoorCv, 0, 0, W, H); ctx.globalCompositeOperation = "source-over";
    // confetti
    for(let k = confetti.length - 1; k >= 0; k--){ const c = confetti[k]; if(!pauze){ c.y += c.vy * dt; c.x += (c.vx + Math.sin(t * 2 + c.r) * 20) * dt; c.r += c.vr * dt; } if(c.y > H + 10){ confetti.splice(k, 1); continue; }
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.r); ctx.fillStyle = rgba(c.kl, .6 + .4 * Math.abs(Math.sin(c.r * 2))); ctx.fillRect(-c.s, -c.s * .4, c.s * 2, c.s * .8 * Math.abs(Math.cos(c.r))); ctx.restore(); }
    // sneeuw (voorgrond)
    const snA = (1 - .7 * sm(M - .5, M + 2, t)) * (1 - .6 * warm);
    if(snA > .02){ ctx.fillStyle = "rgba(235,240,255," + (.55 * snA).toFixed(3) + ")"; decor.sneeuw.forEach(s => { if(!pauze){ s.y += s.v * dt; s.x += Math.sin(t * .8 + s.f) * 8 * dt; if(s.y > H + 4){ s.y = -4; s.x = Math.random() * W; } } ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill(); }); }

    // ---- wensballonnen: de jouwe groot, overal kleinere die opstijgen ----
    if(t > T.wens - 1){
      if(!pauze && ballonnen.length < (rustig ? 8 : 26) && Math.random() < dt * (rustig ? .8 : 2.2)) ballonnen.push({x: Math.random() * W, y: H + 20, v: 18 + Math.random() * 30, sc: .12 + Math.random() * .22, fl: Math.random() * 6, a: 0});
      for(let k = ballonnen.length - 1; k >= 0; k--){ const b = ballonnen[k]; if(!pauze){ b.y -= b.v * dt; b.x += Math.sin(t * .5 + b.fl) * 6 * dt; b.a = Math.min(1, b.a + dt * .5); } if(b.y < -40){ ballonnen.splice(k, 1); continue; }
        lantaarn(ctx, b.x, b.y, b.sc, b.a * Math.min(1, (b.y + 40) / (H * .4)) * .9, t, b.fl); }
    }
    if(ballon){ if(!pauze) ballon.t += dt; const u = ballon.t / (rustig ? 9 : 12);
      const bx = W / 2 + (rustig ? 0 : Math.sin(ballon.t * .7) * S * .05), by = H * .82 - (H * (rustig ? .45 : .72)) * (1 - Math.pow(1 - Math.min(1, u), 1.6)), sc = 1 - .75 * Math.min(1, u);
      const a = 1 - sm(.8, 1, u);
      if(a > .01) lantaarn(ctx, bx, by, sc, a, t, 0);
      const ta = sm(0, .08, u) * (1 - sm(.42, .6, u));
      if(ta > .01){ ctx.save(); ctx.globalAlpha = ta; ctx.fillStyle = "#fff1d6"; ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 10;
        const fnt = "italic " + Math.round(Math.max(17, S * .05)) + "px Georgia, serif"; regels(wensTekst, Math.min(W * .82, S * .9), fnt).forEach((r, j) => ctx.fillText(r, bx, by + S * .12 * sc + j * S * .065)); ctx.restore(); }
      // de ballon wordt een ster
      if(u > .8 && !ster){ ster = {x: bx, y: by, t: t}; if(!rustig){ ring(bx, by, WARM, S * .12, 1); vonk(bx, by, WARM, 30, 70, {g: 0, d: .8}); } }
      if(fase === "ballon" && u > .85) naarEind(vt("Je wens is bewaard en is nu een ster. In januari en op 1 juli komt hij nog eens terug.", "Your wish has been saved and is now a star. It will come back in January and on 1 July."));
    }
    if(ster){ const a = sm(ster.t, ster.t + 1.2, t), tw = .75 + .25 * Math.sin(t * 3); ctx.globalCompositeOperation = "lighter"; licht(ctx, ster.x, ster.y, S * .05 * tw, WARM, a); licht(ctx, ster.x, ster.y, S * .015, WIT, a);
      ctx.strokeStyle = rgba(WARM, .5 * a * tw); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ster.x - S * .06, ster.y); ctx.lineTo(ster.x + S * .06, ster.y); ctx.moveTo(ster.x, ster.y - S * .06); ctx.lineTo(ster.x, ster.y + S * .06); ctx.stroke(); ctx.globalCompositeOperation = "source-over"; }

    // ---- gloed (bloom): verkleind en weer vergroot over het beeld, zo straalt al het licht ----
    // alleen het felle licht: het beeld twee keer met zichzelf vermenigvuldigen (beeld^4), dan wordt de donkere lucht zwart en blijft het licht over
    const gw = gloedCv.width, gh = gloedCv.height;
    gctx.globalCompositeOperation = "copy"; gctx.drawImage(cv, 0, 0, gw, gh);
    for(let k = 0; k < 2; k++){ gbctx.globalCompositeOperation = "copy"; gbctx.drawImage(gloedCv, 0, 0); gctx.globalCompositeOperation = "multiply"; gctx.drawImage(gloedB, 0, 0); }
    g2ctx.globalCompositeOperation = "copy"; g2ctx.drawImage(gloedCv, 0, 0, gloed2.width, gloed2.height);
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = .55; ctx.drawImage(gloedCv, 0, 0, W, H); ctx.globalAlpha = .75; ctx.drawImage(gloed2, 0, 0, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(voorCv, 0, 0, W, H);

    // ---- teksten ----
    blokken.forEach(b => { const a = sm(b.van, b.van + .9, t) * (1 - sm(b.tot - .9, b.tot, t)); const vorig = b.n.style.opacity; b.n.style.opacity = a.toFixed(3);
      b.n.style.transform = "translate(-50%,-50%) translateY(" + ((1 - sm(b.van, b.van + .9, t)) * 14).toFixed(1) + "px) scale(" + (1 + .03 * sm(b.van, b.tot, t)).toFixed(4) + ")";
      const aan = a > .02; if(aan !== b.aan){ b.aan = aan; b.n.classList.toggle("in", aan); }
      if(a > .5 && !(+vorig > .5)) sr.textContent = b.srT;
      b.n.querySelectorAll(".jfgetal").forEach(g => { const f = sm(b.van + .2, b.van + 1.8, t); g.textContent = String(Math.round(+g.dataset.tot * (1 - Math.pow(1 - f, 3)))); }); });
    // na het vuurwerk: de wens
    if(fase === "film" && t >= T.wens){ fase = "wens"; wensBox.classList.remove("hidden"); sr.textContent = vt("Wat wens je jezelf voor het nieuwe jaar?", "What do you wish for yourself this new year?"); setTimeout(() => { try{ wensIn.focus({preventScroll: true}); }catch(e){} }, 300); }
    requestAnimationFrame(frame);
  };
  let jfMid = false;
  requestAnimationFrame(frame);
  window.__jaar = Object.assign(window.__jaar || {}, {tijd: sec => { filmT = sec; jfMid = sec > T.middernacht; deel.forEach(p => { p.aan = sec > p.t + .3; p.px = null; }); if(muziek) muziek.spring(sec); },
    stand: () => ({t: +filmT.toFixed(1), fase, deeltjes: deel.length, dagen: N, los: LOS, mee: MEE.map(m => m.tekst), vonken: vonken.length})});
}

// knop in de stijl van "Bekijk je reis"
function jaarKnop(jaar, tekst){
  const b = el("button", "primary reisknop"); b.type = "button";
  b.appendChild(el("span", "reisplay", "▶")); b.appendChild(document.createTextNode(tekst || vt("Bekijk jouw jaar ", "Watch your year ") + jaar));
  b.onclick = () => openJaarFilm(jaar); return b;
}
// beginscherm, op de plek van de filmkaart (er komt nooit een tweede kaart bij):
// december: het filmpje van dit jaar; januari: je wens (als je er een hebt), anders het filmpje van vorig jaar;
// vanaf 1 juli (tot je hem wegtikt, uiterlijk eind juli): "Weet je nog wat je jezelf wenste?"
function renderJaarKaart(){
  const weg = document.getElementById("weg"); if(!weg) return;
  let k = document.getElementById("jaarKaart");
  const d = typeof homeNu === "function" ? homeNu() : new Date(), m = d.getMonth() + 1, nuJ = String(d.getFullYear());
  const wens = ((settings.jaarWens || {})[nuJ] || {}).tekst || "";
  let soort = null, jaar = null;
  if(m === 12 && jaarMetGegevens().includes(nuJ)){ soort = "film"; jaar = nuJ; }
  else if(m === 1 && wens){ soort = "wens"; jaar = nuJ; }
  else if(m === 1 && jaarMetGegevens().includes(String(+nuJ - 1))){ soort = "film"; jaar = String(+nuJ - 1); }
  else if(m === 7 && wens && settings.jaarWensJuli !== nuJ){ soort = "juli"; jaar = nuJ; }
  if(!soort){ if(k) k.remove(); return; }
  const sleutel = soort + jaar + wens + (isEn() ? "en" : "nl");   // ook opnieuw bij een andere taal
  if(k && k.dataset.sleutel === sleutel) return;
  if(k) k.remove();
  k = el("div", "jaarkaart"); k.id = "jaarKaart"; k.dataset.sleutel = sleutel;
  if(soort === "film"){
    k.appendChild(el("div", "jaarkaartt", vt("Jouw jaar ", "Your year ") + jaar));
    k.appendChild(el("div", "jaarkaartd", vt("Een filmpje over oud en nieuw: wat je achter je laat, wat je meeneemt en je wens voor het nieuwe jaar.", "A film about New Year: what you leave behind, what you take with you and your wish for the new year.")));
    k.appendChild(jaarKnop(jaar, vt("Bekijk het filmpje", "Watch the film")));
  } else {
    k.appendChild(el("div", "jaarkaartd", soort === "juli" ? vt("Weet je nog wat je jezelf wenste?", "Do you remember what you wished for yourself?") : vt("Jouw wens voor ", "Your wish for ") + jaar));
    k.appendChild(el("div", "jaarwens", "“" + wens + "”"));
    const r = el("div", "jaarwensrij");
    if(soort === "juli"){ const b = el("button", "linkbtn", vt("Mooi, dank je", "Lovely, thanks")); b.type = "button";
      b.onclick = async () => { settings.jaarWensJuli = jaar; renderJaarKaart(); await saveSettingsNow(); }; r.appendChild(b); }
    else if(jaarMetGegevens().includes(String(+jaar - 1))){ const b = el("button", "linkbtn", vt("Bekijk het filmpje nog eens", "Watch the film again")); b.type = "button"; b.onclick = () => openJaarFilm(String(+jaar - 1)); r.appendChild(b); }
    if(r.children.length) k.appendChild(r);
  }
  weg.parentNode.insertBefore(k, weg);
}
// Eerdere dagen: een knop per jaar (hooguit drie)
function jaarKnoppen(){
  const jaren = jaarMetGegevens().slice(0, 3); if(!jaren.length) return null;
  const rij = el("div", "jaarknoppen"); jaren.forEach(j => rij.appendChild(jaarKnop(j))); return rij;
}
window.__jaar = {open: j => openJaarFilm(j), gegevens: j => jaarGegevens(j), tags: j => jaarKeytags(String(j))};
