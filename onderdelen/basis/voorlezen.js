// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- voorlezen: de telefoon leest een tekst rustig voor (ingebouwde spraak, werkt ook zonder internet) ----------
// voorleesKnop(tekst, taal, label): knop "Lees voor" die tijdens het voorlezen "Stop met voorlezen" wordt.
//   tekst = functie die de tekst geeft (op het moment van tikken), taal = functie die "nl" of "en" geeft.
// Gebruikt bij Alleen voor vandaag (jft.js). Stopt bij ander scherm (menu.js) of app op de achtergrond.
// Zonder spraak op het toestel komt er geen knop.
const voorleesKan = () => typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance !== "undefined";
let voorleesNu = null;   // de knop die nu voorleest
function voorleesStop(){
  if(!voorleesKan()) return;
  try{ speechSynthesis.cancel(); }catch(e){}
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
    voorleesStop();
    const delen = voorleesStukjes(tekst()), lang = taal() === "en" ? "en" : "nl", stem = voorleesStem(lang);
    if(!delen.length) return;
    voorleesNu = b; b._zet(true);
    delen.forEach((d, i) => {
      const u = new SpeechSynthesisUtterance(d);
      u.lang = lang === "en" ? "en-GB" : "nl-NL"; if(stem) u.voice = stem;
      u.rate = .92; u.pitch = 1;
      if(i === delen.length - 1) u.onend = () => { if(voorleesNu === b){ voorleesNu = null; b._zet(false); } };
      u.onerror = () => { if(voorleesNu === b){ voorleesNu = null; b._zet(false); } };
      speechSynthesis.speak(u);
    });
  };
  return b;
}
document.addEventListener("visibilitychange", () => { if(document.hidden) voorleesStop(); });
// sommige telefoons laden de stemmen pas later
if(voorleesKan() && speechSynthesis.addEventListener) try{ speechSynthesis.addEventListener("voiceschanged", () => {}); speechSynthesis.getVoices(); }catch(e){}
