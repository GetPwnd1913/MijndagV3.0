// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- PDF file ----------
const HELV=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,500,222,556,333,1000,556,556,333,1000,667,333,1000,500,611,500,500,222,222,333,333,350,556,1000,333,1000,500,333,944,500,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500];
const HELVB=[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,500,278,556,500,1000,556,556,333,1000,667,333,1000,500,611,500,500,278,278,500,500,350,556,1000,333,1000,556,333,944,500,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556];
const CP_EXTRA = {"€":128,"‚":130,"ƒ":131,"„":132,"…":133,"†":134,"‡":135,"ˆ":136,"‰":137,"Š":138,"‹":139,"Œ":140,"Ž":142,"‘":145,"’":146,"“":147,"”":148,"•":149,"–":150,"—":151,"˜":152,"™":153,"š":154,"›":155,"œ":156,"ž":158,"Ÿ":159};
function cp1252(s){
  let out = "";
  for(const ch of String(s).normalize("NFC")){
    const c = ch.codePointAt(0);
    if(c === 9) out += " ";
    else if((c >= 32 && c < 127) || (c >= 160 && c < 256)) out += String.fromCharCode(c);
    else if(CP_EXTRA[ch]) out += String.fromCharCode(CP_EXTRA[ch]);
    else if(c === 0x2010 || c === 0x2011) out += "-";
    else if(c > 0xFFFF || (c >= 0x2600 && c < 0x2800)) out += "";
    else out += "?";
  }
  return out;
}
function textW(bin, size, bold){
  const t = bold ? HELVB : HELV; let w = 0;
  for(let i=0;i<bin.length;i++){ const c = bin.charCodeAt(i); w += (c>=32 && c<256) ? t[c-32] : 500; }
  return w * size / 1000;
}
function wrap(text, size, bold, maxW){
  const out = [];
  String(text).split("\n").forEach(par => {
    const words = cp1252(par).split(" ");
    let line = "";
    words.forEach(wd => {
      const cand = line ? line + " " + wd : wd;
      if(textW(cand, size, bold) <= maxW || !line){
        if(!line && textW(wd, size, bold) > maxW){
          let piece = "";
          for(const ch of wd){ if(textW(piece+ch,size,bold) > maxW){ out.push(piece); piece = ch; } else piece += ch; }
          line = piece;
        } else line = cand;
      } else { out.push(line); line = wd; }
    });
    out.push(line);
  });
  return out;
}
const pesc = b => b.replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)");
// logo (afgeronde tegel met zon en open boek) op positie lx/ltop, maat LS; ook gebruikt door de weekformulieren
function pdfLogo(ops, lx, ltop, LS, rrect, circle){
  const f = v => v.toFixed(2), TH = exportTheme();
  rrect(lx, ltop - LS, LS, LS, 11, TH.rgb.map(v => v * 0.82 + 0.18));
  const X = sx => lx + (sx - 40) / 432 * LS, Y = sy => ltop - (sy - 40) / 432 * LS, sc = LS / 432;
  circle(X(256), Y(128), 30 * sc, [0.957, 0.706, 0.373]);
  LOGO_RAYS.forEach(r => ops.push("0.957 0.706 0.373 RG " + f(13 * sc) + " w 1 J " + f(X(r[0])) + " " + f(Y(r[1])) + " m " + f(X(r[2])) + " " + f(Y(r[3])) + " l S"));
  const kq = 0.5523;
  const page = m => { const P = (a, b) => f(X(m ? 512 - a : a)) + " " + f(Y(b));
    return P(100,222)+" m "+P(192,222)+" l "+P(192+kq*64,222)+" "+P(256,286-kq*64)+" "+P(256,286)+" c "+P(256,422)+" l "+P(256,422-kq*40)+" "+P(216+kq*40,382)+" "+P(216,382)+" c "+P(100,382)+" l h S"; };
  ops.push("1 1 1 RG " + f(24 * sc) + " w 1 J 1 j " + page(false) + " " + page(true));
}
// afgeronde rechthoek en cirkel als PDF-opdracht (kleur als [r,g,b] van 0-1)
function pdfShapes(ops){
  const f = v => v.toFixed(2), col = c => c.map(v => v.toFixed(3)).join(" ");
  const rrect = (x, yy, w, h, rd, c) => { const k = 0.5523 * rd; ops.push(col(c) + " rg " + [f(x+rd)+" "+f(yy)+" m", f(x+w-rd)+" "+f(yy)+" l", f(x+w-rd+k)+" "+f(yy)+" "+f(x+w)+" "+f(yy+rd-k)+" "+f(x+w)+" "+f(yy+rd)+" c", f(x+w)+" "+f(yy+h-rd)+" l", f(x+w)+" "+f(yy+h-rd+k)+" "+f(x+w-rd+k)+" "+f(yy+h)+" "+f(x+w-rd)+" "+f(yy+h)+" c", f(x+rd)+" "+f(yy+h)+" l", f(x+rd-k)+" "+f(yy+h)+" "+f(x)+" "+f(yy+h-rd+k)+" "+f(x)+" "+f(yy+h-rd)+" c", f(x)+" "+f(yy+rd)+" l", f(x)+" "+f(yy+rd-k)+" "+f(x+rd-k)+" "+f(yy)+" "+f(x+rd)+" "+f(yy)+" c"].join(" ") + " f"); };
  const circle = (cx, cy, rd, c) => { const k = 0.5523 * rd; ops.push(col(c) + " rg " + f(cx+rd)+" "+f(cy)+" m "+f(cx+rd)+" "+f(cy+k)+" "+f(cx+k)+" "+f(cy+rd)+" "+f(cx)+" "+f(cy+rd)+" c "+f(cx-k)+" "+f(cy+rd)+" "+f(cx-rd)+" "+f(cy+k)+" "+f(cx-rd)+" "+f(cy)+" c "+f(cx-rd)+" "+f(cy-k)+" "+f(cx-k)+" "+f(cy-rd)+" "+f(cx)+" "+f(cy-rd)+" c "+f(cx+k)+" "+f(cy-rd)+" "+f(cx+rd)+" "+f(cy-k)+" "+f(cx+rd)+" "+f(cy)+" c f"); };
  return {rrect, circle};
}

// Ontwerp "Hemel" (dag-ontwerp.js): lucht met datum en kaartjes bovenaan, alle vragen onder elkaar aan een gouden lijn,
// gekozen knopjes als labeltjes, planning in drie vakjes, cijfer in een ring en een zonsopkomst aan het eind.
// Vragen en nummers in de sierletter Fraunces (ingesloten, dag-letter.js); de rest in Helvetica.
let pdfSierBin = null;
// breedte en regels afbreken met de sierletter (F4) erbij; gebruikt door de samenvatting 1-op-1
function hemelTw(bin, size, font){
  if(font !== "F4") return textW(bin, size, font === "F2");
  let w = 0; for(let i = 0; i < bin.length; i++){ const c = bin.charCodeAt(i); w += c >= 32 && c < 256 ? (PDF_SIER_W[c - 32] || 500) : 500; } return w * size / 1000;
}
function hemelWrap(text, size, font, maxW){
  const out = [];
  String(text).split("\n").forEach(par => {
    let line = "";
    cp1252(par).split(" ").forEach(wd => {
      const cand = line ? line + " " + wd : wd;
      if(hemelTw(cand, size, font) <= maxW || !line){
        if(!line && hemelTw(wd, size, font) > maxW){ let piece = ""; for(const ch of wd){ if(hemelTw(piece + ch, size, font) > maxW){ out.push(piece); piece = ch; } else piece += ch; } line = piece; }
        else line = cand;
      } else { out.push(line); line = wd; }
    });
    out.push(line);
  });
  return out;
}
// info (optioneel, voor Word): krijgt ruimte = hoeveel punten er op de laatste pagina tussen de tekst en de zonsopkomst over is
async function buildPdf(e, info){
  const W = 595.28, H = 841.89, PX = .75, XL = 42, XR = W - 42, TLX = 55.5, CX = 84, CW = XR - CX, BOTTOM = 46;
  const NAVY = [.110, .137, .278], NAVY2 = [.173, .208, .439], GOUD = [.788, .592, .227], GOUD2 = [.906, .761, .478], INK = [.165, .188, .271], MUT = [.420, .443, .525], SEP = [.902, .910, .941], WHITE = [1, 1, 1];
  const PIL = {f: [.945, .949, .973], r: [.878, .890, .937], t: NAVY2}, PILG = {f: [.984, .953, .890], r: [.937, .851, .678], t: [.478, .337, .082]};
  const F = typeof dagFeest === "function" ? dagFeest(e) : null;
  const f = v => v.toFixed(2), col = c => c.map(v => v.toFixed(3)).join(" ");
  const tw = (bin, size, font) => {
    if(font !== "F4") return textW(bin, size, font === "F2");
    let w = 0; for(let i = 0; i < bin.length; i++){ const c = bin.charCodeAt(i); w += c >= 32 && c < 256 ? (PDF_SIER_W[c - 32] || 500) : 500; } return w * size / 1000;
  };
  const wrapF = (text, size, font, maxW) => {
    const out = [];
    String(text).split("\n").forEach(par => {
      let line = "";
      cp1252(par).split(" ").forEach(wd => {
        const cand = line ? line + " " + wd : wd;
        if(tw(cand, size, font) <= maxW || !line){
          if(!line && tw(wd, size, font) > maxW){ let piece = ""; for(const ch of wd){ if(tw(piece + ch, size, font) > maxW){ out.push(piece); piece = ch; } else piece += ch; } line = piece; }
          else line = cand;
        } else { out.push(line); line = wd; }
      });
      out.push(line);
    });
    return out;
  };
  // plaatjes (lucht, strook, zonsopkomst) als JPEG
  const [kop, strook, slot] = await Promise.all([dagKopCanvas(e, 2.2), dagStrookCanvas(e, 2.2), dagSlotCanvas(e, 2.2)]);
  const IM = [kop, strook, slot].map(c => ({w: c.width, h: c.height, data: doBin(c, true)}));
  if(!pdfSierBin) pdfSierBin = atob(PDF_SIER_B64);

  const pages = []; let ops = [], y = 0, pg = null, inVraag = false;
  const txt = (s, x, yy, size, font, c, sp) => ops.push(col(c || INK) + " rg BT /" + font + " " + size + " Tf " + (sp ? sp + " Tc " : "") + f(x) + " " + f(yy) + " Td (" + pesc(s) + ") Tj " + (sp ? "0 Tc " : "") + "ET");
  const rpad = (x, yy, w, h, rd) => { const k = 0.5523 * rd; return [f(x+rd)+" "+f(yy)+" m", f(x+w-rd)+" "+f(yy)+" l", f(x+w-rd+k)+" "+f(yy)+" "+f(x+w)+" "+f(yy+rd-k)+" "+f(x+w)+" "+f(yy+rd)+" c", f(x+w)+" "+f(yy+h-rd)+" l", f(x+w)+" "+f(yy+h-rd+k)+" "+f(x+w-rd+k)+" "+f(yy+h)+" "+f(x+w-rd)+" "+f(yy+h)+" c", f(x+rd)+" "+f(yy+h)+" l", f(x+rd-k)+" "+f(yy+h)+" "+f(x)+" "+f(yy+h-rd+k)+" "+f(x)+" "+f(yy+h-rd)+" c", f(x)+" "+f(yy+rd)+" l", f(x)+" "+f(yy+rd-k)+" "+f(x+rd-k)+" "+f(yy)+" "+f(x+rd)+" "+f(yy)+" c"].join(" "); };
  const vlak = (x, yy, w, h, rd, vul, rand, dik) => ops.push(col(vul) + " rg " + (rand ? col(rand) + " RG " + (dik || .6) + " w " : "") + rpad(x, yy, w, h, rd) + (rand ? " B" : " f"));
  const cpad = (cx, cy, rd) => { const k = 0.5523 * rd; return f(cx+rd)+" "+f(cy)+" m "+f(cx+rd)+" "+f(cy+k)+" "+f(cx+k)+" "+f(cy+rd)+" "+f(cx)+" "+f(cy+rd)+" c "+f(cx-k)+" "+f(cy+rd)+" "+f(cx-rd)+" "+f(cy+k)+" "+f(cx-rd)+" "+f(cy)+" c "+f(cx-rd)+" "+f(cy-k)+" "+f(cx-k)+" "+f(cy-rd)+" "+f(cx)+" "+f(cy-rd)+" c "+f(cx+k)+" "+f(cy-rd)+" "+f(cx+rd)+" "+f(cy-k)+" "+f(cx+rd)+" "+f(cy)+" c"; };
  const rondje = (cx, cy, rd, c) => ops.push(col(c) + " rg " + cpad(cx, cy, rd) + " f");
  const boog = (cx, cy, r, a0, a1) => {   // boog met hoeken in radialen (tegen de klok in), in stukjes van hooguit 90 graden
    const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 2))), d = (a1 - a0) / n, k = 4 / 3 * Math.tan(d / 4);
    let s = f(cx + r * Math.cos(a0)) + " " + f(cy + r * Math.sin(a0)) + " m";
    for(let i = 0; i < n; i++){ const b0 = a0 + i * d, b1 = b0 + d;
      s += " " + f(cx + r * (Math.cos(b0) - k * Math.sin(b0))) + " " + f(cy + r * (Math.sin(b0) + k * Math.cos(b0))) + " " + f(cx + r * (Math.cos(b1) + k * Math.sin(b1))) + " " + f(cy + r * (Math.sin(b1) - k * Math.cos(b1))) + " " + f(cx + r * Math.cos(b1)) + " " + f(cy + r * Math.sin(b1)) + " c"; }
    return s;
  };
  const img = (n, x, yy, w, h) => ops.push("q " + f(w) + " 0 0 " + f(h) + " " + f(x) + " " + f(yy) + " cm /" + n + " Do Q");
  // gouden lijn langs de nummers: pas aan het eind van een pagina bekend, daarom achteraf onder de bolletjes gezet
  const eindLijn = () => { if(pg && pg.top !== null && pg.bot !== null && pg.bot < pg.top) pg.ops.splice(pg.idx, 0, col(GOUD2) + " RG 1.5 w " + f(TLX) + " " + f(pg.top) + " m " + f(TLX) + " " + f(pg.bot) + " l S"); };
  const newPage = first => {
    eindLijn();
    ops = []; pg = {ops, top: null, bot: null, idx: 0}; pages.push(pg);
    if(first){ img("Im1", 0, H - DO_KOP_H * PX, W, DO_KOP_H * PX); y = H - DO_KOP_H * PX - 14; }
    else { img("Im2", 0, H - 86 * PX, W, 86 * PX); y = H - 86 * PX - 26; if(inVraag) pg.top = y; }
    pg.idx = ops.length;
  };
  const ensure = h => { if(y - h < BOTTOM){ if(inVraag) pg.bot = y; newPage(false); } };

  newPage(true);
  // korte uitleg, zoals op het papieren formulier
  wrapF(vt("Bij een dagbeschouwing doe je zelfonderzoek. Je gaat na wat er op de dag goed verlopen is en wat voor verbetering vatbaar is. Wees open en eerlijk.", "In a daily reflection you take a personal inventory. You look at what went well during the day and what could be better. Be open and honest."), 8.5, "F3", XR - XL)
    .forEach(l => { txt(l, XL, y - 8.5, 8.5, "F3", MUT); y -= 12; });
  y -= 10;
  // kaart met een gekleurde streep links (mijlpaal, ochtend)
  const kaart = (titel, regels, vul, streep) => {
    const rl = [].concat(...regels.map(r => wrapF(r, 9.5, "F1", XR - XL - 36))), hb = 32 + rl.length * 13 + 4;
    ensure(hb + 10);
    vlak(XL, y - hb, XR - XL, hb, 10, vul); vlak(XL, y - hb, 4, hb, 2, streep);
    txt(cp1252(titel), XL + 18, y - 19, 11.5, "F4", NAVY);
    rl.forEach((l, i) => txt(l, XL + 18, y - 35 - i * 13, 9.5, "F1", INK));
    y -= hb + 12;
  };
  if(F) kaart(vt("Vandaag is een bijzondere dag", "Today is a special day"), [F.tekst], F.soft, F.rgb);
  const ochR = ochtendRegels(e);
  const ochZonderSlaap = ochR ? ochR.filter(x => !(typeof slaapVakjes === "function" && slaapVakjes(e) && x[0] === vt("Slaap", "Sleep"))) : null;
  if(ochZonderSlaap && ochZonderSlaap.length) kaart(vt("Ochtend", "Morning"), ochZonderSlaap.map(([k, v]) => k + ": " + v), [.988, .965, .918], GOUD2);
  y -= 4;

  // ---- de vragen ----
  const GOUDEN = ["q4", "q10", "trots"];
  const tekenRegels = (lines, x0, w, goud) => {
    for(let n = 0; n < lines.length; n++){
      const l = lines[n];
      if(l.k === "bullet" || l.k === "punt" || l.k === "text"){
        // elk antwoord (knopje of eigen tekst) als gewone tekst met een gouden bolletje ervoor, netjes onder elkaar
        wrapF(exportPunt(l.t), 10, "F1", w - 11).forEach((r, j) => { ensure(14.5); if(j === 0) rondje(x0 + 3, y - 7.2, 1.7, GOUD); txt(r, x0 + 11, y - 10, 10, "F1", INK); y -= 14.5; });
      } else if(l.k === "head"){
        y -= 4;
        wrapF(l.t.toUpperCase(), 7, "F2", w).forEach(r => { ensure(30); txt(r, x0, y - 8, 7, "F2", MUT, .7); y -= 12; });
      } else if(l.k === "blank") y -= 7;
      else {
        const font = l.k === "label" ? "F2" : "F1", c = l.k === "empty" ? MUT : INK;
        wrapF(l.t, 10, font, w).forEach(r => { ensure(14.5); txt(r, x0, y - 10, 10, font, c); y -= 14.5; });
      }
    }
  };
  const VR = typeof dbVragenVan === "function" ? dbVragenVan(e) : QUESTIONS;   // extra dagbeschouwing: andere vragen (extra-vragen.js)
  VR.forEach((q, i) => {
    let lines = answerLines(q, e);
    const a = e.answers && e.answers[q.id];
    const badge = q.type === "scale" && a && a.level ? optLabel(q, a.level) : null;
    if(badge && lines[0] && lines[0].k === "label") lines = lines.slice(1);
    const cijfer = q.type === "score" ? parseInt(e.cijfer, 10) : 0;
    if(cijfer > 0) lines = lines.filter(l => l.k !== "label" && l.k !== "empty");
    // titel (met rechts het gekozen antwoord in een gouden randje)
    const bt = badge ? cp1252(badge.toUpperCase()) : "", bw = badge ? tw(bt, 7, "F2") + bt.length * .6 + 16 : 0;
    const tl = wrapF(qTitle(q), 12.5, "F4", CW - (bw ? bw + 10 : 0));
    inVraag = false;
    ensure(tl.length * 16 + 28);
    inVraag = true;
    const cy = y - 8.6;
    rondje(TLX, cy, 17.2, [.905, .816, .652]); rondje(TLX, cy, 16.4, WHITE); rondje(TLX, cy, 13.5, NAVY);
    const num = String(i + 1); txt(num, TLX - tw(num, 12, "F4") / 2, cy - 4.2, 12, "F4", GOUD2);
    if(pg.top === null) pg.top = cy;
    tl.forEach((l, j) => txt(l, CX, y - 13 - j * 16, 12.5, "F4", NAVY));
    if(badge){ ops.push(col(GOUD2) + " RG 0.8 w " + rpad(XR - bw, y - 16, bw, 14, 7) + " S"); txt(bt, XR - bw + 8, y - 11.6, 7, "F2", GOUD, .6); }
    y -= tl.length * 16 + 3;
    // vraag 11: planning in vakjes (ochtend, middag, avond)
    const groepen = []; let alleenGroepen = true;
    lines.forEach(l => { if(l.k === "head") groepen.push({kop: l.t, items: []}); else if(groepen.length && (l.k === "bullet" || l.k === "text")) groepen[groepen.length - 1].items.push(l.t); else if(l.k !== "blank") alleenGroepen = false; });
    if(q.id === "q11" && alleenGroepen && groepen.length >= 2 && groepen.length <= 3){
      const n = groepen.length, gp = 8, vb = (CW - gp * (n - 1)) / n;
      const kops = groepen.map(g => wrapF(g.kop.replace(/:\s*$/, ""), 10, "F4", vb - 18));
      const its = groepen.map(g => [].concat(...g.items.map(t => wrapF(doLabel(t), 9, "F1", vb - 18))));
      const kh = Math.max(...kops.map(k => k.length)) * 13, hb = 14 + kh + 4 + Math.max(1, ...its.map(x => x.length)) * 12.5 + 6;
      ensure(hb + 8); y -= 5;
      groepen.forEach((g, j) => {
        const bx = CX + j * (vb + gp);
        vlak(bx, y - hb, vb, hb, 9, [.969, .973, .988], PIL.r, .6);
        kops[j].forEach((k, m) => txt(k, bx + 9, y - 15 - m * 13, 10, "F4", NAVY));
        its[j].forEach((t, m) => txt(t, bx + 9, y - 14 - kh - 6 - m * 12.5, 9, "F1", INK));
      });
      y -= hb + 4;
    } else if(cijfer > 0){
      // cijfer in een gouden ring, de redenen ernaast
      ensure(56); y -= 4;
      const top = y, rx = CX + 24, ry = y - 25;
      ops.push("0.933 0.941 0.965 RG 4.5 w " + cpad(rx, ry, 20.5) + " S");
      ops.push(col(GOUD) + " RG 4.5 w 1 J " + boog(rx, ry, 20.5, Math.PI / 2, Math.PI / 2 - Math.PI * 2 * Math.min(10, cijfer) / 10) + " S 0 J");
      const cs = String(cijfer); txt(cs, rx - tw(cs, 17, "F4") / 2, ry - 6, 17, "F4", NAVY);
      tekenRegels(lines, CX + 62, CW - 62, false);
      if(pg.ops === ops) y = Math.min(y, top - 54);
    } else tekenRegels(lines, CX, CW, GOUDEN.indexOf(q.id) >= 0);
    pg.bot = y - 4;
    inVraag = false;
    if(i < VR.length - 1){ y -= 7; if(y - 24 > BOTTOM) ops.push(col(SEP) + " RG 0.7 w " + f(CX) + " " + f(y) + " m " + f(XR) + " " + f(y) + " l S"); y -= 13; }
  });
  eindLijn(); pg.top = null;
  // zonsopkomst onderaan de laatste pagina (als er plek is)
  const slotH = 170 * PX, metSlot = y - 10 > slotH;
  if(metSlot) img("Im3", 0, 0, W, slotH);
  if(info) info.ruimte = y - 10 - slotH;
  // voettekst
  const voet = cp1252((vt("Mijn dag", "My day") + " · " + (F ? F.kort + " · " : "") + (e.soort === "extra" ? vt("Dagbeschouwing (andere vragen) van ", "Daily reflection (other questions) of ") : vt("Dagbeschouwing van ", "Daily reflection of ")) + longDate2(e.date)).toUpperCase());
  pages.forEach((p, i) => {
    ops = p.ops;
    const c = metSlot && i === pages.length - 1 ? [.93, .92, .97] : [.60, .63, .70];
    txt(voet, XL, 16, 7, "F1", c, .5);
    const nr = (i + 1) + " / " + pages.length; txt(nr, XR - tw(nr, 7, "F1") - nr.length * .5, 16, 7, "F1", c, .5);
  });
  return hemelPdfBestand(pages.map(p => p.ops), IM, W, H);
}
// ---- PDF-bestand in het ontwerp Hemel samenstellen: Helvetica (F1-F3), Fraunces (F4) en drie plaatjes (Im1 kop, Im2 strook, Im3 slot) ----
// ook gebruikt door de samenvatting 1-op-1 (een-op-een-pdf.js). pages = lijst met tekenopdrachten per pagina.
function hemelPdfBestand(pages, IM, W, H){
  if(!pdfSierBin) pdfSierBin = atob(PDF_SIER_B64);
  const objs = [];
  objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  const fontObj = n => "<< /Type /Font /Subtype /Type1 /BaseFont /" + n + " /Encoding /WinAnsiEncoding >>";
  objs[3] = fontObj("Helvetica"); objs[4] = fontObj("Helvetica-Bold"); objs[5] = fontObj("Helvetica-Oblique");
  const I = PDF_SIER_INFO;
  objs[6] = "<< /Type /Font /Subtype /TrueType /BaseFont /Fraunces-SemiBold /FirstChar 32 /LastChar 255 /Widths [" + PDF_SIER_W.join(" ") + "] /Encoding /WinAnsiEncoding /FontDescriptor 7 0 R >>";
  objs[7] = "<< /Type /FontDescriptor /FontName /Fraunces-SemiBold /Flags 34 /FontBBox [" + I.bbox.join(" ") + "] /ItalicAngle 0 /Ascent " + I.asc + " /Descent " + I.desc + " /CapHeight " + I.cap + " /StemV 110 /FontFile2 8 0 R >>";
  objs[8] = "<< /Length " + pdfSierBin.length + " /Length1 " + pdfSierBin.length + " >>\nstream\n" + pdfSierBin + "\nendstream";
  IM.forEach((m, i) => { objs[9 + i] = "<< /Type /XObject /Subtype /Image /Width " + m.w + " /Height " + m.h + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + m.data.length + " >>\nstream\n" + m.data + "\nendstream"; });
  const kids = [];
  pages.forEach((p, i) => {
    const pid = 12 + i * 2, cid = pid + 1, stream = p.join("\n");
    objs[cid] = "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream";
    objs[pid] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + W + " " + H + "] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R >> /XObject << /Im1 9 0 R /Im2 10 0 R /Im3 11 0 R >> >> /Contents " + cid + " 0 R >>";
    kids.push(pid + " 0 R");
  });
  objs[2] = "<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + pages.length + " >>";
  let out = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n"; const offs = [];
  for(let i = 1; i < objs.length; i++){ offs[i] = out.length; out += i + " 0 obj\n" + objs[i] + "\nendobj\n"; }
  const xref = out.length;
  out += "xref\n0 " + objs.length + "\n0000000000 65535 f \n";
  for(let i = 1; i < objs.length; i++) out += String(offs[i]).padStart(10, "0") + " 00000 n \n";
  out += "trailer\n<< /Size " + objs.length + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n";
  const bytes = new Uint8Array(out.length);
  for(let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
  return bytes;
}
window.__dagPdf = e => buildPdf(e);
// voorbeeld in de app (bekijken.js)
$("viewDoc").onclick = () => { if(!sumEntry) return; const e = sumEntry; bekijkBestand({titel: vt("Dagbeschouwing ", "Daily reflection ") + shortDate(e.date), pdf: () => buildPdf(e), word: true,
  knoppen: [{tekst: vt("PDF-bestand", "PDF file"), klik: () => $("savePdf").click(), hoofd: true}, {tekst: vt("Word-bestand", "Word file"), klik: () => $("saveDocx").click()}]}); };

$("savePdf").onclick = async () => {
  const msg = $("docxMsg");
  if(!sumEntry) return;
  if(dirty){ clearTimeout(saveTimer); await flush(); }
  try{
    const bytes = await buildPdf(sumEntry);
    await offerFile(vt("Dagbeschouwing ", "Daily reflection ")+sumEntry.date+".pdf", bytes, "application/pdf");
    msg.textContent = ""; toast(vt("Bestand gemaakt. Kies Mail om het te versturen.", "File created. Choose Mail to send it."));
  }catch(err){
    const c = err && err.code;
    if(c==="declined") msg.textContent = vt("Niet opgeslagen.", "Not saved.");
    else if(c==="rate_limited") msg.textContent = vt("Even wachten en dan opnieuw proberen.", "Wait a moment and try again.");
    else msg.textContent = vt("Opslaan lukte niet hier. Gebruik Kopieer tekst en plak het in je mail.", "Saving did not work here. Use Copy text and paste it into your email.");
  }
};
