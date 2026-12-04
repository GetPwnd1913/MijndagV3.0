// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- Word file ----------
async function offerFile(filename, data, mime){
  const blob = data instanceof Blob ? data : new Blob([data], {type: mime});
  // Deelmenu alleen op telefoon/tablet (touch). Op een computer gewoon downloaden:
  // Windows ondersteunt navigator.share ook, maar dan opent het Windows-deelvenster in plaats van een download.
  const touch = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  try{
    const file = new File([blob], filename, {type: mime});
    if(touch && navigator.canShare && navigator.share && navigator.canShare({files: [file]})){
      try{ await navigator.share({files: [file], title: filename}); return {status: "saved"}; }
      catch(err){ if(err && err.name === "AbortError") throw {code: "declined"}; }
    }
  }catch(err){ if(err && err.code === "declined") throw err; }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 60000);
  return {status:"saved"};
}

let sumEntry = null;
const xesc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
function wRun(text, opts){
  opts = opts || {};
  const rpr = (opts.b?"<w:b/>":"") + (opts.i?"<w:i/>":"") + (opts.color?'<w:color w:val="'+opts.color+'"/>':"") + (opts.sz?'<w:sz w:val="'+opts.sz+'"/>':"");
  return '<w:r>'+(rpr?'<w:rPr>'+rpr+'</w:rPr>':'')+'<w:t xml:space="preserve">'+xesc(text)+'</w:t></w:r>';
}
function wPara(text, opts){
  opts = opts || {};
  const spacing = '<w:spacing w:before="'+(opts.before||0)+'" w:after="'+(opts.after==null?80:opts.after)+'"/>';
  return '<w:p><w:pPr>'+spacing+'</w:pPr>'+(text?wRun(text,opts):'')+'</w:p>';
}
function wCell(paras, shade){
  return '<w:tc><w:tcPr><w:tcW w:w="9360" w:type="dxa"/>'+(shade?'<w:shd w:val="clear" w:color="auto" w:fill="'+shade+'"/>':'')+
    '<w:tcMar><w:top w:w="100" w:type="dxa"/><w:bottom w:w="100" w:type="dxa"/><w:left w:w="140" w:type="dxa"/><w:right w:w="140" w:type="dxa"/></w:tcMar></w:tcPr>'+paras+'</w:tc>';
}
function exportTheme(){
  const th = THEMES.find(x => x[0] === settings.theme) || THEMES[0];
  const hex = th[2], rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const soft = rgb.map(c => c + (1 - c) * 0.88);
  return {hex: hex.slice(1).toUpperCase(), rgb, soft, softHex: soft.map(c => Math.round(c * 255).toString(16).padStart(2, "0")).join("").toUpperCase()};
}
const LOGO_RAYS = [0,1,2,3,4,5,6,7].map(i => { const a = i * Math.PI / 4; return [256 + 46*Math.cos(a), 128 + 46*Math.sin(a), 256 + 64*Math.cos(a), 128 + 64*Math.sin(a)]; });
function logoSvg(){
  const TH = exportTheme(), hx = c => "#" + c.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("");
  const light = hx(TH.rgb.map(v => v * 0.82 + 0.18)), dark = hx(TH.rgb.map(v => v * 0.78));
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + light + '"/><stop offset="1" stop-color="' + dark + '"/></linearGradient></defs>' +
    '<rect width="512" height="512" rx="112" fill="url(#g)"/><circle cx="256" cy="128" r="30" fill="#f4b45f"/><g stroke="#f4b45f" stroke-width="13" stroke-linecap="round">' +
    LOGO_RAYS.map(r => '<line x1="' + r[0].toFixed(1) + '" y1="' + r[1].toFixed(1) + '" x2="' + r[2].toFixed(1) + '" y2="' + r[3].toFixed(1) + '"/>').join("") +
    '</g><g fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"><path d="M100 222h92a64 64 0 0 1 64 64v136a40 40 0 0 0-40-40h-116z"/><path d="M412 222h-92a64 64 0 0 0-64 64v136a40 40 0 0 1 40-40h116z"/></g></svg>';
}
async function logoPng(size){
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(logoSvg());
  await img.decode();
  const c = document.createElement("canvas"); c.width = c.height = size;
  c.getContext("2d").drawImage(img, 0, 0, size, size);
  const blob = await new Promise(r => c.toBlob(r, "image/png"));
  return new Uint8Array(await blob.arrayBuffer());
}
window.__dagLogo = async () => Array.from(await logoPng(240));
// Opsommingsteken in de export (Word én PDF; de PDF gebruikt answerLines hieronder): "-", "–", "•" of "*",
// met of zonder spatie erachter, wordt een bolletje. Zo ziet "-Nazorg." er hetzelfde uit als een knopje ("- Nazorg.").
// Bewuste uitzonderingen: een min of streepje direct gevolgd door een cijfer ("-5 graden") is geen opsomming
// (met spatie, zoals het knopje "- 5 uit 10", wel); "**", "--" enz. (dubbel teken) ook niet; een losse "-" blijft tekst.
// Alleen voor de export: de app zelf en de opgeslagen tekst veranderen niet (zie bullet()/lineIsItem() in weergave.js).
function exportOpsomming(l){
  const m = /^\s*([-–•*])(?![-–•*])(\s*)(\S.*)$/.exec(l);
  if(!m) return null;
  if((m[1] === "-" || m[1] === "–") && !m[2] && /^\d/.test(m[3])) return null;
  return m[3].trim();
}
function answerLines(q, e){
  const raw = answerText(q, e) || "";
  if(!raw.trim()) return [{t: "–", k: "empty"}];
  const a = e.answers && e.answers[q.id];
  const lab = q.type === "scale" && a ? optLabel(q, a.level) : null;
  let src = raw.split("\n");
  // andere vragen (extra-vragen.js): elke regel van het antwoord als gewone tekst met een bolletje ervoor,
  // ook als er al een streepje, bolletje of nummer ("1.") voor stond; geen labeltjes, zodat elke vraag er hetzelfde uitziet
  if(typeof isExtraDoc === "function" && isExtraDoc(e))
    return src.filter(l => l.trim()).map(l => { const o = exportOpsomming(l); return {t: (o !== null ? o : l.trim()).replace(/^\d{1,2}[.)]\s+(?=\S)/, ""), k: "punt"}; });
  if(q.type === "free"){
    // vraag 1: lege regels behouden als witregel (meerdere achter elkaar = één witregel)
    src = src.filter((l, i) => l.trim() !== "" || (i > 0 && src[i-1].trim() !== ""));
    while(src.length && src[src.length-1].trim() === "") src.pop();
  } else src = src.filter(l => l.trim() !== "");
  return src.map((l, i) => {
    if(l.trim() === "") return {t: "", k: "blank"};
    if(i === 0 && lab && l === lab) return {t: l, k: "label"};
    if(isHeaderLine(q, l)) return {t: l, k: "head"};
    const opsom = exportOpsomming(l);
    if(opsom !== null) return {t: opsom, k: "bullet"};
    if(q.type === "score" && /^(Ik geef deze dag een|Cijfer:|I give this day a|Score:)/.test(l)) return {t: l, k: "label"};
    return {t: l, k: "text"};
  });
}
const longDate2 = k => parseKey(k).toLocaleDateString(locale(), {weekday: "long", day: "numeric", month: "long", year: "numeric"});
// Ontwerp "Hemel", net als de PDF (dag-ontwerp.js): de lucht met datum en kaartjes als plaatje over de hele breedte,
// vervolgpagina's met de smalle strook (koptekst), de vragen in een tabel: links het nummerbolletje, rechts een gouden
// lijn met de vraag (Georgia) en het antwoord; gekozen knopjes als labeltjes. (De zonsopkomst staat alleen in de PDF:
// Word kan een plaatje niet onderaan alleen de laatste pagina zetten, dan kwam er soms een bijna lege pagina bij.)
const WD = {navy: "1C2347", navy2: "2C3570", goud: "C9973A", goud2: "E7C27A", inkt: "2A3045", zacht: "6B7186", sep: "E6E8F0"};
function wPlaatje(rid, id, naam, wPt, hPt, anker){
  const cx = Math.round(wPt * 12700), cy = Math.round(hPt * 12700);
  const g = '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="' + id + '" name="' + naam + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>';
  if(!anker) return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + id + '" name="' + naam + '"/>' + g + '</wp:inline></w:drawing></w:r>';
  const achter = anker === "achter";
  return '<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="' + (achter ? 1 : 2) + '" behindDoc="' + (achter ? 1 : 0) + '" locked="1" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/>' +
    '<wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionV><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:effectExtent l="0" t="0" r="0" b="0"/>' +
    (achter ? '<wp:wrapNone/>' : '<wp:wrapTopAndBottom/>') + '<wp:docPr id="' + id + '" name="' + naam + '"/><wp:cNvGraphicFramePr/>' + g + '</wp:anchor></w:drawing></w:r>';
}
const W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
const W_GEEN_RAND = '<w:tblBorders>' + ["top", "left", "bottom", "right", "insideH", "insideV"].map(x => '<w:' + x + ' w:val="nil"/>').join("") + '</w:tblBorders>';
function documentXml(e){
  const F = typeof dagFeest === "function" ? dagFeest(e) : null, PW = 595.28, MARGE = 840, TW = 11906 - 2 * MARGE;
  const r = (t, o) => { o = o || {}; return '<w:r><w:rPr>' + (o.font ? '<w:rFonts w:ascii="' + o.font + '" w:hAnsi="' + o.font + '"/>' : '') + (o.b ? '<w:b/>' : '') + (o.i ? '<w:i/>' : '') + (o.caps ? '<w:caps/>' : '') +
    (o.bdr ? '<w:bdr w:val="single" w:sz="4" w:space="0" w:color="' + o.bdr + '"/>' : '') + '<w:color w:val="' + (o.c || WD.inkt) + '"/>' + (o.sp ? '<w:spacing w:val="' + o.sp + '"/>' : '') +
    (o.sz ? '<w:sz w:val="' + o.sz + '"/><w:szCs w:val="' + o.sz + '"/>' : '') + (o.shd ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.shd + '"/>' : '') + '</w:rPr><w:t xml:space="preserve">' + xesc(t) + '</w:t></w:r>'; };
  const p = (runs, o) => { o = o || {}; return '<w:p><w:pPr>' + (o.keep ? '<w:keepNext/>' : '') + (o.tab ? '<w:tabs><w:tab w:val="right" w:pos="' + o.tab + '"/></w:tabs>' : '') +
    '<w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after == null ? 60 : o.after) + '"' + (o.line ? ' w:line="' + o.line + '" w:lineRule="auto"' : '') + '/>' +
    (o.ind != null || o.indR != null ? '<w:ind w:left="' + (o.ind || 0) + '" w:right="' + (o.indR || 0) + '"' + (o.hang ? ' w:hanging="' + o.hang + '"' : '') + '/>' : '') + (o.jc ? '<w:jc w:val="' + o.jc + '"/>' : '') + '</w:pPr>' + runs + '</w:p>'; };
  const tc = (w, inhoud, o) => { o = o || {}; return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (o.randen ? '<w:tcBorders>' + o.randen + '</w:tcBorders>' : '') + (o.shd ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.shd + '"/>' : '') +
    '<w:tcMar><w:top w:w="' + (o.t || 0) + '" w:type="dxa"/><w:bottom w:w="' + (o.b || 0) + '" w:type="dxa"/><w:left w:w="' + (o.l || 0) + '" w:type="dxa"/><w:right w:w="' + (o.r || 0) + '" w:type="dxa"/></w:tcMar>' + (o.va ? '<w:vAlign w:val="' + o.va + '"/>' : '') + '</w:tcPr>' + inhoud + '</w:tc>'; };
  const tabel = (kolommen, rijen, o) => { o = o || {}; return '<w:tbl><w:tblPr><w:tblW w:w="' + kolommen.reduce((a, b) => a + b, 0) + '" w:type="dxa"/>' + (o.cs ? '<w:tblCellSpacing w:w="' + o.cs + '" w:type="dxa"/>' : '') + W_GEEN_RAND + '<w:tblLayout w:type="fixed"/><w:tblLook w:val="0000"/></w:tblPr><w:tblGrid>' + kolommen.map(k => '<w:gridCol w:w="' + k + '"/>').join("") + '</w:tblGrid>' + rijen.map(x => '<w:tr>' + x + '</w:tr>').join("") + '</w:tbl>'; };
  const rand = (kant, kleur, dik) => '<w:' + kant + ' w:val="single" w:sz="' + (dik || 4) + '" w:space="0" w:color="' + kleur + '"/>';
  const nb = s => s.replace(/ /g, " ");
  let body = "";
  // kop: de lucht als plaatje boven aan de pagina, de tekst begint eronder
  body += p(wPlaatje("rId10", 1, "Lucht", PW, DO_KOP_H * .75, "boven"), {after: 0});
  body += p(r(vt("Bij een dagbeschouwing doe je zelfonderzoek. Je gaat na wat er op de dag goed verlopen is en wat voor verbetering vatbaar is. Wees open en eerlijk.", "In a daily reflection you take a personal inventory. You look at what went well during the day and what could be better. Be open and honest."), {i: 1, sz: 17, c: WD.zacht}), {before: 80, after: 200});
  // kaart met een gekleurde streep links (mijlpaal, ochtend)
  const kaart = (titel, regels, vul, streep) => {
    body += tabel([TW], [tc(TW, p(r(titel, {b: 1, font: "Georgia", sz: 23, c: WD.navy}), {after: 60}) + regels.map(t => p(r(t, {sz: 19}), {after: 30})).join(""),
      {shd: vul, randen: rand("left", streep, 24), t: 160, b: 140, l: 280, r: 200})]) + p("", {after: 160});
  };
  if(F) kaart(vt("Vandaag is een bijzondere dag", "Today is a special day"), [F.tekst], F.softHex, F.hex);
  const ochR = ochtendRegels(e), slV = typeof slaapVakjes === "function" ? slaapVakjes(e) : null;
  const och = ochR ? ochR.filter(x => !(slV && x[0] === vt("Slaap", "Sleep"))) : null;
  if(och && och.length) kaart(vt("Ochtend", "Morning"), och.map(([k, v]) => k + ": " + v), "FCF6EA", WD.goud2);
  // de vragen: één tabel, links het nummer, rechts de gouden lijn met de vraag en het antwoord
  const NRW = 760, INW = TW - NRW, GOUDEN = ["q4", "q10", "trots"];
  const pillen = (items, goud) => {
    let uit = "", rij = [];
    const klaar = () => { if(rij.length) uit += p(rij.join(r("  ", {sz: 17})), {after: 60, line: 360}); rij = []; };
    items.forEach(t => {
      const s = doLabel(t);
      if(s.length > 70){ klaar(); uit += p(r("•", {b: 1, c: WD.goud, sz: 20}) + r("  " + t, {sz: 20}), {ind: 260, hang: 260, after: 40}); return; }
      rij.push(r(" " + (s.length <= 45 ? nb(s) : s) + " ", {sz: 17, c: goud ? "7A5615" : WD.navy2, shd: goud ? "FBF3E3" : "F1F2F8", bdr: goud ? "EFD9AD" : "E0E3EF"}));
    });
    klaar();
    return uit;
  };
  const regels = (lines, goud) => {
    let uit = "";
    for(let n = 0; n < lines.length; n++){
      const l = lines[n];
      if(l.k === "bullet"){ const g = []; while(n < lines.length && lines[n].k === "bullet"){ g.push(lines[n].t); n++; } n--; uit += pillen(g, goud); }
      else if(l.k === "punt") uit += p(r("•", {b: 1, c: WD.goud, sz: 20}) + '<w:r><w:tab/></w:r>' + r(l.t, {sz: 20}), {ind: 260, hang: 260, after: 40});
      else if(l.k === "head") uit += p(r(l.t, {b: 1, caps: 1, sz: 14, c: WD.zacht, sp: 14}), {keep: 1, before: 80, after: 50});
      else if(l.k === "label") uit += p(r(l.t, {b: 1, sz: 20}), {after: 40});
      else if(l.k === "empty") uit += p(r("–", {sz: 20, c: WD.zacht}), {after: 40});
      else if(l.k === "blank") uit += p("", {after: 40});
      else uit += p(r(l.t, {sz: 20}), {after: 40});
    }
    return uit;
  };
  const VR = typeof dbVragenVan === "function" ? dbVragenVan(e) : QUESTIONS;   // extra dagbeschouwing: andere vragen (extra-vragen.js)
  const rijen = VR.map((q, i) => {
    let lines = answerLines(q, e);
    const a = e.answers && e.answers[q.id];
    const badge = q.type === "scale" && a && a.level ? optLabel(q, a.level) : null;
    if(badge && lines[0] && lines[0].k === "label") lines = lines.slice(1);
    const cijfer = q.type === "score" ? parseInt(e.cijfer, 10) : 0;
    if(cijfer > 0) lines = lines.filter(l => l.k !== "label" && l.k !== "empty");
    let inhoud = p(r(qTitle(q), {b: 1, font: "Georgia", sz: 25, c: WD.navy}) + (badge ? '<w:r><w:tab/></w:r>' + r(" " + nb(badge) + " ", {b: 1, caps: 1, sz: 14, c: WD.goud, sp: 12, bdr: WD.goud2}) : ""),
      {keep: 1, tab: badge ? INW - 300 : 0, after: 80});
    const groepen = []; let alleenGroepen = true;
    lines.forEach(l => { if(l.k === "head") groepen.push({kop: l.t, items: []}); else if(groepen.length && (l.k === "bullet" || l.k === "text")) groepen[groepen.length - 1].items.push(l.t); else if(l.k !== "blank") alleenGroepen = false; });
    if(q.id === "q11" && alleenGroepen && groepen.length >= 2 && groepen.length <= 3){
      const gw = Math.floor((INW - 300 - (groepen.length - 1) * 120) / groepen.length);
      inhoud += tabel(groepen.map(() => gw), [groepen.map(g => tc(gw, p(r(g.kop.replace(/:\s*$/, ""), {b: 1, font: "Georgia", sz: 20, c: WD.navy}), {after: 60}) + g.items.map(t => p(r(doLabel(t), {sz: 18}), {after: 20})).join(""),
        {shd: "F7F8FC", randen: ["top", "left", "bottom", "right"].map(k => rand(k, "E0E3EF")).join(""), t: 120, b: 120, l: 160, r: 120})).join("")], {cs: 60}) + p("", {after: 0});
    } else if(cijfer > 0){
      inhoud += tabel([1300, INW - 300 - 1300], [tc(1300, p(wPlaatje("rId12", 4, "Cijfer", 46, 46), {after: 0}), {va: "center"}) + tc(INW - 300 - 1300, regels(lines, false) || p("", {after: 0}), {va: "center"})]) + p("", {after: 0});
    } else inhoud += regels(lines, GOUDEN.indexOf(q.id) >= 0);
    const laatste = i === VR.length - 1;
    return tc(NRW, p(wPlaatje("rId" + (20 + i), 100 + i, "Nummer " + (i + 1), 27, 27), {after: 0}), {t: 40}) +
      tc(INW, inhoud, {randen: rand("left", WD.goud2, 12) + (laatste ? "" : rand("bottom", WD.sep)), t: 40, b: laatste ? 120 : 240, l: 300});
  });
  body += tabel([NRW, INW], rijen);
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + W_NS + '><w:body>' + body +
    '<w:sectPr><w:headerReference w:type="default" r:id="rId4"/><w:headerReference w:type="first" r:id="rId5"/><w:footerReference w:type="default" r:id="rId2"/><w:footerReference w:type="first" r:id="rId3"/>' +
    '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1700" w:right="' + MARGE + '" w:bottom="1000" w:left="' + MARGE + '" w:header="0" w:footer="480" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>';
}
function footerXml(e){
  const F = typeof dagFeest === "function" ? dagFeest(e) : null;
  const rr = t => '<w:r><w:rPr><w:caps/><w:color w:val="9AA0B3"/><w:spacing w:val="10"/><w:sz w:val="14"/></w:rPr><w:t xml:space="preserve">' + xesc(t) + '</w:t></w:r>';
  const fld = ["begin", null, "separate", "1", "end"].map((x, i) => '<w:r><w:rPr><w:color w:val="9AA0B3"/><w:sz w:val="14"/></w:rPr>' + (i === 1 ? '<w:instrText xml:space="preserve"> PAGE </w:instrText>' : i === 3 ? '<w:t>1</w:t>' : '<w:fldChar w:fldCharType="' + x + '"/>') + '</w:r>').join("");
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ' + W_NS + '><w:p><w:pPr><w:jc w:val="center"/></w:pPr>' +
    rr(vt("Mijn dag", "My day") + "  ·  " + (F ? F.kort + "  ·  " : "") + (e.soort === "extra" ? vt("Dagbeschouwing (andere vragen) van ", "Daily reflection (other questions) of ") : vt("Dagbeschouwing van ", "Daily reflection of ")) + longDate2(e.date) + "  ·  ") + fld + '</w:p></w:ftr>';
}
const DOCX_PARTS = {
  "[Content_Types].xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>',
  "_rels/.rels": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  "word/_rels/document.xml.rels": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>',
  // taal van het Word-document volgt de gekozen taal (getter: Object.assign neemt de waarde van dat moment over)
  get "word/styles.xml"(){ return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:lang w:val="' + locale() + '"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults></w:styles>'; }
};
// alle onderdelen van het Word-bestand (tekst en plaatjes)
window.__dagDocParts = async e => {
  const nQ = (typeof dbVragenVan === "function" ? dbVragenVan(e) : QUESTIONS).length, cijfer = parseInt(e.cijfer, 10);
  const [kop, strook] = await Promise.all([dagKopCanvas(e, 2.2), dagStrookCanvas(e, 2.2)]);
  const media = {"word/media/kop.jpg": doBytes(doBin(kop, true)), "word/media/strook.jpg": doBytes(doBin(strook, true))};
  for(let i = 0; i < nQ; i++) media["word/media/nr" + (i + 1) + ".png"] = doBytes(doBin(await dagNummerCanvas(i + 1)));
  media["word/media/ring.png"] = doBytes(doBin(await dagRingCanvas(cijfer > 0 ? cijfer : 0)));
  const rel = (id, type, doel) => '<Relationship Id="' + id + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/' + type + '" Target="' + doel + '"/>';
  const RELS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">';
  const hdr = inhoud => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ' + W_NS + '><w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr>' + inhoud + '</w:p></w:hdr>';
  const ov = (deel, type) => '<Override PartName="/word/' + deel + '" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.' + type + '+xml"/>';
  const voet = footerXml(e);
  return Object.assign({
    "[Content_Types].xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/>' +
      ov("document.xml", "document.main") + ov("styles.xml", "styles") + ov("footer1.xml", "footer") + ov("footer2.xml", "footer") + ov("header1.xml", "header") + ov("header2.xml", "header") + '</Types>',
    "_rels/.rels": DOCX_PARTS["_rels/.rels"],
    "word/_rels/document.xml.rels": RELS + rel("rId1", "styles", "styles.xml") + rel("rId2", "footer", "footer1.xml") + rel("rId3", "footer", "footer2.xml") + rel("rId4", "header", "header1.xml") + rel("rId5", "header", "header2.xml") +
      rel("rId10", "image", "media/kop.jpg") + rel("rId12", "image", "media/ring.png") + Array.from({length: nQ}, (_, i) => rel("rId" + (20 + i), "image", "media/nr" + (i + 1) + ".png")).join("") + '</Relationships>',
    "word/_rels/header1.xml.rels": RELS + rel("rId1", "image", "media/strook.jpg") + '</Relationships>',
    "word/styles.xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="20"/><w:lang w:val="' + locale() + '"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults></w:styles>',
    "word/document.xml": documentXml(e),
    "word/header1.xml": hdr(wPlaatje("rId1", 2, "Strook", 595.28, 86 * .75, "achter")),
    "word/header2.xml": hdr(""),
    "word/footer1.xml": voet, "word/footer2.xml": voet
  }, media);
};

$("saveDocx").onclick = async () => {
  const msg = $("docxMsg");
  if(!sumEntry) return;
  if(dirty){ clearTimeout(saveTimer); await flush(); }
  msg.textContent = vt("Bestand maken…", "Creating file…");
  try{
    if(!window.JSZip) throw {code:"nozip"};
    const zip = new JSZip();
    const parts = await window.__dagDocParts(sumEntry);
    Object.keys(parts).forEach(k=>zip.file(k, parts[k]));
    const blob = await zip.generateAsync({type:"blob", mimeType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
    await offerFile(vt("Dagbeschouwing ", "Daily reflection ")+sumEntry.date+".docx", blob, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    msg.textContent = ""; toast(vt("Bestand gemaakt. Kies Mail om het te versturen.", "File created. Choose Mail to send it."));
  }catch(err){
    const c = err && err.code;
    if(c==="declined") msg.textContent = vt("Niet opgeslagen.", "Not saved.");
    else if(c==="rate_limited") msg.textContent = vt("Even wachten en dan opnieuw proberen.", "Wait a moment and try again.");
    else if(c==="nozip") msg.textContent = vt("Het bestand kon niet worden gemaakt. Gebruik Kopieer tekst.", "The file could not be created. Use Copy text.");
    else msg.textContent = vt("Opslaan lukte niet hier. Gebruik Kopieer tekst en plak het in je mail.", "Saving did not work here. Use Copy text and paste it into your email.");
  }
};
