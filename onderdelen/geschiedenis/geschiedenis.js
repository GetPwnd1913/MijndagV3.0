// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- history ----------
async function allDays(){
  if(dirty){ clearTimeout(saveTimer); await flush(); }
  const map = {};
  local.days().forEach(e=>{ if(e && e.date) map[e.date]=e; });
  if(col){
    try{
      const snap = await col.orderBy("date","desc").limit(1000).get();
      snap.docs.forEach(d=>{ const e=d.data(); if(e && e.date && (!map[e.date] || (e.updated||0)>=(map[e.date].updated||0))) map[e.date]=e; });
    }catch(e){}
  }
  return map;
}
// ---- een dag bewaren met een ster: entry.ster = 1 (in de dag zelf, dus ook in de back-up) ----
let histAlleenSter = false;
async function dagSterZet(e, aan){
  if(typeof entry !== "undefined" && entry && e.date === entry.date){ if(aan) entry.ster = 1; else delete entry.ster; scheduleSave(); if(e !== entry){ if(aan) e.ster = 1; else delete e.ster; } return; }
  if(aan) e.ster = 1; else delete e.ster;
  e.updated = Date.now(); local.set("day:" + e.date, e);
  if(col){ try{ await col.doc(e.date).set(JSON.parse(JSON.stringify(e))); }catch(err){} }
}
// sterknop: ☆ / ★ (zelf tekenen met een svg, zodat het overal hetzelfde is)
function sterKnop(e, metTekst, naWissel){
  const b = el("button", "sterknop" + (metTekst ? " mettekst" : "")); b.type = "button";
  const zet = () => {
    const aan = !!e.ster; b.classList.toggle("aan", aan); b.setAttribute("aria-pressed", aan ? "true" : "false");
    b.setAttribute("aria-label", aan ? vt("Ster weghalen", "Remove star") : vt("Bewaar deze dag met een ster", "Keep this day with a star"));
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.6 5.5 6 .7-4.4 4.1 1.2 5.9L12 16.5l-5.4 2.9 1.2-5.9L3.4 9.4l6-.7z"/></svg>';
    if(metTekst) b.appendChild(el("span", null, aan ? vt("Bewaard met een ster", "Kept with a star") : vt("Bewaar met een ster", "Keep with a star")));
  };
  zet();
  b.onclick = async ev => { ev.stopPropagation(); await dagSterZet(e, !e.ster); zet(); if(naWissel) naWissel(); toast(e.ster ? vt("Bewaard met een ster", "Kept with a star") : vt("Ster weggehaald", "Star removed")); };
  return b;
}
const hasContent = e => e.cijfer || Object.values(e.answers||{}).some(a=>a.level||(a.text||"").trim());

async function renderHistory(){
  const v = $("viewHist");
  v.innerHTML = '<div class="empty">' + vt("Laden…", "Loading…") + '</div>';
  const map = {};
  local.days().forEach(e=>{ if(e && e.date) map[e.date]=e; });
  if(col){
    try{
      const snap = await col.orderBy("date","desc").limit(500).get();
      snap.docs.forEach(d=>{ const e=d.data(); if(e && e.date && (!map[e.date] || (e.updated||0)>=(map[e.date].updated||0))) map[e.date]=e; });
    }catch(e){}
  }
  histMap = map; renderMonth();
  const list = Object.values(map).filter(e=>e.cijfer || Object.values(e.answers||{}).some(a=>a.level||(a.text||"").trim()))
    .sort((a,b)=>a.date<b.date?1:-1);
  v.innerHTML = "";
  if(!list.length){ v.innerHTML = ""; v.appendChild(emptyState("book", vt("Nog geen eerdere dagen", "No earlier days yet"), vt("Na je eerste dagbeschouwing verschijnt die hier. Je kunt elke dag terugkijken en opnieuw versturen.", "After your first daily reflection it will appear here. You can look back at every day and send it again."))); return; }
  // keuze: alle dagen of alleen de dagen met een ster
  const nSter = list.filter(e => e.ster).length;
  const keuze = el("div", "dwkeuze histkeuze"); keuze.setAttribute("role", "group"); keuze.setAttribute("aria-label", vt("Welke dagen", "Which days"));
  [[false, vt("Alle dagen", "All days")], [true, "★ " + vt("Met ster", "Starred") + " (" + nSter + ")"]].forEach(([w, t]) => {
    const b = el("button", histAlleenSter === w ? "on" : null, t); b.type = "button"; b.setAttribute("aria-pressed", histAlleenSter === w ? "true" : "false");
    b.onclick = () => { histAlleenSter = w; renderHistory(); }; keuze.appendChild(b);
  });
  if(typeof jaarKnoppen === "function"){ const jk = jaarKnoppen(); if(jk) v.appendChild(jk); }   // filmpje van je jaar (jaar-film.js)
  v.appendChild(keuze);
  const toon = histAlleenSter ? list.filter(e => e.ster) : list;
  if(!toon.length){ const n = note(vt("Nog geen dagen met een ster. Tik op het sterretje bij een dag om hem te bewaren.", "No starred days yet. Tap the star next to a day to keep it.")); n.style.cssText = "margin:12px 4px;font-size:var(--fs-tekst)"; v.appendChild(n); }
  toon.forEach(e=>{
    const c=document.createElement("div"); c.className="card item";
    const first = ((e.answers&&e.answers.q1&&e.answers.q1.text)||"").trim();
    c.innerHTML='<div class="emo"></div><div style="flex:1;min-width:0"><div class="t"></div><div class="s"></div></div><div style="color:var(--muted);display:flex"><svg class="i" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></div>';
    c.querySelector(".emo").textContent = e.cijfer || "–";
    c.querySelector(".t").textContent = niceDate(e.date);
    c.querySelector(".s").textContent = first.replace(/\n+/g," ") || vt("Bekijk dagbeschouwing", "View daily reflection");
    // ochtendvoornemen (alleen als het is ingevuld): "☀ mijn sponsor bellen ✓"
    if(e.ochtend && e.ochtend.voornemen){
      const o = e.ochtend, regel = el("div", null, "☀ " + och(o.voornemen) + (o.gelukt === "ja" ? " ✓" : o.gelukt === "beetje" ? " ~" : ""));
      regel.style.cssText = "font-size:calc(13px*var(--ts));color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
      c.querySelector(".s").after(regel);
    }
    c.onclick = () => openSummary(e, true); toetsKlik(c);
    c.insertBefore(sterKnop(e, false, () => { if(histAlleenSter) renderHistory(); else { const k = v.querySelector(".histkeuze button:last-child"); if(k) k.textContent = "★ " + vt("Met ster", "Starred") + " (" + list.filter(x => x.ster).length + ")"; } }), c.lastElementChild);
    v.appendChild(c);
  });
}
