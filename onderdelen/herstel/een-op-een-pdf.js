// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- samenvatting voor de 1-op-1 (PDF) ----------
// Periode: de 7 dagen tot en met de dag vóór de volgende 1-op-1 (talkPeriode in een-op-een.js).
// Kort en bruikbaar voor de begeleider (geen losse dagbeschouwingen erachter): kop, "In één oogopslag", "Hoe ging mijn week"
// (ik-tekst met de week ervoor erbij), "Wat ik wil bespreken", "Moeilijke momenten" (alleen zware dagen, met een paar zinnen
// uit wat ik schreef en wat hielp), "Waar ik op terug wil komen" (vraag 9 en 8), "Wat valt op", de weektabel en weekdoelen.
// Slaap zonder uren: wie 's nachts wakker lag, sliep minder dan de tijd tussen naar bed en opstaan.
// Ontwerp "Hemel" van de dagbeschouwing (dag-ontwerp.js / dag-pdf.js): lucht met titel en kaartjes bovenaan, kopjes met een nummerbolletje
// aan een gouden lijn, nachtblauw en goud, sierletter Fraunces, zonsopkomst aan het eind. Geen themakleur meer (dus ook geen gekleurde balkjes).
async function talkSamenvattingPdf(){
  const [van, tot] = talkPeriode();
  const map = {}; local.days().forEach(e => { if(e && e.date) map[e.date] = e; });
  if(typeof entry !== "undefined" && entry && entry.date) map[entry.date] = entry;
  const dagen = []; for(let k = van; k <= tot; k = addDaysKey(k, 1)) dagen.push(k);
  const ing = dagen.filter(k => map[k] && hasContent(map[k])).map(k => map[k]);
  const cijfers = ing.map(patCijfer).filter(x => x != null), gem = patGem(cijfers);
  const meet = dagen.reduce((s, k) => s + (map[k] ? meetBezoekenVan(map[k]) : 0), 0);
  const kl = settings.kleuren || {}, slaap = {goed: 0, matig: 0, slecht: 0};
  dagen.forEach(k => { const s = map[k] ? slaapKwaliteit(map[k]) : ""; if(slaap[s] != null) slaap[s]++; });
  const nx = talkVolgendeDatum();

  const W = 595.28, H = 841.89, PX = .75, XL = 42, XR = W - 42, TLX = 55.5, CX = 84, CW = XR - CX, BOTTOM = 46;
  const NAVY = [.110, .137, .278], NAVY2 = [.173, .208, .439], GOUD = [.788, .592, .227], GOUD2 = [.906, .761, .478], INK = [.165, .188, .271], MUT = [.420, .443, .525], SEP = [.902, .910, .941], WHITE = [1, 1, 1];
  const RAND = [.878, .890, .937], VLAK = [.969, .973, .988], VLAKG = [.984, .953, .890];
  const ZK = {groen: [0.231, 0.541, 0.341], oranje: [0.824, 0.478, 0.122], rood: [0.776, 0.157, 0.157]};
  const SOFT = c => c.map(v => v + (1 - v) * 0.86);
  const f = v => v.toFixed(2), col = c => c.map(v => v.toFixed(3)).join(" "), tw = hemelTw;
  const jaar = tot.slice(0, 4), periode = dayMonth(van) + " – " + dayMonth(tot);

  // plaatjes in het ontwerp van de dagbeschouwing: lucht met titel en kaartjes, strook boven een vervolgpagina, zonsopkomst
  const laag = dagLaag({date: todayKey(), updated: Date.now()}), dc = daysClean(tot), naam = (settings.naam || "").trim();
  const kaartjes = [{groot: gem != null ? nl1(gem) : "–", titel: vt("Gemiddeld cijfer", "Average score"), sub: ing.length + vt(" van de 7 dagen ingevuld", " of 7 days filled in")}];
  if(dc !== null) kaartjes.push({groot: String(dc), titel: dc === 1 ? vt("Dag clean", "Day clean") : vt("Dagen clean", "Days clean"), sub: settings.since ? vt("sinds ", "since ") + doDatum(settings.since) : ""});
  kaartjes.push({groot: String(meet), titel: meet === 1 ? vt("Meeting", "Meeting") : vt("Meetings", "Meetings"), sub: vt("bezocht deze week", "attended this week")});
  const zaad = {date: tot};
  const [kop, strook, slot] = await Promise.all([
    dagKopCanvas(zaad, 2.2, {F: null, laag, kaartjes, dag: vt("Mijn week", "My week"), datum: cap(periode) + " " + jaar,
      kick: (vt("Samenvatting 1-op-1", "1-to-1 summary") + (naam ? " · " + naam : "")).toUpperCase(),
      onder: nx ? vt("Voor mijn 1-op-1 op ", "For my 1-to-1 on ") + parseKey(nx).toLocaleDateString(locale(), {weekday: "long", day: "numeric", month: "long"}) : vt("Eén dag tegelijk", "One day at a time")}),
    dagStrookCanvas(zaad, 2.2, {laag, titel: vt("Mijn week ", "My week ") + periode}),
    dagSlotCanvas(zaad, 2.2, vt("Eén dag tegelijk.", "One day at a time."))]);
  const IM = [kop, strook, slot].map(c => ({w: c.width, h: c.height, data: doBin(c, true)}));

  const pages = []; let ops = [], y = 0, pg = null, inS = false, nr = 0;
  const txt = (s, x, yy, size, font, c, sp) => ops.push(col(c || INK) + " rg BT /" + font + " " + size + " Tf " + (sp ? sp + " Tc " : "") + f(x) + " " + f(yy) + " Td (" + pesc(s) + ") Tj " + (sp ? "0 Tc " : "") + "ET");
  const T = (s, x, yy, size, font, c, sp) => txt(cp1252(s), x, yy, size, font, c, sp);
  const rpad = (x, yy, w, h, rd) => { rd = Math.min(rd, h / 2, w / 2); const k = 0.5523 * rd; return [f(x+rd)+" "+f(yy)+" m", f(x+w-rd)+" "+f(yy)+" l", f(x+w-rd+k)+" "+f(yy)+" "+f(x+w)+" "+f(yy+rd-k)+" "+f(x+w)+" "+f(yy+rd)+" c", f(x+w)+" "+f(yy+h-rd)+" l", f(x+w)+" "+f(yy+h-rd+k)+" "+f(x+w-rd+k)+" "+f(yy+h)+" "+f(x+w-rd)+" "+f(yy+h)+" c", f(x+rd)+" "+f(yy+h)+" l", f(x+rd-k)+" "+f(yy+h)+" "+f(x)+" "+f(yy+h-rd+k)+" "+f(x)+" "+f(yy+h-rd)+" c", f(x)+" "+f(yy+rd)+" l", f(x)+" "+f(yy+rd-k)+" "+f(x+rd-k)+" "+f(yy)+" "+f(x+rd)+" "+f(yy)+" c"].join(" "); };
  const vlak = (x, yy, w, h, rd, vul, rand, dik) => ops.push(col(vul) + " rg " + (rand ? col(rand) + " RG " + (dik || .6) + " w " : "") + rpad(x, yy, w, h, rd) + (rand ? " B" : " f"));
  const randje = (x, yy, w, h, rd, c, dik) => ops.push(col(c) + " RG " + (dik || .8) + " w " + rpad(x, yy, w, h, rd) + " S");
  const circle = (cx, cy, rd, c) => { const k = 0.5523 * rd; ops.push(col(c) + " rg " + f(cx+rd)+" "+f(cy)+" m "+f(cx+rd)+" "+f(cy+k)+" "+f(cx+k)+" "+f(cy+rd)+" "+f(cx)+" "+f(cy+rd)+" c "+f(cx-k)+" "+f(cy+rd)+" "+f(cx-rd)+" "+f(cy+k)+" "+f(cx-rd)+" "+f(cy)+" c "+f(cx-rd)+" "+f(cy-k)+" "+f(cx-k)+" "+f(cy-rd)+" "+f(cx)+" "+f(cy-rd)+" c "+f(cx+k)+" "+f(cy-rd)+" "+f(cx+rd)+" "+f(cy-k)+" "+f(cx+rd)+" "+f(cy)+" c f"); };
  const hline = (x1, x2, yy, c, w) => ops.push(col(c) + " RG " + (w || 0.7) + " w " + f(x1) + " " + f(yy) + " m " + f(x2) + " " + f(yy) + " l S");
  const midden = (s, cx, yy, size, font, c) => { const b = cp1252(s); txt(b, cx - tw(b, size, font) / 2, yy, size, font, c); };
  const img = (n, x, yy, w, h) => ops.push("q " + f(w) + " 0 0 " + f(h) + " " + f(x) + " " + f(yy) + " cm /" + n + " Do Q");
  // labeltje met gouden randje en kleine hoofdletters (zoals het gekozen antwoord in de dagbeschouwing); geeft de breedte terug
  const label = (s, xr, yy, c) => { const b = cp1252(String(s).toUpperCase()), w = tw(b, 7, "F2") + b.length * .6 + 16; randje(xr - w, yy - 14, w, 14, 7, c || GOUD2); txt(b, xr - w + 8, yy - 9.6, 7, "F2", c ? c : GOUD, .6); return w; };
  // gouden lijn langs de nummers: pas aan het eind van een pagina bekend, daarom achteraf onder de bolletjes gezet
  const eindLijn = () => { if(pg && pg.top !== null && pg.bot !== null && pg.bot < pg.top) pg.ops.splice(pg.idx, 0, col(GOUD2) + " RG 1.5 w " + f(TLX) + " " + f(pg.top) + " m " + f(TLX) + " " + f(pg.bot) + " l S"); };
  const newPage = first => {
    eindLijn();
    ops = []; pg = {ops, top: null, bot: null, idx: 0}; pages.push(pg);
    if(first){ img("Im1", 0, H - DO_KOP_H * PX, W, DO_KOP_H * PX); y = H - DO_KOP_H * PX - 14; }
    else { img("Im2", 0, H - 86 * PX, W, 86 * PX); y = H - 86 * PX - 26; if(inS) pg.top = y; }
    pg.idx = ops.length;
  };
  const ruimte = h => { if(y - h < BOTTOM){ if(inS) pg.bot = y; newPage(false); } };
  const sluit = () => { if(inS){ pg.bot = y - 4; inS = false; } };
  // kopje met een nummerbolletje aan de gouden lijn (zoals de vragen in de dagbeschouwing); sub = labeltje rechts
  // nodig = ruimte voor het kopje plus het begin van de inhoud (kopje nooit los onderaan)
  const sectie = (titel, sub, nodig) => {
    sluit();
    if(nr > 0){ y -= 7; if(y - (nodig || 70) > BOTTOM) hline(CX, XR, y, SEP); y -= 13; }
    ruimte(nodig || 70);
    nr++;
    const cy = y - 8.6;
    circle(TLX, cy, 17.2, [.905, .816, .652]); circle(TLX, cy, 16.4, WHITE); circle(TLX, cy, 13.5, NAVY);
    const num = String(nr); txt(num, TLX - tw(num, 12, "F4") / 2, cy - 4.2, 12, "F4", GOUD2);
    if(pg.top === null) pg.top = cy;
    const lw = sub ? label(sub, XR, y - 2) : 0;
    const tl = hemelWrap(titel, 12.5, "F4", CW - (lw ? lw + 10 : 0));
    tl.forEach((l, j) => txt(l, CX, y - 13 - j * 16, 12.5, "F4", NAVY));
    y -= tl.length * 16 + 10;
    inS = true;
  };
  const scoreKleur = n => n == null ? MUT : n >= 7 ? ZK.groen : n >= 5 ? ZK.oranje : ZK.rood;
  const dagKort = k => parseKey(k).toLocaleDateString(locale(), {weekday: "short", day: "numeric", month: "short"}).replace(/\./g, "");

  // ---- pagina 1: lucht met titel en kaartjes, daaronder een korte uitleg (zoals de dagbeschouwing) ----
  newPage(true);
  hemelWrap(vt("Een korte samenvatting van mijn week, gemaakt uit mijn dagbeschouwingen, voor het gesprek met mijn begeleider. Gemaakt op ", "A short summary of my week, made from my daily reflections, for the conversation with my sponsor or counselor. Made on ") + dayMonth(todayKey()) + ".", 8.5, "F3", XR - XL)
    .forEach(l => { txt(l, XL, y - 8.5, 8.5, "F3", MUT); y -= 12; });
  y -= 10;

  // ---- hulpjes: korte stukjes uit wat je schreef ----
  // vrije tekst van een vraag (zonder het "ja/nee"-label en zonder knopjes), ingekort tot max tekens
  const vrij = (qid, e, max) => {
    const q = QUESTIONS.find(x => x.id === qid); if(!q) return "";
    const a = e.answers && e.answers[qid], tx = ((a && a.text) || "").trim();
    if([q.noText, q.noTextEn, q.yesText, q.yesTextEn].indexOf(tx) >= 0) return "";
    // alleen eigen zinnen: geen kopjes/vragen (eindigen op "?") en niet "Ik geef deze dag een …"
    let s = answerLines(q, e).filter(l => l.k === "text").map(l => l.t.trim()).filter(t => t && !/\?$/.test(t) && !(typeof SCORE_RX !== "undefined" && SCORE_RX.test(t))).join(" ");
    if(max && s.length > max){ s = s.slice(0, max); s = s.slice(0, Math.max(s.lastIndexOf(" "), max - 20)) + "…"; }
    return s;
  };
  const knopjes = (qid, e, i) => picked(e, qid, i).map(x => vItem(x));
  const stats = keys => {
    const ii = keys.filter(k => map[k] && hasContent(map[k])).map(k => map[k]), cc = ii.map(patCijfer).filter(x => x != null);
    return {n: ii.length, gem: patGem(cc), trek: ii.filter(e => hadIt(e, "q5")).length, trig: ii.filter(e => hadIt(e, "q6")).length, meet: keys.reduce((s, k) => s + (map[k] ? meetBezoekenVan(map[k]) : 0), 0)};
  };
  const nu7 = stats(dagen), vorig = stats(dagen.map(k => addDaysKey(k, -7)));
  const dagLang = k => parseKey(k).toLocaleDateString(locale(), {weekday: "long"});
  const alinea = (s, size, c) => { hemelWrap(s, size || 10, "F1", CW).forEach(l => { ruimte(14.5); txt(l, CX, y - 10, size || 10, "F1", c || INK); y -= 14.5; }); };
  // regel met een vet woordje vooraan ("Trigger: ...") over meerdere regels; x0 = links, w = breedte
  const metKop = (kopje, tekst, x0, w, size, kc, c, lh) => {
    const rg = hemelWrap(kopje + tekst, size, "F1", w), kb = cp1252(kopje);
    rg.forEach((l, i) => { ruimte(lh); if(i === 0 && l.indexOf(kb) === 0){ txt(kb, x0, y - size, size, "F2", kc); txt(l.slice(kb.length), x0 + tw(kb, size, "F2"), y - size, size, "F1", c); } else txt(l, x0, y - size, size, "F1", c); y -= lh; });
  };

  // ---- in één oogopslag ----
  sectie(vt("In één oogopslag", "At a glance"), null, 150);
  {
    const trek = nu7.trek, trig = nu7.trig;
    const kleurN = {groen: 0, oranje: 0, rood: 0}; dagen.forEach(k => { if(kleurN[kl[k]] != null) kleurN[kl[k]]++; });
    const tegels = [
      [gem != null ? nl1(gem) : "–", vt("gemiddeld cijfer", "average score"), gem != null ? scoreKleur(gem) : MUT],
      [ing.length + "/7", vt("dagen ingevuld", "days filled in"), NAVY],
      [String(meet), meet === 1 ? vt("meeting bezocht", "meeting attended") : vt("meetings bezocht", "meetings attended"), NAVY],
      [String(trek), trek === 1 ? vt("dag met trek", "day with cravings") : vt("dagen met trek", "days with cravings"), trek ? ZK.oranje : ZK.groen],
      [String(trig), trig === 1 ? vt("dag met triggers", "day with triggers") : vt("dagen met triggers", "days with triggers"), trig ? ZK.oranje : ZK.groen],
      [slaap.goed + slaap.matig + slaap.slecht ? String(slaap.goed) + "/" + (slaap.goed + slaap.matig + slaap.slecht) : "–", vt("nachten goed geslapen", "nights slept well"), slaap.slecht ? ZK.oranje : slaap.goed + slaap.matig ? NAVY : MUT]
    ];
    const gap = 8, n = 3, bw = (CW - (n - 1) * gap) / n, bh = 50;
    tegels.forEach(([g, l, c], i) => {
      const x = CX + (i % n) * (bw + gap), yy = y - Math.floor(i / n) * (bh + gap);
      vlak(x, yy - bh, bw, bh, 9, WHITE, RAND, .7);
      T(g, x + 13, yy - 25, 19, "F4", c);
      T(l, x + 13, yy - 40, 8.5, "F1", INK);
    });
    y -= 2 * bh + gap + 8;
    if(kleurN.groen + kleurN.oranje + kleurN.rood){
      let x = CX; T(vt("Stoplicht:", "Traffic light:"), x, y - 10, 9, "F1", MUT); x += tw(cp1252(vt("Stoplicht:", "Traffic light:")), 9, "F1") + 10;
      [["groen", vt("groen", "green")], ["oranje", vt("oranje", "orange")], ["rood", vt("rood", "red")]].forEach(([z, l]) => {
        circle(x + 4.5, y - 7, 4.5, ZK[z]); const s = kleurN[z] + "x " + l; T(s, x + 13, y - 10, 9, "F1", INK); x += 24 + tw(cp1252(s), 9, "F1");
      });
      y -= 16;
    }
  }

  // ---- hoe ging mijn week: korte tekst in de ik-vorm, uit de dagbeschouwingen, met de week ervoor erbij ----
  if(ing.length){
    sectie(vt("Hoe ging mijn week", "How my week went"));
    const z = [];
    const vg = (a, b) => b ? vt(" (vorige week " + a + ")", " (last week " + a + ")") : "";   // b = de week ervoor heeft gegevens
    z.push(vt("Ik heb " + ing.length + " van de 7 dagen mijn dagbeschouwing ingevuld.", "I filled in my daily reflection on " + ing.length + " of the 7 days."));
    if(gem != null){
      const lijst = ing.filter(e => patCijfer(e) != null);
      const laag2 = lijst.reduce((a, e) => patCijfer(e) < patCijfer(a) ? e : a, lijst[0]), hoog = lijst.reduce((a, e) => patCijfer(e) > patCijfer(a) ? e : a, lijst[0]);
      let s = vt("Mijn gemiddelde cijfer was een " + nl1(gem), "My average score was " + nl1(gem)) + vg(vorig.gem != null ? nl1(vorig.gem) : "", vorig.gem != null) + ".";
      if(lijst.length > 1 && patCijfer(hoog) !== patCijfer(laag2)) s += vt(" Mijn beste dag was " + dagLang(hoog.date) + " (" + patCijfer(hoog) + "), mijn zwaarste dag " + dagLang(laag2.date) + " (" + patCijfer(laag2) + ").", " My best day was " + dagLang(hoog.date) + " (" + patCijfer(hoog) + "), my hardest day " + dagLang(laag2.date) + " (" + patCijfer(laag2) + ").");
      z.push(s);
    }
    if(nu7.trek){
      const metS = ing.filter(e => hadIt(e, "q5") && patSterkte(e)), sterkst = metS.length ? metS.reduce((a, e) => patSterkte(e) > patSterkte(a) ? e : a, metS[0]) : null;
      z.push(vt("Ik had op " + nu7.trek + (nu7.trek === 1 ? " dag" : " dagen") + " trek", "I had cravings on " + nu7.trek + (nu7.trek === 1 ? " day" : " days")) + vg(vorig.trek, vorig.n) + (sterkst ? vt(", het sterkst op " + dagLang(sterkst.date) + " met een " + patSterkte(sterkst) + " uit 10", ", strongest on " + dagLang(sterkst.date) + " at " + patSterkte(sterkst) + " out of 10") : "") + ".");
    } else z.push(vt("Ik heb deze week geen trek gehad", "I had no cravings this week") + vg(vorig.trek, vorig.n) + ".");
    z.push(nu7.trig ? vt("Ik had op " + nu7.trig + (nu7.trig === 1 ? " dag" : " dagen") + " triggers", "I had triggers on " + nu7.trig + (nu7.trig === 1 ? " day" : " days")) + vg(vorig.trig, vorig.n) + "." : vt("Ik heb geen triggers gehad.", "I had no triggers."));
    const confl = ing.filter(e => hadIt(e, "q3")).length;
    if(confl) z.push(vt("Ik had op " + confl + (confl === 1 ? " dag" : " dagen") + " een conflict.", "I had a conflict on " + confl + (confl === 1 ? " day." : " days.")));
    z.push(nu7.meet ? vt("Ik ging " + nu7.meet + " keer naar een meeting", "I went to a meeting " + nu7.meet + (nu7.meet === 1 ? " time" : " times")) + vg(vorig.meet, vorig.n) + "." : vt("Ik ben deze week niet naar een meeting geweest.", "I did not go to a meeting this week."));
    const nSl = slaap.goed + slaap.matig + slaap.slecht;
    if(nSl) z.push(vt("Ik sliep " + slaap.goed + " van de " + nSl + " nachten goed", "I slept well " + slaap.goed + " of " + nSl + " nights") + (slaap.slecht ? vt(" en " + slaap.slecht + (slaap.slecht === 1 ? " nacht" : " nachten") + " slecht", " and badly " + slaap.slecht + (slaap.slecht === 1 ? " night" : " nights")) : "") + ".");
    alinea(z.join(" "));
  }

  // ---- vorige keer besproken: punten die ik de afgelopen twee weken heb afgevinkt, met de afspraak en het weekdoel ----
  const besproken = (settings.talk || []).filter(t => t.done && t.done >= addDaysKey(van, -14) && t.done <= tot).sort((a, b) => a.done < b.done ? -1 : 1);
  if(besproken.length){
    sectie(vt("Vorige keer besproken", "Discussed last time"), null, 90);
    const doelVan = t => { let g = null; for(let k = mondayOf(t.done); k <= tot; k = addDaysKey(k, 7)){ const x = weekData(k).goals.find(z => z.text === t.text); if(x) g = x; } return g; };
    besproken.forEach(t => {
      const regels = hemelWrap(t.text, 10, "F2", CW - 24), extra = [];
      if((t.afspraak || "").trim()) extra.push([vt("Afspraak: ", "Agreed: "), t.afspraak.trim(), INK]);
      if(t.alsDoel){ const g = doelVan(t); extra.push([vt("Weekdoel: ", "Weekly goal: "), g && g.done ? vt("gelukt", "done") : vt("nog niet gelukt", "not done yet"), g && g.done ? ZK.groen : ZK.oranje]); }
      ruimte(regels.length * 14.5 + 4);
      { const cx = CX + 7, cy = y - 6.5; circle(cx, cy, 7, GOUD); ops.push("1 1 1 RG 1.5 w 1 J 1 j " + f(cx - 3.2) + " " + f(cy) + " m " + f(cx - .8) + " " + f(cy - 2.4) + " l " + f(cx + 3.2) + " " + f(cy + 2.4) + " l S"); }   // vinkje (✓ zit niet in het PDF-lettertype)
      regels.forEach((r, j) => { if(j) ruimte(14.5); txt(r, CX + 22, y - 10, 10, "F2", NAVY); y -= 14.5; });
      extra.forEach(([k, v, c]) => metKop(k, v, CX + 22, CW - 22, 9, MUT, c, 13));
      y -= 6;
    });
  }

  // ---- wat ik wil bespreken ----
  const open = (settings.talk || []).filter(t => !t.done).sort((a, b) => (b.prio ? 1 : 0) - (a.prio ? 1 : 0));
  sectie(vt("Wat ik wil bespreken", "What I want to discuss"));
  if(!open.length){ T(vt("Geen open punten.", "No open points."), CX, y - 10, 10, "F1", MUT); y -= 16; }
  open.forEach((t, i) => {
    const lb = t.prio ? cp1252(vt("BELANGRIJK", "IMPORTANT")) : "", lw = lb ? tw(lb, 7, "F2") + lb.length * .6 + 16 : 0;
    const regels = hemelWrap(t.text, 10, t.prio ? "F2" : "F1", CW - 24 - (lw ? lw + 8 : 0));
    ruimte(regels.length * 14.5 + 4);
    circle(CX + 7, y - 6.5, 7, t.prio ? VLAKG : [.945, .949, .973]); midden(String(i + 1), CX + 7, y - 9.6, 8.5, "F2", t.prio ? GOUD : NAVY2);
    if(t.prio) label(vt("belangrijk", "important"), XR, y - .5);
    regels.forEach((r, j) => txt(r, CX + 22, y - 10 - j * 14.5, 10, t.prio ? "F2" : "F1", INK));
    y -= regels.length * 14.5 + 5;
  });

  // ---- moeilijke momenten: alleen de zware dagen, met een paar zinnen uit wat ik die dag schreef ----
  const zwaar = ing.filter(e => hadIt(e, "q5") || hadIt(e, "q6") || hadIt(e, "q3") || (patCijfer(e) != null && patCijfer(e) <= 5) || kl[e.date] === "rood");
  if(zwaar.length){
    sectie(vt("Moeilijke momenten", "Difficult moments"), vt("uit mijn dagbeschouwingen", "from my daily reflections"), 150);
    zwaar.forEach(e => {
      const n = patCijfer(e), lab = [];
      if(hadIt(e, "q5")) lab.push(vt("trek", "cravings") + (patSterkte(e) ? " " + patSterkte(e) + "/10" : ""));
      if(hadIt(e, "q6")) lab.push(vt("trigger", "trigger"));
      if(hadIt(e, "q3")) lab.push(vt("conflict", "conflict"));
      if(kl[e.date] === "rood") lab.push(vt("stoplicht rood", "traffic light red"));
      const regels = [];
      [["q6", vt("Trigger", "Trigger")], ["q5", vt("Trek", "Cravings")], ["q3", vt("Conflict", "Conflict")]].forEach(([q, naam2]) => {
        if(!hadIt(e, q)) return;
        const wat = q === "q6" ? knopjes(q, e, 0) : [], tekst = vrij(q, e, 220);
        const s = [wat.length ? wat.slice(0, 3).join(", ") : "", tekst].filter(Boolean).join(". ");
        if(s) regels.push([naam2 + ": ", s]);
      });
      const hielp = [].concat(hadIt(e, "q5") ? knopjes("q5", e, 2) : [], hadIt(e, "q6") ? knopjes("q6", e, 2) : []).filter((x, i, a) => a.indexOf(x) === i);
      if(hielp.length) regels.push([vt("Wat hielp: ", "What helped: "), hielp.slice(0, 4).join(", ")]);
      if(!regels.length && n != null && n <= 5){ const w = vrij("q12", e, 200) || vrij("q1", e, 200); if(w) regels.push([vt("Wat ik schreef: ", "What I wrote: "), w]); }
      const IW = CW - 32, blok = regels.map(([k, v]) => hemelWrap(k + v, 9, "F1", IW));
      const h = 30 + blok.reduce((s, b) => s + b.length * 12.5, 0) + 8;
      ruimte(h + 8);   // een kaart nooit over twee pagina's (hooguit een paar regels per dag, dus past altijd)
      vlak(CX, y - h, CW, h, 10, VLAK); vlak(CX, y - h, 4, h, 2, n != null ? scoreKleur(n) : ZK.oranje);
      const dk = cp1252(cap(dagKort(e.date)));
      txt(dk, CX + 18, y - 18, 11.5, "F4", NAVY);
      T((n != null ? vt("cijfer ", "score ") + n + (lab.length ? "  ·  " : "") : "") + lab.join("  ·  "), CX + 18 + tw(dk, 11.5, "F4") + 10, y - 18, 8.5, "F1", MUT);
      let yy = y - 32;
      blok.forEach((b, bi) => b.forEach((l, li) => {
        const k = cp1252(regels[bi][0]);
        if(li === 0 && l.indexOf(k) === 0){ txt(k, CX + 18, yy - 9, 9, "F2", INK); txt(l.slice(k.length), CX + 18 + tw(k, 9, "F2"), yy - 9, 9, "F1", INK); }
        else txt(l, CX + 18, yy - 9, 9, "F1", INK);
        yy -= 12.5;
      }));
      y -= h + 8;
    });
  }

  // ---- waar ik op terug wil komen (vraag 9) en wat beter kon (vraag 8) ----
  const terugKomen = ing.filter(e => (e.answers && e.answers.q9 && e.answers.q9.level === "ja")).map(e => [e.date, vrij("q9", e, 260)]).filter(([, s]) => s);
  const beter = tally(ing.map(e => picked(e, "q8", 0)));
  if(terugKomen.length || beter.length){
    sectie(vt("Waar ik op terug wil komen", "What I want to come back to"));
    terugKomen.forEach(([k, s]) => { metKop(cap(dagKort(k)) + ": ", s, CX, CW, 10, NAVY2, INK, 14.5); y -= 3; });
    if(beter.length) metKop(vt("Wat beter kon: ", "What could be better: "), beter.slice(0, 5).map(([it, n]) => cap(vItem(it)) + (n > 1 ? " (" + n + "x)" : "")).join(", "), CX, CW, 10, NAVY2, INK, 14.5);
  }

  // ---- wat valt op ----
  const rij = (q, i) => { const qq = QUESTIONS.find(x => x.id === q); return qq && qq.rows && qq.rows[i] ? i : -1; };
  const telLijst = (bronnen) => tally(ing.map(e => [].concat(...bronnen.filter(([q, i]) => rij(q, i) >= 0 && (q !== "q5" && q !== "q6" && q !== "q3" || hadIt(e, q))).map(([q, i]) => picked(e, q, i)))));
  const opvallend = [
    [vt("Triggers", "Triggers"), telLijst([["q6", 0]])],
    [vt("Gevoelens", "Feelings"), telLijst([["q6", 1], ["q3", 1]])],
    [vt("Wat hielp bij trek of triggers", "What helped with cravings or triggers"), telLijst([["q5", 2], ["q6", 2]])],
    [vt("HALT", "HALT"), telLijst([["q6", 3]])],
    [vt("Dankbaar voor", "Grateful for"), telLijst([["q10", 0]])],
    [vt("Wat ging goed", "What went well"), telLijst([["q7", 0]])]
  ].filter(([, l]) => l.length);
  if(opvallend.length){
    sectie(vt("Wat valt op", "What stands out"), vt("hoe vaak in deze 7 dagen", "how often in these 7 days"));
    const KW = 128;
    opvallend.forEach(([titel, lijst]) => {
      const tekst = lijst.slice(0, 5).map(([it, n]) => cap(vItem(it)) + " (" + n + "x)").join(",  ");
      const regels = hemelWrap(tekst, 9.5, "F1", CW - KW), kop2 = hemelWrap(titel.toUpperCase(), 7, "F2", KW - 12);
      const h = Math.max(regels.length * 13.5, kop2.length * 10 + 3);
      ruimte(h + 4);
      kop2.forEach((l, i) => txt(l, CX, y - 9.5 - i * 10, 7, "F2", MUT, .6));
      regels.forEach((r, i) => txt(r, CX + KW, y - 10 - i * 13.5, 9.5, "F1", INK));
      y -= h + 6;
    });
  }

  // ---- de week in beeld: tabel ----
  sectie(vt("De week in beeld", "The week at a glance"), null, 24 * 8 + 50);
  {
    const kol = [[vt("Dag", "Day"), 74], [vt("Cijfer", "Score"), 44], [vt("Slaap", "Sleep"), 88], [vt("Stoplicht", "Light"), 62], [vt("Trek", "Cravings"), 54], [vt("Triggers", "Triggers"), 56], [vt("Meeting", "Meeting"), 0]];
    kol[kol.length - 1][1] = CW - kol.slice(0, -1).reduce((s, k) => s + k[1], 0);
    const rh = 24;
    vlak(CX, y - rh, CW, rh, 7, [.945, .949, .973]);
    let x = CX; kol.forEach(([t, w]) => { T(t.toUpperCase(), x + 8, y - 15, 6.5, "F2", MUT, .5); x += w; });
    y -= rh;
    dagen.forEach((k, r) => {
      const e = map[k], leeg = !(e && hasContent(e)), cy = y - rh / 2;
      if(r % 2) vlak(CX, y - rh, CW, rh, 0, [.980, .982, .992]);
      let x = CX;
      const cel = (fn) => { fn(x, kol[cel.i][1]); x += kol[cel.i][1]; cel.i++; }; cel.i = 0;
      cel((x0) => T(cap(dagKort(k)), x0 + 8, cy - 3.3, 9, "F2", leeg ? MUT : NAVY));
      if(k > todayKey() && leeg){ T(vt("nog niet geweest", "still to come"), x + 8, cy - 3.3, 8.5, "F3", MUT); y -= rh; return; }
      cel((x0) => { const n = e ? patCijfer(e) : null; if(n == null){ T("–", x0 + 8, cy - 3.3, 9, "F1", MUT); return; } circle(x0 + 17, cy, 8.5, scoreKleur(n)); midden(String(n), x0 + 17, cy - 3.2, 8.5, "F2", WHITE); });
      // slaap zonder uren (wakker liggen telt niet mee): nachtrust en hoe vaak wakker
      cel((x0) => { const s = e ? slaapKwaliteit(e) : "", wk = e && e.slaap && e.slaap.wakker; const t = [s ? cap(och(s)) : "", wk && wk !== "0" ? wk + "x " + vt("wakker", "awake") : ""].filter(Boolean).join(", "); T(t || "–", x0 + 8, cy - 3.3, 8.5, "F1", s === "slecht" ? ZK.rood : t ? INK : MUT); });
      cel((x0) => { const z = kl[k]; if(!ZK[z]){ T("–", x0 + 8, cy - 3.3, 9, "F1", MUT); return; } circle(x0 + 13, cy, 5, ZK[z]); T(vt(z, {groen: "green", oranje: "orange", rood: "red"}[z]), x0 + 23, cy - 3.3, 8.5, "F1", INK); });
      cel((x0) => { if(!e || !hadIt(e, "q5")){ T(leeg ? "–" : vt("nee", "no"), x0 + 8, cy - 3.3, 9, "F1", MUT); return; } const st = patSterkte(e); T(st ? st + "/10" : vt("ja", "yes"), x0 + 8, cy - 3.3, 9, "F2", st >= 7 ? ZK.rood : ZK.oranje); });
      cel((x0) => { T(!e || leeg ? "–" : hadIt(e, "q6") ? vt("ja", "yes") : vt("nee", "no"), x0 + 8, cy - 3.3, 9, e && hadIt(e, "q6") ? "F2" : "F1", e && hadIt(e, "q6") ? ZK.oranje : MUT); });
      cel((x0) => { const n = e ? meetBezoekenVan(e) : 0; T(n ? (n > 1 ? n + "x" : vt("ja", "yes")) : "–", x0 + 8, cy - 3.3, 9, n ? "F2" : "F1", n ? ZK.groen : MUT); });
      y -= rh;
    });
    hline(CX, XR, y, RAND);
    y -= 4;
  }

  // ---- weekdoelen ----
  const weken = dagen.map(mondayOf).filter((w, i, a) => a.indexOf(w) === i), doelen = [], terug = [];
  weken.forEach(w => { const d = weekData(w); d.goals.forEach(g => { const o = doelen.find(x => x.text === g.text); if(!o) doelen.push(Object.assign({}, g)); else if(g.done) o.done = g.done; }); if(d.reflect && (d.reflect.how || (d.reflect.text || "").trim())) terug.push(d.reflect); });
  if(doelen.length){
    sectie(vt("Weekdoelen", "Weekly goals"), doelen.filter(g => g.done).length + vt(" van ", " of ") + doelen.length + vt(" gelukt", " done"), 90);
    doelen.forEach(g => {
      const regels = hemelWrap(g.text, 10, "F2", CW - 104), extra = g.stuck && g.stuck.trim() ? hemelWrap(vt("Loop ik tegenaan: ", "Stuck on: ") + g.stuck.trim(), 9, "F1", CW - 104) : [];
      const h = Math.max(30, regels.length * 14 + extra.length * 12.5 + 16);
      ruimte(h + 6);
      vlak(CX, y - h, CW, h, 10, VLAK);
      const c = g.done ? ZK.groen : ZK.oranje, lab = g.done ? vt("Gelukt", "Done") : vt("Nog open", "Still open");
      vlak(CX + 10, y - 8 - 15, 72, 15, 7.5, SOFT(c)); midden(lab, CX + 46, y - 8 - 10.6, 8, "F2", c);
      regels.forEach((r, i) => txt(r, CX + 94, y - 18.5 - i * 14, 10, "F2", NAVY));
      extra.forEach((r, i) => txt(r, CX + 94, y - 18.5 - regels.length * 14 - i * 12.5, 9, "F1", MUT));
      y -= h + 6;
    });
    terug.forEach(r => {
      const how = {goed: vt("Goed gelukt", "Went well"), deels: vt("Deels gelukt", "Partly"), niet: vt("Niet gelukt", "Didn't work")}[r.how] || "";
      metKop(vt("Terugblik: ", "Review: "), [how, (r.text || "").trim()].filter(Boolean).join(". "), CX, CW, 9, NAVY2, MUT, 13);
    });
  }
  sluit(); eindLijn(); pg.top = null;

  // ---- zonsopkomst onderaan de laatste pagina (als er plek is) en voettekst ----
  const slotH = 170 * PX, metSlot = y - 10 > slotH;
  if(metSlot) img("Im3", 0, 0, W, slotH);
  const voet = cp1252((vt("Mijn dag · Samenvatting 1-op-1 · ", "My day · 1-to-1 summary · ") + periode + " " + jaar).toUpperCase());
  pages.forEach((p, i) => {
    ops = p.ops;
    const c = metSlot && i === pages.length - 1 ? [.93, .92, .97] : [.60, .63, .70];
    txt(voet, XL, 16, 7, "F1", c, .5);
    const nr2 = (i + 1) + " / " + pages.length; txt(nr2, XR - tw(nr2, 7, "F1") - nr2.length * .5, 16, 7, "F1", c, .5);
  });
  return hemelPdfBestand(pages.map(p => p.ops), IM, W, H);
}
window.__talkPdf = talkSamenvattingPdf;
