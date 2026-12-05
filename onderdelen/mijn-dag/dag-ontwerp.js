// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- dagbeschouwing als PDF en Word: ontwerp "Hemel" (nachtblauw en goud) ----------
// (ook gebruikt door de samenvatting 1-op-1 en de Weekendvoorbespreking / Wekelijkse Update in week/exporteren.js)
// Tekent de plaatjes die dag-pdf.js en dag-word.js allebei gebruiken: de lucht bovenaan met datum en kaartjes
// (cijfer, dagen clean, slaap), de smalle strook boven een vervolgpagina, de zonsopkomst aan het eind,
// de nummerbolletjes en de cijferring (Word). De lucht volgt het moment waarop de dag is ingevuld.
const DO_KL = {navy: "#1c2347", navy2: "#2c3570", goud: "#c9973a", goud2: "#e7c27a", inkt: "#2a3045", zacht: "#6b7186"};
const DO_LUCHT = {
  ochtend: {lucht: [[0, "#24366e"], [.45, "#4f6aa6"], [.78, "#d99a86"], [.95, "#f2c48f"], [1, "#f7d9a8"]], licht: "zon", lx: 640, ly: 228, sterren: 14, nevel: 0, heuvel: ["#4a4f86", "#33386b", "#22264d"]},
  middag: {lucht: [[0, "#1f4f93"], [.5, "#3f7cc4"], [.85, "#8db8e3"], [1, "#c9def0"]], licht: "zon", lx: 660, ly: 92, sterren: 0, nevel: 0, wolken: 1, heuvel: ["#4867a3", "#34497f", "#24305e"]},
  avond: {lucht: [[0, "#121735"], [.45, "#262f63"], [.78, "#5a4f86"], [.95, "#c98a7a"], [1, "#e9b48a"]], licht: "maan", lx: 668, ly: 100, sterren: 34, nevel: 1, heuvel: ["#3b3f78", "#232853", "#161a37"]},
  nacht: {lucht: [[0, "#090c22"], [.5, "#141a3f"], [.85, "#232a5c"], [1, "#2e3570"]], licht: "maan", lx: 668, ly: 96, sterren: 70, nevel: 1, heuvel: ["#262b5e", "#1a1e45", "#10132e"]}
};
// moment van invullen: uur van de laatste keer opslaan, als dat op de dag zelf was; anders de avond
function dagLaag(e){
  let h = 20;
  if(e && e.updated){ const d = new Date(e.updated); if(d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) === e.date) h = d.getHours(); }
  return h >= 5 && h < 11 ? "ochtend" : h < 17 && h >= 11 ? "middag" : h >= 17 && h < 22 ? "avond" : "nacht";
}
const doDag = k => cap(parseKey(k).toLocaleDateString(locale(), {weekday: "long"}));
const doDatum = k => parseKey(k).toLocaleDateString(locale(), {day: "numeric", month: "long", year: "numeric"});
// vaste "toevallige" getallen, zodat hetzelfde bestand er altijd hetzelfde uitziet
function doToeval(zaad){ let z = 0; for(const ch of String(zaad)) z = (z * 31 + ch.charCodeAt(0)) % 2147483647; z = z || 7; return () => (z = (z * 16807) % 2147483647) / 2147483647; }
async function doLetters(){
  try{ await Promise.all(["600 52px Fraunces", "italic 300 19px Fraunces", "700 12px Figtree", "400 12px Figtree"].map(f => document.fonts.load(f))); }catch(err){}
}
function doCanvas(w, h, S){
  const c = document.createElement("canvas"); c.width = Math.round(w * S); c.height = Math.round(h * S);
  const x = c.getContext("2d"); x.scale(S, S); return [c, x];
}
// tekst met letterafstand (canvas.letterSpacing werkt niet overal)
function doSpatie(x, t, px, py, sp){ let cx = px; for(const ch of t){ x.fillText(ch, cx, py); cx += x.measureText(ch).width + sp; } return cx - px - sp; }
function doSpatieBreed(x, t, sp){ let w = 0; for(const ch of t) w += x.measureText(ch).width + sp; return w - sp; }
function doRondje(x, cx, cy, r){ x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
function doMaan(x, cx, cy, r, achter){
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r * 3.3);
  g.addColorStop(0, "rgba(255,243,208,.55)"); g.addColorStop(.45, "rgba(255,243,208,.12)"); g.addColorStop(1, "rgba(255,243,208,0)");
  x.fillStyle = g; doRondje(x, cx, cy, r * 3.3);
  x.fillStyle = "#fbefc8"; doRondje(x, cx, cy, r);
  x.fillStyle = achter; x.globalAlpha = .93; doRondje(x, cx + r * .38, cy - r * .27, r * .91); x.globalAlpha = 1;
}
function doZon(x, cx, cy, r){
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r * 4);
  g.addColorStop(0, "rgba(255,242,196,.95)"); g.addColorStop(.3, "rgba(255,217,138,.45)"); g.addColorStop(1, "rgba(255,217,138,0)");
  x.fillStyle = g; doRondje(x, cx, cy, r * 4);
  x.fillStyle = "#fff4d2"; doRondje(x, cx, cy, r);
}
function doHeuvels(x, L, W, H, sc){
  // drie lagen heuvels, dennetjes en een lichtjespad naar een lichtje (zoals Jouw weg)
  const y = v => v * sc;
  x.fillStyle = L.heuvel[0]; x.globalAlpha = .92;
  x.beginPath(); x.moveTo(0, y(250)); x.bezierCurveTo(90, y(222), 170, y(232), 250, y(226)); x.bezierCurveTo(330, y(220), 420, y(196), 520, y(214)); x.bezierCurveTo(600, y(228), 690, y(206), W, y(226)); x.lineTo(W, H); x.lineTo(0, H); x.fill(); x.globalAlpha = 1;
  x.fillStyle = L.heuvel[1];
  x.beginPath(); x.moveTo(0, y(282)); x.bezierCurveTo(120, y(254), 230, y(274), 350, y(262)); x.bezierCurveTo(450, y(252), 560, y(240), 660, y(256)); x.bezierCurveTo(720, y(265), 760, y(262), W, y(258)); x.lineTo(W, H); x.lineTo(0, H); x.fill();
  x.strokeStyle = "#e7c27a"; x.lineWidth = 1.6; x.lineCap = "round"; x.setLineDash([1, 7]); x.globalAlpha = .9;
  x.beginPath(); x.moveTo(380, H); x.bezierCurveTo(420, y(315), 470, y(300), 520, y(292)); x.bezierCurveTo(570, y(284), 610, y(280), 650, y(272)); x.stroke(); x.setLineDash([]); x.globalAlpha = 1;
  x.fillStyle = L.heuvel[2];
  [[96, 272, 20], [110, 274, 14], [712, 262, 18], [726, 264, 12]].forEach(([tx, ty, th]) => { x.beginPath(); x.moveTo(tx, y(ty)); x.lineTo(tx + th * .35, y(ty) - th); x.lineTo(tx + th * .7, y(ty)); x.fill(); });
  x.beginPath(); x.moveTo(0, y(312)); x.bezierCurveTo(150, y(292), 300, y(306), 450, y(298)); x.bezierCurveTo(600, y(292), 690, y(290), W, y(300)); x.lineTo(W, H); x.lineTo(0, H); x.fill();
  x.fillStyle = "rgba(231,194,122,.25)"; doRondje(x, 650, y(272), 8); x.fillStyle = "#e7c27a"; doRondje(x, 650, y(272), 3);
}
function doLucht(x, L, W, H, rnd, opt){
  opt = opt || {};
  const g = x.createLinearGradient(0, 0, opt.opzij ? W : 0, opt.opzij ? 0 : H);
  // strook (opzij): alleen het bovenste deel van de lucht, zonder de gloed van de horizon
  (opt.opzij ? L.lucht.slice(0, 3).map(([o, c], i, a) => [i / (a.length - 1), c]) : L.lucht).forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if(L.nevel && !opt.klein){
    x.save(); x.translate(470, 120); x.rotate(-.21); x.scale(1, 70 / 380);
    const n = x.createRadialGradient(0, 0, 0, 0, 0, 380); n.addColorStop(0, "rgba(143,134,216,.28)"); n.addColorStop(1, "rgba(143,134,216,0)");
    x.fillStyle = n; doRondje(x, 0, 0, 380); x.restore();
  }
  const ns = opt.klein ? Math.round(L.sterren / 5) : L.sterren;
  for(let i = 0; i < ns; i++){
    const sx = 230 + rnd() * (W - 240), sy = rnd() * H * (opt.klein ? .8 : .55), r = .6 + rnd() * rnd() * 1.4;
    x.fillStyle = "rgba(255,255,255," + (.45 + rnd() * .5).toFixed(2) + ")"; doRondje(x, sx, sy, r);
    if(r > 1.5 && !opt.klein){ x.strokeStyle = "rgba(255,255,255,.55)"; x.lineWidth = .6; x.beginPath(); x.moveTo(sx, sy - 8); x.lineTo(sx, sy + 8); x.moveTo(sx - 8, sy); x.lineTo(sx + 8, sy); x.stroke(); }
  }
  if(L.wolken && !opt.klein){
    [[300, 70, 70], [520, 120, 90], [420, 40, 50]].forEach(([cx, cy, w]) => { x.fillStyle = "rgba(255,255,255,.28)"; [[0, 0, 1], [-.45, .15, .7], [.45, .12, .75]].forEach(([dx, dy, s]) => { x.beginPath(); x.ellipse(cx + dx * w, cy + dy * w * .4, w * .5 * s, w * .22 * s, 0, 0, Math.PI * 2); x.fill(); }); });
  }
}
function doRondeRechthoek(x, rx, ry, w, h, r){ x.beginPath(); x.moveTo(rx + r, ry); x.arcTo(rx + w, ry, rx + w, ry + h, r); x.arcTo(rx + w, ry + h, rx, ry + h, r); x.arcTo(rx, ry + h, rx, ry, r); x.arcTo(rx, ry, rx + w, ry, r); x.closePath(); }
// tekst op hooguit twee regels binnen breedte w
function doRegels(x, t, w, max){
  const uit = []; let r = "";
  String(t).split(" ").forEach(wd => { const k = r ? r + " " + wd : wd; if(x.measureText(k).width <= w || !r) r = k; else { uit.push(r); r = wd; } });
  if(r) uit.push(r);
  if(uit.length > max){ const rest = uit.slice(max - 1).join(" "); uit.length = max - 1; let s = rest; while(s.length > 1 && x.measureText(s + "…").width > w) s = s.slice(0, -1); uit.push(s + "…"); }
  return uit;
}
// gegevens voor de kop: titel, kaartjes en (op een mijlpaaldag) het feest
function dagKopGegevens(e){
  const F = typeof dagFeest === "function" ? dagFeest(e) : null, d = daysClean(e.date), kaartjes = [];
  if(e.soort !== "extra") kaartjes.push({groot: String(parseInt(e.cijfer, 10) > 0 ? parseInt(e.cijfer, 10) : "–"), titel: vt("Cijfer", "Score"), sub: vt("voor deze dag", "for this day")});
  if(d !== null) kaartjes.push({groot: String(d), titel: d === 1 ? vt("Dag clean", "Day clean") : vt("Dagen clean", "Days clean"), sub: settings.since ? vt("sinds ", "since ") + doDatum(settings.since) : ""});
  const sl = typeof slaapVakjes === "function" ? slaapVakjes(e) : null;
  if(sl){
    const v = Object.fromEntries(sl.map(([k, w], i) => [i, w])), tijd = v[0] || v[1] ? (v[0] || "?") + " – " + (v[1] || "?") : "";
    kaartjes.push({maan: true, titel: v[3] ? vt("Slaap: ", "Sleep: ") + v[3].toLowerCase() : vt("Mijn slaap", "My sleep"),
      sub: [tijd, v[2] ? vt("wakker: ", "woke: ") + v[2].toLowerCase() : ""].filter(Boolean).join(" · ")});
  }
  return {F, laag: dagLaag(e), kaartjes, dag: doDag(e.date), datum: doDatum(e.date),
    kick: F ? F.kick : ((e.soort === "extra" ? vt("Dagbeschouwing · andere vragen", "Daily reflection · other questions") : vt("Dagbeschouwing", "Daily reflection")) + (settings.naam ? " · " + settings.naam : "")).toUpperCase(),
    onder: F ? F.titel : vt("Eén dag tegelijk", "One day at a time")};
}
const DO_KOP_H = 396, DO_LUCHT_H = 340;
// grote kop (794 x 396 "px" = A4-breedte): lucht, titel en de kaartjes die half over de rand vallen
// eigen (optioneel): eigen kopgegevens in dezelfde vorm als dagKopGegevens (samenvatting 1-op-1); e.date is dan alleen het zaadje
async function dagKopCanvas(e, S, eigen){
  await doLetters();
  const G = eigen || dagKopGegevens(e), L = DO_LUCHT[G.laag], W = 794, rnd = doToeval(e.date + G.laag);
  const [c, x] = doCanvas(W, DO_KOP_H, S || 2.2);
  x.fillStyle = "#fff"; x.fillRect(0, 0, W, DO_KOP_H);
  x.save(); x.beginPath(); x.rect(0, 0, W, DO_LUCHT_H); x.clip();
  doLucht(x, L, W, DO_LUCHT_H, rnd);
  if(G.F){
    // mijlpaal: gloed in de kleur van de keytag, confetti en de keytag zelf aan de hemel
    const kl = G.F.rgb.map(v => Math.round(v * 255)), kc = "rgba(" + kl.join(",") + ",";
    const g = x.createRadialGradient(668, 110, 0, 668, 110, 150); g.addColorStop(0, kc + ".55)"); g.addColorStop(1, kc + "0)"); x.fillStyle = g; doRondje(x, 668, 110, 150);
    for(let i = 0; i < 70; i++){
      const px = 260 + rnd() * 520, py = rnd() * 230, h = rnd() * 6.28, soort = rnd();
      x.fillStyle = [kc + ".95)", "rgba(231,194,122,.95)", "rgba(255,255,255,.9)"][Math.floor(rnd() * 3)];
      x.save(); x.translate(px, py); x.rotate(h); if(soort > .5) x.fillRect(-4, -1.2, 8, 2.4); else doRondje(x, 0, 0, 1.6); x.restore();
    }
    if(G.F.tag && typeof keytagSvg === "function"){
      try{
        const s = keytagSvg(G.F.tag, true, 64); s.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(s));
        await img.decode(); x.save(); x.translate(668, 50); x.rotate(.12); x.drawImage(img, -32, 0, 64, 111); x.restore();
      }catch(err){}
    }
  } else if(L.licht === "maan") doMaan(x, L.lx, L.ly, G.laag === "nacht" ? 32 : 34, L.lucht[1][1]);
  else doZon(x, L.lx, L.ly, G.laag === "ochtend" ? 30 : 26);
  doHeuvels(x, L, W, DO_LUCHT_H, 1);
  x.restore();
  // tekst
  x.textBaseline = "alphabetic";
  x.fillStyle = DO_KL.goud2; x.font = "700 12px Figtree, Helvetica, Arial, sans-serif"; doSpatie(x, G.kick, 56, 68, 3.3);
  x.fillStyle = "#fff"; x.font = "600 52px Fraunces, Georgia, serif";
  let tg = 52; while(tg > 30 && Math.max(x.measureText(G.dag).width, x.measureText(G.datum).width) > 520){ tg -= 2; x.font = "600 " + tg + "px Fraunces, Georgia, serif"; }
  x.fillText(G.dag, 54, 76 + tg * .95); x.fillText(G.datum, 54, 76 + tg * 1.97);
  x.font = "italic 300 19px Fraunces, Georgia, serif"; x.fillStyle = G.F ? DO_KL.goud2 : "rgba(255,255,255,.88)";
  x.fillText(G.onder, 56, 76 + tg * 1.97 + 36);
  // kaartjes
  const n = G.kaartjes.length, gap = 14, bw = (W - 112 - gap * (n - 1)) / n, by = 300, bh = 72;
  G.kaartjes.forEach((k, i) => {
    const bx = 56 + i * (bw + gap);
    x.save(); x.shadowColor = "rgba(20,28,70,.16)"; x.shadowBlur = 24; x.shadowOffsetY = 10; x.fillStyle = "#fff"; doRondeRechthoek(x, bx, by, bw, bh, 18); x.fill(); x.restore();
    x.strokeStyle = "rgba(201,151,58,.32)"; x.lineWidth = 1; doRondeRechthoek(x, bx + .5, by + .5, bw - 1, bh - 1, 18); x.stroke();
    const mx = bx + 38;
    if(k.maan){ x.fillStyle = DO_KL.navy; doRondje(x, mx, by + 36, 13); x.fillStyle = "#fff"; doRondje(x, mx + 6, by + 31, 11.5); }
    else {
      x.fillStyle = DO_KL.navy; let gs = 32; x.font = "600 32px Fraunces, Georgia, serif";
      while(gs > 18 && x.measureText(k.groot).width > 58){ gs -= 2; x.font = "600 " + gs + "px Fraunces, Georgia, serif"; }
      x.textAlign = "center"; x.fillText(k.groot, mx, by + 36 + gs * .34); x.textAlign = "left";
    }
    const tx = bx + 74, tw = bw - 74 - 14;
    x.font = "700 12.5px Figtree, Helvetica, Arial, sans-serif"; const tr = doRegels(x, k.titel, tw, 1);
    x.font = "400 11.5px Figtree, Helvetica, Arial, sans-serif"; const sr = k.sub ? doRegels(x, k.sub, tw, 2) : [];
    let ty = by + bh / 2 - ((tr.length * 16 + sr.length * 15) / 2) + 12;
    x.font = "700 12.5px Figtree, Helvetica, Arial, sans-serif"; x.fillStyle = DO_KL.navy; tr.forEach(r => { x.fillText(r, tx, ty); ty += 16; });
    x.font = "400 11.5px Figtree, Helvetica, Arial, sans-serif"; x.fillStyle = DO_KL.zacht; sr.forEach(r => { x.fillText(r, tx, ty); ty += 15; });
  });
  return c;
}
// smalle strook boven een vervolgpagina (794 x 86); eigen (optioneel) = {laag, titel}
async function dagStrookCanvas(e, S, eigen){
  await doLetters();
  const G = eigen ? {laag: eigen.laag, dag: ""} : dagKopGegevens(e), L = DO_LUCHT[G.laag], W = 794, H = 86, rnd = doToeval(e.date + "strook");
  const [c, x] = doCanvas(W, H, S || 2.2);
  doLucht(x, L, W, H, rnd, {opzij: true, klein: true});
  if(L.licht === "maan") doMaan(x, 720, 40, 13, L.lucht[2][1]); else doZon(x, 720, 40, 11);
  x.fillStyle = L.heuvel[1]; x.beginPath(); x.moveTo(0, 74); x.bezierCurveTo(200, 62, 400, 78, 600, 68); x.bezierCurveTo(700, 63, 760, 66, W, 70); x.lineTo(W, H); x.lineTo(0, H); x.fill();
  x.fillStyle = "#fff"; x.font = "600 21px Fraunces, Georgia, serif"; const t = eigen ? eigen.titel : G.dag + " " + doDatum(e.date).replace(/\s\d{4}$/, "");
  x.fillText(t, 56, 50); const tw = x.measureText(t).width;
  x.fillStyle = DO_KL.goud2; x.font = "400 11px Figtree, Helvetica, Arial, sans-serif"; doSpatie(x, vt("VERVOLG", "CONTINUED"), 56 + tw + 14, 49, 2.6);
  return c;
}
// lage kop (794 x 160) voor de weekformulieren: lucht met heuvels, klein kopje in goud, titel in de sierletter en een regel eronder
const DO_KLEIN_H = 160;
async function hemelKleineKop(laag, kick, titel, onder, zaad, S){
  await doLetters();
  const L = DO_LUCHT[laag], W = 794, H = DO_KLEIN_H, rnd = doToeval(zaad + laag), [c, x] = doCanvas(W, H, S || 2.2);
  doLucht(x, L, W, H, rnd);
  if(L.licht === "maan") doMaan(x, 690, 50, 20, L.lucht[1][1]); else doZon(x, 690, 52, 18);
  doHeuvels(x, L, W, H, H / 340 * 1.02);
  x.textBaseline = "alphabetic";
  x.fillStyle = DO_KL.goud2; x.font = "700 11px Figtree, Helvetica, Arial, sans-serif"; doSpatie(x, kick, 56, 36, 3);
  x.fillStyle = "#fff"; let tg = 34; x.font = "600 34px Fraunces, Georgia, serif";
  while(tg > 22 && x.measureText(titel).width > 560){ tg -= 2; x.font = "600 " + tg + "px Fraunces, Georgia, serif"; }
  x.fillText(titel, 54, 72);
  x.font = "400 14px Figtree, Helvetica, Arial, sans-serif"; x.fillStyle = "rgba(255,255,255,.9)";
  x.fillText(doRegels(x, onder, 600, 1)[0] || "", 56, 98);
  return c;
}
// zonsopkomst aan het eind (794 x 170); tekst (optioneel) in plaats van "Morgen weer een nieuwe dag."
async function dagSlotCanvas(e, S, tekst){
  await doLetters();
  const W = 794, H = 170, [c, x] = doCanvas(W, H, S || 2.2);
  x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.35, "#f6dcc0"); g.addColorStop(.7, "#e9a77f"); g.addColorStop(1, "#b9708a");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  doZon(x, 397, 110, 20);
  x.fillStyle = "#3a3f78"; x.beginPath(); x.moveTo(0, 120); x.bezierCurveTo(120, 100, 250, 116, 397, 108); x.bezierCurveTo(540, 100, 640, 98, W, 112); x.lineTo(W, H); x.lineTo(0, H); x.fill();
  x.fillStyle = "#232853"; x.beginPath(); x.moveTo(0, 140); x.bezierCurveTo(160, 124, 300, 138, 450, 132); x.bezierCurveTo(600, 126, 690, 124, W, 134); x.lineTo(W, H); x.lineTo(0, H); x.fill();
  x.fillStyle = DO_KL.navy; x.font = "italic 300 20px Fraunces, Georgia, serif"; x.textAlign = "center";
  x.fillText(tekst || vt("Morgen weer een nieuwe dag.", "Tomorrow is a new day."), W / 2, 73); x.textAlign = "left";
  return c;
}
// nummerbolletje (Word), in punten precies zoals in de PDF (34,4 x 34,4): donkerblauw met goud cijfer, wit randje en een dun gouden ringetje
async function dagNummerCanvas(n){
  await doLetters();
  const [c, x] = doCanvas(34.4, 34.4, 6);
  x.fillStyle = "#e7d0a6"; doRondje(x, 17.2, 17.2, 17.2); x.fillStyle = "#fff"; doRondje(x, 17.2, 17.2, 16.4);
  x.fillStyle = DO_KL.navy; doRondje(x, 17.2, 17.2, 13.5);
  x.fillStyle = DO_KL.goud2; x.font = "600 12px Fraunces, Georgia, serif"; x.textAlign = "center"; x.fillText(String(n), 17.2, 21.4);
  return c;
}
// labeltje met het gekozen antwoord (Word), in punten zoals in de PDF: gouden afgerond randje, kleine hoofdletters
async function dagLabelCanvas(tekst){
  const t = String(tekst).toUpperCase(), [m, mx] = doCanvas(1, 1, 1);
  mx.font = "700 7px Helvetica, Arial, sans-serif";
  const w = Math.ceil(doSpatieBreed(mx, t, .6) + 16), h = 14, [c, x] = doCanvas(w + 1, h + 1, 6);
  x.strokeStyle = DO_KL.goud2; x.lineWidth = .8; doRondeRechthoek(x, .5, .5, w, h, 7); x.stroke();
  x.fillStyle = DO_KL.goud; x.font = "700 7px Helvetica, Arial, sans-serif"; doSpatie(x, t, 8.5, 10.1, .6);
  return {c, w: w + 1, h: h + 1};
}
// cijferring (Word)
async function dagRingCanvas(cijfer){
  await doLetters();
  const [c, x] = doCanvas(84, 84, 4);
  x.lineWidth = 7; x.strokeStyle = "#eef0f6"; x.beginPath(); x.arc(42, 42, 35, 0, Math.PI * 2); x.stroke();
  x.strokeStyle = DO_KL.goud; x.lineCap = "round"; x.beginPath(); x.arc(42, 42, 35, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(10, cijfer) / 10); x.stroke();
  x.fillStyle = DO_KL.navy; x.font = "600 30px Fraunces, Georgia, serif"; x.textAlign = "center"; x.fillText(String(cijfer), 42, 52);
  return c;
}
// canvas -> bytes ("binary string" voor de PDF, Uint8Array voor Word)
const doBin = (c, jpg) => atob(c.toDataURL(jpg ? "image/jpeg" : "image/png", .9).split(",")[1]);
// labeltje: een vast knopje met een kleine beginletter (zoals in de app); eigen tekst blijft zoals hij is
function doLabel(t){
  const i = t.indexOf(": "), basis = i < 0 ? t : t.slice(0, i), rest = i < 0 ? "" : " · " + t.slice(i + 2);
  const klein = typeof ITEM_LC !== "undefined" && ITEM_LC[basis.toLowerCase()] ? basis.charAt(0).toLowerCase() + basis.slice(1) : basis;
  return klein + rest;
}
const doBytes = s => { const u = new Uint8Array(s.length); for(let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
