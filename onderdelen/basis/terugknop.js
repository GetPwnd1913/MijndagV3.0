// Terugknop van Android (knop of veeggebaar vanaf de rand). Zonder dit sluit de app meteen, waar je ook bent.
// Nu doet terug wat je verwacht: eerst het groot schrijfscherm, het menu of een open venster dicht, dan terug naar
// het beginscherm, en pas op het beginscherm (met niets open) sluit de app.
// Werking: zolang er iets open is (of je niet op het beginscherm bent) staat er één extra stap in de geschiedenis.
// Terug haalt die stap weg (popstate); de app sluit dan zelf wat open is en zet zo nodig weer een stap klaar.
// Alleen op Android (of met ?android=1 achter het adres om te testen): de iPhone heeft geen terugknop.
const TERUG_AAN = /Android/i.test(navigator.userAgent) || /[?&]android=1/.test(location.search);
let terugWacht = false, terugNegeer = false, terugTimer = 0;
function terugIetsOpen(){
  if(document.querySelector(".card.fs")) return true;
  if(typeof a11yModaal !== "undefined" && a11yModaal && a11yModaal.isConnected) return true;
  return (document.body.dataset.scherm || "home") !== "home";
}
function terugCheck(){
  const open = terugIetsOpen();
  if(open && !terugWacht){ try{ history.pushState({mijnDag: 1}, ""); terugWacht = true; }catch(e){} }
  else if(!open && terugWacht){ terugWacht = false; terugNegeer = true; history.back(); }
}
const terugPlan = (ms) => { clearTimeout(terugTimer); terugTimer = setTimeout(terugCheck, ms || 120); };
const terugEscape = el => el.dispatchEvent(new KeyboardEvent("keydown", {key: "Escape", bubbles: true, cancelable: true}));
if(TERUG_AAN){
  window.addEventListener("popstate", () => {
    terugWacht = false;
    if(terugNegeer){ terugNegeer = false; return; }
    const fs = document.querySelector(".card.fs");
    const m = typeof a11yModaal !== "undefined" && a11yModaal && a11yModaal.isConnected ? a11yModaal : null;
    const menu = document.getElementById("drawer");
    if(m && m.id === "vergrendel"){ /* pincodescherm: niets doen, de app blijft open */ }
    else if(m && m !== menu) terugEscape(m.contains(document.activeElement) ? document.activeElement : m);   // het bovenste venster eerst
    else if(menu && menu.classList.contains("open")) closeMenu();
    else if(fs) terugEscape(fs.contains(document.activeElement) ? document.activeElement : fs);
    else if((document.body.dataset.scherm || "home") !== "home") showView("home");
    terugPlan(450);   // na het sluiten (vensters schuiven even weg): zo nodig weer een stap klaarzetten
  });
  document.addEventListener("click", () => terugPlan(), true);
  document.addEventListener("focusin", () => terugPlan(400), true);   // tekstvak aantikken opent het groot schrijfscherm
  new MutationObserver(() => terugPlan()).observe(document.body, {childList: true, attributes: true, attributeFilter: ["data-scherm", "class"]});
  terugPlan(600);
}
