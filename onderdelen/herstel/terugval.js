// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- terugvalpreventieplan (in het noodplan) ----------
// Stoplicht: groen (het gaat goed), oranje (let op), rood (gevaar). Het plan maak je met opdrachten.
// Opslag: settings.terugval = {items: {"groen.denk": [...]}, notes: {groen: "..."}}; settings.kleuren = {"2026-11-24": "oranje"}.
// Knopjes worden in het Nederlands bewaard (sleutel); TV_EN geeft de Engelse tekst.
const TV_ZONES = {
  groen:  {nl: "Groen",  en: "Green",  kop: "Het gaat goed", kopEn: "Doing well"},
  oranje: {nl: "Oranje", en: "Orange", kop: "Let op",        kopEn: "Watch out"},
  rood:   {nl: "Rood",   en: "Red",    kop: "Gevaar",        kopEn: "Danger"}
};
// [nl, en] paren per lijst
const TV_LIJSTEN = {
  "groen.denk": [["ik kan dit aan","I can handle this"],["ik heb hulp om me heen","I have help around me"],["het is goed zoals het is","it's fine as it is"],["ik heb zin in de dag","I'm looking forward to the day"],["ik ben dankbaar","I'm grateful"],["één dag tegelijk","one day at a time"]],
  "groen.voel": [["rustig","calm"],["blij","happy"],["dankbaar","grateful"],["hoopvol","hopeful"],["trots","proud"],["uitgerust","rested"],["ontspannen","relaxed"]],
  "groen.doe": [["ik ga naar meetings","I go to meetings"],["ik bel mijn sponsor","I call my sponsor"],["ik slaap goed","I sleep well"],["ik eet op tijd","I eat on time"],["ik kom mijn afspraken na","I keep my appointments"],["ik vul mijn dagbeschouwing in","I fill in my daily reflection"],["ik praat over wat ik voel","I talk about what I feel"],["ik sport of wandel","I exercise or walk"]],
  "groen.actie": [["mijn vaste dagritme","my regular daily routine"],["meetings","meetings"],["contact met mijn sponsor","contact with my sponsor"],["service doen","doing service"],["goed slapen","sleeping well"],["stappenwerk","step work"],["tijd met fijne mensen","time with good people"],["gebed of meditatie","prayer or meditation"]],
  "terugblik": [["ik ging minder naar meetings","I went to fewer meetings"],["ik belde mijn sponsor niet meer","I stopped calling my sponsor"],["ik trok me terug","I withdrew"],["ik sliep slecht","I slept badly"],["ik loog over kleine dingen","I lied about small things"],["ik zocht oude vrienden op","I looked up old friends"],["ik dacht dat ik het alleen kon","I thought I could do it alone"],["ik had veel stress","I had a lot of stress"],["ik verveelde me","I was bored"],["ik had geld op zak","I had money on me"],["ik werd snel boos","I got angry quickly"]],
  "oranje.denk": [["het gaat wel, ik hoef niet naar een meeting","I'm fine, I don't need a meeting"],["niemand begrijpt me","nobody understands me"],["ik heb het verdiend","I deserve it"],["het maakt toch niet uit","it doesn't matter anyway"],["ik heb het onder controle","I have it under control"],["ik denk vaak aan vroeger","I often think about the old days"]],
  "oranje.voel": [["onrustig","restless"],["gespannen","tense"],["prikkelbaar","irritable"],["eenzaam","lonely"],["verveeld","bored"],["moe","tired"],["somber","low"],["leeg","empty"]],
  "oranje.doe": [["ik sla meetings over","I skip meetings"],["ik bel mijn sponsor niet","I don't call my sponsor"],["ik trek me terug","I withdraw"],["ik slaap slecht","I sleep badly"],["ik eet slecht","I eat badly"],["ik lieg over kleine dingen","I lie about small things"],["ik zoek ruzie","I pick fights"],["ik kom afspraken niet na","I don't keep appointments"],["ik zit veel op mijn telefoon","I'm on my phone a lot"]],
  "oranje.actie": [["mijn sponsor bellen","call my sponsor"],["naar een meeting gaan","go to a meeting"],["het bespreken met mijn begeleider","talk it through with my support worker"],["eerlijk vertellen hoe het gaat","say honestly how I'm doing"],["mijn dagritme weer oppakken","get back into my daily routine"],["op tijd naar bed","go to bed on time"],["HALT checken: honger, boos, eenzaam, moe","check HALT: hungry, angry, lonely, tired"],["dit plan teruglezen","read this plan again"]],
  "rood.denk": [["één keer kan wel","once won't hurt"],["niemand merkt het","nobody will notice"],["het is toch al mislukt","it has already failed anyway"],["ik wil even weg uit mijn hoofd","I just want to escape my head"],["ik weet waar ik het kan halen","I know where I can get it"],["ik kan het toch niet","I can't do it anyway"]],
  "rood.voel": [["sterke zucht","strong craving"],["paniek","panic"],["wanhoop","despair"],["woede","rage"],["leeg","empty"],["schaamte","shame"],["alleen","alone"]],
  "rood.doe": [["ik zoek contact met oude gebruiksvrienden","I contact old using friends"],["ik ga naar plekken waar ik gebruikte","I go to places where I used"],["ik regel geld","I arrange money"],["ik neem mijn telefoon niet op","I don't answer my phone"],["ik lieg over waar ik ben","I lie about where I am"],["ik houd me niet meer aan mijn plan","I stop following my plan"]],
  "rood.actie": [["nu mijn sponsor bellen","call my sponsor now"],["iemand van mijn lijst bellen","call someone on my list"],["weggaan van de plek","leave the place"],["naar iemand toe gaan","go to someone"],["naar een meeting gaan","go to a meeting"],["de film doorspoelen tot het eind","play the tape through to the end"],["mijn begeleiding inlichten","inform my support workers"],["geen geld bij me houden","not keep money on me"]],
  "situaties": [["alleen thuis","alone at home"],["feestjes","parties"],["uitgaan","going out"],["geld krijgen","getting money"],["ruzie","an argument"],["verjaardagen","birthdays"],["feestdagen","holidays"],["mijn oude buurt","my old neighbourhood"],["oude vrienden tegenkomen","running into old friends"],["slecht nieuws","bad news"],["een weekend zonder plan","a weekend without a plan"],["na een hele goede dag","after a really good day"],["drukte en stress","busyness and stress"]],
  "gedachten.ziek": [["één keer kan wel","once won't hurt"],["ik heb het verdiend","I deserve it"],["het was toch niet zo erg","it wasn't that bad"],["ik kan het nu wel aan","I can handle it now"],["niemand merkt het","nobody will notice"],["morgen begin ik weer","I'll start again tomorrow"]],
  "gedachten.tegen": [["één keer is nooit één keer","once is never once"],["speel de film door tot het eind","play the tape through to the end"],["ik heb hier hard voor gewerkt","I worked hard for this"],["de zucht gaat voorbij","the craving will pass"],["alleen voor vandaag","just for today"],["eerst bel ik iemand","first I call someone"],["denk aan waarom ik clean blijf","remember why I stay clean"]],
  "aanspreken.wat": [["eerlijk zeggen wat ze zien","say honestly what they see"],["vragen hoe het echt gaat","ask how I'm really doing"],["mijn sponsor bellen","call my sponsor"],["met me naar een meeting gaan","go to a meeting with me"],["mijn plan met me doorlopen","go through my plan with me"]],
  "uitglijder": [["meteen stoppen","stop straight away"],["het eerlijk vertellen","tell the truth about it"],["mijn sponsor bellen","call my sponsor"],["mijn begeleiding inlichten","inform my support workers"],["naar een meeting gaan","go to a meeting"],["mezelf niet afkraken","not beat myself up"],["kijken wat de aanleiding was","look at what triggered it"],["dit plan aanpassen","update this plan"],["opnieuw beginnen: alleen voor vandaag","start again: just for today"]]
};
// wie mag me aanspreken: de lijst "wie" uit de dagbeschouwing (zonder mezelf en een onbekende)
function tvLijst(k){
  if(k === "aanspreken.wie") return WHO.map((w, i) => [w, WHO_EN[i]]).filter(p => p[0] !== "mezelf" && p[0] !== "een onbekende");
  return TV_LIJSTEN[k] || [];
}
const TV_EN = {};
Object.keys(TV_LIJSTEN).forEach(k => TV_LIJSTEN[k].forEach(p => { TV_EN[p[0]] = p[1]; }));
const tvT = s => { if(!isEn()) return s; if(TV_EN[s]) return TV_EN[s]; const i = WHO.indexOf(s); return i >= 0 ? WHO_EN[i] : vItem(s); };
const tvCap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

// rijen per kleur: zelfde vier vragen, eigen woorden per kleur
const tvZoneRijen = z => {
  const L = {
    groen:  [["Wat denk ik als het goed gaat?", "What do I think when things are going well?"], ["Hoe voel ik me dan?", "How do I feel then?"], ["Wat doe ik dan?", "What do I do then?"], ["Wat houdt mij in het groen?", "What keeps me in the green?"]],
    oranje: [["Welke gedachten zijn een eerste waarschuwing?", "Which thoughts are an early warning?"], ["Wat voel ik dan?", "What do I feel then?"], ["Wat doe ik dan anders dan normaal?", "What do I do differently from usual?"], ["Wat doe ik als ik dit merk?", "What do I do when I notice this?"]],
    rood:   [["Welke gedachten betekenen gevaar?", "Which thoughts mean danger?"], ["Wat voel ik dan?", "What do I feel then?"], ["Wat doe ik dan?", "What do I do then?"], ["Wat doe ik nu meteen?", "What do I do right away?"]]
  }[z];
  return ["denk", "voel", "doe", "actie"].map((d, i) => ({k: z + "." + d, l: L[i][0], le: L[i][1]}));
};
const TV_STAPPEN = [
  {id: "groen", zone: "groen", t: "Groen: zo gaat het goed met mij", te: "Green: this is me doing well",
   tip: "Begin met hoe het eruitziet als het goed gaat. Dan merk je sneller wanneer het verandert. Tik aan wat bij jou past en voeg je eigen woorden toe.",
   tipEn: "Start with what it looks like when things go well. Then you notice sooner when it changes. Tap what fits you and add your own words.",
   rows: tvZoneRijen("groen")},
  {id: "terugblik", t: "Terugblik: wat ging eraan vooraf?", te: "Looking back: what came before?",
   tip: "Denk aan een eerdere terugval, of een moment dat het bijna misging. Wat waren de eerste tekenen, dagen of weken ervoor? Wat je hier vindt, hoort vaak ook bij oranje.",
   tipEn: "Think of an earlier relapse, or a moment when it nearly went wrong. What were the first signs, days or weeks before? What you find here often belongs with orange too.",
   rows: [{k: "terugblik", l: "Wat waren de eerste tekenen?", le: "What were the first signs?"}]},
  {id: "oranje", zone: "oranje", t: "Oranje: de eerste waarschuwingen", te: "Orange: the first warnings",
   tip: "Oranje is het moment dat het begint te schuiven. Je gebruikt niet, maar je bent er wel minder goed bij. Hoe eerder je dit ziet, hoe makkelijker je terug naar groen gaat.",
   tipEn: "Orange is when things start to slip. You are not using, but you are less on top of things. The sooner you see it, the easier it is to get back to green.",
   rows: tvZoneRijen("oranje")},
  {id: "rood", zone: "rood", t: "Rood: hier is het gevaarlijk", te: "Red: this is where it gets dangerous",
   tip: "Rood is het moment dat gebruik dichtbij is. Schrijf op wat je dan meteen doet. Houd het kort en concreet, zodat je het ook kunt als je hoofd vol zit.",
   tipEn: "Red is when using is close. Write down what you do right away. Keep it short and concrete, so you can still do it when your head is full.",
   rows: tvZoneRijen("rood")},
  {id: "situaties", t: "Gevaarlijke situaties", te: "Risky situations",
   tip: "In sommige situaties is de kans op gebruik groter. Als je ze kent, kun je je erop voorbereiden of ze vermijden.",
   tipEn: "In some situations the chance of using is higher. If you know them, you can prepare for them or avoid them.",
   rows: [{k: "situaties", l: "Welke situaties zijn gevaarlijk voor mij?", le: "Which situations are risky for me?"}]},
  {id: "gedachten", t: "Gedachten die me willen laten gebruiken", te: "Thoughts that want me to use",
   tip: "De verslaving praat soms mee in je hoofd. Als je die gedachten herkent, kun je er iets tegenover zetten.",
   tipEn: "The addiction sometimes talks along in your head. If you recognise those thoughts, you can put something against them.",
   rows: [{k: "gedachten.ziek", l: "Welke gedachten herken ik?", le: "Which thoughts do I recognise?"}, {k: "gedachten.tegen", l: "Wat zeg ik daartegen?", le: "What do I say back?"}]},
  {id: "aanspreken", t: "Wie mag me aanspreken?", te: "Who can speak up to me?",
   tip: "Anderen zien het soms eerder dan jij. Spreek met ze af dat ze er iets van mogen zeggen als ze signalen zien.",
   tipEn: "Others sometimes see it before you do. Agree with them that they can say something when they see signs.",
   rows: [{k: "aanspreken.wie", l: "Wie mag me aanspreken als ze signalen zien?", le: "Who can speak up when they see signs?"}, {k: "aanspreken.wat", l: "Wat mogen ze dan doen?", le: "What can they do then?"}]},
  {id: "uitglijder", t: "Als ik toch gebruikt heb", te: "If I have used anyway",
   tip: "Een uitglijder hoeft geen terugval te worden. Hoe sneller je eerlijk bent en hulp vraagt, hoe beter. Je kunt altijd opnieuw beginnen.",
   tipEn: "A slip doesn't have to become a relapse. The sooner you are honest and ask for help, the better. You can always start again.",
   rows: [{k: "uitglijder", l: "Wat doe ik dan?", le: "What do I do then?"}]}
];

let tvStap = null, tvOpen = null, tvEigen = null, tvSaveTimer = null;
const tvData = () => { if(!settings.terugval || typeof settings.terugval !== "object") settings.terugval = {}; const d = settings.terugval; d.items = d.items || {}; d.notes = d.notes || {}; return d; };
const tvGet = k => ((settings.terugval || {}).items || {})[k] || [];
const tvNote = id => (((settings.terugval || {}).notes || {})[id] || "").trim();
const tvStapGevuld = s => s.rows.some(r => tvGet(r.k).length) || !!tvNote(s.id);
const tvZoneGevuld = z => tvZoneRijen(z).some(r => tvGet(r.k).length) || !!tvNote(z);
function tvBewaar(){ settings.updated = Date.now(); local.set("settings", settings); clearTimeout(tvSaveTimer); tvSaveTimer = setTimeout(() => saveSettingsNow(), 500); if(typeof wbxCheckAf === "function") wbxCheckAf(); if(typeof zhAlsDanVernieuw === "function") zhAlsDanVernieuw(); }
const tvKleurVandaag = () => (settings.kleuren || {})[todayKey()] || null;
function tvZetKleur(z){
  settings.kleuren = Object.assign({}, settings.kleuren || {});
  if(z) settings.kleuren[todayKey()] = z; else delete settings.kleuren[todayKey()];
  tvBewaar();
}
function tvNaarStap(i){ tvStap = i; tvEigen = null; wbOpen = "terugval"; wbToon(); }
const tvStapVan = id => TV_STAPPEN.findIndex(s => s.id === id);

function tvKicker(z, tekst){
  const k = el("div", "tvkicker"); if(z){ k.dataset.z = z; k.appendChild(el("span", "tvdot")); }
  k.appendChild(document.createTextNode(tekst)); return k;
}
function tvTags(list){ const w = el("div", "tvtags"); list.forEach(s => w.appendChild(el("span", "tvtag", tvCap(tvT(s))))); return w; }
function tvTerugLink(tekst, fn){ const b = el("button", "linkbtn tvterug"); b.type = "button"; b.appendChild(icon("chevL", 18)); b.appendChild(document.createTextNode(tekst)); b.onclick = fn; return b; }
function tvAfvinkLijst(list){
  const ol = el("ol", "soslist tvafvink");
  list.forEach((s, i) => {
    const li = el("li"); li.appendChild(el("div", "num", String(i + 1))); li.appendChild(el("span", "t", tvCap(tvT(s))));
    li.onclick = () => { li.classList.toggle("done"); li.setAttribute("aria-pressed", li.classList.contains("done") ? "true" : "false"); };
    toetsKlik(li); li.setAttribute("aria-pressed", "false");
    ol.appendChild(li);
  });
  return ol;
}

// ---- "Waar sta ik nu?" bovenaan het noodplan ----
function tvNuCard(){
  const c = el("div", "card tvnu");
  c.appendChild(el("div", "qtitle", vt("Waar sta ik nu?", "Where am I right now?")));
  const n = note(vt("Tik aan hoe het nu met je gaat. Je ziet meteen hoe je het herkent en wat je kunt doen.", "Tap how you are doing right now. You'll see straight away how to recognise it and what you can do.")); n.style.marginTop = "4px"; c.appendChild(n);
  const gekozen = tvKleurVandaag();
  if(tvOpen === null) tvOpen = gekozen;
  const rij = el("div", "tvkies"); rij.setAttribute("role", "group"); rij.setAttribute("aria-label", vt("Waar sta ik nu?", "Where am I right now?"));
  Object.keys(TV_ZONES).forEach(z => {
    const Z = TV_ZONES[z];
    const b = el("button", "tvknop" + (tvOpen === z ? " on" : "")); b.type = "button"; b.dataset.z = z;
    b.setAttribute("aria-pressed", tvOpen === z ? "true" : "false");
    b.appendChild(el("span", "tvdot"));
    b.appendChild(el("b", null, vt(Z.nl, Z.en)));
    b.appendChild(el("small", null, vt(Z.kop, Z.kopEn)));
    b.onclick = () => {
      if(tvOpen === z){ tvOpen = ""; tvZetKleur(null); } else { tvOpen = z; tvZetKleur(z); }
      renderSos();
      requestAnimationFrame(() => { const p = $("sosBox").querySelector(".tvpaneel"); if(p && p.getBoundingClientRect().top > window.innerHeight * 0.6) p.scrollIntoView({block: "start", behavior: "smooth"}); });
    };
    rij.appendChild(b);
  });
  c.appendChild(rij);
  if(tvOpen) c.appendChild(tvPaneel(tvOpen));
  return c;
}
function tvPaneel(z){
  const p = el("div", "tvpaneel"); p.dataset.z = z;
  const si = tvStapVan(z);
  p.appendChild(tvZoneKop(z));
  if(z === "rood" && typeof zhStartKnop === "function") p.appendChild(zhStartKnop());
  if(!tvZoneGevuld(z)){
    p.appendChild(el("div", "tvkop", vt("Je hebt " + TV_ZONES[z].nl.toLowerCase() + " nog niet ingevuld", "You haven't filled in " + TV_ZONES[z].en.toLowerCase() + " yet")));
    p.appendChild(note(vt("Maak de opdracht voor deze kleur. Dan staat hier precies hoe jij het herkent en wat je dan doet.", "Do the assignment for this colour. Then this shows exactly how you recognise it and what you do.")));
    const b = el("button", "primary", vt("Nu invullen", "Fill in now")); b.type = "button"; b.style.marginTop = "12px"; b.onclick = () => tvNaarStap(si);
    p.appendChild(b);
    if(z === "rood") p.appendChild(tvBelLijst());
    return p;
  }
  const [denk, voel, doe, actie] = tvZoneRijen(z).map(r => tvGet(r.k));
  const actieKop = {groen: vt("Dit houdt mij in het groen", "This keeps me in the green"), oranje: vt("Wat ik nu doe", "What I do now"), rood: vt("Doe dit nu meteen", "Do this right away")}[z];
  // bij rood eerst de acties en bellen; bij groen en oranje eerst herkennen
  const herken = () => {
    if(!(denk.length || voel.length || doe.length)) return;
    p.appendChild(el("div", "tvkop", z === "groen" ? vt("Zo merk ik dat het goed gaat", "This is how I notice I'm doing well") : vt("Zo herken ik het", "This is how I recognise it")));
    p.appendChild(tvHerken(denk, voel, doe));
  };
  const doen = () => {
    if(!actie.length) return;
    p.appendChild(el("div", "tvkop", actieKop));
    if(z !== "groen"){ const h = note(vt("Tik een stap aan als je hem gedaan hebt.", "Tap a step when you have done it.")); h.style.marginTop = "0"; p.appendChild(h); }
    p.appendChild(tvAfvinkLijst(actie));
  };
  if(z === "rood"){ doen(); p.appendChild(tvBelLijst()); herken(); }
  else { herken(); doen(); }
  if(z === "oranje"){
    const wie = tvGet("aanspreken.wie");
    if(wie.length){ p.appendChild(el("div", "tvkop", vt("Vertel het aan", "Tell"))); p.appendChild(tvTags(wie)); }
    const ad = typeof zhAlsDanOverzicht === "function" ? zhAlsDanOverzicht() : null;
    if(ad){ p.appendChild(el("div", "tvkop", vt("Mijn als-dan plan", "My if-then plan"))); p.appendChild(ad); }
  }
  if(tvNote(z)){ const t = el("div", "tvnotitie", tvNote(z)); p.appendChild(t); }
  if(z === "rood"){
    const ug = tvGet("uitglijder");
    if(ug.length){
      const d = el("details", "tvtoch"); const s = el("summary", null, vt("Heb je toch gebruikt?", "Have you used anyway?")); d.appendChild(s);
      const t = note(vt("Een uitglijder hoeft geen terugval te worden. Dit had je afgesproken:", "A slip doesn't have to become a relapse. This is what you agreed:")); t.style.marginTop = "6px"; d.appendChild(t);
      d.appendChild(tvAfvinkLijst(ug)); p.appendChild(d);
    }
  }
  // uit de beslisbalans (werkboek): wat clean zijn oplevert en wat gebruiken kost
  if(z !== "groen" && typeof wbLees === "function"){
    const it = (wbLees().balans || {}).items || {};
    if((it.vclean || []).length){ p.appendChild(el("div", "tvkop", vt("Wat clean zijn me oplevert", "What being clean gives me"))); p.appendChild(wbTags(it.vclean.slice(0, 6))); }
    if((it.ngebruik || []).length){ p.appendChild(el("div", "tvkop", vt("Wat gebruiken me kost", "What using costs me"))); p.appendChild(wbTags(it.ngebruik.slice(0, 6))); }
  }
  if(z === "oranje" && typeof plAlles === "function" && plAlles().length){
    const l = plAlles().slice().sort(() => Math.random() - 0.5).slice(0, 3);
    p.appendChild(el("div", "tvkop", vt("Iets doen wat ik leuk vind", "Do something I enjoy"))); p.appendChild(wbTags(l));
  }
  if(z !== "groen" && typeof potCard === "function"){
    const pk = el("button", "linkbtn tvpotlink", vt("Schud je pot met mooie momenten", "Shake your jar of good moments")); pk.type = "button";
    pk.onclick = () => { const pc = $("sosBox").querySelector(".potcard"); if(!pc) return; const k = pc.querySelector(".primary:not(.hidden)"); if(k) k.click(); pc.scrollIntoView({block: "start", behavior: "smooth"}); };
    p.appendChild(pk);
  }
  const r = el("div", "tvlinks");
  const a = el("button", "linkbtn", vt("Hele plan bekijken", "View my whole plan")); a.type = "button"; a.onclick = () => { tvStap = null; wbOpen = "terugval"; wbToon(); };
  const e = el("button", "linkbtn", vt("Aanpassen", "Edit")); e.type = "button"; e.onclick = () => tvNaarStap(si);
  r.appendChild(a); r.appendChild(e); p.appendChild(r);
  return p;
}
// bellen vanuit rood: de contacten uit het noodplan
function tvBelLijst(){
  const w = el("div", "tvbel");
  const cs = ((settings.sos || {}).contacts || []).filter(c => c.phone);
  if(!cs.length) return w;
  w.appendChild(el("div", "tvkop", vt("Bel nu", "Call now")));
  cs.slice(0, 3).forEach(c => {
    const naam = (/^(mijn|my) sponsor$/i.test((c.name || "").trim()) ? vt("mijn sponsor", "my sponsor") : (c.name || fmtPhone(c.phone)).replace(/^(Mijn|My) /, m => m.toLowerCase()));
    const a = el("a", "primary tvbelknop", vt("Bel ", "Call ") + naam);
    a.href = "tel:" + c.phone.replace(/[^\d+]/g, ""); w.appendChild(a);
  });
  return w;
}

// ---- voortgang en knop om te beginnen (kop van het plan in het werkboek) ----
function tvVoortgang(c){
  const gedaan = TV_STAPPEN.filter(tvStapGevuld).length;
  const t = note(gedaan
    ? vt(gedaan + " van de " + TV_STAPPEN.length + " opdrachten ingevuld. Dit plan heb je zelf gemaakt. Lees het af en toe terug, en bespreek het met je sponsor of begeleider.", gedaan + " of the " + TV_STAPPEN.length + " assignments filled in. You made this plan yourself. Read it back now and then, and talk it through with your sponsor or support worker.")
    : vt("Met " + TV_STAPPEN.length + " korte opdrachten maak je je eigen plan: hoe herken je groen, oranje en rood, en wat doe je dan? Wat je invult, zie je terug in je noodplan bij ‘Waar sta ik nu?’.", "With " + TV_STAPPEN.length + " short assignments you make your own plan: how do you recognise green, orange and red, and what do you do then? What you fill in shows up in your emergency plan under ‘Where am I right now?’."));
  t.style.marginTop = "4px"; c.appendChild(t);
  c.appendChild(tvBalk(null));
  const row = el("div", "row"); row.style.cssText = "justify-content:flex-start;flex-wrap:wrap;margin-top:12px";
  const eerste = TV_STAPPEN.findIndex(s => !tvStapGevuld(s));
  const o = el("button", "primary", gedaan ? (eerste >= 0 ? vt("Verder met de opdrachten", "Continue the assignments") : vt("Opdrachten doorlopen", "Go through the assignments")) : vt("Begin met de opdrachten", "Start the assignments"));
  o.type = "button"; o.onclick = () => tvNaarStap(eerste >= 0 ? eerste : 0);
  row.appendChild(o); c.appendChild(row);
}
// balk met een streepje per opdracht (gekleurd als ingevuld); huidig = index van de open opdracht
function tvBalk(huidig){
  const b = el("div", "tvbalk");
  TV_STAPPEN.forEach((s, i) => {
    const d = el("i"); if(s.zone) d.dataset.z = s.zone;
    if(tvStapGevuld(s)) d.classList.add("on"); if(i === huidig) d.classList.add("nu");
    if(huidig !== null){ d.setAttribute("role", "button"); d.tabIndex = 0; d.setAttribute("aria-label", vt("Opdracht ", "Assignment ") + (i + 1)); d.onclick = () => tvNaarStap(i); toetsKlik(d); }
    b.appendChild(d);
  });
  return b;
}

// ---- een opdracht invullen ----
function renderTvStap(box){
  const i = tvStap, s = TV_STAPPEN[i], d = tvData();
  box.appendChild(tvTerugLink(vt("Terug naar mijn plan", "Back to my plan"), () => { tvStap = null; wbToon(); }));
  const kop = el("div", "tvstapkop"); kop.appendChild(el("span", null, vt("Opdracht " + (i + 1) + " van " + TV_STAPPEN.length, "Assignment " + (i + 1) + " of " + TV_STAPPEN.length)));
  box.appendChild(kop); box.appendChild(tvBalk(i));
  const c = el("div", "card tvstap"); if(s.zone) c.dataset.z = s.zone;
  if(s.zone) c.appendChild(tvKicker(s.zone, vt(TV_ZONES[s.zone].nl + " · " + TV_ZONES[s.zone].kop, TV_ZONES[s.zone].en + " · " + TV_ZONES[s.zone].kopEn)));
  c.appendChild(el("div", "qtitle tvtitel", vt(s.t, s.te)));
  const tip = el("div", "tip", vt(s.tip, s.tipEn));
  const tb = el("button", "linkbtn tipbtn", vt("Verberg hulp", "Hide help")); tb.type = "button"; tb.setAttribute("aria-expanded", "true");
  tb.onclick = () => { tip.classList.toggle("hidden"); const dicht = tip.classList.contains("hidden"); tb.textContent = dicht ? vt("Hulp bij deze opdracht", "Help with this assignment") : vt("Verberg hulp", "Hide help"); tb.setAttribute("aria-expanded", dicht ? "false" : "true"); };
  c.appendChild(tb); c.appendChild(tip);
  c.appendChild(wbxVoorbeeld("tv." + s.id));
  s.rows.forEach(r => c.appendChild(tvRij(r)));
  if(s.id === "situaties" && typeof zhAlsDan === "function") c.appendChild(zhAlsDan());
  c.appendChild(el("div", "label", vt("Eigen aantekening", "Own notes")));
  const ta = el("textarea"); ta.value = d.notes[s.id] || ""; ta.placeholder = vt("Schrijf het in je eigen woorden (mag ook leeg blijven)…", "Write it in your own words (can stay empty)…");
  ta.setAttribute("aria-label", vt("Eigen aantekening", "Own notes"));
  ta.oninput = () => { const dd = tvData(); if(ta.value.trim()) dd.notes[s.id] = ta.value; else delete dd.notes[s.id]; tvBewaar(); };
  c.appendChild(ta);
  box.appendChild(c);
  const row = el("div", "row");
  const vorige = el("button", "ghost", vt("‹ Vorige", "‹ Previous")); vorige.type = "button"; vorige.disabled = i === 0; vorige.onclick = () => tvNaarStap(i - 1);
  const laatste = i === TV_STAPPEN.length - 1;
  const volgende = el("button", "primary", laatste ? vt("Klaar", "Done") : vt("Volgende ›", "Next ›")); volgende.type = "button";
  volgende.onclick = () => { if(laatste){ tvStap = null; wbToon(); saveSettingsNow(); } else tvNaarStap(i + 1); };
  row.appendChild(vorige); row.appendChild(volgende); box.appendChild(row);
}
// een rij knopjes: vaste keuzes + eigen knopjes (eigen = gekozen maar niet in de vaste lijst)
function tvRij(r){
  const w = el("div");
  w.appendChild(el("div", "label", vt(r.l, r.le)));
  const chips = el("div", "chips"), app = el("div"); w.appendChild(chips); w.appendChild(app);
  const teken = () => {
    chips.innerHTML = "";
    // uit je app (werkboek-extra.js): triggers en gevoelens uit je dagbeschouwingen, mensen uit je noodplan
    wbxAppRij(app, r.k, tvGet(r.k), item => { const dd = tvData(), cur = (dd.items[r.k] || []).slice(); if(cur.indexOf(item) < 0) cur.push(item); dd.items[r.k] = cur; tvBewaar(); teken(); });
    const vast = tvLijst(r.k).map(p => p[0]), gekozen = tvGet(r.k);
    vast.concat(gekozen.filter(x => vast.indexOf(x) < 0)).forEach(item => {
      const on = gekozen.indexOf(item) >= 0;
      const b = el("button", "chip" + (on ? " on" : ""), tvT(item)); b.type = "button"; b.setAttribute("aria-pressed", on ? "true" : "false");
      b.onclick = () => {
        const dd = tvData(), cur = (dd.items[r.k] || []).slice(), j = cur.indexOf(item);
        if(j >= 0) cur.splice(j, 1); else cur.push(item);
        if(cur.length) dd.items[r.k] = cur; else delete dd.items[r.k];
        tvBewaar(); teken();
      };
      chips.appendChild(b);
    });
    if(tvEigen === r.k){
      const f = el("div"); f.style.cssText = "display:flex;gap:6px;flex-basis:100%;margin-top:4px";
      const inp = el("input", "sosinp"); inp.placeholder = vt("Typ je eigen woorden…", "Type your own words…");
      const ok = el("button", "primary", vt("Toevoegen", "Add")); ok.type = "button"; ok.style.cssText = "flex:none;padding:10px 14px";
      const doAdd = () => {
        const v = inp.value.trim().replace(/\s+/g, " "); if(!v){ inp.focus(); return; }
        const val = v.length > 1 && v.charAt(1) !== v.charAt(1).toUpperCase() ? v.charAt(0).toLowerCase() + v.slice(1) : v;
        const dd = tvData(), cur = (dd.items[r.k] || []).slice(); if(cur.indexOf(val) < 0) cur.push(val); dd.items[r.k] = cur;
        tvEigen = null; tvBewaar(); teken();
      };
      ok.onclick = doAdd; inp.onkeydown = e => { if(e.key === "Enter"){ e.preventDefault(); doAdd(); } if(e.key === "Escape"){ tvEigen = null; teken(); } };
      f.appendChild(inp); f.appendChild(ok); chips.appendChild(f);
      requestAnimationFrame(() => inp.focus());
    } else {
      const plus = el("button", "chip start", vt("+ Eigen", "+ Own")); plus.type = "button";
      plus.onclick = () => { tvEigen = r.k; teken(); };
      chips.appendChild(plus);
    }
  };
  teken();
  return w;
}

// ---- het hele plan in één overzicht ----
// Bovenaan een stoplicht met je voortgang; dan "Hoe gaat het vandaag?" met je kleuren van de afgelopen twee weken;
// dan één kleur tegelijk (tabjes groen/oranje/rood); dan je gedachten tegenspreken; dan de andere opdrachten als tegels.
let tvTab = null;
const TV_IC = {
  hoofd: '<path d="M9 21v-3.5A7 7 0 1 1 18 12l1.5 3H18v3a2 2 0 0 1-2 2h-1"/><path d="M10 8.5a2.5 2.5 0 0 1 4.5 1.5c0 1.5-2 1.8-2 3"/>',
  hart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
  voet: '<path d="M8 3.5c2 0 3 2.5 3 5.5s-1 5-3 5-3-2-3-5 1-5.5 3-5.5zM6 16.5h4V19a2 2 0 0 1-4 0zM16 7.5c2 0 3 2.5 3 5.5s-1 5-3 5-3-2-3-5 1-5.5 3-5.5z"/>',
  terugblik: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v4h4"/><path d="M12 8v4l3 2"/>',
  situaties: '<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
  gedachten: '<path d="M4 6h12a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M7 10.5l4 0M7 10.5l2-2M7 10.5l2 2"/>',
  aanspreken: '<circle cx="9" cy="8" r="3"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><path d="M16 6.5a6 6 0 0 1 0 7M19 4a9.5 9.5 0 0 1 0 12"/>',
  uitglijder: '<path d="M4 20c4-1 6-4 8-8s4-7 8-8"/><path d="M16 4h4v4"/><circle cx="6" cy="8" r="2"/>'
};
const tvIc = (naam, size) => { const s = icon("x", size || 22); s.innerHTML = TV_IC[naam] || ""; return s; };
// stoplicht: een lamp brandt als die kleur is ingevuld; de kleur van vandaag gloeit
// kop van een kleur: gloeiende lamp met de naam en een korte zin
function tvZoneKop(z){
  const k = el("div", "tvzkop"); k.appendChild(el("span", "tvzlamp"));
  const t = el("div"); t.appendChild(el("b", null, vt(TV_ZONES[z].kop, TV_ZONES[z].kopEn)));
  t.appendChild(el("small", null, vt({groen: "Zo ziet het eruit als het goed met me gaat", oranje: "De eerste waarschuwingen", rood: "Gebruik is dichtbij"}[z], {groen: "This is what it looks like when I'm doing well", oranje: "The first warning signs", rood: "Using is close"}[z])));
  k.appendChild(t); return k;
}
// gedachten, gevoelens en gedrag in drie vakjes met een icoontje
function tvHerken(denk, voel, doe){
  const w = el("div", "tvherken");
  [[denk, "hoofd", vt("Ik denk", "I think")], [voel, "hart", vt("Ik voel", "I feel")], [doe, "voet", vt("Ik doe", "I do")]].forEach(([l, ic, kopje]) => {
    if(!l.length) return;
    const v = el("div", "tvherkenvak");
    const h = el("div", "tvherkenkop"); h.appendChild(tvIc(ic, 18)); h.appendChild(document.createTextNode(kopje)); v.appendChild(h);
    v.appendChild(tvTags(l)); w.appendChild(v);
  });
  return w;
}
function tvStoplicht(){
  const vandaag = tvKleurVandaag();
  const w = el("div", "tvlicht"); w.setAttribute("role", "group"); w.setAttribute("aria-label", vt("Stoplicht van je plan", "Traffic light of your plan"));
  ["rood", "oranje", "groen"].forEach(z => {
    const b = el("button", "tvlamp" + (tvZoneGevuld(z) ? " aan" : "") + (vandaag === z ? " nu" : "")); b.type = "button"; b.dataset.z = z;
    b.setAttribute("aria-label", vt(TV_ZONES[z].nl + ": " + TV_ZONES[z].kop, TV_ZONES[z].en + ": " + TV_ZONES[z].kopEn));
    b.onclick = () => { tvTab = z; renderWerkboek(); requestAnimationFrame(() => { const n = document.querySelector(".tvzonekaart"); if(n) n.scrollIntoView({block: "start", behavior: "smooth"}); }); };
    w.appendChild(b);
  });
  return w;
}
// kleuren van de afgelopen 14 dagen als stipjes
function tvKleurStrook(){
  const k = settings.kleuren || {}, tk = todayKey(), w = el("div", "tvstrook");
  let iets = false;
  for(let i = 13; i >= 0; i--){
    const d = addDaysKey(tk, -i), z = k[d], s = el("span", "tvstrookdag" + (i === 0 ? " vandaag" : ""));
    const dot = el("i"); if(z){ dot.dataset.z = z; iets = true; } s.appendChild(dot);
    s.appendChild(el("small", null, parseKey(d).toLocaleDateString(locale(), {weekday: "narrow"})));
    s.setAttribute("aria-label", cap(parseKey(d).toLocaleDateString(locale(), {weekday: "long", day: "numeric", month: "long"})) + ": " + (z ? vt(TV_ZONES[z].nl, TV_ZONES[z].en) : vt("niet gekozen", "not chosen")));
    s.setAttribute("role", "img");
    w.appendChild(s);
  }
  return {w, iets};
}
function renderTvOverzicht(box){
  box.appendChild(tvTerugLink(vt("Terug naar werkboek", "Back to workbook"), () => { wbOpen = null; wbToon(); }));
  const gedaan = TV_STAPPEN.filter(tvStapGevuld).length, eerste = TV_STAPPEN.findIndex(s => !tvStapGevuld(s));
  // kop met stoplicht
  const kop = el("div", "card tvheld");
  const rij = el("div", "tvheldrij");
  rij.appendChild(tvStoplicht());
  const tx = el("div", "tvheldtx");
  tx.appendChild(el("div", "qtitle", vt("Mijn terugvalpreventieplan", "My relapse prevention plan")));
  tx.appendChild(el("div", "tvheldtel", vt(gedaan + " van de " + TV_STAPPEN.length + " opdrachten", gedaan + " of the " + TV_STAPPEN.length + " assignments")));
  tx.appendChild(tvBalk(null));
  const n = note(gedaan ? vt("Je eigen plan. Lees het af en toe terug en bespreek het met je sponsor of begeleider.", "Your own plan. Read it back now and then and talk it through with your sponsor or support worker.")
    : vt("Met " + TV_STAPPEN.length + " korte opdrachten maak je je eigen plan: hoe herken je groen, oranje en rood, en wat doe je dan?", "With " + TV_STAPPEN.length + " short assignments you make your own plan: how do you recognise green, orange and red, and what do you do then?"));
  n.style.marginTop = "8px"; tx.appendChild(n);
  rij.appendChild(tx); kop.appendChild(rij);
  if(eerste >= 0){
    const s = TV_STAPPEN[eerste], b = el("button", "wbverder tvverder"); b.type = "button"; b.style.setProperty("--k", s.zone ? "var(--tv-" + s.zone + ")" : "var(--accent)");
    const nr = el("span", "tvverdernr", String(eerste + 1)); b.appendChild(nr);
    const t = el("span", "wbtx"); t.appendChild(el("small", null, gedaan ? vt("Volgende opdracht", "Next assignment") : vt("Begin met", "Start with"))); t.appendChild(el("b", null, vt(s.t, s.te))); b.appendChild(t);
    b.appendChild(el("span", "wbpijl", "›")); b.onclick = () => tvNaarStap(eerste);
    kop.appendChild(b);
  }
  if(gedaan) kop.appendChild(wbDownloadKnoppen(tvDoc));
  box.appendChild(kop);

  // hoe gaat het vandaag? (dezelfde keuze als "Waar sta ik nu?" in het noodplan)
  const nu = tvKleurVandaag();
  const vk = el("div", "card tvvandaag");
  vk.appendChild(el("div", "qtitle", vt("Hoe gaat het vandaag?", "How are you doing today?")));
  const kies = el("div", "tvkies"); kies.setAttribute("role", "group"); kies.setAttribute("aria-label", vt("Hoe gaat het vandaag?", "How are you doing today?"));
  ["groen", "oranje", "rood"].forEach(z => {
    const b = el("button", "tvknop" + (nu === z ? " on" : "")); b.type = "button"; b.dataset.z = z; b.setAttribute("aria-pressed", nu === z ? "true" : "false");
    b.appendChild(el("span", "tvdot")); b.appendChild(el("b", null, vt(TV_ZONES[z].nl, TV_ZONES[z].en))); b.appendChild(el("small", null, vt(TV_ZONES[z].kop, TV_ZONES[z].kopEn)));
    b.onclick = () => { if(nu === z) tvZetKleur(null); else { tvZetKleur(z); tvTab = z; } tvOpen = null; renderWerkboek(); };
    kies.appendChild(b);
  });
  vk.appendChild(kies);
  const st = tvKleurStrook();
  if(st.iets){ vk.appendChild(el("div", "label", vt("De afgelopen twee weken", "The past two weeks"))); vk.appendChild(st.w); }
  box.appendChild(vk);

  // één kleur tegelijk
  const tab = tvTab || nu || "groen";
  const zk = el("div", "card tvzonekaart"); zk.dataset.z = tab;
  const tabs = el("div", "tvtabs"); tabs.setAttribute("role", "tablist");
  ["groen", "oranje", "rood"].forEach(z => {
    const t = el("button", "tvtab" + (z === tab ? " on" : "")); t.type = "button"; t.dataset.z = z; t.setAttribute("role", "tab"); t.setAttribute("aria-selected", z === tab ? "true" : "false");
    t.appendChild(el("span", "tvdot")); t.appendChild(document.createTextNode(vt(TV_ZONES[z].nl, TV_ZONES[z].en)));
    t.onclick = () => { tvTab = z; renderWerkboek(); };
    tabs.appendChild(t);
  });
  zk.appendChild(tabs);
  const si = tvStapVan(tab), Z = TV_ZONES[tab];
  zk.appendChild(tvZoneKop(tab));
  if(!tvZoneGevuld(tab)){
    zk.appendChild(note(vt("Deze kleur heb je nog niet ingevuld. Dan staat hier precies hoe jij het herkent en wat je dan doet.", "You haven't filled in this colour yet. Then this shows exactly how you recognise it and what you do.")));
    const b = el("button", "primary", vt("Nu invullen", "Fill in now")); b.type = "button"; b.style.marginTop = "12px"; b.onclick = () => tvNaarStap(si); zk.appendChild(b);
  } else {
    const [denk, voel, doe, actie] = tvZoneRijen(tab).map(r => tvGet(r.k));
    const herken = tvHerken(denk, voel, doe);
    if(herken.children.length){ zk.appendChild(el("div", "tvkop", tab === "groen" ? vt("Zo merk ik dat het goed gaat", "This is how I notice I'm doing well") : vt("Zo herken ik het", "This is how I recognise it"))); zk.appendChild(herken); }
    if(actie.length){
      zk.appendChild(el("div", "tvkop", {groen: vt("Dit houdt mij in het groen", "This keeps me in the green"), oranje: vt("Als ik dit merk, doe ik", "When I notice this, I"), rood: vt("Doe dit nu meteen", "Do this right away")}[tab]));
      const ol = el("ol", "tvacties"); actie.forEach((a, i) => { const li = el("li"); li.appendChild(el("span", "tvactienr", String(i + 1))); li.appendChild(el("span", null, tvCap(tvT(a)))); ol.appendChild(li); }); zk.appendChild(ol);
    }
    if(tab === "rood") zk.appendChild(tvBelLijst());
    if(tvNote(tab)) zk.appendChild(el("div", "tvnotitie", tvNote(tab)));
    const a = el("button", "linkbtn tvaanpas", vt("Aanpassen", "Edit")); a.type = "button"; a.onclick = () => tvNaarStap(si); zk.appendChild(a);
  }
  box.appendChild(zk);

  // gedachten tegenspreken: tik op een gedachte en zie wat je terugzegt
  const ziek = tvGet("gedachten.ziek"), tegen = tvGet("gedachten.tegen");
  if(ziek.length && tegen.length){
    const c = el("div", "card tvtegen");
    c.appendChild(el("div", "qtitle", vt("Als de verslaving praat", "When the addiction talks")));
    const nn = note(vt("Tik op een gedachte en zie wat jij terugzegt.", "Tap a thought and see what you say back.")); nn.style.margin = "2px 0 10px"; c.appendChild(nn);
    ziek.forEach(g => {
      const k = el("button", "tvflip"); k.type = "button"; k.setAttribute("aria-expanded", "false");
      const voor = el("span", "tvflipvoor"); voor.appendChild(el("small", null, vt("De gedachte", "The thought"))); voor.appendChild(el("b", null, "‘" + tvCap(tvT(g)) + "’"));
      const achter = el("span", "tvflipachter"); achter.appendChild(el("small", null, vt("Wat ik terugzeg", "What I say back"))); tegen.forEach(t => achter.appendChild(el("b", null, tvCap(tvT(t)))));
      k.appendChild(voor); k.appendChild(achter);
      k.onclick = () => { const om = k.classList.toggle("om"); k.setAttribute("aria-expanded", om ? "true" : "false"); };
      c.appendChild(k);
    });
    box.appendChild(c);
  }

  // als-dan plan en wat je zuchtmomenten je leren (zucht.js)
  const ad = typeof zhAlsDanOverzicht === "function" ? zhAlsDanOverzicht() : null;
  if(ad){
    const c = el("div", "card");
    c.appendChild(el("div", "qtitle", vt("Mijn als-dan plan", "My if-then plan")));
    const nn = note(vt("Zo bereid ik me voor op situaties die gevaarlijk voor me zijn.", "This is how I prepare for situations that are risky for me.")); nn.style.margin = "2px 0 10px"; c.appendChild(nn);
    c.appendChild(ad); box.appendChild(c);
  }
  if(typeof fdKaart === "function"){ const fk = fdKaart(); if(fk) box.appendChild(fk); }   // december: feestdagenplan
  if(typeof zhLeerKaart === "function"){ const zl = zhLeerKaart(); if(zl) box.appendChild(zl); }
  if(typeof zhStartKnop === "function"){ const zk2 = el("div", "card zhkaart"); zk2.appendChild(zhStartKnop()); box.appendChild(zk2); }

  // de andere opdrachten als tegels
  box.appendChild(el("div", "wbgroep", vt("Meer in mijn plan", "More in my plan")));
  const grid = el("div", "tvtegels");
  ["terugblik", "situaties", "gedachten", "aanspreken", "uitglijder"].forEach(id => {
    const i = tvStapVan(id), s = TV_STAPPEN[i], gevuld = tvStapGevuld(s);
    const t = el("button", "card tvtegel" + (gevuld ? "" : " leeg")); t.type = "button";
    const ic = el("span", "tvtegelic"); ic.appendChild(tvIc(id, 22)); t.appendChild(ic);
    t.appendChild(el("b", null, vt(s.t, s.te)));
    const items = s.rows.reduce((a, r) => a.concat(tvGet(r.k)), []);
    if(items.length){ const l = el("span", "tvtegelitems"); items.slice(0, 3).forEach(x => l.appendChild(el("span", null, tvCap(tvT(x))))); if(items.length > 3) l.appendChild(el("span", "meer", "+" + (items.length - 3))); t.appendChild(l); }
    else t.appendChild(el("small", "tvtegelleeg", tvNote(s.id) ? vt("Eigen aantekening", "Own note") : vt("Nog invullen", "Still to fill in")));
    t.onclick = () => tvNaarStap(i);
    grid.appendChild(t);
  });
  box.appendChild(grid);
}

// ---- de app denkt mee: seintje op het beginscherm ----
// Kijkt naar de dagbeschouwing van vandaag (of gisteren als vandaag nog leeg is). Telt waarschuwingssignalen;
// genoeg signalen = oranje, veel = rood. Wegtikken geldt voor die dag. Niet tonen als je zelf al oranje/rood koos.
const TV_SEIN_WEG = "dagbeschouwing:tvSeinWeg";
function tvSignalen(e){
  if(!e || !e.answers) return {punten: 0, redenen: []};
  const a = id => (e.answers[id] || {}).level || "";
  let punten = 0; const redenen = [];
  const plus = (n, nl, en) => { punten += n; redenen.push(vt(nl, en)); };
  if(a("q5") === "ja") plus(2, "zucht", "cravings"); else if(a("q5") === "beetje") plus(1, "een beetje zucht", "some cravings");
  const st = parseInt((picked(e, "q5", 0)[0] || ""), 10); if(st >= 7){ punten += 1; }
  if(a("q6") === "ja") plus(1, "triggers", "triggers");
  if(a("q3") === "ja") plus(1, "een conflict", "a conflict");
  if(a("q2") === "nee") plus(1, "niet helemaal eerlijk", "not fully honest");
  const c = parseInt(e.cijfer, 10);
  if(c > 0 && c <= 4) plus(2, "een laag cijfer (" + c + ")", "a low score (" + c + ")"); else if(c === 5) plus(1, "een 5 als cijfer", "a score of 5");
  if(typeof SCORE_ZWAAR !== "undefined"){ const zw = picked(e, "q12", 0).filter(x => SCORE_ZWAAR.indexOf(x) >= 0); if(zw.length >= 3) plus(1, "veel dingen die de dag zwaar maakten", "lots of things that made the day hard"); }
  // eigen signalen uit je plan: gevoelens bij conflict of trigger die je bij oranje of rood hebt gezet
  const eigen = tvGet("oranje.voel").concat(tvGet("rood.voel"));
  const voel = picked(e, "q3", 1).concat(picked(e, "q6", 1)).filter(x => eigen.indexOf(x) >= 0);
  if(voel.length){ const t = vt("gevoelens uit je eigen plan (", "feelings from your own plan (") + voel.map(tvT).join(", ") + ")"; plus(1, t, t); }
  return {punten, redenen: redenen.filter(Boolean)};
}
function tvSeinDag(){
  const tk = todayKey(), gk = addDaysKey(tk, -1);
  const alle = local.days().filter(x => x && x.date);
  const vind = k => (typeof entry !== "undefined" && entry && entry.date === k) ? entry : alle.find(x => x.date === k);
  const v = vind(tk);
  if(v && v.answers && Object.keys(v.answers).some(id => (v.answers[id].level || (v.answers[id].text || "").trim()))) return v;
  return vind(gk) || null;
}
function renderTvSein(){
  const c = $("tvSein"); if(!c) return;
  const tk = todayKey();
  let weg = ""; try{ weg = localStorage.getItem(TV_SEIN_WEG) || ""; }catch(e){}
  const e = tvSeinDag(), s = tvSignalen(e), eigen = tvKleurVandaag();
  const z = s.punten >= 5 ? "rood" : s.punten >= 3 ? "oranje" : null;
  const toon = z && weg !== tk && eigen !== "oranje" && eigen !== "rood";
  c.classList.toggle("hidden", !toon); c.innerHTML = "";
  if(!toon) return;
  c.dataset.z = z;
  c.appendChild(tvKicker(z, vt(TV_ZONES[z].nl + " · " + TV_ZONES[z].kop, TV_ZONES[z].en + " · " + TV_ZONES[z].kopEn)));
  c.appendChild(el("div", "qtitle", z === "rood" ? vt("Het lijkt zwaar te zijn", "It looks like things are hard") : vt("Let even goed op jezelf", "Take good care of yourself")));
  const wanneer = e && e.date === tk ? vt("vandaag", "today") : vt("gisteren", "yesterday");
  const t = note(vt("In je dagbeschouwing van " + wanneer + " zie ik: ", "In your daily reflection from " + wanneer + " I see: ") + s.redenen.slice(0, 4).join(", ") + ". " +
    (z === "rood" ? vt("Kijk wat je in je plan bij rood hebt gezet, en bel iemand.", "Look at what you put under red in your plan, and call someone.")
                  : vt("Kijk even wat je in je plan bij oranje doet.", "Have a look at what you do under orange in your plan.")));
  t.style.cssText = "margin-top:6px;color:var(--ink);font-size:var(--fs-tekst);line-height:1.5"; c.appendChild(t);
  const row = el("div", "row"); row.style.cssText = "justify-content:flex-start;flex-wrap:wrap;margin-top:12px";
  const b = el("button", "primary", vt("Bekijk mijn plan", "View my plan")); b.type = "button";
  b.onclick = () => { showView("sos"); tvOpen = z; renderSos(); requestAnimationFrame(() => { const n = document.querySelector("#sosBox .tvnu"); if(n) n.scrollIntoView({block: "start", behavior: "smooth"}); }); };
  const n = el("button", "ghost", vt("Niet nu", "Not now")); n.type = "button";
  n.onclick = () => { try{ localStorage.setItem(TV_SEIN_WEG, tk); }catch(e){} renderTvSein(); };
  row.appendChild(b); row.appendChild(n); c.appendChild(row);
}

// ---- plan als Word of PDF (opmaak in werkboek-export.js) ----
function tvExportSecties(){
  const out = [];
  TV_STAPPEN.forEach((s, i) => {
    if(!tvStapGevuld(s)) return;
    out.push({z: s.zone || null, nr: i + 1, kop: s.zone ? vt("Stap " + (i + 1) + " · " + TV_ZONES[s.zone].nl + " · " + TV_ZONES[s.zone].kop, "Step " + (i + 1) + " · " + TV_ZONES[s.zone].en + " · " + TV_ZONES[s.zone].kopEn) : vt("Stap " + (i + 1), "Step " + (i + 1)),
      titel: vt(s.t, s.te), uitleg: vt(s.tip, s.tipEn), rijen: s.rows.map(r => ({label: vt(r.l, r.le), items: tvGet(r.k).map(x => tvCap(tvT(x)))})).concat(s.id === "situaties" && typeof zhAlsDanLijst === "function" ? [{label: vt("Mijn als-dan plan", "My if-then plan"), items: zhAlsDanLijst().filter(p => p[1]).map(p => vt("Als ", "If ") + tvT(p[0]) + vt(", dan ", ", then ") + p[1])}] : []).filter(r => r.items.length), notitie: tvNote(s.id)});
  });
  const cs = ((settings.sos || {}).contacts || []).filter(c => c.name || c.phone);
  if(cs.length) out.push({kop: vt("Uit mijn noodplan", "From my emergency plan"), titel: vt("Wie kan ik bellen?", "Who can I call?"),
    tabel: {kop: [vt("Wie?", "Who?"), vt("Telefoonnummer", "Phone number")], breed: [0.55, 0.45], rijen: cs.map(c => [c.name || "", c.phone ? fmtPhone(c.phone) : ""])}});
  const reden = ((settings.sos || {}).reason || "").trim();
  if(reden) out.push({kop: vt("Uit mijn noodplan", "From my emergency plan"), titel: vt("Waarom ik clean blijf", "Why I stay clean"), notitie: reden});
  return out;
}
function tvDoc(){
  const n = TV_STAPPEN.filter(tvStapGevuld).length;
  return {titel: vt("Terugvalpreventieplan", "Relapse prevention plan"), intro: TV_INTRO(), stoplicht: true,
    tegel: [vt("INGEVULD", "FILLED IN"), vt(n + " van " + TV_STAPPEN.length + " opdrachten", n + " of " + TV_STAPPEN.length + " assignments")], secties: tvExportSecties()};
}
