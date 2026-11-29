// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- bestand bekijken: voorbeeld van een PDF in de app, vóór je hem verstuurt ----------
// bekijkBestand({titel, pdf, knoppen, word}): scherm over de hele pagina met de pagina's als witte A4-vellen onder elkaar
// (getekend met pdf.js, zie pdfjsLaden in jft.js; werkt ook zonder internet). Onderaan de knoppen om het bestand daarna
// meteen te versturen of op te slaan. pdf = functie die de PDF-bytes geeft (of een Promise daarvan).
// knoppen = [{tekst, klik, hoofd}]: klik() is dezelfde actie als de gewone knop (deelmenu / downloaden).
// word = true: onder het voorbeeld de opmerking dat het Word-bestand dezelfde inhoud heeft (de app kan Word niet zelf tekenen).
// Gebruikt door: dagbeschouwing (dag-pdf.js), weekformulieren (exporteren.js), werkboek (werkboek-export.js), 1-op-1 (een-op-een.js).
let bekijkOpen = null;
function bekijkBestand(o){
  if(bekijkOpen) bekijkOpen.sluit();
  const terugFocus = document.activeElement;
  const back = el("div", "bekijkscherm"); back.id = "bekijkScherm";
  back.setAttribute("role", "dialog"); back.setAttribute("aria-modal", "true"); back.setAttribute("aria-label", vt("Voorbeeld: ", "Preview: ") + o.titel);
  // kop: sluiten, titel, aantal pagina's
  const kop = el("div", "bkkop");
  const x = el("button", "xbtn bkx"); x.type = "button"; x.appendChild(icon("x", 22)); x.setAttribute("aria-label", vt("Sluiten", "Close"));
  const kt = el("div", "bktitel"); kt.appendChild(el("b", null, o.titel)); const aantal = el("span", null, vt("Voorbeeld", "Preview")); kt.appendChild(aantal);
  kop.appendChild(x); kop.appendChild(kt); back.appendChild(kop);
  // de pagina's
  const vak = el("div", "bkvak"); vak.tabIndex = 0; vak.setAttribute("aria-label", vt("Pagina's van het bestand", "Pages of the file"));
  const laden = el("div", "bkladen", vt("Voorbeeld maken…", "Making preview…")); vak.appendChild(laden);
  back.appendChild(vak);
  // onderaan: opmerking over Word en de knoppen om te versturen
  const voet = el("div", "bkvoet");
  if(o.word) voet.appendChild(el("p", "bknoot", vt("Het Word-bestand heeft dezelfde inhoud; de opmaak kan in Word iets afwijken.", "The Word file has the same content; the layout may look slightly different in Word.")));
  const rij = el("div", "bkknoppen");
  (o.knoppen || []).forEach(k => {
    const b = el("button", k.hoofd ? "primary" : "ghost", k.tekst); b.type = "button";
    b.onclick = () => { try{ k.klik(); }finally{ sluit(); } };   // eerst de actie (het deelmenu heeft de tik nodig), dan dicht
    rij.appendChild(b);
  });
  voet.appendChild(rij); back.appendChild(voet);

  const onKey = e => { if(e.key === "Escape"){ e.preventDefault(); sluit(); } };
  let dicht = false;
  function sluit(){
    if(dicht) return; dicht = true; bekijkOpen = null;
    document.removeEventListener("keydown", onKey);
    back.classList.remove("show"); document.body.classList.remove("bekijkopen");
    setTimeout(() => back.remove(), 200);
    if(terugFocus && terugFocus.focus) try{ terugFocus.focus({preventScroll: true}); }catch(e){}
  }
  x.onclick = sluit;
  document.addEventListener("keydown", onKey);
  document.body.appendChild(back); document.body.classList.add("bekijkopen");
  bekijkOpen = {sluit};
  requestAnimationFrame(() => { back.classList.add("show"); x.focus({preventScroll: true}); });

  // tekenen
  (async () => {
    try{
      const bytes = await o.pdf();
      const lib = await pdfjsLaden();
      const doc = await lib.getDocument({data: new Uint8Array(bytes).slice(), isEvalSupported: false}).promise;   // kopie: pdf.js neemt de bytes over
      if(dicht) return;
      const n = doc.numPages;
      aantal.textContent = n === 1 ? vt("1 pagina", "1 page") : n + vt(" pagina's", " pages");
      laden.remove();
      const breed = Math.max(280, vak.clientWidth - 24), dpr = Math.min(3, (window.devicePixelRatio || 1) * 1.5);
      for(let i = 1; i <= n; i++){
        if(dicht) return;
        const pg = await doc.getPage(i), vp0 = pg.getViewport({scale: 1}), sc = Math.min(4, breed * dpr / vp0.width), vp = pg.getViewport({scale: sc});
        const cv = document.createElement("canvas"); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height); cv.className = "bkpagina";
        cv.setAttribute("role", "img"); cv.setAttribute("aria-label", vt("Pagina " + i + " van " + n, "Page " + i + " of " + n));
        vak.appendChild(cv);
        await pg.render({canvasContext: cv.getContext("2d"), viewport: vp}).promise;
      }
      vak.appendChild(el("div", "bkeinde", vt("Einde van het bestand", "End of the file")));
    }catch(err){
      laden.textContent = vt("Het voorbeeld lukte niet. Je kunt het bestand wel versturen.", "The preview did not work. You can still send the file.");
    }
  })();
}
// knop "Bekijken" in dezelfde stijl overal
function bekijkKnop(klik, klasse){
  const b = el("button", klasse || "ghost bekijkknop"); b.type = "button";
  b.appendChild(icon("book", 18)); b.appendChild(document.createTextNode(" " + vt("Bekijken", "Preview")));
  b.onclick = klik; return b;
}
window.__bekijk = {open: o => bekijkBestand(o), isOpen: () => !!bekijkOpen};
