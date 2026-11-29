// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- voorlezen: de telefoon leest een tekst rustig voor (ingebouwde spraak, werkt ook zonder internet) ----------
// voorleesKnop(tekst, taal, label): knop "Lees voor" die tijdens het voorlezen "Stop met voorlezen" wordt.
//   tekst = functie die de tekst geeft (op het moment van tikken), taal = functie die "nl" of "en" geeft.
// Gebruikt bij Alleen voor vandaag (jft.js). Stopt bij ander scherm (menu.js) of app op de achtergrond.
// Zonder spraak op het toestel komt er geen knop.
const voorleesKan = () => typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance !== "undefined";
let voorleesNu = null;   // de knop die nu voorleest
let voorleesRonde = 0;   // telt op bij elke start/stop, zodat een oude reeks niet doorloopt
function voorleesStop(){
  if(!voorleesKan()) return;
  voorleesRonde++;
  // alleen afbreken als er echt iets loopt: op de iPhone wordt voorlezen vlak na cancel() anders genegeerd
  try{ if(speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel(); }catch(e){}
  if(voorleesNu){ const k = voorleesNu; voorleesNu = null; k._zet(false); }
}
function voorleesStem(taal){
  const stemmen = (speechSynthesis.getVoices && speechSynthesis.getVoices()) || [];
  const pas = stemmen.filter(v => (v.lang || "").toLowerCase().replace("_", "-").indexOf(taal) === 0);
  return pas.find(v => /nl-nl|en-gb/i.test(v.lang) && v.localService) || pas.find(v => v.localService) || pas[0] || null;
}
// lange teksten in stukjes per zin (sommige telefoons breken een heel lang stuk af)
function voorleesStukjes(tekst){
  const zinnen = String(tekst || "").replace(/\s+/g, " ").trim().match(/[^.!?…]+[.!?…]*["”’]?\s*/g) || [];
  const uit = []; let nu = "";
  zinnen.forEach(z => { if((nu + z).length > 220 && nu){ uit.push(nu.trim()); nu = ""; } nu += z; });
  if(nu.trim()) uit.push(nu.trim());
  return uit;
}
function voorleesKnop(tekst, taal, label){
  if(!voorleesKan()) return null;
  const b = el("button", "ghost voorleesknop"); b.type = "button";
  b._zet = aan => {
    b.innerHTML = "";
    b.appendChild(document.createTextNode((aan ? "■  " : "🔊  ") + (aan ? vt("Stop met voorlezen", "Stop reading") : (label ? label() : vt("Lees voor", "Read aloud")))));
    b.setAttribute("aria-pressed", aan ? "true" : "false");
    b.classList.toggle("aan", aan);
  };
  b._zet(false);
  b.onclick = () => {
    if(voorleesNu === b){ voorleesStop(); return; }
    if(voorleesNu) voorleesStop();
    const delen = voorleesStukjes(tekst()), lang = taal() === "en" ? "en" : "nl";
    if(!delen.length) return;
    const ronde = ++voorleesRonde; let gestart = false;
    voorleesNu = b; b._zet(true);
    const klaar = () => { if(voorleesNu === b && ronde === voorleesRonde){ voorleesNu = null; b._zet(false); } };
    // één stukje tegelijk; het volgende pas als het vorige klaar is (de iPhone stopt soms na het eerste van een lange rij)
    const zeg = i => {
      if(ronde !== voorleesRonde) return;
      if(i >= delen.length){ klaar(); return; }
      const u = new SpeechSynthesisUtterance(delen[i]);
      // alleen de taal: de iPhone kiest dan zelf de stem die je in Instellingen hebt (een zelf gekozen stem kan stil blijven)
      u.lang = lang === "en" ? "en-GB" : "nl-NL";
      if(!/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) || !("ontouchend" in document)){ const stem = voorleesStem(lang); if(stem) u.voice = stem; }
      u.rate = .92; u.pitch = 1;
      u.onstart = () => { gestart = true; };
      u.onend = () => zeg(i + 1);
      u.onerror = ev => { if(ev && (ev.error === "interrupted" || ev.error === "canceled")) return; klaar(); };
      try{ speechSynthesis.resume(); }catch(e){}
      speechSynthesis.speak(u);
    };
    zeg(0);   // direct in de tik: de iPhone wil dat het voorlezen begint vanuit je tik
    // niets te horen na een paar seconden: meestal staat de iPhone op stil
    setTimeout(() => {
      if(ronde !== voorleesRonde || gestart || speechSynthesis.speaking) return;
      voorleesStop();
      toast(vt("Voorlezen lukt niet. Staat je telefoon op stil? Zet het geluid aan en probeer het opnieuw.", "Reading aloud does not work. Is your phone on silent? Turn the sound on and try again."), true);
    }, 3000);
  };
  return b;
}
document.addEventListener("visibilitychange", () => { if(document.hidden) voorleesStop(); });
// sommige telefoons laden de stemmen pas later
if(voorleesKan() && speechSynthesis.addEventListener) try{ speechSynthesis.addEventListener("voiceschanged", () => {}); speechSynthesis.getVoices(); }catch(e){}
