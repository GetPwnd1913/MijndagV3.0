// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- feestdagenplan (Kerst en Oud en Nieuw) ----------
// Voor elke feestdag een kort plan: waar en met wie, wat lastig kan worden, je uitweg, wie je belt, een meeting en iets fijns.
// Opslag per jaar: settings.feest = {"2026": {kerst: {waar, lastig: [], uitweg, bellen: [], meeting, fijn}, oud: {...}}}.
// Knopjes (lastig) worden in het Nederlands bewaard; FD_LASTIG geeft de Engelse tekst.
// Te zien: in december (tot en met 6 januari) als kaart in het noodplan en in het terugvalpreventieplan;
// op het beginscherm alleen als één melding in de bestaande meldingenregel (niet als losse kaart), zodat het rustig blijft.
const FD_MOMENTEN = [
  {id: "kerst", nl: "Kerst", en: "Christmas", dagen: ["12-24", "12-25", "12-26"]},
  {id: "oud", nl: "Oud en Nieuw", en: "New Year", dagen: ["12-31", "01-01"]}
];
const FD_LASTIG = [["drank op tafel", "drinks on the table"], ["ruzie in de familie", "family arguments"], ["alleen zijn", "being alone"], ["oude vrienden", "old friends"],
  ["feesten en vuurwerk", "parties and fireworks"], ["herinneringen aan vroeger", "memories of the past"], ["drukte en verwachtingen", "busyness and expectations"],
  ["geld uitgeven", "spending money"], ["geen meetings in de buurt", "no meetings nearby"], ["mensen die gebruiken", "people who use"]];
const FD_EN = {}; FD_LASTIG.forEach(p => { FD_EN[p[0]] = p[1]; });
const fdT = s => isEn() ? (FD_EN[s] || s) : s;
const FD_VELDEN = [
  {k: "waar", t: "Waar ben ik en met wie?", te: "Where will I be, and with whom?", ph: "Bijvoorbeeld: kerstavond bij mijn zus, eerste kerstdag thuis met een vriend uit het programma", phe: "For example: Christmas Eve at my sister's, Christmas Day at home with a friend from the programme"},
  {k: "lastig", lijst: 1, t: "Wat kan lastig worden?", te: "What could be difficult?"},
  {k: "uitweg", t: "Mijn uitweg: hoe ga ik weg als het niet goed voelt?", te: "My way out: how do I leave if it doesn't feel right?", ph: "Bijvoorbeeld: ik ga met eigen vervoer en spreek vooraf af hoe laat ik weg ga", phe: "For example: I take my own transport and agree beforehand what time I'll leave"},
  {k: "bellen", mensen: 1, t: "Wie bel ik als het moeilijk wordt?", te: "Who do I call if it gets hard?"},
  {k: "meeting", t: "Welke meeting doe ik?", te: "Which meeting will I go to?", ph: "Rond de feestdagen zijn er vaak extra meetings, ook online", phe: "Around the holidays there are often extra meetings, online too"},
  {k: "fijn", t: "Iets fijns voor mezelf", te: "Something nice for myself", ph: "Bijvoorbeeld: een wandeling in de ochtend, een film, lekker eten koken", phe: "For example: a morning walk, a film, cooking a nice meal"}
];

const fdNu = () => typeof homeNu === "function" ? homeNu() : new Date();
// het jaar waar het plan bij hoort: in januari nog het plan van december ervoor
const fdJaar = () => { const d = fdNu(); return String(d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear()); };
// seizoen: 1 december t/m 6 januari
const fdSeizoen = () => { const d = fdNu(); return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6); };
const fdPlan = () => (((settings.feest || {})[fdJaar()]) || {});
const fdMoment = id => fdPlan()[id] || {};
const fdGevuld = id => { const m = fdMoment(id); return FD_VELDEN.some(v => v.lijst || v.mensen ? (m[v.k] || []).length : (m[v.k] || "").trim()); };
let fdSaveTimer = null;
function fdZet(id, k, v){
  settings.feest = Object.assign({}, settings.feest || {});
  const j = fdJaar(), plan = Object.assign({}, settings.feest[j] || {}), m = Object.assign({}, plan[id] || {});
  const leeg = Array.isArray(v) ? !v.length : !String(v || "").trim();
  if(leeg) delete m[k]; else m[k] = v;
  plan[id] = m; settings.feest[j] = plan;
  settings.updated = Date.now(); local.set("settings", settings);
  clearTimeout(fdSaveTimer); fdSaveTimer = setTimeout(() => saveSettingsNow(), 500);
}
// welk moment is het eerst aan de beurt (of nu bezig)? met het aantal dagen tot de eerste dag
function fdVolgende(){
  const d = fdNu(), nu = new Date(d.getFullYear(), d.getMonth(), d.getDate()), j = +fdJaar();
  for(const m of FD_MOMENTEN){
    const dagen = m.dagen.map(x => { const [mm, dd] = x.split("-").map(Number); return new Date(mm === 1 ? j + 1 : j, mm - 1, dd); });
    const laatste = dagen[dagen.length - 1];
    if(nu <= laatste) return {m, over: Math.round((dagen[0] - nu) / 86400000)};
  }
  return null;
}
const fdWanneer = v => v.over <= 0 ? vt("Het is nu " + v.m.nl + ".", "It's " + v.m.en + " now.") : v.over === 1 ? vt("Morgen is het " + v.m.nl + ".", "Tomorrow it's " + v.m.en + ".") : vt("Over " + v.over + " dagen is het " + v.m.nl + ".", v.m.en + " is in " + v.over + " days.");

// ---- het plan invullen (eigen scherm, zelfde stijl als de app) ----
let fdTab = null;
function fdOpen(id){
  const oud = $("fdScherm"); if(oud) oud.remove();
  const v = fdVolgende();
  fdTab = id || (v ? v.m.id : "kerst");
  const terug = document.activeElement;
  const ov = el("div", "fdscherm"); ov.id = "fdScherm"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-labelledby", "fdKop");
  const inh = el("div", "fdinhoud"); ov.appendChild(inh);
  const sluit = () => { document.removeEventListener("keydown", toets); ov.classList.remove("aan"); document.documentElement.classList.remove("fdopen"); setTimeout(() => ov.remove(), 300); saveSettingsNow(); fdVernieuwOveral(); if(terug && terug.focus && document.contains(terug)) try{ terug.focus(); }catch(e){} };
  const toets = e => { if(e.key === "Escape") sluit(); };
  document.addEventListener("keydown", toets);
  const teken = () => {
    inh.innerHTML = "";
    const boven = el("div", "fdboven");
    const x = el("button", "iconbtn"); x.type = "button"; x.appendChild(icon("x")); x.setAttribute("aria-label", vt("Sluiten", "Close")); x.onclick = sluit;
    boven.appendChild(x); inh.appendChild(boven);
    const kop = el("div", "fdkop");
    kop.appendChild(fdIcoon(40));
    const kt = el("div"); const h = el("h2", null, vt("Mijn feestdagenplan", "My holiday plan")); h.id = "fdKop"; h.tabIndex = -1; kt.appendChild(h);
    kt.appendChild(el("p", null, vt("De feestdagen zijn voor veel mensen in herstel lastige dagen. Met een plan weet je vooraf wat je doet, ook als het tegenzit.", "For many people in recovery the holidays are difficult days. With a plan you know beforehand what you'll do, even when things get hard.")));
    kop.appendChild(kt); inh.appendChild(kop);
    const tabs = el("div", "tvtabs fdtabs"); tabs.setAttribute("role", "tablist");
    FD_MOMENTEN.forEach(m => {
      const t = el("button", "tvtab" + (m.id === fdTab ? " on" : "")); t.type = "button"; t.setAttribute("role", "tab"); t.setAttribute("aria-selected", m.id === fdTab ? "true" : "false");
      t.appendChild(document.createTextNode(vt(m.nl, m.en)));
      if(fdGevuld(m.id)){ const c = icon("check", 16); c.classList.add("fdvink"); t.appendChild(c); }
      t.onclick = () => { fdTab = m.id; teken(); };
      tabs.appendChild(t);
    });
    inh.appendChild(tabs);
    const id = fdTab, M = fdMoment(id);
    FD_VELDEN.forEach(v => {
      const c = el("div", "card fdveld");
      c.appendChild(el("div", "qtitle", vt(v.t, v.te)));
      if(v.lijst || v.mensen){
        const chips = el("div", "chips"); chips.style.marginTop = "10px";
        const basis = v.lijst ? FD_LASTIG.map(p => p[0]) : ((settings.sos || {}).contacts || []).map(p => (p.name || "").trim()).filter(Boolean);
        let eigen = false;
        const tk = () => {
          chips.innerHTML = "";
          const gekozen = fdMoment(id)[v.k] || [];
          basis.concat(gekozen.filter(g => basis.indexOf(g) < 0)).forEach(item => {
            const on = gekozen.indexOf(item) >= 0;
            const b = el("button", "chip" + (on ? " on" : ""), v.lijst ? fdT(item) : item); b.type = "button"; b.setAttribute("aria-pressed", on ? "true" : "false");
            b.onclick = () => { const cur = (fdMoment(id)[v.k] || []).slice(), j = cur.indexOf(item); if(j >= 0) cur.splice(j, 1); else cur.push(item); fdZet(id, v.k, cur); tk(); fdTabVink(tabs); };
            chips.appendChild(b);
          });
          if(eigen){
            const f = el("div"); f.style.cssText = "display:flex;gap:6px;flex-basis:100%;margin-top:4px";
            const inp = el("input", "sosinp"); inp.placeholder = v.mensen ? vt("Naam…", "Name…") : vt("Typ je eigen woorden…", "Type your own words…");
            const ok = el("button", "primary", vt("Toevoegen", "Add")); ok.type = "button"; ok.style.cssText = "flex:none;padding:10px 14px";
            const doe = () => { const w = inp.value.trim().replace(/\s+/g, " "); if(w){ const cur = (fdMoment(id)[v.k] || []).slice(); if(cur.indexOf(w) < 0) cur.push(w); fdZet(id, v.k, cur); } eigen = false; tk(); fdTabVink(tabs); };
            ok.onclick = doe; inp.onkeydown = e => { if(e.key === "Enter"){ e.preventDefault(); doe(); } if(e.key === "Escape"){ e.stopPropagation(); eigen = false; tk(); } };
            f.appendChild(inp); f.appendChild(ok); chips.appendChild(f); requestAnimationFrame(() => inp.focus());
          } else {
            const plus = el("button", "chip start", v.mensen ? vt("+ Iemand anders", "+ Someone else") : vt("+ Eigen", "+ Own")); plus.type = "button";
            plus.onclick = () => { eigen = true; tk(); }; chips.appendChild(plus);
          }
        };
        tk(); c.appendChild(chips);
        if(v.mensen && !basis.length) { const n = note(vt("Tip: zet in je noodplan wie je kunt bellen, dan staan ze hier meteen.", "Tip: add who you can call to your emergency plan, then they'll show up here straight away.")); c.appendChild(n); }
      } else {
        const ta = el("textarea"); ta.rows = 2; ta.value = M[v.k] || ""; ta.placeholder = vt(v.ph, v.phe); ta.setAttribute("aria-label", vt(v.t, v.te));
        ta.oninput = () => { fdZet(id, v.k, ta.value); fdTabVink(tabs); };
        c.appendChild(ta);
      }
      inh.appendChild(c);
    });
    const r = el("div", "row"); r.style.marginTop = "4px";
    const ander = FD_MOMENTEN.find(m => m.id !== id);
    const nb = el("button", "ghost", vt("Naar ", "Go to ") + vt(ander.nl, ander.en)); nb.type = "button"; nb.onclick = () => { fdTab = ander.id; teken(); ov.scrollTop = 0; };
    const kl = el("button", "primary", vt("Klaar", "Done")); kl.type = "button"; kl.onclick = sluit;
    r.appendChild(nb); r.appendChild(kl); inh.appendChild(r);
    inh.appendChild(el("p", "note fdbewaard", vt("Alles wordt vanzelf bewaard.", "Everything is saved automatically.")));
  };
  teken();
  document.body.appendChild(ov);
  document.documentElement.classList.add("fdopen");
  requestAnimationFrame(() => { ov.classList.add("aan"); const h = $("fdKop"); if(h) h.focus({preventScroll: true}); });
}
// vinkje op het tabje bijwerken zonder alles opnieuw te tekenen (dan blijft de focus in het vak)
function fdTabVink(tabs){
  Array.from(tabs.children).forEach((t, i) => {
    const m = FD_MOMENTEN[i], heeft = !!t.querySelector(".fdvink");
    if(fdGevuld(m.id) && !heeft){ const c = icon("check", 16); c.classList.add("fdvink"); t.appendChild(c); }
    if(!fdGevuld(m.id) && heeft) t.querySelector(".fdvink").remove();
  });
}
function fdVernieuwOveral(){
  if(typeof renderFeestMelding === "function") renderFeestMelding();
  if($("sosBox") && $("view-sos") && !$("view-sos").classList.contains("hidden")) renderSos();
  if(typeof renderWerkboek === "function" && $("view-werkboek") && !$("view-werkboek").classList.contains("hidden")) renderWerkboek();
}
function fdIcoon(size){
  const s = icon("x", size || 24); s.classList.add("fdic");
  s.innerHTML = '<path d="M12 2.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6L12 8.5 9.6 9.7l.5-2.6-1.9-1.8 2.6-.4z"/><path d="M12 10l-6 9h12z"/><path d="M8.5 15.2h7M7.2 17.2h9.6"/><path d="M12 19v2.5"/>';
  return s;
}

// ---- kaart met je plan (noodplan en terugvalpreventieplan), alleen in het seizoen ----
function fdKaart(){
  if(!fdSeizoen()) return null;
  const v = fdVolgende();
  const c = el("div", "card fdkaart");
  const kop = el("div", "fdkaartkop"); kop.appendChild(fdIcoon(26));
  const kt = el("div"); kt.appendChild(el("div", "qtitle", vt("Mijn feestdagenplan", "My holiday plan")));
  if(v) kt.appendChild(el("small", null, fdWanneer(v)));
  kop.appendChild(kt); c.appendChild(kop);
  const gevuld = FD_MOMENTEN.filter(m => fdGevuld(m.id));
  if(!gevuld.length){
    const n = note(vt("Bereid je voor op Kerst en Oud en Nieuw: waar ben je, wat kan lastig worden, en wat doe je dan?", "Prepare for Christmas and New Year: where will you be, what could be difficult, and what will you do then?")); n.style.marginTop = "8px"; c.appendChild(n);
    const b = el("button", "primary", vt("Maak mijn plan", "Make my plan")); b.type = "button"; b.style.marginTop = "12px"; b.onclick = () => fdOpen();
    c.appendChild(b); return c;
  }
  // het eerstvolgende moment laten zien (of het enige dat is ingevuld)
  const m = v && fdGevuld(v.m.id) ? v.m : gevuld[0], M = fdMoment(m.id);
  c.appendChild(el("div", "tvkop", vt(m.nl, m.en)));
  const regel = (lab, waarde) => { if(!waarde) return; const r = el("div", "fdregel"); r.appendChild(el("small", null, lab)); r.appendChild(el("span", null, waarde)); c.appendChild(r); };
  regel(vt("Waar en met wie", "Where and with whom"), (M.waar || "").trim());
  if((M.lastig || []).length){ const r = el("div", "fdregel"); r.appendChild(el("small", null, vt("Kan lastig worden", "Could be difficult"))); r.appendChild(tvTags((M.lastig || []).map(fdT))); c.appendChild(r); }
  regel(vt("Mijn uitweg", "My way out"), (M.uitweg || "").trim());
  // bellen: met belknop als het nummer in het noodplan staat
  if((M.bellen || []).length){
    const r = el("div", "fdregel"); r.appendChild(el("small", null, vt("Ik bel", "I call")));
    const w = el("div", "fdbellen");
    (M.bellen || []).forEach(n => {
      const p = ((settings.sos || {}).contacts || []).find(x => (x.name || "").trim() === n && x.phone);
      if(p){ const a = el("a", "chip fdbel", vt("Bel ", "Call ") + (typeof zhNaam === "function" ? zhNaam(p) : n)); a.href = "tel:" + p.phone.replace(/[^\d+]/g, ""); w.appendChild(a); }
      else w.appendChild(el("span", "tvtag", n));
    });
    r.appendChild(w); c.appendChild(r);
  }
  regel(vt("Meeting", "Meeting"), (M.meeting || "").trim());
  regel(vt("Iets fijns", "Something nice"), (M.fijn || "").trim());
  const r = el("div", "tvlinks");
  const a = el("button", "linkbtn", vt("Hele plan bekijken of aanpassen", "View or edit the whole plan")); a.type = "button"; a.onclick = () => fdOpen(m.id);
  r.appendChild(a); c.appendChild(r);
  return c;
}

// ---- melding op het beginscherm (in de meldingenregel, niet als losse kaart) ----
// Nog geen plan: van 1 december tot de laatste feestdag. Wel een plan: alleen vanaf 2 dagen voor een feestdag tot en met die dagen.
const FD_WEG = "dagbeschouwing:fdMeldingWeg";
function renderFeestMelding(){
  const c = $("feestRemind"); if(!c) return;
  c.innerHTML = "";
  let weg = ""; try{ weg = localStorage.getItem(FD_WEG) || ""; }catch(e){}
  const v = fdSeizoen() ? fdVolgende() : null, tk = todayKey();
  const geenPlan = v && !FD_MOMENTEN.some(m => fdGevuld(m.id));
  const binnenkort = v && fdGevuld(v.m.id) && v.over <= 2;
  const toon = !!v && weg !== tk && (geenPlan || binnenkort || !fdGevuld(v.m.id));
  c.classList.toggle("hidden", !toon);
  if(!toon) return;
  const rij = el("div", "fdmeld"); rij.appendChild(fdIcoon(24));
  const t = el("div");
  t.appendChild(el("div", "qtitle", binnenkort ? fdWanneer(v) : vt("De feestdagen komen eraan", "The holidays are coming")));
  t.appendChild(el("div", "note", binnenkort ? vt("Kijk nog even naar je plan: je uitweg en wie je belt.", "Take another look at your plan: your way out and who you call.")
    : vt("Maak een plan voor " + v.m.nl + ", dan weet je vooraf wat je doet.", "Make a plan for " + v.m.en + ", so you know beforehand what you'll do.")));
  rij.appendChild(t); c.appendChild(rij);
  const r = el("div", "row"); r.style.cssText = "justify-content:flex-start;margin-top:10px";
  const b = el("button", "primary", binnenkort ? vt("Bekijk mijn plan", "View my plan") : vt("Maak mijn plan", "Make my plan")); b.type = "button"; b.onclick = () => fdOpen(v.m.id);
  const n = el("button", "ghost", vt("Niet nu", "Not now")); n.type = "button";
  n.onclick = () => { try{ localStorage.setItem(FD_WEG, tk); }catch(e){} renderFeestMelding(); };
  r.appendChild(b); r.appendChild(n); c.appendChild(r);
}
