// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- "Jouw jaar": een filmpje van je hele jaar (film/jaar.mp4, speler: filmSpelen in reis-film.js) ----------
// De film gaat door de vier seizoenen (winter, lente, zomer, herfst; december hoort bij winter). Per seizoen:
// de mijlpalen die je toen haalde vliegen voorbij, daarna hoeveel dagbeschouwingen en meetings je in die maanden had,
// en een mooi moment in je eigen woorden (potMomenten, mooie-momenten.js). Geen gegevens in een seizoen: een motiverende zin.
// Aan het eind, bij echt vuurwerk (en vuurwerk van de app erover, in goud en de kleuren van je keytags): de totalen van het jaar
// (dagen clean, dagbeschouwingen, meetings) en "Op naar <volgend jaar>". Bij de intro gaat er ook al een pijl de lucht in.
// Openen: een kaart op het beginscherm van 1 december t/m 31 januari (renderJaarKaart) en knoppen in Eerdere dagen
// (jaarKnoppen), voor elk jaar met minstens JAAR_MIN dagbeschouwingen.
// Zonder film (geen internet, claude.ai zonder toegang) een melding; er is geen 3D-versie van het jaar.
const JAAR_MIN = 7;
const JAAR_DELEN = [   // seizoen, maanden, begin in de film (s)
  {naam: ["Winter", "Winter"], m: [1, 2, 12], film: 11.6},
  {naam: ["Lente", "Spring"], m: [3, 4, 5], film: 23.2},
  {naam: ["Zomer", "Summer"], m: [6, 7, 8], film: 34.8},
  {naam: ["Herfst", "Autumn"], m: [9, 10, 11], film: 46.4}
];
const JAAR_DEEL_LANG = 11.6;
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
// jaren met genoeg dagbeschouwingen (nieuwste eerst)
function jaarMetGegevens(){
  const tel = {}; local.days().forEach(e => { if(e && e.date && hasContent(e)) tel[e.date.slice(0, 4)] = (tel[e.date.slice(0, 4)] || 0) + 1; });
  return Object.keys(tel).filter(j => tel[j] >= JAAR_MIN).sort().reverse();
}
async function jaarGegevens(jaar){
  const map = await allDays(), J = String(jaar);
  const dagen = Object.values(map).filter(e => e && e.date && e.date.slice(0, 4) === J && hasContent(e)).sort((a, b) => a.date < b.date ? -1 : 1);
  const meet = ds => ds.reduce((n, e) => { const pl = meetingPlacesOf(e); return n + (pl === null ? 0 : pl.length || 1); }, 0);
  const delen = JAAR_DELEN.map((d, i) => {
    const ds = dagen.filter(e => d.m.includes(+e.date.slice(5, 7))), m2 = {};
    ds.forEach(e => { m2[e.date] = e; });
    // een mooi moment: liefst dankbaar of trots, niet te lang; vast per jaar (zelfde bij opnieuw kijken)
    const mom = potMomenten(m2).filter(x => x.tekst.length <= 90);
    const voorkeur = mom.filter(x => x.soort !== "goed");
    const pool = voorkeur.length ? voorkeur : mom;
    const moment = pool.length ? pool[(+J + i * 7) % pool.length] : null;
    return {naam: vt(d.naam[0], d.naam[1]), film: d.film, dagen: ds.length, meetings: meet(ds), moment};
  });
  // langste reeks dagen achter elkaar
  let reeks = 0, nu = 0, vorige = null;
  dagen.forEach(e => { nu = vorige && addDaysKey(vorige, 1) === e.date ? nu + 1 : 1; reeks = Math.max(reeks, nu); vorige = e.date; });
  // dagen clean in dit jaar (van je cleandatum of 1 januari tot vandaag of 31 december)
  let clean = 0; const since = settings.since;
  if(since){ const van = since > J + "-01-01" ? since : J + "-01-01", totK = todayKey() < J + "-12-31" ? todayKey() : J + "-12-31";
    if(van <= totK) clean = Math.round((parseKey(totK) - parseKey(van)) / 864e5) + 1; }
  return {dagen: dagen.length, meetings: meet(dagen), delen, reeks, clean, tags: jaarKeytags(J)};
}
async function openJaarFilm(jaar){
  if(reisOpen) return;
  const muziek = typeof reisMuziek === "function" ? reisMuziek() : null;   // meteen, nog binnen de tik (anders geen geluid op de iPhone)
  const geg = await jaarGegevens(jaar);
  const kies = (l, i) => vt(l[i % l.length][0], l[i % l.length][1]);
  const eind = [];
  if(geg.clean) eind.push([geg.clean, vt("dag clean", "day clean"), vt("dagen clean", "days clean")]);
  eind.push([geg.dagen, vt("dagbeschouwing", "daily reflection"), vt("dagbeschouwingen", "daily reflections")]);
  if(geg.meetings) eind.push([geg.meetings, "meeting", "meetings"]);
  try{
    await filmSpelen({
      rf: REIS_FILMS.jaar, haak: {jaar: String(jaar)},
      aria: vt("Jouw jaar ", "Your year ") + jaar,
      introT: vt("Jouw jaar", "Your year"), introD: String(jaar),
      titelT: vt("Jouw jaar ", "Your year ") + jaar, titelDatum: vt("Op naar ", "On to ") + (+jaar + 1) + vt(" · één dag tegelijk", " · one day at a time"),
      eindGetallen: eind,
      vuurwerk: [[255, 214, 140], [255, 150, 200], [170, 140, 255], [120, 220, 255]].concat(geg.tags.map(t => ktFeestKleuren(t.c || "#2f6f62")[0])),
      gegevens: () => Promise.resolve(geg),
      opbouw: (g, T_INTRO) => {
        // per seizoen: eerst de keytags, dan het getal en een mooi moment (of een motiverende zin)
        const VAK = FILM_VLUCHT + 2.6, BLOK = 4.4;
        const plan = g.delen.map((d, i) => {
          const tags = g.tags.filter(t => JAAR_DELEN[i].m.includes(+t.key.slice(5, 7)));
          const blokken = [];
          if(d.dagen > 0){ const gt = [[d.dagen, vt("dagbeschouwing", "daily reflection"), vt("dagbeschouwingen", "daily reflections")]]; if(d.meetings) gt.push([d.meetings, "meeting", "meetings"]); blokken.push({soort: "getal", kop: d.naam, getallen: gt}); }
          if(d.moment) blokken.push({soort: "citaat", kop: shortDate(d.moment.date), tekst: d.moment.tekst});
          if(!blokken.length) blokken.push({soort: "zin", kop: d.naam, tekst: kies(REIS_TEKST.motivatie, +jaar + i)});
          return {tags, blokken, nodig: .4 + tags.length * VAK + blokken.length * BLOK};
        });
        // trager afspelen als een seizoen veel bevat (maximaal 0,6 keer zo snel), anders gewoon op snelheid
        const snel = Math.max(.6, Math.min(1, JAAR_DEEL_LANG / Math.max(...plan.map(p => p.nodig))));
        const op = filmT => T_INTRO + (filmT - T_INTRO) / snel;   // film-tijd → klok-tijd
        const vliegers = [], blokken = [];
        // de nacht aan het begin: één rustige zin, of je langste reeks
        const nachtA = op(T_INTRO) + .6, nachtB = op(JAAR_DELEN[0].film) - .3;
        blokken.push(g.reeks >= 3 ? {soort: "getal", kop: vt("Je langste reeks", "Your longest streak"), getallen: [[g.reeks, vt("dag achter elkaar", "day in a row"), vt("dagen achter elkaar", "days in a row")]], van: nachtA, lang: Math.min(5, nachtB - nachtA)}
                                  : {soort: "zin", tekst: vt("Eén dag tegelijk. Zo zag jouw jaar eruit.", "One day at a time. This was your year."), van: nachtA, lang: Math.min(5, nachtB - nachtA)});
        plan.forEach((p, i) => {
          const a = op(JAAR_DELEN[i].film), b = op(JAAR_DELEN[i].film + JAAR_DEEL_LANG);
          let c = a + .4;
          p.tags.forEach(tg => { vliegers.push({tg, naam: tg.key === settings.since ? vt("Je begin", "Your start") : tg.label, datum: shortDate(tg.key), t: c}); c += VAK; });
          const rest = b - c - .2, n = Math.max(0, Math.min(p.blokken.length, Math.floor(rest / 3.2)));
          const vak = n ? rest / n : 0;
          p.blokken.slice(0, n).forEach((bl, j) => blokken.push(Object.assign(bl, {van: c + j * vak, lang: Math.min(vak - .35, 5)})));
        });
        const T_REIS = (op(REIS_FILMS.jaar.eindVan) - T_INTRO);
        const sr = [vt("Jouw jaar ", "Your year ") + jaar].concat(eind.map(e => e[0] + " " + (e[0] === 1 ? e[1] : e[2]))).join(". ");
        return {T_REIS, vliegers, blokken, sub: kies(REIS_TEKST.compliment, +jaar), sr};
      }
    }, muziek);
  }catch(e){
    if(muziek) muziek.stop();
    toast(vt("Het filmpje van je jaar kan nu niet laden. Probeer het later nog eens (met internet).", "The film of your year can't load right now. Please try again later (with internet)."), true);
  }
}
// knop in de stijl van "Bekijk je reis"
function jaarKnop(jaar, tekst){
  const b = el("button", "primary reisknop"); b.type = "button";
  b.appendChild(el("span", "reisplay", "▶")); b.appendChild(document.createTextNode(tekst || vt("Bekijk jouw jaar ", "Watch your year ") + jaar));
  b.onclick = () => openJaarFilm(jaar); return b;
}
// beginscherm: van 1 december t/m 31 januari een kaart voor het jaar dat (bijna) voorbij is
function renderJaarKaart(){
  const weg = document.getElementById("weg"); if(!weg) return;
  let k = document.getElementById("jaarKaart");
  const d = new Date(), m = d.getMonth() + 1, jaar = String(m === 12 ? d.getFullYear() : d.getFullYear() - 1);
  const tonen = (m === 12 || m === 1) && jaarMetGegevens().includes(jaar);
  if(!tonen){ if(k) k.remove(); return; }
  if(k && k.dataset.jaar === jaar) return;
  if(k) k.remove();
  k = el("div", "jaarkaart"); k.id = "jaarKaart"; k.dataset.jaar = jaar;
  k.appendChild(el("div", "jaarkaartt", vt("Jouw jaar ", "Your year ") + jaar));
  k.appendChild(el("div", "jaarkaartd", vt("Je mijlpalen, je dagbeschouwingen en je mooiste momenten in één filmpje.", "Your milestones, your daily reflections and your best moments in one film.")));
  k.appendChild(jaarKnop(jaar, vt("Bekijk het filmpje", "Watch the film")));
  weg.parentNode.insertBefore(k, weg);
}
// Eerdere dagen: een knop per jaar (hooguit drie)
function jaarKnoppen(){
  const jaren = jaarMetGegevens().slice(0, 3); if(!jaren.length) return null;
  const rij = el("div", "jaarknoppen"); jaren.forEach(j => rij.appendChild(jaarKnop(j))); return rij;
}
window.__jaar = {open: j => openJaarFilm(j), gegevens: j => jaarGegevens(j), tags: j => jaarKeytags(String(j))};
