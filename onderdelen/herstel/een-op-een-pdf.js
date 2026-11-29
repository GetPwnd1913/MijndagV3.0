// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- samenvatting voor de 1-op-1 (PDF) ----------
// Periode: de 7 dagen tot en met de dag vóór de volgende 1-op-1 (talkPeriode in een-op-een.js).
// Kort en bruikbaar voor de begeleider (geen losse dagbeschouwingen erachter): kop, "In één oogopslag", "Hoe ging mijn week"
// (ik-tekst met de week ervoor erbij), "Wat ik wil bespreken", "Moeilijke momenten" (alleen zware dagen, met een paar zinnen
// uit wat ik schreef en wat hielp), "Waar ik op terug wil komen" (vraag 9 en 8), "Wat valt op", de weektabel en weekdoelen.
// Slaap zonder uren: wie 's nachts wakker lag, sliep minder dan de tijd tussen naar bed en opstaan.
// Huisstijl en hulpjes uit dag-pdf.js / dag-word.js: exportTheme, pdfLogo, cp1252, wrap, textW, pesc, answerLines, qTitle, ochtendRegels.
function talkSamenvattingPdf(){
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

  const W = 595.28, H = 841.89, M = 46, CW = W - 2 * M, BOTTOM = 56;
  const TH = exportTheme(), INK = [0.12, 0.16, 0.16], MUT = [0.44, 0.47, 0.46], LINE = [0.87, 0.85, 0.81], WHITE = [1, 1, 1];
  const ZK = {groen: [0.231, 0.541, 0.341], oranje: [0.824, 0.478, 0.122], rood: [0.776, 0.157, 0.157]};
  const SOFT = c => c.map(v => v + (1 - v) * 0.86);
  const f = v => v.toFixed(2), col = c => c.map(v => v.toFixed(3)).join(" ");
  const pages = []; let ops = [], y = 0;
  const txt = (s, x, yy, size, font, c) => ops.push(col(c || INK) + " rg BT /" + font + " " + size + " Tf " + f(x) + " " + f(yy) + " Td (" + pesc(s) + ") Tj ET");
  const T = (s, x, yy, size, font, c) => txt(cp1252(s), x, yy, size, font, c);
  const rrect = (x, yy, w, h, rd, c) => { rd = Math.min(rd, h / 2, w / 2); const k = 0.5523 * rd; ops.push(col(c) + " rg " + [f(x+rd)+" "+f(yy)+" m", f(x+w-rd)+" "+f(yy)+" l", f(x+w-rd+k)+" "+f(yy)+" "+f(x+w)+" "+f(yy+rd-k)+" "+f(x+w)+" "+f(yy+rd)+" c", f(x+w)+" "+f(yy+h-rd)+" l", f(x+w)+" "+f(yy+h-rd+k)+" "+f(x+w-rd+k)+" "+f(yy+h)+" "+f(x+w-rd)+" "+f(yy+h)+" c", f(x+rd)+" "+f(yy+h)+" l", f(x+rd-k)+" "+f(yy+h)+" "+f(x)+" "+f(yy+h-rd+k)+" "+f(x)+" "+f(yy+h-rd)+" c", f(x)+" "+f(yy+rd)+" l", f(x)+" "+f(yy+rd-k)+" "+f(x+rd-k)+" "+f(yy)+" "+f(x+rd)+" "+f(yy)+" c"].join(" ") + " f"); };
  const circle = (cx, cy, rd, c) => { const k = 0.5523 * rd; ops.push(col(c) + " rg " + f(cx+rd)+" "+f(cy)+" m "+f(cx+rd)+" "+f(cy+k)+" "+f(cx+k)+" "+f(cy+rd)+" "+f(cx)+" "+f(cy+rd)+" c "+f(cx-k)+" "+f(cy+rd)+" "+f(cx-rd)+" "+f(cy+k)+" "+f(cx-rd)+" "+f(cy)+" c "+f(cx-rd)+" "+f(cy-k)+" "+f(cx-k)+" "+f(cy-rd)+" "+f(cx)+" "+f(cy-rd)+" c "+f(cx+k)+" "+f(cy-rd)+" "+f(cx+rd)+" "+f(cy-k)+" "+f(cx+rd)+" "+f(cy)+" c f"); };
  const hline = (x1, x2, yy, c, w) => ops.push(col(c) + " RG " + (w || 0.7) + " w " + f(x1) + " " + f(yy) + " m " + f(x2) + " " + f(yy) + " l S");
  const kort = (s, size, bold, maxW) => { let b = cp1252(s); if(textW(b, size, bold) <= maxW) return b; while(b.length && textW(b + "...", size, bold) > maxW) b = b.slice(0, -1); return b + "..."; };
  const midden = (s, cx, yy, size, font, c) => { const b = cp1252(s); txt(b, cx - textW(b, size, font === "F2") / 2, yy, size, font, c); };
  const kopRegel = vt("Samenvatting 1-op-1 · ", "1-to-1 summary · ") + dayMonth(van) + " – " + dayMonth(tot);
  const newPage = first => {
    ops = []; pages.push(ops);
    if(first){ y = H - M; return; }
    T(kopRegel, M, H - 32, 8.5, "F1", MUT); hline(M, M + CW, H - 40, LINE); y = H - 60;
  };
  const ruimte = h => { if(y - h < BOTTOM) newPage(false); };
  const sectie = (titel, sub, nodig) => {   // nodig = ruimte voor het kopje plus het begin van de inhoud (kopje nooit los onderaan)
    ruimte(nodig || 70); y -= 8;
    rrect(M, y - 22, 4, 18, 2, TH.rgb);
    T(titel, M + 12, y - 16, 13, "F2", INK);
    if(sub) T(sub, M + 12 + textW(cp1252(titel), 13, true) + 10, y - 16, 9, "F1", MUT);
    y -= 32;
  };
  const scoreKleur = n => n == null ? MUT : n >= 7 ? ZK.groen : n >= 5 ? ZK.oranje : ZK.rood;
  const dagKort = k => parseKey(k).toLocaleDateString(locale(), {weekday: "short", day: "numeric", month: "short"}).replace(/\./g, "");

  // ---- pagina 1: kop ----
  newPage(true);
  const bandH = 84, dc = daysClean(tot);
  rrect(M, y - bandH, CW, bandH, 12, TH.rgb);
  T(vt("Samenvatting voor mijn 1-op-1", "Summary for my 1-to-1"), M + 22, y - 36, 21, "F2", WHITE);
  T(cap(dayMonth(van)) + " – " + dayMonth(tot) + " " + tot.slice(0, 4), M + 22, y - 58, 11, "F1", WHITE);
  const LS = 50, lx = M + CW - 16 - LS, ltop = y - (bandH - LS) / 2;
  pdfLogo(ops, lx, ltop, LS, rrect, circle);
  if(dc !== null){
    const big = cp1252(String(dc)), small = cp1252(dc === 1 ? vt("dag clean", "day clean") : vt("dagen clean", "days clean")), rx = lx - 14;
    txt(big, rx - textW(big, 24, true), y - 40, 24, "F2", WHITE);
    txt(small, rx - textW(small, 9.5, false), y - 56, 9.5, "F1", WHITE);
  }
  y -= bandH + 12;
  {
    const gap = 10, bw = (CW - 2 * gap) / 3, bh = 42;
    [[vt("NAAM", "NAME"), (settings.naam || "").trim() || "–"], [vt("VOLGENDE 1-OP-1", "NEXT 1-TO-1"), nx ? cap(parseKey(nx).toLocaleDateString(locale(), {weekday: "long", day: "numeric", month: "long"})) : "–"],
     [vt("GEMAAKT OP", "MADE ON"), cap(dayMonth(todayKey()))]].forEach(([k, v], i) => {
      const x = M + i * (bw + gap);
      rrect(x, y - bh, bw, bh, 8, TH.soft);
      T(k, x + 12, y - 14, 7.5, "F2", MUT);
      txt(kort(v, 11.5, true, bw - 24), x + 12, y - 31, 11.5, "F2", INK);
    });
    y -= bh + 10;
  }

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
  const alinea = (s, size, c) => { wrap(s, size || 10.5, false, CW).forEach(l => { ruimte(15); txt(l, M, y - 11, size || 10.5, "F1", c || INK); y -= 15; }); };

  // ---- in één oogopslag ----
  sectie(vt("In één oogopslag", "At a glance"));
  {
    const trek = nu7.trek, trig = nu7.trig;
    const kleurN = {groen: 0, oranje: 0, rood: 0}; dagen.forEach(k => { if(kleurN[kl[k]] != null) kleurN[kl[k]]++; });
    const tegels = [
      [gem != null ? nl1(gem) : "–", vt("gemiddeld cijfer", "average score"), scoreKleur(gem)],
      [ing.length + "/7", vt("dagen ingevuld", "days filled in"), TH.rgb],
      [String(meet), meet === 1 ? vt("meeting bezocht", "meeting attended") : vt("meetings bezocht", "meetings attended"), TH.rgb],
      [String(trek), trek === 1 ? vt("dag met trek", "day with cravings") : vt("dagen met trek", "days with cravings"), trek ? ZK.oranje : ZK.groen],
      [String(trig), trig === 1 ? vt("dag met triggers", "day with triggers") : vt("dagen met triggers", "days with triggers"), trig ? ZK.oranje : ZK.groen],
      [slaap.goed + slaap.matig + slaap.slecht ? String(slaap.goed) + "/" + (slaap.goed + slaap.matig + slaap.slecht) : "–", vt("nachten goed geslapen", "nights slept well"), slaap.slecht ? ZK.oranje : slaap.goed + slaap.matig ? TH.rgb : MUT]
    ];
    const gap = 8, n = 3, bw = (CW - (n - 1) * gap) / n, bh = 54;
    tegels.forEach(([g, l, c], i) => {
      const x = M + (i % n) * (bw + gap), yy = y - Math.floor(i / n) * (bh + gap);
      rrect(x, yy - bh, bw, bh, 9, SOFT(c));
      T(g, x + 14, yy - 28, 20, "F2", c);
      T(l, x + 14, yy - 44, 9, "F1", INK);
    });
    y -= 2 * bh + gap + 6;
    if(kleurN.groen + kleurN.oranje + kleurN.rood){
      let x = M; T(vt("Stoplicht:", "Traffic light:"), x, y - 10, 9.5, "F1", MUT); x += 62;
      [["groen", vt("groen", "green")], ["oranje", vt("oranje", "orange")], ["rood", vt("rood", "red")]].forEach(([z, l]) => {
        circle(x + 5, y - 7, 5, ZK[z]); const s = kleurN[z] + "x " + l; T(s, x + 14, y - 10, 9.5, "F1", INK); x += 24 + textW(cp1252(s), 9.5, false);
      });
      y -= 18;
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
      const laag = lijst.reduce((a, e) => patCijfer(e) < patCijfer(a) ? e : a, lijst[0]), hoog = lijst.reduce((a, e) => patCijfer(e) > patCijfer(a) ? e : a, lijst[0]);
      let s = vt("Mijn gemiddelde cijfer was een " + nl1(gem), "My average score was " + nl1(gem)) + vg(vorig.gem != null ? nl1(vorig.gem) : "", vorig.gem != null) + ".";
      if(lijst.length > 1 && patCijfer(hoog) !== patCijfer(laag)) s += vt(" Mijn beste dag was " + dagLang(hoog.date) + " (" + patCijfer(hoog) + "), mijn zwaarste dag " + dagLang(laag.date) + " (" + patCijfer(laag) + ").", " My best day was " + dagLang(hoog.date) + " (" + patCijfer(hoog) + "), my hardest day " + dagLang(laag.date) + " (" + patCijfer(laag) + ").");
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
    y -= 4;
  }

  // ---- vorige keer besproken: punten die ik de afgelopen twee weken heb afgevinkt, met de afspraak en het weekdoel ----
  const besproken = (settings.talk || []).filter(t => t.done && t.done >= addDaysKey(van, -14) && t.done <= tot).sort((a, b) => a.done < b.done ? -1 : 1);
  if(besproken.length){
    sectie(vt("Vorige keer besproken", "Discussed last time"), null, 90);
    const doelVan = t => { let g = null; for(let k = mondayOf(t.done); k <= tot; k = addDaysKey(k, 7)){ const x = weekData(k).goals.find(z => z.text === t.text); if(x) g = x; } return g; };
    besproken.forEach(t => {
      const regels = wrap(t.text, 10.5, true, CW - 26), extra = [];
      if((t.afspraak || "").trim()) extra.push([vt("Afspraak: ", "Agreed: "), t.afspraak.trim(), INK]);
      if(t.alsDoel){ const g = doelVan(t); extra.push([vt("Weekdoel: ", "Weekly goal: "), g && g.done ? vt("gelukt", "done") : vt("nog niet gelukt", "not done yet"), g && g.done ? ZK.groen : ZK.oranje]); }
      const ex = extra.map(([k, v, c]) => [k, wrap(k + v, 9.5, false, CW - 26), c]);
      const h = regels.length * 14 + ex.reduce((s, e) => s + e[1].length * 13, 0) + 4;
      ruimte(h + 6);
      { const cx = M + 9, cy = y - 7; circle(cx, cy, 9, ZK.groen); ops.push("1 1 1 RG 1.8 w 1 J 1 j " + f(cx - 4) + " " + f(cy) + " m " + f(cx - 1) + " " + f(cy - 3) + " l " + f(cx + 4) + " " + f(cy + 3) + " l S"); }   // vinkje (✓ zit niet in het PDF-lettertype)
      regels.forEach((r, j) => txt(r, M + 26, y - 11 - j * 14, 10.5, "F2", INK));
      let yy = y - regels.length * 14;
      ex.forEach(([k, ls, c]) => ls.forEach((l, li) => { if(li === 0){ const kb = cp1252(k); txt(kb, M + 26, yy - 10, 9.5, "F2", MUT); txt(l.slice(kb.length), M + 26 + textW(kb, 9.5, true), yy - 10, 9.5, "F1", c); } else txt(l, M + 26, yy - 10, 9.5, "F1", c); yy -= 13; }));
      y -= h + 6;
    });
  }

  // ---- wat ik wil bespreken ----
  const open = (settings.talk || []).filter(t => !t.done).sort((a, b) => (b.prio ? 1 : 0) - (a.prio ? 1 : 0));
  sectie(vt("Wat ik wil bespreken", "What I want to discuss"));
  if(!open.length){ T(vt("Geen open punten.", "No open points."), M, y - 10, 10, "F1", MUT); y -= 18; }
  open.forEach((t, i) => {
    const regels = wrap(t.text, 10.5, !!t.prio, CW - 30);
    ruimte(regels.length * 14 + 6);
    circle(M + 9, y - 7, 9, t.prio ? [0.878, 0.627, 0.125] : TH.rgb); midden(String(i + 1), M + 9, y - 10.3, 9, "F2", WHITE);
    regels.forEach((r, j) => txt(r, M + 26, y - 11 - j * 14, 10.5, t.prio ? "F2" : "F1", INK));
    if(t.prio) T(vt("belangrijk", "important"), M + 26 + textW(regels[0], 10.5, true) + 8, y - 11, 8.5, "F2", [0.75, 0.5, 0.06]);
    y -= regels.length * 14 + 8;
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
      [["q6", vt("Trigger", "Trigger")], ["q5", vt("Trek", "Cravings")], ["q3", vt("Conflict", "Conflict")]].forEach(([q, naam]) => {
        if(!hadIt(e, q)) return;
        const wat = q === "q6" ? knopjes(q, e, 0) : [], tekst = vrij(q, e, 220);
        const s = [wat.length ? wat.slice(0, 3).join(", ") : "", tekst].filter(Boolean).join(". ");
        if(s) regels.push([naam + ": ", s]);
      });
      const hielp = [].concat(hadIt(e, "q5") ? knopjes("q5", e, 2) : [], hadIt(e, "q6") ? knopjes("q6", e, 2) : []).filter((x, i, a) => a.indexOf(x) === i);
      if(hielp.length) regels.push([vt("Wat hielp: ", "What helped: "), hielp.slice(0, 4).join(", ")]);
      if(!regels.length && n != null && n <= 5){ const w = vrij("q12", e, 200) || vrij("q1", e, 200); if(w) regels.push([vt("Wat ik schreef: ", "What I wrote: "), w]); }
      const blok = regels.map(([k, v]) => wrap(k + v, 9.5, false, CW - 28));
      const h = 26 + blok.reduce((s, b) => s + b.length * 13, 0) + 8;
      ruimte(Math.min(h, 120) + 6);
      rrect(M, y - h, CW, h, 8, [0.985, 0.975, 0.96]); rrect(M, y - h, 4, h, 2, n != null ? scoreKleur(n) : ZK.oranje);
      T(cap(dagKort(e.date)), M + 14, y - 16, 10.5, "F2", INK);
      const kopX = M + 14 + textW(cp1252(cap(dagKort(e.date))), 10.5, true) + 10;
      T((n != null ? vt("cijfer ", "score ") + n + (lab.length ? "  ·  " : "") : "") + lab.join("  ·  "), kopX, y - 16, 9, "F1", MUT);
      let yy = y - 30;
      blok.forEach((b, bi) => b.forEach((l, li) => {
        if(li === 0){ const k = cp1252(regels[bi][0]); txt(k, M + 14, yy - 9.5, 9.5, "F2", INK); txt(l.slice(k.length), M + 14 + textW(k, 9.5, true), yy - 9.5, 9.5, "F1", INK); }
        else txt(l, M + 14, yy - 9.5, 9.5, "F1", INK);
        yy -= 13;
      }));
      y -= h + 6;
    });
  }

  // ---- waar ik op terug wil komen (vraag 9) en wat beter kon (vraag 8) ----
  const terugKomen = ing.filter(e => (e.answers && e.answers.q9 && e.answers.q9.level === "ja")).map(e => [e.date, vrij("q9", e, 260)]).filter(([, s]) => s);
  const beter = tally(ing.map(e => picked(e, "q8", 0)));
  if(terugKomen.length || beter.length){
    sectie(vt("Waar ik op terug wil komen", "What I want to come back to"));
    terugKomen.forEach(([k, s]) => {
      const d = cp1252(cap(dagKort(k)) + ": "), regels = wrap(s, 10, false, CW - 12 - textW(d, 10, true));
      ruimte(regels.length * 14 + 4);
      txt(d, M, y - 11, 10, "F2", TH.rgb);
      regels.forEach((r, i) => txt(r, M + textW(d, 10, true) + 4, y - 11 - i * 14, 10, "F1", INK));
      y -= regels.length * 14 + 4;
    });
    if(beter.length){
      const s = vt("Wat beter kon: ", "What could be better: "), tekst = beter.slice(0, 5).map(([it, n]) => cap(vItem(it)) + (n > 1 ? " (" + n + "x)" : "")).join(", ");
      wrap(s + tekst, 10, false, CW).forEach((l, i) => { ruimte(14); if(i === 0){ const b = cp1252(s); txt(b, M, y - 11, 10, "F2", TH.rgb); txt(l.slice(b.length), M + textW(b, 10, true), y - 11, 10, "F1", INK); } else txt(l, M, y - 11, 10, "F1", INK); y -= 14; });
    }
    y -= 4;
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
    opvallend.forEach(([titel, lijst]) => {
      const tekst = lijst.slice(0, 5).map(([it, n]) => cap(vItem(it)) + " (" + n + "x)").join(",  ");
      const regels = wrap(tekst, 10, false, CW - 150);
      ruimte(regels.length * 14 + 6);
      T(titel, M, y - 11, 9.5, "F2", TH.rgb);
      regels.forEach((r, i) => txt(r, M + 150, y - 11 - i * 14, 10, "F1", INK));
      y -= regels.length * 14 + 6;
    });
    y -= 4;
  }

  // ---- de week in beeld: tabel ----
  sectie(vt("De week in beeld", "The week at a glance"), null, 24 * 8 + 50);
  {
    const kol = [[vt("Dag", "Day"), 86], [vt("Cijfer", "Score"), 46], [vt("Slaap", "Sleep"), 92], [vt("Stoplicht", "Light"), 64], [vt("Trek", "Cravings"), 56], [vt("Triggers", "Triggers"), 56], [vt("Meeting", "Meeting"), 0]];
    kol[kol.length - 1][1] = CW - kol.slice(0, -1).reduce((s, k) => s + k[1], 0);
    const rh = 24;
    rrect(M, y - rh, CW, rh, 6, TH.soft);
    let x = M; kol.forEach(([t, w]) => { T(t, x + 8, y - 16, 8.5, "F2", MUT); x += w; });
    y -= rh;
    dagen.forEach((k, r) => {
      const e = map[k], leeg = !(e && hasContent(e)), cy = y - rh / 2;
      if(r % 2) rrect(M, y - rh, CW, rh, 0, [0.975, 0.972, 0.965]);
      let x = M;
      const cel = (fn) => { fn(x, kol[cel.i][1]); x += kol[cel.i][1]; cel.i++; }; cel.i = 0;
      cel((x0) => T(cap(dagKort(k)), x0 + 8, cy - 3.5, 9.5, "F2", leeg ? MUT : INK));
      if(k > todayKey() && leeg){ T(vt("nog niet geweest", "still to come"), x + 8, cy - 3.5, 9, "F3", MUT); y -= rh; return; }
      cel((x0, w) => { const n = e ? patCijfer(e) : null; if(n == null){ T("–", x0 + 8, cy - 3.5, 9.5, "F1", MUT); return; } circle(x0 + 17, cy, 9, scoreKleur(n)); midden(String(n), x0 + 17, cy - 3.3, 9, "F2", WHITE); });
      // slaap zonder uren (wakker liggen telt niet mee): nachtrust en hoe vaak wakker
      cel((x0) => { const s = e ? slaapKwaliteit(e) : "", wk = e && e.slaap && e.slaap.wakker; const t = [s ? cap(och(s)) : "", wk && wk !== "0" ? wk + "x " + vt("wakker", "awake") : ""].filter(Boolean).join(", "); T(t || "–", x0 + 8, cy - 3.5, 9, "F1", s === "slecht" ? ZK.rood : t ? INK : MUT); });
      cel((x0) => { const z = kl[k]; if(!ZK[z]){ T("–", x0 + 8, cy - 3.5, 9.5, "F1", MUT); return; } circle(x0 + 13, cy, 5.5, ZK[z]); T(vt(z, {groen: "green", oranje: "orange", rood: "red"}[z]), x0 + 23, cy - 3.5, 9, "F1", INK); });
      cel((x0) => { if(!e || !hadIt(e, "q5")){ T(leeg ? "–" : vt("nee", "no"), x0 + 8, cy - 3.5, 9.5, "F1", MUT); return; } const st = patSterkte(e); T(st ? st + "/10" : vt("ja", "yes"), x0 + 8, cy - 3.5, 9.5, "F2", st >= 7 ? ZK.rood : ZK.oranje); });
      cel((x0) => { T(!e || leeg ? "–" : hadIt(e, "q6") ? vt("ja", "yes") : vt("nee", "no"), x0 + 8, cy - 3.5, 9.5, e && hadIt(e, "q6") ? "F2" : "F1", e && hadIt(e, "q6") ? ZK.oranje : MUT); });
      cel((x0, w) => { const n = e ? meetBezoekenVan(e) : 0; T(n ? (n > 1 ? n + "x" : vt("ja", "yes")) : "–", x0 + 8, cy - 3.5, 9.5, n ? "F2" : "F1", n ? ZK.groen : MUT); });
      y -= rh;
    });
    hline(M, M + CW, y, LINE);
    y -= 8;
  }

  // ---- weekdoelen ----
  const weken = dagen.map(mondayOf).filter((w, i, a) => a.indexOf(w) === i), doelen = [], terug = [];
  weken.forEach(w => { const d = weekData(w); d.goals.forEach(g => { const o = doelen.find(x => x.text === g.text); if(!o) doelen.push(Object.assign({}, g)); else if(g.done) o.done = g.done; }); if(d.reflect && (d.reflect.how || (d.reflect.text || "").trim())) terug.push(d.reflect); });
  if(doelen.length){
    sectie(vt("Weekdoelen", "Weekly goals"), doelen.filter(g => g.done).length + vt(" van ", " of ") + doelen.length + vt(" gelukt", " done"), 90);
    doelen.forEach(g => {
      const regels = wrap(g.text, 10.5, true, CW - 110), extra = g.stuck && g.stuck.trim() ? wrap(vt("Loop ik tegenaan: ", "Stuck on: ") + g.stuck.trim(), 9.5, false, CW - 110) : [];
      const h = regels.length * 14 + extra.length * 13 + 14;
      ruimte(h + 6);
      rrect(M, y - h, CW, h, 8, [0.975, 0.972, 0.965]);
      const c = g.done ? ZK.groen : ZK.oranje, lab = g.done ? vt("Gelukt", "Done") : vt("Nog open", "Still open");
      rrect(M + 10, y - 7 - 16, 72, 16, 8, SOFT(c)); midden(lab, M + 46, y - 7 - 11.5, 8.5, "F2", c);
      regels.forEach((r, i) => txt(r, M + 94, y - 18 - i * 14, 10.5, "F2", INK));
      extra.forEach((r, i) => txt(r, M + 94, y - 18 - regels.length * 14 - i * 13, 9.5, "F1", MUT));
      y -= h + 6;
    });
    terug.forEach(r => {
      const how = {goed: vt("Goed gelukt", "Went well"), deels: vt("Deels gelukt", "Partly"), niet: vt("Niet gelukt", "Didn't work")}[r.how] || "";
      wrap(vt("Terugblik: ", "Review: ") + [how, (r.text || "").trim()].filter(Boolean).join(". "), 9.5, false, CW).forEach(l => { ruimte(14); txt(l, M, y - 10, 9.5, "F1", MUT); y -= 13; });
    });
    y -= 4;
  }

  // ---- voettekst ----
  pages.forEach((p, i) => {
    ops = p;
    hline(M, M + CW, 40, LINE, 0.5);
    T(vt("Mijn dag", "My day") + ((settings.naam || "").trim() ? "  ·  " + settings.naam.trim() : ""), M, 28, 8, "F1", MUT);
    const pg = cp1252(vt("Pagina ", "Page ") + (i + 1) + vt(" van ", " of ") + pages.length);
    txt(pg, M + CW - textW(pg, 8, false), 28, 8, "F1", MUT);
  });
  return pdfAssemble(pages, W, H);
}
window.__talkPdf = talkSamenvattingPdf;
