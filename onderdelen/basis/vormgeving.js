// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- vormgeving: iconen, meldingen, bevestiging, lege schermen ----------
const ICONS = {
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  chevL: '<path d="M15 6l-6 6 6 6"/>', chevR: '<path d="M9 6l6 6-6 6"/>', chevD: '<path d="M6 9l6 6 6-6"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.2v5.6l4.8-2.8z"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8-4.3-4.1 5.9-.9z"/>',
  award: '<circle cx="12" cy="9" r="5.5"/><path d="M8.6 13.4 7 21l5-2.8 5 2.8-1.6-7.6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  book: '<path d="M3 6.5h6a3 3 0 0 1 3 3V20a2.2 2.2 0 0 0-2.2-2.2H3z"/><path d="M21 6.5h-6a3 3 0 0 0-3 3V20a2.2 2.2 0 0 1 2.2-2.2H21z"/>',
  calendar: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  pin: '<path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  euro: '<circle cx="12" cy="12" r="8.5"/><path d="M15.2 8.6a4 4 0 1 0 0 6.8M7.5 11h5.5M7.5 13.2h5.5"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>',
  opkomst: '<path d="M3 18h18"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M12 6v3M5.6 10.2l1.6 1.6M18.4 10.2l-1.6 1.6"/>',
  zon: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  zoek: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  maan: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>'
};
function icon(name, size, filled){
  const NS = "http://www.w3.org/2000/svg", sv = document.createElementNS(NS, "svg");
  sv.setAttribute("viewBox", "0 0 24 24"); sv.setAttribute("class", "i"); sv.setAttribute("aria-hidden", "true");
  if(size){ sv.style.width = size + "px"; sv.style.height = size + "px"; }
  sv.innerHTML = ICONS[name] || "";
  if(filled) sv.style.fill = "currentColor";
  return sv;
}
let toastTimer = null;
function showOpenQuestions(open){
  const nums = open.map(o => o.i + 1);
  const lijst = nums.length === 1 ? vt("vraag ", "question ") + nums[0] : vt("vraag ", "questions ") + nums.slice(0, -1).join(", ") + vt(" en ", " and ") + nums[nums.length - 1];
  const q1 = open.length === 1 && open[0].q.type === "free" && ((entry.answers[open[0].q.id] || {}).text || "").trim();
  toast(q1 ? vt("Bijna klaar! Vink vraag 1 nog af, dan kun je afronden.", "Almost done! Tick off question 1 and then you can finish.")
           : vt("Vul eerst alle vragen in voordat je afrondt. ", "Answer all the questions before you finish. ") + (nums.length > 5 ? vt("Er staan nog " + nums.length + " vragen open.", nums.length + " questions are still open.") : vt("Nog open: ", "Still open: ") + lijst + "."), true);
  open.forEach(o => {
    const c = document.querySelector('[data-q="' + o.q.id + '"]'); if(!c) return;
    setFold(c, o.q, false);
    c.classList.remove("needfill"); void c.offsetWidth; c.classList.add("needfill");
    setTimeout(() => c.classList.remove("needfill"), 2600);
  });
  const first = document.querySelector('[data-q="' + open[0].q.id + '"]');
  if(first && typeof stapNaarKaart === "function" && $("questions").classList.contains("stap")){ stapNaarKaart(first); return; }
  if(first) first.scrollIntoView({block: "center", behavior: "smooth"});
}
function toast(text, warn){
  let t = $("toast");
  if(!t){ t = el("div"); t.id = "toast"; t.setAttribute("aria-hidden", "true"); document.body.appendChild(t); }   // voorlezen: a11yMeld (toegankelijkheid.js)
  t.innerHTML = ""; t.appendChild(icon(warn ? "info" : "check")); t.appendChild(el("span", null, text));
  t.classList.toggle("warn", !!warn);
  if(typeof a11yMeld === "function") a11yMeld(text, warn);
  void t.offsetWidth; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), warn ? 4200 : 2600);
}
// extra (optioneel): {label, waarde} = een derde knop; de belofte geeft dan die waarde terug (bv. "eerst een back-up maken")
function confirmDialog(title, text, okLabel, calm, extra){
  return new Promise(resolve => {
    const back = el("div", "dlgback"); back.setAttribute("role", "dialog"); back.setAttribute("aria-modal", "true");
    const d = el("div", "dlg");
    const kop = el("h3", null, title); kop.id = "dlgKop" + Date.now(); d.appendChild(kop); back.setAttribute("aria-labelledby", kop.id);
    if(text){ const tp = el("p", null, text); tp.id = kop.id + "t"; d.appendChild(tp); back.setAttribute("aria-describedby", tp.id); }
    const row = el("div", "row");
    const no = el("button", "ghost", vt("Annuleren", "Cancel")); no.type = "button";
    const yes = el("button", calm ? "primary" : "danger", okLabel || vt("Wissen", "Delete")); yes.type = "button";
    const done = v => { back.classList.remove("show"); setTimeout(() => back.remove(), 200); document.removeEventListener("keydown", onKey); resolve(v); };
    const onKey = e => { if(e.key === "Escape") done(false); };
    no.onclick = () => done(false); yes.onclick = () => done(true);
    back.onclick = e => { if(e.target === back) done(false); };
    document.addEventListener("keydown", onKey);
    row.appendChild(no);
    if(extra){ const ex = el("button", "ghost", extra.label); ex.type = "button"; ex.onclick = () => done(extra.waarde); row.appendChild(ex); }
    row.appendChild(yes); d.appendChild(row); back.appendChild(d);
    document.body.appendChild(back);
    requestAnimationFrame(() => { back.classList.add("show"); no.focus(); });
  });
}
// eigen tekeningen voor lege schermen: één stijl (zon, zachte heuvel, lijnen zoals het app-icoon)
const ILLUSTRATIES = {
  book: '<circle class="il-zon" cx="70" cy="30" r="11"/><g class="il-straal"><path d="M70 9v5M70 46v5M49 30h5M86 30h5M55 15l3.5 3.5M81.5 41.5L85 45M85 15l-3.5 3.5M58.5 41.5L55 45"/></g>' +
        '<path class="il-heuvel" d="M8 92c18-16 40-22 62-22s44 6 62 22z"/>' +
        '<path class="il-vlak il-lijn" d="M30 58h26a14 14 0 0 1 14 14v18a9 9 0 0 0-9-9H30z"/><path class="il-vlak il-lijn" d="M110 58H84a14 14 0 0 0-14 14v18a9 9 0 0 1 9-9h31z"/>',
  calendar: '<circle class="il-zon" cx="104" cy="22" r="9"/><path class="il-heuvel" d="M4 92c22-12 44-16 66-16s44 4 66 16z"/>' +
        '<rect class="il-vlak il-lijn" x="34" y="24" width="64" height="56" rx="10"/><path class="il-lijn" d="M34 40h64M50 18v12M82 18v12"/>' +
        '<circle class="il-bol" cx="52" cy="54" r="5"/><circle class="il-bol b2" cx="66" cy="54" r="5"/><circle class="il-bol b3" cx="80" cy="54" r="5"/><circle class="il-leeg" cx="52" cy="68" r="5"/><circle class="il-leeg" cx="66" cy="68" r="5"/>',
  target: '<circle class="il-zon" cx="100" cy="26" r="10"/><path class="il-heuvel" d="M8 92c18-14 40-18 62-18s44 4 62 18z"/>' +
        '<path class="il-lijn" d="M70 80V44"/><path class="il-vlak il-lijn" d="M70 58c-14 0-22-8-22-20 12 0 22 6 22 20z"/><path class="il-vlak il-lijn" d="M70 50c0-14 9-22 22-22 0 13-8 22-22 22z"/>',
  week: '<path class="il-heuvel" d="M8 92c18-14 40-18 62-18s44 4 62 18z"/><path class="il-boog" d="M16 72C30 30 110 30 124 72"/>' +
        '<circle class="il-leeg" cx="16" cy="72" r="5"/><circle class="il-leeg" cx="27" cy="52" r="5"/><circle class="il-leeg" cx="45" cy="39" r="5"/><circle class="il-zon" cx="70" cy="34" r="8"/><circle class="il-leeg" cx="95" cy="39" r="5"/><circle class="il-leeg" cx="113" cy="52" r="5"/><circle class="il-leeg" cx="124" cy="72" r="5"/>'
};
function illustratie(soort){
  const s = ILLUSTRATIES[soort]; if(!s) return null;
  const d = el("div", "illu"); d.setAttribute("aria-hidden", "true");
  d.innerHTML = '<svg viewBox="0 0 140 96">' + s + '</svg>';
  return d;
}
// een aantikbaar element dat geen <button> is, ook met het toetsenbord bedienbaar maken (Tab, Enter, Spatie)
function toetsKlik(node, label){
  if(!node || node.tagName === "BUTTON") return node;
  node.tabIndex = 0; node.setAttribute("role", "button");
  if(label) node.setAttribute("aria-label", label);
  node.addEventListener("keydown", e => { if(e.target === node && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); node.click(); } });
  return node;
}
function emptyState(ic, title, text){
  const w = el("div", "card emptystate");
  const il = illustratie(ic);
  if(il) w.appendChild(il); else { const c = el("div", "eic"); c.appendChild(icon(ic)); w.appendChild(c); }
  w.appendChild(el("div", "et", title));
  if(text) w.appendChild(el("div", "es", text));
  return w;
}

// ---------- openingsscherm ----------
// Het openingsscherm staat al in index.html (#splash), zodat de animatie meteen bij het eerste beeld begint.
// Hier alleen: wegtikken, en na ongeveer 2,3 s vanaf het openen van de pagina laten vervagen.
function showSplash(){
  const sp = $("splash"); if(!sp) return;
  if(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches){ sp.remove(); return; }
  const close = () => { if(sp.classList.contains("out")) return; sp.classList.add("out"); setTimeout(() => sp.remove(), 600); };
  sp.onclick = close;
  const al = window.performance && performance.now ? performance.now() : 0;   // zo lang is de pagina al open
  setTimeout(close, Math.max(400, 2300 - al));
}

// ---------- kleine animaties ----------
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest(".chip,.scale button,.score button,button.primary,button.ghost,.star,.daytabs button,.iconbtn");
  if(!b) return;
  b.classList.remove("tap"); void b.offsetWidth; b.classList.add("tap");
  if(!b.matches(".star,.iconbtn") && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)){
    const R = b.getBoundingClientRect(), dd = Math.max(R.width, R.height), r = document.createElement("span");
    const x = e.clientX || (R.left + R.width / 2), y = e.clientY || (R.top + R.height / 2);
    r.className = "rip"; r.style.width = r.style.height = dd + "px"; r.style.left = (x - R.left - dd / 2) + "px"; r.style.top = (y - R.top - dd / 2) + "px";
    b.appendChild(r); setTimeout(() => r.remove(), 600);
  }
  setTimeout(() => b.classList.remove("tap"), 400);
}, true);
document.addEventListener("touchstart", () => {}, {passive: true});
// afvinken (planning, weekdoel, bespreekpunten): de regel "klikt" kort vast
document.addEventListener("change", e => {
  const cb = e.target; if(!cb || cb.type !== "checkbox" || !cb.checked) return;
  const rij = cb.closest(".planitem,.goalcheck,.talkrow,label"); if(!rij) return;
  rij.classList.remove("vastklik"); void rij.offsetWidth; rij.classList.add("vastklik");
  setTimeout(() => rij.classList.remove("vastklik"), 700);
}, true);
function flyPlane(){
  if(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const NS = "http://www.w3.org/2000/svg", sv = document.createElementNS(NS, "svg");
  sv.setAttribute("viewBox", "0 0 48 48"); sv.setAttribute("class", "plane"); sv.setAttribute("aria-hidden", "true");
  const mk = (d, fill) => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); p.setAttribute("fill", fill); p.setAttribute("stroke", "var(--accent)"); p.setAttribute("stroke-width", "1.4"); p.setAttribute("stroke-linejoin", "round"); sv.appendChild(p); };
  mk("M4 22 L44 6 L30 42 L22 28 Z", "#ffffff");
  mk("M22 28 L44 6 L26 34 Z", "#dfe6e4");
  mk("M22 28 L26 34 L20 38 Z", "#c9d3d0");
  document.body.appendChild(sv);
  setTimeout(() => sv.remove(), 1800);
}
window.__flyPlane = flyPlane;

// ---------- de lucht (hemel) achter de hele app ----------
// data-laag op <html> = moment van de dag (data-tod) + "D" als de app donker staat; app.css kleurt daar de lucht, zon/maan, sterren en heuvels mee.
function zetLaag(){
  const h = document.documentElement;
  h.setAttribute("data-laag", (h.getAttribute("data-tod") || "middag") + (h.hasAttribute("data-donker") ? "D" : ""));
}
// sterren: willekeurig maar bij elke keer hetzelfde (vaste startwaarde), dus geen flikkering bij herladen
(function(){
  const box = document.getElementById("sterren"); if(!box) return;
  let z = 7; const r = () => (z = (z * 16807) % 2147483647) / 2147483647;
  for(let i = 0; i < 70; i++){
    const s = document.createElement("i"); s.className = "ster" + (r() > .85 ? " groot" : "");
    s.style.left = (r() * 100) + "%"; s.style.top = (r() * 520) + "px";
    s.style.animationDelay = (-r() * 4) + "s"; s.style.animationDuration = (3 + r() * 3) + "s";
    box.appendChild(s);
  }
})();
