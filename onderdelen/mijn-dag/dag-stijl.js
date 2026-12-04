// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- dagbeschouwing: kleur en icoon per vraag, zonneboog, vragenrooster en één knoppenbalk onderin ----------
// Gebruikt door weergave.js (buildQuestion, renderStap, renderStapKop). Verandert niets aan het opslaan.
const DB_STIJL = {
  q1: {k: "#4f86e0", t: ["Mijn dag", "My day"]},
  q2: {k: "#2f9a8a", t: ["Eerlijk", "Honest"]},
  q3: {k: "#cf4f45", t: ["Conflicten", "Conflicts"]},
  q4: {k: "#3f9a5b", t: ["Herstel", "Recovery"]},
  q5: {k: "#e08a2e", t: ["Cravings", "Cravings"]},
  q6: {k: "#d4574c", t: ["Triggers", "Triggers"]},
  q7: {k: "#e3a51f", t: ["Ging goed", "Went well"]},
  q8: {k: "#6f7fd6", t: ["Kon beter", "Could be better"]},
  q9: {k: "#8a66d9", t: ["Terugkomen op", "Come back to"]},
  q10: {k: "#de5f93", t: ["Dankbaar", "Grateful"]},
  trots: {k: "#d9962a", t: ["Trots", "Proud"]},
  q11: {k: "#3a9dc4", t: ["Morgen", "Tomorrow"]},
  q12: {k: "#5b6bd6", t: ["Cijfer", "Score"]}
};
// pictogram per vraag (lijnen, 24×24), in een glanzende tegel in de kleur van de vraag
const DB_ICOON = {
  q1: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  q2: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  q3: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
  q4: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
  q5: '<path d="M2.5 9c2.4-2 4.6-2 7 0s4.6 2 7 0 3.6-1.4 5 0"/><path d="M2.5 15c2.4-2 4.6-2 7 0s4.6 2 7 0 3.6-1.4 5 0"/>',
  q6: '<path d="M12 3.5 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17h.01"/>',
  q7: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  q8: '<path d="M12 20v-8"/><path d="M12 12c0-4 3-6.5 7-6.5 0 4-3 6.5-7 6.5z"/><path d="M12 14.5c0-3-2.3-5-5.5-5 0 3 2.3 5 5.5 5z"/>',
  q9: '<path d="M6.5 3.5h11v17L12 16.5l-5.5 4z"/>',
  q10: '<path d="M4 10.5h16v3H4z"/><path d="M5.5 13.5V20h13v-6.5M12 10.5V20"/><path d="M12 10.5C9.5 10.5 7.5 9 8 7.2s3.2-1.4 4 3.3c.8-4.7 3.5-5.1 4-3.3s-1.5 3.3-4 3.3z"/>',
  trots: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5.5H5a3 3 0 0 0 3 3.5M16 5.5h3a3 3 0 0 1-3 3.5M12 13v4M8.5 20.5h7M9.5 17h5"/>',
  q11: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16M9 15l2 2 4-4"/>',
  q12: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8-4.3-4.1 5.9-.9z"/>'
};
// rond kleurvlak met het nummer (sierletter) in de kop van een vraagkaart; vol gekleurd als de vraag klaar is
function dbStijlKaart(card, q, nr){
  const st = DB_STIJL[q.id]; if(!st) return;
  card.style.setProperty("--k", st.k); card.classList.add("dbk");
  const t = el("span", "qic", String(nr)); t.setAttribute("aria-hidden", "true");
  if(DB_ICOON[q.id]){ t.classList.add("metic"); t.innerHTML = '<svg class="qicon" viewBox="0 0 24 24" aria-hidden="true">' + DB_ICOON[q.id] + '</svg><b class="qnr">' + nr + '</b>'; }
  const h = card.querySelector(".qhead"); if(h) h.insertBefore(t, h.firstChild);
  const titel = card.querySelector(".qtitle"); if(titel) titel.parentNode.insertBefore(el("div", "qtag", vt(st.t[0], st.t[1])), titel);   // label in de kleur van de vraag
}
// zonneboog: één stip per vraag op een boog; ingevuld = in de kleur van de vraag; de zon staat bij de vraag waar je nu bent
function dbBoog(kaarten, nu){
  const W = 320, H = 74, x0 = 14, x1 = W - 14, yb = H - 10, top = 8;
  const punt = t => { const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (W / 2) + t * t * x1, y = (1 - t) * (1 - t) * yb + 2 * (1 - t) * t * (top - 24) + t * t * yb; return [x, y]; };
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="dbboog" aria-hidden="true"><path d="M' + x0 + ' ' + yb + ' Q' + (W / 2) + ' ' + (top - 24) + ' ' + x1 + ' ' + yb + '" class="baan"/>';
  const n = kaarten.length, [zx, zy] = punt(n > 1 ? nu / (n - 1) : 0);
  s += '<circle cx="' + zx.toFixed(1) + '" cy="' + zy.toFixed(1) + '" r="15" class="zongloed"/>';
  kaarten.forEach((c, i) => {
    const [x, y] = punt(n > 1 ? i / (n - 1) : 0), st = DB_STIJL[c.dataset.q] || {}, klaar = c.classList.contains("done");
    s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (i === nu ? 9 : 5.5) + '" class="stip' + (klaar ? " klaar" : "") + (i === nu ? " nu" : "") + '" style="--k:' + (st.k || "var(--accent)") + '"/>';
    if(klaar && i !== nu) s += '<path d="M' + (x - 2.4).toFixed(1) + ' ' + y.toFixed(1) + 'l1.7 1.7 3.2-3.4" class="vinkje"/>';
  });
  return s + "</svg>";
}
// rooster met alle vragen: zien wat klaar is en er met één tik naartoe
function dbRooster(){
  const k = stapKaarten();
  const back = el("div", "dlgback"); back.setAttribute("role", "dialog"); back.setAttribute("aria-modal", "true"); back.setAttribute("aria-label", vt("Alle vragen", "All questions"));
  const d = el("div", "dlg dbrooster");
  const n = k.filter(c => c.classList.contains("done")).length;
  d.appendChild(el("h3", null, vt("Alle vragen", "All questions")));
  d.appendChild(el("p", null, vt(n + " van de " + k.length + " klaar. Tik op een vraag om erheen te gaan.", n + " of " + k.length + " done. Tap a question to go there.")));
  const grid = el("div", "dbroostergrid");
  const sluit = () => { back.classList.remove("show"); setTimeout(() => back.remove(), 200); document.removeEventListener("keydown", toets); };
  const toets = e => { if(e.key === "Escape") sluit(); };
  k.forEach((c, i) => {
    const st = DB_STIJL[c.dataset.q], q = QUESTIONS.find(x => x.id === c.dataset.q);
    const b = el("button", "dbroostervak" + (c.classList.contains("done") ? " klaar" : "") + (i === stapNu ? " nu" : "")); b.type = "button";
    if(st) b.style.setProperty("--k", st.k);
    b.appendChild(el("span", "dbroosteric", q ? String(QUESTIONS.indexOf(q) + 1) : "☀"));
    const tx = el("span", "dbroostertx");
    tx.appendChild(el("small", null, q ? vt("Vraag " + (QUESTIONS.indexOf(q) + 1), "Question " + (QUESTIONS.indexOf(q) + 1)) : ""));
    tx.appendChild(el("b", null, st ? vt(st.t[0], st.t[1]) : vt("Ochtend", "Morning")));
    b.appendChild(tx);
    if(c.classList.contains("done")){ const v = el("span", "dbroostervink"); v.appendChild(icon("check", 13)); b.appendChild(v); }
    b.setAttribute("aria-label", (st ? vt(st.t[0], st.t[1]) : vt("Ochtend", "Morning")) + (c.classList.contains("done") ? vt(", klaar", ", done") : ""));
    b.onclick = () => { sluit(); stapNaar(i); };
    grid.appendChild(b);
  });
  d.appendChild(grid);
  const row = el("div", "row");
  const z = el("button", "ghost", vt("Sluiten", "Close")); z.type = "button"; z.onclick = sluit;
  const af = el("button", "primary", vt("Afronden", "Finish")); af.type = "button"; af.onclick = () => { sluit(); $("summaryBtn").click(); };
  row.appendChild(z); row.appendChild(af); d.appendChild(row);
  back.appendChild(d); back.onclick = e => { if(e.target === back) sluit(); };
  document.body.appendChild(back); document.addEventListener("keydown", toets);
  requestAnimationFrame(() => { back.classList.add("show"); const nu = grid.querySelector(".nu") || grid.firstChild; if(nu) nu.focus(); });
}
// vraag voor vraag: knoppen Vorige/Volgende in de balk onderin (in plaats van een tweede rij eronder)
function dbBalk(stap){
  document.body.classList.toggle("dbstap", !!stap);
  const v = $("balkVorige"), n = $("balkVolgende"); if(!v || !n) return;
  if(!stap) return;
  const k = stapKaarten(), laatste = stapNu >= k.length - 1;
  v.disabled = stapNu <= 0;
  n.textContent = laatste ? vt("Afronden", "Finish") : vt("Volgende ›", "Next ›");
}
// knoppen koppelen (dit bestand staat na weergave.js in index.html)
$("balkVorige").onclick = () => stapNaar(stapNu - 1);
$("balkVolgende").onclick = () => $("stapVolgende").click();
$("stapAlle").onclick = dbRooster;
$("stapSeg").onclick = dbRooster;
// alles tegelijk: één vraag open tegelijk, de rest als nette regel (icoon, vraag, kort je antwoord). open = kaart die open moet; anders de eerste die nog niet klaar is
function dbLijstAccordeon(open, scroll){
  const k = stapKaarten().filter(c => c.dataset.q);
  const doel = open === undefined || open === null ? k.find(c => !c.classList.contains("done")) : open;
  k.forEach(c => { const q = QUESTIONS.find(x => x.id === c.dataset.q); if(!q || c.classList.contains("fs")) return; setFold(c, q, c !== doel); c.classList.toggle("dbopen", c === doel); });
  if(scroll && doel && doel.scrollIntoView) requestAnimationFrame(() => doel.scrollIntoView({block: "start", behavior: KT_RUSTIG() ? "auto" : "smooth"}));
}
// na afvinken: de volgende vraag die nog niet klaar is gaat open
function dbLijstVolgende(card){
  const k = stapKaarten().filter(c => c.dataset.q), i = k.indexOf(card);
  const v = k.slice(i + 1).find(c => !c.classList.contains("done")) || k.find(c => !c.classList.contains("done"));
  dbLijstAccordeon(v || false, !!v);
}
