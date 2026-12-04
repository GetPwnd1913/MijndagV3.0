// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- menu & pagina's ----------
const VIEWS = {home:["Vandaag","Today"], today:["Dagbeschouwing","Daily reflection"], extra:["Andere vragen","Other questions"], jft:["Alleen voor vandaag","Just for Today"], hist:["Eerdere dagen","Earlier days"], month:["Maandoverzicht","Month overview"], patterns:["Mijn patronen","My patterns"], review:["Weekterugblik","Week in review"], talk:["1-op-1 & weekdoel","1-to-1 & weekly goal"], wf:["Weekformulieren","Weekly forms"], meetings:["Meetings","Meetings"], steps:["Stappenwerk","Step work"], sos:["Noodplan","Emergency plan"], werkboek:["Mijn werkboek","My workbook"], backup:["Back-up","Backup"]};
// grote titel bovenaan elk scherm (niet op het beginscherm): pictogram uit het menu, titel en een korte zin
const SCHERM_ZIN = {
  today: ["Kijk rustig terug op je dag", "Take a calm look back at your day"],
  extra: ["Een extra dagbeschouwing met andere vragen", "An extra daily reflection with other questions"],
  jft: ["Een tekst om je dag mee te beginnen", "A reading to start your day with"],
  hist: ["Al je dagen op een rij", "All your days in a row"],
  month: ["Je maand in één oogopslag", "Your month at a glance"],
  patterns: ["Wat je dagen je vertellen", "What your days tell you"],
  review: ["Hoe ging je week?", "How did your week go?"],
  talk: ["Voor je gesprek en je doelen", "For your talk and your goals"],
  wf: ["Je planning en updates voor de week", "Your plan and updates for the week"],
  meetings: ["Waar en wanneer je heen kunt", "Where and when you can go"],
  steps: ["Stap voor stap, in je eigen tempo", "Step by step, at your own pace"],
  sos: ["Je plan voor als het zwaar wordt", "Your plan for when it gets hard"],
  werkboek: ["Opdrachten om mee aan de slag te gaan", "Assignments to work on"],
  backup: ["Bewaar je gegevens veilig", "Keep your data safe"]
};
function zetSchermKop(v){
  const k = $("schermKop"); if(!k) return;
  const zin = SCHERM_ZIN[v];
  k.classList.toggle("hidden", !zin); if(!zin) return;
  k.dataset.scherm = v;
  $("schermKopTitel").textContent = vt(VIEWS[v][0], VIEWS[v][1]);
  $("schermKopZin").textContent = vt(zin[0], zin[1]);
  const ic = $("schermKopIc"); ic.innerHTML = "";
  const bron = document.querySelector('#drawer [data-view="' + v + '"] svg'); if(bron) ic.appendChild(bron.cloneNode(true));
  k.classList.remove("skin"); void k.offsetWidth; k.classList.add("skin");
}
function menuModusTekst(){ $("menuModusTx").textContent = vt("Weergave: ", "Appearance: ") + modusNaam(settings.modus); }
function openMenu(){ menuModusTekst(); const d = daysClean(todayKey()); $("drawerSub").textContent = d === null ? vt("Dagbeschouwing", "Daily reflection") : aantal(d, "dag", "dagen", "day", "days") + " clean"; $("drawer").classList.add("open"); $("drawerBg").classList.add("show"); }
function closeMenu(){ $("drawer").classList.remove("open"); $("drawerBg").classList.remove("show"); }
function showView(v){
  if(typeof voorleesStop === "function") voorleesStop();   // voorlezen stopt bij een ander scherm (voorlezen.js)
  // richting van de overgang: dieper de app in = van rechts, terug naar het beginscherm = van links (app.css, "Vloeiende overgangen")
  const vorig = document.body.dataset.scherm || "", richting = v === "home" ? "terug" : vorig === v ? "" : "heen";
  Object.keys(VIEWS).forEach(k => $("view-"+k).classList.toggle("hidden", k !== v));
  const sv = $("view-" + v); if(sv){ sv.dataset.richting = richting; sv.classList.remove("fadein"); void sv.offsetWidth; sv.classList.add("fadein"); }
  if(vorig !== v){ const t = $("pageTitle"); t.classList.remove("titelwissel"); void t.offsetWidth; t.classList.add("titelwissel"); }
  // "komtop": alleen vlak na het wisselen van scherm verschijnen de kaarten rustig na elkaar (zie app.css). Daarna gaat de
  // klasse weer weg, zodat kaarten die later opnieuw getekend worden niet telkens opnieuw bewegen.
  document.querySelectorAll(".komtop").forEach(n => n.classList.remove("komtop"));
  if(sv){ sv.classList.add("komtop"); clearTimeout(showView.komtopTimer); showView.komtopTimer = setTimeout(() => sv.classList.remove("komtop"), 700); }
  $("pageTitle").textContent = vt(VIEWS[v][0], VIEWS[v][1]); pasTitelAan(); requestAnimationFrame(pasTitelAan);
  zetSchermKop(v);
  document.body.dataset.scherm = v;   // het beginscherm toont de zon helder; op andere schermen is hij zachter (app.css)
  $("bottomBar").classList.toggle("hidden", v !== "today");
  $("sosBtn").classList.toggle("hidden", v === "sos");
  document.querySelectorAll("#drawer [data-view]").forEach(b => b.classList.toggle("on", b.dataset.view === v));
  closeMenu(); window.scrollTo(0,0);
  if(v === "hist" || v === "month") renderHistory();
  if(v === "patterns") renderPatterns();
  if(v === "sos"){ sosEdit = false; renderSos(); }
  if(v === "werkboek") renderWerkboek();
  if(v === "jft"){ jftShift = 0; renderJft(); }
  if(v === "talk"){ goalWeek = null; renderTalkView(); }
  if(v === "steps") renderSteps();
  if(v === "extra") renderExtra();
  if(v === "meetings") renderMeetings();
  if(v === "wf") renderWf();
  if(v === "home"){
    if(curKey !== todayKey()) loadDay(todayKey());   // de startpagina gaat altijd over vandaag
    else { renderGoalsMini(); renderReviewBanner(); renderMeetToday(); renderGreetingWf(); }
  }
  if(v === "backup" || v === "home") renderBackupReminder();
  if(v === "home" || v === "today") renderHome();
  if(v === "review"){ reviewWeek = null; renderReview(); }
}
// paginatitel past altijd naast de Noodplan-knop: zo nodig een fractie kleiner (smalle telefoons)
function pasTitelAan(){
  const h = $("pageTitle"); if(!h) return;
  h.style.fontSize = "";
  for(let i = 0; i < 14 && h.scrollWidth > h.clientWidth; i++) h.style.fontSize = (parseFloat(getComputedStyle(h).fontSize) - 1) + "px";
}
window.addEventListener("resize", pasTitelAan);
// kopbalk krijgt een haarlijn zodra je scrollt (matglas over de inhoud)
window.addEventListener("scroll", () => document.documentElement.classList.toggle("gescrold", window.scrollY > 4), {passive: true});
if(document.fonts && document.fonts.ready) document.fonts.ready.then(pasTitelAan);
// na het wisselen van taal: het scherm dat open staat opnieuw tekenen
function hertekenAlles(){
  const v = Object.keys(VIEWS).find(k => !$("view-" + k).classList.contains("hidden")) || "home";
  ["jftMsg", "backupMsg", "docxMsg", "copyMsg"].forEach(id => { const n = $(id); if(n) n.textContent = ""; });  // oude meldingen in de vorige taal
  pasTaalToe(); showView(v); setStatus(baseStatus());
}
$("menuBtn").onclick = openMenu;
$("drawerBg").onclick = closeMenu;
document.querySelectorAll("#drawer [data-view]").forEach(b => b.onclick = () => showView(b.dataset.view));
$("menuSettings").onclick = () => { closeMenu(); $("openSettings").click(); };
// taal wisselen in één tik (de knop toont de andere taal: "English" of "Nederlands")
$("menuTaal").onclick = async () => {
  settings = Object.assign({}, settings, {taal: isEn() ? "nl" : "en", updated: Date.now()});
  local.set("settings", settings);
  closeMenu(); render(); hertekenAlles();
  toast(vt("De app is nu in het Nederlands.", "The app is now in English."));
  if(setDoc){ try{ await setDoc.set(JSON.parse(JSON.stringify(settings))); }catch(e){} }
};
$("menuModus").onclick = async () => {
  const volg = {auto: "licht", licht: "donker", donker: "auto"}[settings.modus || "auto"] || "auto";
  settings = Object.assign({}, settings, {modus: volg, updated: Date.now()});
  local.set("settings", settings);
  pasModusToe(volg); menuModusTekst();
  toast(vt("Weergave: ", "Appearance: ") + modusNaam(volg));
  if(setDoc){ try{ await setDoc.set(JSON.parse(JSON.stringify(settings))); }catch(e){} }
};
$("sosBtn").onclick = () => showView("sos");
