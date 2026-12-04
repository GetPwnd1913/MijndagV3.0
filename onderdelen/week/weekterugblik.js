// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- weekterugblik ----------
let reviewWeek = null;
const RV_SEEN = "dagbeschouwing:reviewSeen";
function defaultReviewWeek(){
  return mondayOf(todayKey());
}
const longDay = k => cap(parseKey(k).toLocaleDateString(locale(), {weekday:"long", day:"numeric", month:"long"}));

function renderReviewBanner(){
  const card = $("reviewBanner"); card.innerHTML = "";
  const now = new Date(), dow = (now.getDay() + 6) % 7;
  const show = curKey === todayKey() && ((dow === 6 && now.getHours() >= 18) || dow === 0);
  const wk = defaultReviewWeek();
  let seen = ""; try{ seen = localStorage.getItem(RV_SEEN) || ""; }catch(e){}
  const on = show && seen !== wk;
  card.classList.toggle("hidden", !on);
  if(!on) return;
  card.style.cssText = "background:var(--accent-soft);border-color:transparent";
  const head = el("div"); head.style.cssText = "display:flex;gap:10px;align-items:flex-start";
  const t = el("div"); t.style.flex = "1";
  t.appendChild(el("div", "qtitle", vt("Je weekterugblik staat klaar", "Your week in review is ready")));
  const n = note(vt("Een korte samenvatting van week ", "A short summary of week ") + isoWeek(wk) + vt(": je hoogtepunten, je herstel en je weekdoel.", ": your highlights, your recovery and your weekly goal.")); n.style.cssText = "margin-top:2px;font-size:calc(14px*var(--ts))"; t.appendChild(n);
  head.appendChild(t);
  const x = el("button", "xbtn"); x.appendChild(icon("x", 18)); x.type = "button"; x.setAttribute("aria-label", vt("Verbergen", "Hide"));
  x.onclick = () => { try{ localStorage.setItem(RV_SEEN, wk); }catch(e){} renderReviewBanner(); };
  head.appendChild(x); card.appendChild(head);
  const b = el("button", "primary", vt("Bekijk mijn week", "View my week")); b.type = "button"; b.style.marginTop = "12px";
  b.onclick = () => { try{ localStorage.setItem(RV_SEEN, wk); }catch(e){} showView("review"); };
  card.appendChild(b);
}
function rvList(items){ const ul = el("ul", "rv-list"); items.forEach(t => ul.appendChild(el("li", null, cap(t)))); return ul; }
async function renderReview(){
  const box = $("reviewBox");
  box.innerHTML = '<div class="empty">' + vt("Laden…", "Loading…") + '</div>';
  const map = await allDays();
  const tk = todayKey(), thisWeek = mondayOf(tk);
  if(!reviewWeek) reviewWeek = defaultReviewWeek();
  const wk = reviewWeek, end = addDaysKey(wk, 6);
  box.innerHTML = "";
  const nav = el("div", "datebar"); nav.style.margin = "0 2px 12px";
  const pv = el("button", "iconbtn"); pv.appendChild(icon("chevL")); pv.type = "button"; pv.setAttribute("aria-label", vt("Vorige week", "Previous week"));
  pv.onclick = () => { reviewWeek = addDaysKey(wk, -7); renderReview(); };
  const nx = el("button", "iconbtn"); nx.appendChild(icon("chevR")); nx.type = "button"; nx.setAttribute("aria-label", vt("Volgende week", "Next week")); nx.disabled = wk >= thisWeek;
  nx.onclick = () => { if(wk < thisWeek){ reviewWeek = addDaysKey(wk, 7); renderReview(); } };
  const lab = el("div", "d", (wk === thisWeek ? vt("Deze week · ", "This week · ") : "") + vt("week ", "week ") + isoWeek(wk));
  const sub = el("div", null, dayMonth(wk) + " – " + dayMonth(end)); sub.style.cssText = "font-size:calc(13px*var(--ts));color:var(--muted);font-weight:400";
  lab.appendChild(sub);
  nav.appendChild(pv); nav.appendChild(lab); nav.appendChild(nx); box.appendChild(nav);

  const keys = []; for(let i = 0; i < 7; i++){ const k = addDaysKey(wk, i); if(k <= tk) keys.push(k); }
  const days = keys.map(k => map[k]).filter(e => e && hasContent(e));
  if(!days.length){
    box.appendChild(emptyState("week", vt("Deze week is nog leeg", "This week is still empty"), vt("In deze week heb je nog geen dagbeschouwing ingevuld.", "You have not filled in a daily reflection this week yet.")));
    return;
  }
  const scores = days.map(e => parseInt(e.cijfer, 10)).filter(n => n > 0);
  const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
  const mDays = days.map(meetingPlacesOf).filter(x => x !== null).length;
  const sponsor = days.filter(e => picked(e, "q4", 0).indexOf("mijn sponsor gebeld") >= 0).length;
  const zDays = days.filter(e => hadIt(e, "q5")).length, tDays = days.filter(e => hadIt(e, "q6")).length;

  // samenvatting
  const c1 = el("div", "card");
  c1.appendChild(el("div", "qtitle", vt("Je week in het kort", "Your week in short")));
  let sent = vt("Je hebt " + days.length + " van de " + keys.length + " dagen ingevuld", "You filled in " + days.length + " of the " + keys.length + " days");
  sent += avg !== null ? vt(", met gemiddeld een ", ", with an average score of ") + nl1(avg) + "." : ".";
  const dc = daysClean(end); // zondag van deze week, ook als die nog moet komen
  if(dc !== null) sent += vt(" Aan het eind van deze week ben je " + dc + " dagen clean.", " At the end of this week you will be " + dc + " days clean.");
  const p = note(sent); p.style.cssText = "margin-top:6px;font-size:calc(16px*var(--ts));color:var(--ink)"; c1.appendChild(p);
  // de week als rij zachte bolletjes: elke dag een kleur naar hoe de dag was
  const rij = el("div", "weekbollen");
  const wdn = isEn() ? ["Mo","Tu","We","Th","Fr","Sa","Su"] : ["ma","di","wo","do","vr","za","zo"];
  for(let i = 0; i < 7; i++){
    const k = addDaysKey(wk, i), e = map[k], has = !!e && hasContent(e);
    const b = el(has ? "button" : "div", "wb" + (k > tk ? " fut" : ""));
    const bol = el("i", "bolletje " + (has ? dagKleurKlasse(e) : "leeg")); bol.style.setProperty("--i", i);
    if(has && parseInt(e.cijfer, 10) > 0) bol.textContent = parseInt(e.cijfer, 10);
    b.appendChild(bol); b.appendChild(el("span", null, wdn[i]));
    if(has){ b.type = "button"; b.onclick = () => openSummary(e, true); b.setAttribute("aria-label", longDay(k)); }
    rij.appendChild(b);
  }
  c1.appendChild(rij);
  c1.appendChild(kleurLegenda());
  const tiles = el("div", "tiles");
  tiles.appendChild(tile(days.length + "/" + keys.length, vt("dagen ingevuld", "days filled in")));
  tiles.appendChild(tile(avg !== null ? nl1(avg) : "–", vt("gemiddeld cijfer", "average score")));
  c1.appendChild(tiles);
  box.appendChild(c1);
  const slaapKaartWeek = wbSlaapKaart(wk, map, tk); if(slaapKaartWeek) box.appendChild(slaapKaartWeek);

  // mijlpaal
  if(settings.since){
    const ms = milestones(settings.since).filter(m => m.key >= wk && m.key <= end && m.key <= tk);
    if(ms.length){
      const c = el("div", "card"); c.style.cssText = "background:linear-gradient(135deg,var(--warm-soft),var(--accent-soft));border-color:transparent";
      const mth = el("div", "qtitle withic"); mth.appendChild(icon("award", 20)); mth.appendChild(document.createTextNode(vt("Mijlpaal deze week", "Milestone this week"))); mth.firstChild.style.color = "var(--warm)"; c.appendChild(mth);
      ms.forEach(m => { const t = note(m.label + vt(" clean, op " + longDay(m.key).toLowerCase(), " clean, on " + longDay(m.key)) + "."); t.style.cssText = "margin-top:4px;font-size:calc(16px*var(--ts));color:var(--ink)"; c.appendChild(t); });
      box.appendChild(c);
    }
  }

  // beste dag
  const scored = days.filter(e => parseInt(e.cijfer, 10) > 0);
  if(scored.length){
    const best = scored.slice().sort((a, b) => (parseInt(b.cijfer, 10) - parseInt(a.cijfer, 10)) || (a.date < b.date ? 1 : -1))[0];
    const c = el("div", "card");
    c.appendChild(el("div", "qtitle", vt("Beste dag", "Best day")));
    const t = note(longDay(best.date) + vt(" · een ", " · score ") + best.cijfer); t.style.cssText = "margin-top:2px;font-size:calc(15px*var(--ts))"; c.appendChild(t);
    const good = picked(best, "q7", 0);
    if(good.length) c.appendChild(rvList(good.slice(0, 4).map(vItem)));
    const lk = el("button", "linkbtn more", vt("Lees die dag terug", "Read that day again")); lk.type = "button"; lk.style.marginTop = "8px"; lk.onclick = () => openSummary(best, true);
    c.appendChild(lk);
    box.appendChild(c);
  }

  // hoogtepunten
  const good = tally(days.map(e => picked(e, "q7", 0)));
  const proud = tally(days.map(e => picked(e, "trots", 0).filter(x => !/^\d+ dagen? clean$/.test(x))));
  const thanks = tally(days.map(e => picked(e, "q10", 0)));
  if(good.length || proud.length || thanks.length){
    const c = el("div", "card");
    c.appendChild(el("div", "qtitle", vt("Hoogtepunten", "Highlights")));
    [[vt("Wat ging goed", "What went well"), good], [vt("Waar ik trots op was", "What I was proud of"), proud], [vt("Waar ik dankbaar voor was", "What I was grateful for"), thanks]].forEach(([t, pairs]) => {
      if(!pairs.length) return;
      const l = el("div", "label", t); l.style.marginTop = "14px"; c.appendChild(l);
      c.appendChild(rvList(pairs.slice(0, 3).map(pr => vItem(pr[0]) + (pr[1] > 1 ? " (" + pr[1] + "×)" : ""))));
    });
    box.appendChild(c);
  }

  // herstel
  const c3 = el("div", "card");
  c3.appendChild(el("div", "qtitle", vt("Herstel", "Recovery")));
  const t3 = el("div", "tiles");
  t3.appendChild(tile(String(mDays), mDays === 1 ? vt("dag naar een meeting", "day at a meeting") : vt("dagen naar een meeting", "days at a meeting")));
  t3.appendChild(tile(String(sponsor), sponsor === 1 ? vt("dag sponsor gebeld", "day called sponsor") : vt("dagen sponsor gebeld", "days called sponsor")));
  t3.appendChild(tile(String(zDays), zDays === 1 ? vt("dag met zucht", "day with cravings") : vt("dagen met zucht", "days with cravings")));
  t3.appendChild(tile(String(tDays), tDays === 1 ? vt("dag met triggers", "day with triggers") : vt("dagen met triggers", "days with triggers")));
  c3.appendChild(t3);
  box.appendChild(c3);

  // service: op hoeveel dagen, en wat je deed
  const dienstDagen = days.map(dienstVan).filter(x => x !== null);
  if(dienstDagen.length){
    const c = el("div", "card");
    const kop = el("div", "qtitle withic"); kop.appendChild(icon("heart", 20)); kop.appendChild(document.createTextNode(vt("Service", "Service"))); c.appendChild(kop);
    const n = dienstDagen.length;
    const t = note(vt("Je deed op " + n + (n === 1 ? " dag" : " dagen") + " service. Zo geef je door wat jij hebt gekregen.", "You did service on " + n + (n === 1 ? " day" : " days") + ". That's how you pass on what you were given."));
    t.style.cssText = "margin-top:6px;font-size:calc(16px*var(--ts));color:var(--ink)"; c.appendChild(t);
    const soorten = tally(dienstDagen);
    if(soorten.length) c.appendChild(rvList(soorten.slice(0, 5).map(pr => dienstTekst(pr[0]) + (pr[1] > 1 ? " (" + pr[1] + "×)" : ""))));
    box.appendChild(c);
  }

  // weekdoel
  const wd = weekData(wk);
  if(wd.goals.length){
    const c = el("div", "card");
    c.appendChild(el("div", "qtitle", vt("Weekdoel", "Weekly goal")));
    wd.goals.forEach(g => {
      const r = el("div", "rv-goal");
      r.appendChild(el("span", "m" + (g.done ? "" : " no"), g.done ? "✓" : "○"));
      const tx = el("div"); tx.appendChild(el("div", null, g.text));
      const st = note(g.done ? vt("Behaald", "Achieved") : vt("Nog niet behaald", "Not yet achieved")); st.style.cssText = "margin-top:0;font-size:calc(13px*var(--ts))"; tx.appendChild(st);
      r.appendChild(tx); c.appendChild(r);
    });
    const rf = wd.reflect || {};
    const ro = REFLECT_OPTS.find(o => o[0] === rf.how), rl = ro ? vt(ro[1], ro[2]) : undefined;
    if(rl || (rf.text || "").trim()){
      const l = el("div", "label", vt("Mijn terugblik", "My review")); l.style.marginTop = "12px"; c.appendChild(l);
      if(rl){ const t = el("div", null, rl); t.style.fontWeight = "600"; c.appendChild(t); }
      if((rf.text || "").trim()){ const t = el("div", null, rf.text.trim()); t.style.cssText = "white-space:pre-wrap;margin-top:4px;font-size:calc(16px*var(--ts))"; c.appendChild(t); }
    }
    box.appendChild(c);
  }
}

// ---- Mijn slaap: per nacht een maantje in de kleur van de nachtrust (slaap.js / ochtendmoment), plus een paar tellers ----
// Geen "uren geslapen": wie 's nachts wakker lag, sliep minder dan de tijd tussen naar bed en opstaan.
function wbSlaapKaart(wk, map, tk){
  const nachten = [];
  for(let i = 0; i < 7; i++){ const k = addDaysKey(wk, i), e = map[k]; nachten.push({k, e, kw: k <= tk && e ? slaapKwaliteit(e) : "", s: (k <= tk && e && e.slaap) || {}}); }
  const met = nachten.filter(n => n.kw || n.s.bed || n.s.wakker);
  if(!met.length) return null;
  const c = el("div", "card");
  const kop = el("div", "qtitle withic"); const ic = el("span", "slaapic klein"); ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
  kop.appendChild(ic); kop.appendChild(document.createTextNode(vt("Mijn slaap", "My sleep"))); c.appendChild(kop);
  const metKw = nachten.filter(n => n.kw), goed = metKw.filter(n => n.kw === "goed").length, slecht = metKw.filter(n => n.kw === "slecht").length;
  if(metKw.length){
    const zin = note(vt("Je sliep " + goed + " van de " + metKw.length + (metKw.length === 1 ? " nacht" : " nachten") + " goed.", "You slept well " + goed + " of " + metKw.length + (metKw.length === 1 ? " night." : " nights.")));
    zin.style.cssText = "margin-top:6px;font-size:calc(16px*var(--ts));color:var(--ink)"; c.appendChild(zin);
  }
  const rij = el("div", "slaapweek");
  const wdn = isEn() ? ["Mo","Tu","We","Th","Fr","Sa","Su"] : ["ma","di","wo","do","vr","za","zo"];
  nachten.forEach((n, i) => {
    const kw = SLAAP_KWAL.find(x => x[0] === n.kw), wk2 = SLAAP_WAKKER.find(x => x[0] === n.s.wakker);
    const d = el("div", "sw" + (n.k > tk ? " fut" : "")); d.dataset.kw = n.kw || "leeg";
    const maan = el("span", "swmaan"); maan.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
    d.appendChild(maan); d.appendChild(el("span", "swdag", wdn[i]));
    if(wk2) d.appendChild(el("span", "swwakker", wk2[0] === "0" ? "–" : wk2[0] === "3+" ? "3+" : wk2[0] + "×"));
    d.setAttribute("aria-label", longDay(n.k) + ": " + (kw ? vt(kw[1], kw[2]).toLowerCase() : vt("niet ingevuld", "not filled in")) + (wk2 ? ", " + (wk2[0] === "0" ? vt("niet wakker geworden", "did not wake up") : vt(wk2[1] + " wakker", "woke " + wk2[2].toLowerCase())) : ""));
    d.setAttribute("role", "img");
    rij.appendChild(d);
  });
  c.appendChild(rij);
  const leg = el("div", "swlegenda");
  [["goed", vt("goed", "well")], ["matig", vt("matig", "so-so")], ["slecht", vt("slecht", "badly")]].forEach(([k, t]) => { const l = el("span"); l.dataset.kw = k; l.appendChild(el("i")); l.appendChild(document.createTextNode(t)); leg.appendChild(l); });
  if(nachten.some(n => n.s.wakker)) leg.appendChild(el("span", "swuitleg", vt("2× = keer wakker", "2× = times woken")));
  c.appendChild(leg);
  // gemiddeld naar bed (tijden na middernacht tellen als laat, niet als vroeg)
  const bedMin = met.map(n => n.s.bed).filter(b => /^\d\d:\d\d$/.test(b || "")).map(b => { let m = +b.slice(0, 2) * 60 + +b.slice(3, 5); if(m < 12 * 60) m += 1440; return m; });
  const gemBed = bedMin.length ? Math.round(bedMin.reduce((a, b) => a + b, 0) / bedMin.length / 5) * 5 % 1440 : null;
  const tiles = el("div", "tiles drie");
  tiles.appendChild(tile(metKw.length ? goed + "/" + metKw.length : "–", vt("nachten goed", "good nights")));
  tiles.appendChild(tile(String(slecht), slecht === 1 ? vt("nacht slecht", "bad night") : vt("nachten slecht", "bad nights")));
  tiles.appendChild(tile(gemBed !== null ? String(Math.floor(gemBed / 60)).padStart(2, "0") + ":" + String(gemBed % 60).padStart(2, "0") : "–", vt("gemiddeld naar bed", "average bedtime")));
  c.appendChild(tiles);
  return c;
}
