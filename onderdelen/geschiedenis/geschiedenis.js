// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- history ----------
async function allDays(){
  if(dirty){ clearTimeout(saveTimer); await flush(); }
  const map = {};
  local.days().forEach(e=>{ if(e && e.date) map[e.date]=e; });
  if(col){
    try{
      const snap = await col.orderBy("date","desc").limit(1000).get();
      snap.docs.forEach(d=>{ const e=d.data(); if(e && e.date && (!map[e.date] || (e.updated||0)>=(map[e.date].updated||0))) map[e.date]=e; });
    }catch(e){}
  }
  return map;
}
// ---- een dag bewaren met een ster: entry.ster = 1 (in de dag zelf, dus ook in de back-up) ----
let histAlleenSter = false;
async function dagSterZet(e, aan){
  if(typeof entry !== "undefined" && entry && e.date === entry.date){ if(aan) entry.ster = 1; else delete entry.ster; scheduleSave(); if(e !== entry){ if(aan) e.ster = 1; else delete e.ster; } return; }
  if(aan) e.ster = 1; else delete e.ster;
  e.updated = Date.now(); local.set("day:" + e.date, e);
  if(col){ try{ await col.doc(e.date).set(JSON.parse(JSON.stringify(e))); }catch(err){} }
}
// sterknop: ☆ / ★ (zelf tekenen met een svg, zodat het overal hetzelfde is)
function sterKnop(e, metTekst, naWissel){
  const b = el("button", "sterknop" + (metTekst ? " mettekst" : "")); b.type = "button";
  const zet = () => {
    const aan = !!e.ster; b.classList.toggle("aan", aan); b.setAttribute("aria-pressed", aan ? "true" : "false");
    b.setAttribute("aria-label", aan ? vt("Ster weghalen", "Remove star") : vt("Bewaar deze dag met een ster", "Keep this day with a star"));
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.6 5.5 6 .7-4.4 4.1 1.2 5.9L12 16.5l-5.4 2.9 1.2-5.9L3.4 9.4l6-.7z"/></svg>';
    if(metTekst) b.appendChild(el("span", null, aan ? vt("Bewaard met een ster", "Kept with a star") : vt("Bewaar met een ster", "Keep with a star")));
  };
  zet();
  b.onclick = async ev => { ev.stopPropagation(); await dagSterZet(e, !e.ster); zet(); if(naWissel) naWissel(); toast(e.ster ? vt("Bewaard met een ster", "Kept with a star") : vt("Ster weggehaald", "Star removed")); };
  return b;
}
const hasContent = e => e.cijfer || Object.values(e.answers||{}).some(a=>a.level||(a.text||"").trim());

async function renderHistory(){
  const v = $("viewHist");
  v.innerHTML = '<div class="empty">' + vt("Laden…", "Loading…") + '</div>';
  const map = {};
  local.days().forEach(e=>{ if(e && e.date) map[e.date]=e; });
  if(col){
    try{
      const snap = await col.orderBy("date","desc").limit(500).get();
      snap.docs.forEach(d=>{ const e=d.data(); if(e && e.date && (!map[e.date] || (e.updated||0)>=(map[e.date].updated||0))) map[e.date]=e; });
    }catch(e){}
  }
  histMap = map; renderMonth();
  const list = Object.values(map).filter(e=>e.cijfer || Object.values(e.answers||{}).some(a=>a.level||(a.text||"").trim()))
    .sort((a,b)=>a.date<b.date?1:-1);
  v.innerHTML = "";
  if(!list.length){ v.innerHTML = ""; v.appendChild(emptyState("book", vt("Nog geen eerdere dagen", "No earlier days yet"), vt("Na je eerste dagbeschouwing verschijnt die hier. Je kunt elke dag terugkijken en opnieuw versturen.", "After your first daily reflection it will appear here. You can look back at every day and send it again."))); return; }
  // keuze: alle dagen of alleen de dagen met een ster
  const nSter = list.filter(e => e.ster).length;
  const keuze = el("div", "dwkeuze histkeuze"); keuze.setAttribute("role", "group"); keuze.setAttribute("aria-label", vt("Welke dagen", "Which days"));
  [[false, vt("Alle dagen", "All days")], [true, "★ " + vt("Met ster", "Starred") + " (" + nSter + ")"]].forEach(([w, t]) => {
    const b = el("button", histAlleenSter === w ? "on" : null, t); b.type = "button"; b.setAttribute("aria-pressed", histAlleenSter === w ? "true" : "false");
    b.onclick = () => { histAlleenSter = w; renderHistory(); }; keuze.appendChild(b);
  });
  // zoeken in alle dagen; zolang er gezocht wordt, staat de gewone lijst (rest) verborgen
  const rest = el("div");
  v.appendChild(histZoekBlok(list, rest));
  v.appendChild(rest);
  if(typeof jaarKnoppen === "function"){ const jk = jaarKnoppen(); if(jk) rest.appendChild(jk); }   // filmpje van je jaar (jaar-film.js)
  rest.appendChild(keuze);
  const toon = histAlleenSter ? list.filter(e => e.ster) : list;
  if(!toon.length){ const n = note(vt("Nog geen dagen met een ster. Tik op het sterretje bij een dag om hem te bewaren.", "No starred days yet. Tap the star next to a day to keep it.")); n.style.cssText = "margin:12px 4px;font-size:var(--fs-tekst)"; rest.appendChild(n); }
  let histMaand = "";
  toon.forEach(e=>{
    // kopje per maand; in de regel zelf staat dan alleen de dag ("zondag 29")
    const mk = e.date.slice(0, 7);
    if(mk !== histMaand){ histMaand = mk; rest.appendChild(histMaandKaart(mk, toon)); }
    const c=document.createElement("div"); c.className="card item";
    const first = ((e.answers&&e.answers.q1&&e.answers.q1.text)||"").trim();
    c.innerHTML='<div class="emo"></div><div style="flex:1;min-width:0"><div class="t"></div><div class="s"></div></div><div style="color:var(--muted);display:flex"><svg class="i" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></div>';
    c.querySelector(".emo").textContent = e.cijfer || "–";
    { const n = +e.cijfer; c.querySelector(".emo").dataset.niveau = !n ? 0 : n <= 4 ? 1 : n <= 6 ? 2 : n <= 7 ? 3 : 4; }   // kleur van het cijfer (--k1 … --k4)
    { const t = todayKey(), gis = keyOf(new Date(Date.now() - 864e5)), dag = parseKey(e.date).toLocaleDateString(locale(), {weekday: "long", day: "numeric"});
      c.querySelector(".t").textContent = (e.date === t ? vt("Vandaag · ", "Today · ") : e.date === gis ? vt("Gisteren · ", "Yesterday · ") : "") + dag; }
    c.querySelector(".s").textContent = first.replace(/\n+/g," ") || vt("Bekijk dagbeschouwing", "View daily reflection");
    // ochtendvoornemen (alleen als het is ingevuld): "☀ mijn sponsor bellen ✓"
    if(e.ochtend && e.ochtend.voornemen){
      const o = e.ochtend, regel = el("div", null, "☀ " + och(o.voornemen) + (o.gelukt === "ja" ? " ✓" : o.gelukt === "beetje" ? " ~" : ""));
      regel.style.cssText = "font-size:calc(13px*var(--ts));color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
      c.querySelector(".s").after(regel);
    }
    c.onclick = () => openSummary(e, true); toetsKlik(c);
    c.insertBefore(sterKnop(e, false, () => { if(histAlleenSter) renderHistory(); else { const k = rest.querySelector(".histkeuze button:last-child"); if(k) k.textContent = "★ " + vt("Met ster", "Starred") + " (" + list.filter(x => x.ster).length + ")"; } }), c.lastElementChild);
    rest.appendChild(c);
  });
}

// kaart boven elke maand: naam, gemiddeld cijfer, aantal dagen en een staafje per dag in de kleur van het cijfer
function histMaandKaart(mk, dagen){
  const [jr, mn] = mk.split("-").map(Number), n = new Date(jr, mn, 0).getDate();
  const cijfer = {}; dagen.forEach(e => { if(e.date.slice(0, 7) === mk) cijfer[+e.date.slice(8)] = +e.cijfer || 0; });
  const ingevuld = Object.keys(cijfer).length, met = Object.values(cijfer).filter(c => c > 0);
  const gem = met.length ? met.reduce((a, b) => a + b, 0) / met.length : 0;
  const k = el("div", "histmaand");
  const kop = el("div", "hmkop");
  kop.appendChild(el("div", "hmnaam", parseKey(mk + "-01").toLocaleDateString(locale(), {month: "long", year: "numeric"})));
  if(gem){ const g = el("div", "hmgem"); g.appendChild(el("b", null, gem.toFixed(1).replace(".", isEn() ? "." : ","))); g.appendChild(el("small", null, vt("gemiddeld", "average"))); kop.appendChild(g); }
  k.appendChild(kop);
  k.appendChild(el("div", "hmsub", ingevuld + " " + vt(ingevuld === 1 ? "dag ingevuld" : "dagen ingevuld", ingevuld === 1 ? "day filled in" : "days filled in")));
  const balk = el("div", "hmbalk"); balk.setAttribute("aria-hidden", "true");
  for(let d = 1; d <= n; d++){
    const c = cijfer[d], s = el("i");
    if(c !== undefined){ s.style.height = (c ? 18 + c * 8 : 14) + "%"; s.dataset.niveau = !c ? 0 : c <= 4 ? 1 : c <= 6 ? 2 : c <= 7 ? 3 : 4; }
    balk.appendChild(s);
  }
  k.appendChild(balk);
  return k;
}

// ---------- zoeken in eerdere dagen ----------
// Zoekt in alle tekst van een dag (antwoorden, andere vragen, ochtend). Hoofdletters en accenten tellen niet mee.
let histZoek = "";
const zoekNorm = s => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
// alle teksten van een dag met het label van de vraag erbij
function zoekTeksten(e){
  const uit = [];
  const verzamel = (w, label) => {
    if(typeof w === "string"){ if(w.trim()) uit.push([label, w]); }
    else if(Array.isArray(w)) w.forEach(x => verzamel(x, label));
    else if(w && typeof w === "object") Object.values(w).forEach(x => verzamel(x, label));
  };
  const lab = id => { const st = typeof DB_STIJL !== "undefined" && DB_STIJL[id]; return st ? vt(st.t[0], st.t[1]) : vt("Dagbeschouwing", "Daily reflection"); };
  Object.entries(e.answers || {}).forEach(([id, a]) => verzamel(a, lab(id)));
  Object.entries(e.extra || {}).forEach(([id, t]) => verzamel(t, lab(id)));
  if(e.ochtend) verzamel(e.ochtend.voornemen, vt("Ochtend", "Morning"));
  return uit;
}
// stukje tekst rond de vondst, met de vondst gemarkeerd
function zoekStukje(tekst, q){
  const t = tekst.replace(/\s+/g, " ");
  let n = "", pos = [];
  for(let i = 0; i < t.length; i++){ const c = zoekNorm(t[i]); for(let j = 0; j < c.length; j++){ n += c[j]; pos.push(i); } }
  const i = n.indexOf(q); if(i < 0) return null;
  const van = pos[i], tot = pos[i + q.length - 1] + 1;
  const begin = Math.max(0, van - 40), eind = Math.min(t.length, tot + 60);
  const d = el("div", "zkstuk");
  d.appendChild(document.createTextNode((begin > 0 ? "…" : "") + t.slice(begin, van)));
  d.appendChild(el("mark", null, t.slice(van, tot)));
  d.appendChild(document.createTextNode(t.slice(tot, eind) + (eind < t.length ? "…" : "")));
  return d;
}
function histZoekBlok(list, rest){
  const blok = el("div", "histzoek");
  const veld = el("div", "zkveld");
  veld.innerHTML = '<svg class="i" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';
  const inp = el("input"); inp.type = "search"; inp.value = histZoek; inp.autocomplete = "off"; inp.enterKeyHint = "search";
  inp.placeholder = vt("Zoek in je dagen, bijv. werk", "Search your days, e.g. work");
  inp.setAttribute("aria-label", vt("Zoek in je eerdere dagen", "Search your earlier days"));
  const wis = el("button", "zkwis"); wis.type = "button"; wis.setAttribute("aria-label", vt("Zoekwoord wissen", "Clear search"));
  wis.innerHTML = '<svg class="i" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  veld.appendChild(inp); veld.appendChild(wis); blok.appendChild(veld);
  const uitkomst = el("div", "zkuit"); uitkomst.setAttribute("aria-live", "polite"); blok.appendChild(uitkomst);
  let timer = 0;
  const toon = () => {
    histZoek = inp.value; wis.hidden = !inp.value;
    const q = zoekNorm(inp.value.trim()); uitkomst.innerHTML = "";
    if(q.length < 2){ rest.hidden = false; return; }
    rest.hidden = true;
    let nDagen = 0; const kaarten = [];
    list.forEach(e => {
      const stukken = [];
      zoekTeksten(e).forEach(([label, tekst]) => { const st = zoekStukje(tekst, q); if(st) stukken.push([label, st]); });
      if(!stukken.length) return;
      nDagen++;
      const c = el("div", "card item zkdag");
      const kop = el("div", "t", parseKey(e.date).toLocaleDateString(locale(), {weekday: "long", day: "numeric", month: "long", year: "numeric"}));
      const emo = el("div", "emo", e.cijfer || "–");
      { const n = +e.cijfer; emo.dataset.niveau = !n ? 0 : n <= 4 ? 1 : n <= 6 ? 2 : n <= 7 ? 3 : 4; }
      const mid = el("div"); mid.style.cssText = "flex:1;min-width:0"; mid.appendChild(kop);
      stukken.slice(0, 3).forEach(([label, st]) => { st.insertBefore(el("b", null, label + ": "), st.firstChild); mid.appendChild(st); });
      if(stukken.length > 3) mid.appendChild(el("div", "zkmeer", vt("en nog " + (stukken.length - 3) + " keer", "and " + (stukken.length - 3) + " more")));
      c.appendChild(emo); c.appendChild(mid);
      c.onclick = () => openSummary(e, true); toetsKlik(c);
      kaarten.push(c);
    });
    uitkomst.appendChild(el("div", "zkaantal", nDagen
      ? vt(nDagen === 1 ? "1 dag gevonden" : nDagen + " dagen gevonden", nDagen === 1 ? "1 day found" : nDagen + " days found")
      : vt("Niets gevonden. Probeer een ander woord.", "Nothing found. Try another word.")));
    kaarten.forEach(k => uitkomst.appendChild(k));
  };
  inp.oninput = () => { clearTimeout(timer); timer = setTimeout(toon, 150); };
  wis.onclick = () => { inp.value = ""; toon(); inp.focus(); };
  toon();
  return blok;
}
