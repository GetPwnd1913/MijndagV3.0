// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- extra dagbeschouwing: andere vragen ----------
// Een tweede, losse dagbeschouwing met eigen vragen (scherm "Andere vragen", in het menu onder Dagbeschouwing).
// De gewone dagbeschouwing blijft de hoofdzaak; hier telt en volgt de app niets (geen voortgang, triggers of patronen).
// Opslag: in dezelfde dag als entry.extra = {x1: "tekst", ...}, zodat de back-up hem gewoon meeneemt.
// Word en PDF: dezelfde opmaak als de gewone dagbeschouwing (dag-word.js / dag-pdf.js kijken naar e.soort === "extra").
const EXTRA_VRAGEN = [
  ["x1", "Hoe voel ik mij op dit moment?", "How do I feel right now?"],
  ["x2", "Wat was mijn moeilijkste moment vandaag?", "What was my hardest moment today?"],
  ["x3", "Wat kan ik leren van dit moment?", "What can I learn from this moment?"],
  ["x4", "Was er iets in mijn gedrag vandaag wat ik in de toekomst anders kan doen?", "Was there anything in my behaviour today that I can do differently in the future?"],
  ["x5", "Wat heb ik vandaag gedaan wat voor herhaling vatbaar is?", "What did I do today that is worth repeating?"],
  ["x6", "Moet ik iemand mijn excuus aanbieden?", "Do I owe anyone an apology?"],
  ["x7", "Heb ik iets uitgesteld?", "Did I put anything off?"],
  ["x8", "Wat was mijn beste moment vandaag?", "What was my best moment today?"],
  ["x9", "Wat heb ik aan mijn herstel gedaan vandaag?", "What did I do for my recovery today?"],
  ["x10", "Heb ik vandaag ergens over gelogen?", "Did I lie about anything today?"],
  ["x11", "Heb ik vandaag zucht gehad?", "Did I have cravings today?"],
  ["x12", "Noem 3 dingen waar je dankbaar voor bent vandaag.", "Name 3 things you are grateful for today."]
].map(([id, title, titleEn]) => ({id, title, titleEn, type: "free"}));
// kleur, label en pictogram per vraag (zelfde tegels als de gewone dagbeschouwing, dag-stijl.js)
Object.assign(DB_STIJL, {
  x1: {k: "#4f86e0", t: ["Gevoel", "Feeling"]},
  x2: {k: "#cf4f45", t: ["Moeilijk moment", "Hard moment"]},
  x3: {k: "#6f7fd6", t: ["Leren", "Learning"]},
  x4: {k: "#8a66d9", t: ["Anders doen", "Do differently"]},
  x5: {k: "#5b6bd6", t: ["Herhalen", "Repeat"]},
  x6: {k: "#3a9dc4", t: ["Excuus", "Apology"]},
  x7: {k: "#e08a2e", t: ["Uitgesteld", "Put off"]},
  x8: {k: "#e3a51f", t: ["Beste moment", "Best moment"]},
  x9: {k: "#3f9a5b", t: ["Herstel", "Recovery"]},
  x10: {k: "#2f9a8a", t: ["Eerlijk", "Honest"]},
  x11: {k: "#d9962a", t: ["Zucht", "Cravings"]},
  x12: {k: "#de5f93", t: ["Dankbaar", "Grateful"]}
});
Object.assign(DB_ICOON, {
  x1: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.3 2 3.5 2 3.5-2 3.5-2M9 9.5h.01M15 9.5h.01"/>',
  x2: DB_ICOON.q6, x3: DB_ICOON.q8,
  x4: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>',
  x5: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16.5 9.5"/>',
  x6: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  x7: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
  x8: DB_ICOON.q7, x9: DB_ICOON.q4, x10: DB_ICOON.q2, x11: DB_ICOON.q5, x12: DB_ICOON.q10
});
const isExtraDoc = e => !!(e && e.soort === "extra");
const dbVragenVan = e => isExtraDoc(e) ? EXTRA_VRAGEN : QUESTIONS;
const extraTekst = (e, id) => ((e && e.extra) || {})[id] || "";
const extraIngevuld = e => EXTRA_VRAGEN.some(q => extraTekst(e, q.id).trim());

function renderExtra(){
  const box = $("extraVragen"); if(!box) return;
  $("extraDatum").textContent = niceDate(curKey);
  $("extraNext").disabled = curKey >= todayKey();
  box.innerHTML = "";
  EXTRA_VRAGEN.forEach((q, i) => {
    const card = el("div", "card"); card.dataset.q = q.id;
    const head = el("div", "qhead");
    const tekst = el("div"); tekst.style.cssText = "flex:1;min-width:0";
    tekst.appendChild(el("div", "qtitle", qTitle(q)));
    head.appendChild(el("div", "num", String(i + 1))); head.appendChild(tekst);
    card.appendChild(head);
    dbStijlKaart(card, q, i + 1);
    const ta = document.createElement("textarea");
    ta.value = extraTekst(entry, q.id);
    ta.placeholder = q.id === "x12" ? vt("1. …\n2. …\n3. …", "1. …\n2. …\n3. …") : vt("Schrijf hier je antwoord…", "Write your answer here…");
    ta.setAttribute("aria-label", qTitle(q));
    const klaar = () => card.classList.toggle("done", !!ta.value.trim());
    ta.oninput = () => { entry.extra = Object.assign({}, entry.extra, {[q.id]: ta.value}); klaar(); scheduleSave(); };
    card.appendChild(ta); klaar();
    box.appendChild(card);
  });
}
// alleen de teksten van de extra vragen, in de vorm die de Word- en PDF-export kennen
function extraExportEntry(){
  const answers = {};
  EXTRA_VRAGEN.forEach(q => { answers[q.id] = {text: extraTekst(entry, q.id)}; });
  return {date: entry.date, soort: "extra", answers, updated: entry.updated};
}
const extraNaam = ext => vt("Dagbeschouwing andere vragen ", "Daily reflection other questions ") + entry.date + ext;
async function extraBewaar(maak, ext, mime){
  const msg = $("extraMsg");
  if(dirty){ clearTimeout(saveTimer); await flush(); }
  msg.textContent = vt("Bestand maken…", "Creating file…");
  try{
    await offerFile(extraNaam(ext), await maak(extraExportEntry()), mime);
    msg.textContent = ""; toast(vt("Bestand gemaakt. Kies Mail om het te versturen.", "File created. Choose Mail to send it."));
  }catch(err){
    msg.textContent = err && err.code === "declined" ? vt("Niet opgeslagen.", "Not saved.") : vt("Het bestand maken lukte niet.", "Creating the file did not work.");
  }
}
async function extraWord(e){
  if(!window.JSZip) throw {code: "nozip"};
  const zip = new JSZip(), parts = await window.__dagDocParts(e);
  Object.keys(parts).forEach(k => zip.file(k, parts[k]));
  return zip.generateAsync({type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
}
$("extraPdf").onclick = () => extraBewaar(buildPdf, ".pdf", "application/pdf");
$("extraDocx").onclick = () => extraBewaar(extraWord, ".docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
$("extraBekijk").onclick = () => { const e = extraExportEntry();
  bekijkBestand({titel: vt("Andere vragen ", "Other questions ") + shortDate(e.date), pdf: () => buildPdf(e), word: true,
    knoppen: [{tekst: vt("PDF-bestand", "PDF file"), klik: () => $("extraPdf").click(), hoofd: true}, {tekst: vt("Word-bestand", "Word file"), klik: () => $("extraDocx").click()}]}); };
$("extraPrev").onclick = () => { const d = parseKey(curKey); d.setDate(d.getDate() - 1); loadDay(keyOf(d)); window.scrollTo(0, 0); };
$("extraNext").onclick = () => { const d = parseKey(curKey); d.setDate(d.getDate() + 1); const k = keyOf(d); if(k <= todayKey()){ loadDay(k); window.scrollTo(0, 0); } };
$("extraNaarDb").onclick = () => showView("today");
$("dbNaarExtra").onclick = () => showView("extra");
window.__extra = {extraExportEntry, EXTRA_VRAGEN};
