// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- rendering ----------
function answer(id){ return entry.answers[id] || (entry.answers[id] = {level:"", text:""}); }
function isDoneIn(e, q){
  const a = e.answers && e.answers[q.id];
  const txt = a && (a.text||"").trim();
  if(q.type==="score") return !!e.cijfer && !!txt;
  if(!a) return false;
  if(q.type==="scale") return q.doneOn.indexOf(a.level)>=0 || (q.detailOn.indexOf(a.level)>=0 && !!txt);
  // vraag 1 en de open vragen: pas klaar als je ze zelf afvinkt (a.klaar), of als de dag al voorbij is
  // (oude dagen en back-ups blijven zo hetzelfde tellen als vroeger)
  if(q.type==="free" || q.type==="open") return !!txt && (!!a.klaar || (e.date && e.date < todayKey()));
  return !!txt;
}
const isDone = q => isDoneIn(entry, q);

function insertText(ta, q, txt, asLine){
  const a = answer(q.id);
  let v = ta.value;
  if(asLine) v = v.trim() ? v.replace(/\s*$/,"") + "\n• " + txt : "• " + txt;
  else if(txt.indexOf("…")>=0) v = v.trim() ? v.replace(/\s*$/,"") + "\n" + txt : txt;
  else v = v.trim() ? v.replace(/\s*$/,"") + (/[\s,(]$/.test(v)?"":", ") + txt : txt;
  ta.value = v; a.text = v;
  scheduleSave(); markCard(q);
  ta.focus();
  const pos = v.indexOf("…", Math.max(0, v.length - txt.length - 2));
  try{ if(pos>=0) ta.setSelectionRange(pos, pos+1); else ta.setSelectionRange(v.length, v.length); }catch(e){}
}

function chipRow(label, items, cls, onTap){
  const wrap = document.createElement("div");
  const l = document.createElement("div"); l.className="label"; l.textContent=label; wrap.appendChild(l);
  const row = document.createElement("div"); row.className="chips";
  items.forEach(t=>{ const b=document.createElement("button"); b.type="button"; b.className="chip "+(cls||""); b.textContent=t; b.onclick=()=>onTap(t); row.appendChild(b); });
  wrap.appendChild(row);
  return wrap;
}
function markCard(q){
  const c = document.querySelector('[data-q="'+q.id+'"]');
  if(!c) return;
  if(c._paintKlaar) c._paintKlaar();
  const was = c.classList.contains("done");
  c.classList.toggle("done", isDone(q));
  if(!was && isDone(q)){ c.classList.remove("justdone"); void c.offsetWidth; c.classList.add("justdone"); }
  if(!isDone(q)) setFold(c, q, false);
}
// afvinkknop voor vraag 1 en de open vragen: uit zolang er geen tekst is; opnieuw tikken zet de vraag weer open
function klaarKnop(q, a, card, nr){
  const kb = document.createElement("button"); kb.type = "button"; kb.className = "klaarbtn";
  const paint = () => {
    const has = !!(a.text || "").trim();
    if(!has && a.klaar) a.klaar = false;   // antwoord leeggemaakt: dan is hij ook niet meer afgevinkt
    kb.classList.toggle("on", !!a.klaar && has);
    kb.disabled = !has;
    kb.setAttribute("aria-pressed", a.klaar && has ? "true" : "false");
    kb.innerHTML = '<span class="kc"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span></span>';
    kb.lastChild.textContent = !has ? vt("Schrijf eerst iets, dan kun je vraag " + nr + " afvinken", "Write something first, then you can tick off question " + nr)
      : a.klaar ? vt("Vraag " + nr + " is afgevinkt (tik om weer open te zetten)", "Question " + nr + " is ticked off (tap to open it again)")
      : q.type === "free" ? vt("Klaar met schrijven? Vink vraag " + nr + " af", "Done writing? Tick off question " + nr)
      : vt("Klaar met deze vraag? Vink vraag " + nr + " af", "Done with this question? Tick off question " + nr);
  };
  kb.onclick = () => {
    if(!(a.text || "").trim()) return;
    a.klaar = !a.klaar; paint(); scheduleSave(); markCard(q);
    if(a.klaar) setTimeout(() => { if(isDone(q) && !$("questions").classList.contains("stap")) dbLijstVolgende(card); }, 450);
    if(a.klaar && typeof stapVolgendeNa === "function") stapVolgendeNa(card);
  };
  card._paintKlaar = paint;
  paint();
  return kb;
}
function setFold(card, q, on){
  if(on && $("questions").classList.contains("stap")) on = false;   // vraag voor vraag: nooit inklappen
  card.classList.toggle("fold", on);
  const ch = card.querySelector(".fchev"); if(ch){ ch.innerHTML = ""; ch.appendChild(icon(on ? "chevR" : "chevD", 18));
    if(!ch.hasAttribute("role")) toetsKlik(ch);
    ch.setAttribute("aria-expanded", on ? "false" : "true");
    ch.setAttribute("aria-label", (on ? vt("Vraag openklappen: ", "Expand question: ") : vt("Vraag inklappen: ", "Collapse question: ")) + qTitle(q)); }
  const fs = card.querySelector(".fsum");
  if(fs) fs.textContent = on ? ((answerText(q, entry) || "").split("\n").map(l => l.replace(/^- /, "").trim()).filter(Boolean).join(" · ") || vt("Nog niet ingevuld", "Not filled in yet")) : "";
}

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
// Nieuwe regels en kopjes in de gekozen taal; herkennen in beide talen (een oude Nederlandse dag werkt ook in het Engels).
const bullet = item => "- " + cap(vItem(item));
const bulletVariants = item => itemVariants(item).map(x => "- " + cap(x));
const hdr = l => /[?:]$/.test(l) ? l : l + ":";
const headerOf = row => hdr(rowLabel(row));
const headersOf = row => [hdr(row.label)].concat(row.labelEn ? [hdr(row.labelEn)] : []);
const useHeader = q => (q.rows||[]).length > 1;
function blockRange(lines, row){
  const hs = headersOf(row), i = lines.findIndex(l => hs.indexOf(l) >= 0); if(i < 0) return null;
  let j = i + 1; while(j < lines.length && lines[j].indexOf("- ") === 0) j++;
  return [i, j];
}
const rowKey = (q, row) => q.id + "|" + q.rows.indexOf(row);
const customOf = (q, row) => ((settings.customItems||{})[rowKey(q, row)] || []);
const dynItems = q => { if(q.id !== "trots") return []; const n = daysClean(curKey); return n === null ? [] : [n + (n === 1 ? " dag clean" : " dagen clean")]; };
// vaste knopjes (zonder de verborgen, zie eigen-lijsten.js) + eigen knopjes uit Instellingen + eigen knopjes van deze rij
const itemsOf = (q, row) => {
  const naam = typeof lijstVanRij === "function" ? lijstVanRij(row) : null;
  const weg = naam ? lijstVerborgen(naam) : [];
  const base = dynItems(q).concat(row.items.filter(it => weg.indexOf(it) < 0));
  const extra = (naam ? lijstEigen(naam) : []).concat(customOf(q, row));
  return base.concat(extra.filter((c, i, a) => base.indexOf(c) < 0 && a.indexOf(c) === i));
};
// knopjes die in deze dag gekozen zijn maar niet (meer) in de lijst staan (verborgen of verwijderd): toch tonen
function gekozenBuitenLijst(text, q, row){
  if(!(typeof lijstVanRij === "function" && lijstVanRij(row))) return [];
  const zicht = itemsOf(q, row), uit = [];
  rowSelected(text, q, row).forEach(l => {
    if(l.indexOf("- ") !== 0 || zicht.some(it => lineIsItem(l, it))) return;
    const vast = row.items.find(it => lineIsItem(l, it));
    let s = l.slice(2); const i = s.indexOf(": "); if(i >= 0) s = s.slice(0, i);
    const item = vast || (s.length > 1 && s.charAt(1) !== s.charAt(1).toUpperCase() ? s.charAt(0).toLowerCase() + s.slice(1) : s);
    if(item && uit.indexOf(item) < 0) uit.push(item);
  });
  return uit;
}
async function saveCustom(q, row, list){
  settings.customItems = Object.assign({}, settings.customItems||{});
  if(list.length) settings.customItems[rowKey(q, row)] = list; else delete settings.customItems[rowKey(q, row)];
  settings.updated = Date.now();
  local.set("settings", settings);
  if(setDoc){ try{ await setDoc.set(JSON.parse(JSON.stringify(settings))); }catch(e){} }
}
const lineIs = (l, b) => l === b || l.indexOf(b + ": ") === 0;
const findItemLine = (lines, b) => lines.findIndex(l => lineIs(l, b));
const lineIsItem = (l, item) => bulletVariants(item).some(b => lineIs(l, b));
const findItemLineOf = (lines, item) => lines.findIndex(l => lineIsItem(l, item));
// het opsommingsteken zoals het in die regel staat (nl of en), anders in de gekozen taal
const bulletIn = (line, item) => bulletVariants(item).find(b => lineIs(line || "", b)) || bullet(item);
function rowSelected(text, q, row){
  const lines = (text||"").split("\n");
  if(useHeader(q)){ const r = blockRange(lines, row); return r ? lines.slice(r[0]+1, r[1]) : []; }
  return lines.filter(l => l.indexOf("- ") === 0);
}
function toggleRowItem(ta, q, row, item, refresh){
  const a = answer(q.id);
  const lines = ta.value ? ta.value.split("\n") : [];
  const b = bullet(item), bv = bulletVariants(item);
  if(useHeader(q)){
    const r = blockRange(lines, row);
    if(r){
      let items = lines.slice(r[0]+1, r[1]);
      const has = items.some(x => bv.indexOf(x) >= 0);
      if(row.single) items = has ? [] : [b];
      else items = has ? items.filter(x => bv.indexOf(x) < 0) : items.concat([b]);
      // het bestaande kopje (nl of en) blijft staan
      lines.splice(r[0], r[1]-r[0], ...(items.length ? [lines[r[0]]].concat(items) : []));
    } else {
      let at = lines.length;
      for(let n = q.rows.indexOf(row) + 1; n < q.rows.length; n++){ const nr = blockRange(lines, q.rows[n]); if(nr){ at = nr[0]; break; } }
      lines.splice(at, 0, headerOf(row), b);
    }
  } else {
    const k = findItemLineOf(lines, item);
    if(k >= 0) lines.splice(k, 1);
    else {
      const known = [].concat(...itemsOf(q, row).map(bulletVariants));
      let at = -1; lines.forEach((l, n) => { if(known.some(kb => lineIs(l, kb))) at = n; });
      lines.splice(at >= 0 ? at + 1 : lines.length, 0, b);
    }
  }
  ta.value = lines.join("\n").replace(/^\n+/, "");
  a.text = ta.value;
  scheduleSave(); markCard(q); refresh();
  if(ta._update) ta._update();
}
// keuzes onder een aangetikt knopje: "een meeting bezocht" > welke plaats, "service gedaan" > wat voor service.
// cfg.keuzes() geeft [nl, en] (plaatsen: [p, p]); cfg.eigen(p) bewaart een zelf getypte keuze.
const subMeeting = row => ({item: row.sub.item, label: row.sub.label, labelEn: row.sub.labelEn,
  keuzes: () => (settings.meetingPlaces || []).map(p => [p, p]),
  ph: heeft => heeft ? vt("Andere plaats toevoegen…", "Add another place…") : vt("Typ een plaats, bijv. Utrecht of online…", "Type a place, e.g. Utrecht or online…"),
  eigen: p => { if(!(settings.meetingPlaces || []).includes(p)) settings.meetingPlaces = (settings.meetingPlaces || []).concat([p]); }});
const subDienst = row => ({item: row.dienst.item, label: row.dienst.label, labelEn: row.dienst.labelEn,
  keuzes: () => DIENST_SOORTEN.concat((settings.dienstEigen || []).map(p => [p, p])),
  ph: () => vt("Iets anders, bijv. stoelen gezet…", "Something else, e.g. put out chairs…"),
  eigen: p => { if(!DIENST_SOORTEN.some(d => d.indexOf(p) >= 0) && !(settings.dienstEigen || []).includes(p)) settings.dienstEigen = (settings.dienstEigen || []).concat([p]); }});
function buildSub(q, ta, row, refresh, subs, cfg){
  cfg = cfg || subMeeting(row);
  const si = cfg.item;
  const sb = document.createElement("div");
  sb.style.cssText = "margin:10px 0 0 10px;padding-left:10px;border-left:3px solid var(--accent)";
  const getPlaces = line => { const i = line.indexOf(": "); return i < 0 ? [] : line.slice(i+2).replace(/\.$/,"").split(/,\s*/).filter(Boolean); };
  const huidig = () => { const ls = ta.value.split("\n"); return getPlaces(ls[findItemLineOf(ls, si)] || ""); };
  const setLine = places => {
    const lines = ta.value ? ta.value.split("\n") : [];
    const k = findItemLineOf(lines, si);
    if(k < 0) return;
    const mb = bulletIn(lines[k], si);
    lines[k] = places.length ? mb + ": " + places.join(", ") : mb;
    ta.value = lines.join("\n"); answer(q.id).text = ta.value;
    scheduleSave(); markCard(q); refresh(); if(ta._update) ta._update();
  };
  const draw = () => {
    const lines = (ta.value||"").split("\n");
    const k = findItemLineOf(lines, si);
    sb.classList.toggle("hidden", k < 0);
    if(k < 0) return;
    const chosen = getPlaces(lines[k]);
    sb.innerHTML = "";
    const l = document.createElement("div"); l.className = "label"; l.style.marginTop = "0"; l.textContent = vt(cfg.label, cfg.labelEn); sb.appendChild(l);
    const wrapEl = document.createElement("div"); wrapEl.className = "chips";
    const keuzes = cfg.keuzes();
    // gekozen in deze dag maar niet (meer) in de lijst: toch tonen, zodat je het kunt uitzetten
    chosen.forEach(c => { if(!keuzes.some(kz => kz.indexOf(c) >= 0)) keuzes.push([c, c]); });
    keuzes.forEach(kz => {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip" + (chosen.some(c => kz.indexOf(c) >= 0) ? " on" : ""); b.textContent = vt(kz[0], kz[1]);
      b.onclick = () => { const cur = huidig(); setLine(cur.some(c => kz.indexOf(c) >= 0) ? cur.filter(c => kz.indexOf(c) < 0) : cur.concat([vt(kz[0], kz[1])])); };
      wrapEl.appendChild(b);
    });
    sb.appendChild(wrapEl);
    const add = document.createElement("div"); add.style.cssText = "display:flex;gap:6px;margin-top:8px";
    const inp = document.createElement("input"); inp.placeholder = cfg.ph(keuzes.length > 0);
    inp.style.cssText = "flex:1;min-width:0;border:1px solid var(--line);border-radius:10px;padding:8px 10px;font:inherit;font-size:calc(16px*var(--ts));background:var(--card);color:var(--ink)";
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "ghost"; btn.textContent = vt("Toevoegen", "Add"); btn.style.padding = "8px 12px"; btn.style.flex = "none";
    const doAdd = async () => {
      const p = inp.value.trim().replace(/[,:]/g, " ").replace(/\s+/g, " ");
      if(!p) return;
      const voor = JSON.stringify(settings);
      cfg.eigen(p);
      if(JSON.stringify(settings) !== voor){
        settings.updated = Date.now();
        local.set("settings", settings);
        if(setDoc){ try{ await setDoc.set(Object.assign({}, settings)); }catch(e){} }
      }
      const cur = huidig();
      setLine(cur.includes(p) ? cur : cur.concat([p]));
    };
    btn.onclick = doAdd;
    inp.onkeydown = e => { if(e.key === "Enter"){ e.preventDefault(); doAdd(); } };
    add.appendChild(inp); add.appendChild(btn); sb.appendChild(add);
  };
  subs.push(draw);
  return sb;
}
function buildRows(q, ta){
  const box = document.createElement("div");
  const chips = [];
  const subs = [];
  let lees = null;   // meelezen.js: voorstellen uit je eigen tekst
  const refresh = () => {
    chips.forEach(c => c.el.classList.toggle("on", rowSelected(ta.value, q, c.row).some(l => lineIsItem(l, c.item))));
    subs.forEach(f => f());
    if(lees) lees.teken(refresh);
  };
  (q.rows||[]).forEach(row => {
    const l = document.createElement("div"); l.className = "label"; l.textContent = rowLabel(row); box.appendChild(l);
    const wrapEl = document.createElement("div"); wrapEl.className = "chips";
    const addBox = document.createElement("div"); addBox.className = "hidden"; addBox.style.marginTop = "8px";
    let editing = false;
    const drawRow = () => {
      for(let n = chips.length - 1; n >= 0; n--) if(chips[n].row === row) chips.splice(n, 1);
      wrapEl.innerHTML = "";
      const custom = customOf(q, row);
      const buiten = gekozenBuitenLijst(ta.value, q, row);
      itemsOf(q, row).concat(buiten).forEach(item => {
        // groepjes binnen één rij (bijv. goed / zwaar bij vraag 12): kopje boven het eerste knopje van elk groepje
        const grp = (row.groups||[]).find(g => g.items[0] === item);
        if(grp){
          const gl = document.createElement("div"); gl.className = "note groep";
          gl.style.cssText = "flex-basis:100%;margin:" + (grp === row.groups[0] ? "0" : "8px") + " 0 0;font-weight:600";
          gl.textContent = vt(grp.label, grp.labelEn || grp.label);
          wrapEl.appendChild(gl);
        }
        const b = document.createElement("button"); b.type = "button"; b.className = "chip " + (row.cls||""); b.textContent = vItem(item);
        const mine = custom.indexOf(item) >= 0;
        if(dynItems(q).indexOf(item) >= 0) b.classList.add("cleanchip");
        if(editing && mine){
          b.textContent = item + " "; b.appendChild(icon("x", 14)); b.classList.add("start");
          b.onclick = async () => { await saveCustom(q, row, customOf(q, row).filter(x => x !== item)); drawRow(); refresh(); };
        } else if(buiten.indexOf(item) >= 0){
          // gekozen in deze dag, maar niet meer in de lijst: uitzetten haalt het knopje ook hier weg
          b.onclick = () => { toggleRowItem(ta, q, row, item, refresh); drawRow(); refresh(); };
          chips.push({el:b, row, item});
        } else {
          b.onclick = () => toggleRowItem(ta, q, row, item, refresh);
          chips.push({el:b, row, item});
        }
        wrapEl.appendChild(b);
      });
      const plus = document.createElement("button"); plus.type = "button"; plus.className = "chip start";
      plus.textContent = editing ? vt("Klaar", "Done") : vt("+ Eigen", "+ Own");
      plus.onclick = () => { editing = !editing; addBox.classList.toggle("hidden", !editing); drawRow(); refresh(); if(editing) inp.focus(); };
      wrapEl.appendChild(plus);
    };
    const inp = document.createElement("input");
    inp.placeholder = vt("Eigen knopje, bijv. ", "Your own button, e.g. ") + (row.single ? vt("iets anders", "something else") : vt("mijn rust gepakt", "took time to rest"));
    inp.style.cssText = "flex:1;min-width:0;border:1px solid var(--line);border-radius:10px;padding:8px 10px;font:inherit;font-size:calc(16px*var(--ts));background:var(--card);color:var(--ink)";
    const addBtn = document.createElement("button"); addBtn.type = "button"; addBtn.className = "ghost"; addBtn.textContent = vt("Toevoegen", "Add");
    addBtn.style.cssText = "padding:8px 12px;flex:none";
    const doAdd = async () => {
      const v = inp.value.trim().replace(/[,:]/g, " ").replace(/\s+/g, " ");
      if(!v) return;
      const val = v.charAt(0).toLowerCase() === v.charAt(0) ? v : (v.length > 1 && v.charAt(1) === v.charAt(1).toUpperCase() ? v : v.charAt(0).toLowerCase() + v.slice(1));
      if(itemsOf(q, row).indexOf(val) < 0) await saveCustom(q, row, customOf(q, row).concat([val]));
      inp.value = ""; drawRow(); refresh(); inp.focus();
    };
    addBtn.onclick = doAdd;
    inp.onkeydown = e => { if(e.key === "Enter"){ e.preventDefault(); doAdd(); } };
    const addRow = document.createElement("div"); addRow.style.cssText = "display:flex;gap:6px";
    addRow.appendChild(inp); addRow.appendChild(addBtn); addBox.appendChild(addRow);
    const hint = document.createElement("div"); hint.className = "note"; hint.style.marginTop = "6px";
    hint.textContent = vt("Tik op ✕ bij een eigen knopje om het weg te halen. Tik op Klaar als je klaar bent.", "Tap ✕ on one of your own buttons to remove it. Tap Done when you are finished.");
    addBox.appendChild(hint);
    drawRow();
    box.appendChild(wrapEl);
    box.appendChild(addBox);
    if(row.sub) box.appendChild(buildSub(q, ta, row, refresh, subs));
    if(row.dienst) box.appendChild(buildSub(q, ta, row, refresh, subs, subDienst(row)));
  });
  lees = typeof leesMee === "function" ? leesMee(q, ta) : null;
  if(lees){ lees.__refresh = refresh; box.insertBefore(lees, box.firstChild); }
  ta.addEventListener("input", refresh);
  refresh();
  return box;
}

window.__rows = {toggleRowItem: (...a)=>toggleRowItem(...a), QUESTIONS, entryRef: ()=>entry};
function attachView(q, ta, parent){
  if((q.rows||[]).length < 2) return;
  const view = document.createElement("div"); view.className = "tview";
  const update = () => {
    const show = document.activeElement !== ta && ta.value.trim() !== "";
    view.classList.toggle("hidden", !show); ta.classList.toggle("hidden", show);
    if(!show) return;
    view.innerHTML = "";
    ta.value.split("\n").forEach((line, n, arr) => {
      const node = isHeaderLine(q, line) ? document.createElement("b") : document.createElement("span");
      node.textContent = line; view.appendChild(node);
      if(n < arr.length - 1) view.appendChild(document.createTextNode("\n"));
    });
    const h = document.createElement("span"); h.className = "hint"; h.textContent = vt("Tik om te bewerken", "Tap to edit"); view.appendChild(h);
  };
  view.onclick = () => { view.classList.add("hidden"); ta.classList.remove("hidden"); ta.focus(); try{ ta.setSelectionRange(ta.value.length, ta.value.length); }catch(e){} };
  toetsKlik(view);
  ta.addEventListener("blur", update);
  ta._update = update;
  parent.insertBefore(view, ta);
  update();
}
function buildQuestion(q, i){
  const a = answer(q.id);
  const card = document.createElement("div");
  card.className = "card"; card.dataset.q = q.id;

  const head = document.createElement("div"); head.className="qhead";
  head.innerHTML = '<div class="num">'+(i+1)+'</div><div style="flex:1;min-width:0"><div class="qtitle"></div><div class="fsum"></div><button class="tipbtn" type="button"></button><div class="tip hidden"></div></div><div class="fchev"></div>';
  head.querySelector(".qtitle").textContent = qTitle(q);
  head.querySelector(".tipbtn").textContent = vt("Hulp bij deze vraag", "Help with this question");
  const tip = head.querySelector(".tip"); tip.textContent = qTip(q);
  if(q.id === "q9"){
    tip.appendChild(document.createTextNode(vt(" Wil je het bespreken met je begeleider? Zet het dan als bespreekpunt bij ‘Voor mijn 1-op-1’ in het menu.", " Want to discuss it with your support worker? Add it as a talking point under ‘For my 1-to-1’ in the menu.")));
    const tl = el("button", "linkbtn more", vt("Naar Voor mijn 1-op-1", "Go to For my 1-to-1")); tl.type = "button"; tl.style.cssText = "display:block;margin-top:6px;font-weight:600";
    tl.onclick = () => { talkTab = "punten"; showView("talk"); }; tip.appendChild(tl);
  }
  head.querySelector(".tipbtn").setAttribute("aria-expanded", "false");
  head.querySelector(".tipbtn").onclick = e => { tip.classList.toggle("hidden"); e.target.textContent = tip.classList.contains("hidden") ? vt("Hulp bij deze vraag", "Help with this question") : vt("Verberg hulp", "Hide help"); e.target.setAttribute("aria-expanded", tip.classList.contains("hidden") ? "false" : "true"); };
  card.appendChild(head);
  if(typeof dbStijlKaart === "function") dbStijlKaart(card, q, i + 1);   // kleur en icoon per vraag (dag-stijl.js)

  const ta = document.createElement("textarea");
  ta.value = a.text || "";
  ta.oninput = () => { a.text = ta.value; scheduleSave(); markCard(q); };
  ta.placeholder = vt("Eigen tekst toevoegen…", "Add your own text…");
  ta.setAttribute("aria-label", qTitle(q));

  if(q.type==="free"){
    ta.className = "big";
    ta.placeholder = vt("Schrijf hier over je dag…", "Write about your day here…");
    card.appendChild(ta);
    // groot schrijfscherm: openen bij aantikken, kruisje om terug te gaan
    const fsx = document.createElement("button"); fsx.type = "button"; fsx.className = "fsclose"; fsx.setAttribute("aria-label", vt("Kleiner maken", "Make smaller"));
    fsx.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    head.appendChild(fsx);
    // zelf afvinken
    card.appendChild(klaarKnop(q, a, card, i + 1));
    const vv = window.visualViewport;
    const fit = () => { if(!card.classList.contains("fs")) return;
      const h = vv ? vv.height : window.innerHeight, t = vv ? vv.offsetTop : 0;
      card.style.height = h + "px"; card.style.top = t + "px"; };
    const openFs = () => {
      if(card.classList.contains("fs")) return;
      card.classList.remove("fold");
      card.classList.add("fs"); document.body.classList.add("fsopen"); fit();
      if(vv){ vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); }
      setTimeout(() => { fit(); ta.scrollTop = ta.scrollHeight; }, 350);
    };
    const closeFs = () => {
      card.classList.remove("fs"); document.body.classList.remove("fsopen");
      card.style.height = ""; card.style.top = "";
      if(vv){ vv.removeEventListener("resize", fit); vv.removeEventListener("scroll", fit); }
      ta.blur(); markCard(q);
      setTimeout(() => card.scrollIntoView({block:"center", behavior:"smooth"}), 50);
    };
    ta.addEventListener("focus", openFs);
    fsx.addEventListener("pointerdown", e => e.preventDefault());
    fsx.onclick = e => { e.stopPropagation(); closeFs(); };
    card.addEventListener("keydown", e => { if(e.key === "Escape" && card.classList.contains("fs")){ e.preventDefault(); closeFs(); } });
  }
  else if(q.type==="scale"){
    const sc = document.createElement("div"); sc.className="scale";
    const detail = document.createElement("div");
    const showDetail = () => detail.classList.toggle("hidden", q.detailOn.indexOf(a.level)<0);
    q.opts.forEach(([val,lab,labEn])=>{
      const b=document.createElement("button"); b.type="button"; b.textContent=vt(lab, labEn || lab);
      b._paint = ()=>{ b.classList.toggle("on", a.level===val); b.classList.toggle("warn", q.detailOn.indexOf(val)>=0); };
      b._paint();
      b.onclick=()=>{
        a.level = a.level===val ? "" : val;
        sc.querySelectorAll("button").forEach(x=>x._paint());
        showDetail();
        scheduleSave(); markCard(q);
      };
      sc.appendChild(b);
    });
    card.appendChild(sc);
    showDetail();
    if(q.id === "q5" || q.id === "q6"){
      const s = el("button", "linkbtn more", vt("Is het zwaar? Open mijn noodplan", "Is it hard? Open my emergency plan")); s.type = "button";
      s.style.cssText = "margin-top:12px;color:var(--warm-text);font-weight:600";
      s.onclick = () => showView("sos");
      detail.appendChild(s);
    }
    detail.appendChild(buildRows(q, ta));
    if((q.id === "q3" || q.id === "q5" || q.id === "q6") && typeof gsVanuitDag === "function"){
      const g = el("button", "linkbtn more", vt("Maak hier een G-schema van", "Turn this into an ABC diary")); g.type = "button";
      g.style.cssText = "display:block;margin-top:12px;font-weight:600";
      g.onclick = () => gsVanuitDag(q);
      detail.appendChild(g);
    }
    card.appendChild(detail);
    card.appendChild(ta);
    attachView(q, ta, card);
  }
  else if(q.type==="score"){
    const sc = document.createElement("div"); sc.className="score";
    const scoreRx = SCORE_RX;
    for(let n=1;n<=10;n++){
      const b=document.createElement("button"); b.type="button"; b.textContent=n; if(n<=5) b.dataset.low="1"; if(n===6) b.dataset.mid="1";
      if(String(n)===entry.cijfer) b.classList.add("on");
      b.onclick=()=>{
        entry.cijfer = entry.cijfer===String(n) ? "" : String(n);
        sc.querySelectorAll("button").forEach(x=>x.classList.toggle("on", x.textContent===entry.cijfer));
        const lines = ta.value ? ta.value.split("\n") : [];
        const j = lines.findIndex(l => scoreRx.test(l));
        if(entry.cijfer){ const s = vt("Ik geef deze dag een ", "I give this day a ") + entry.cijfer + "."; if(j>=0) lines[j] = s; else lines.unshift(s); }
        else if(j>=0) lines.splice(j,1);
        ta.value = lines.join("\n"); a.text = ta.value;
        scheduleSave(); markCard(q); };
      sc.appendChild(b);
    }
    card.appendChild(sc);
    card.appendChild(buildRows(q, ta));
    card.appendChild(ta);
    attachView(q, ta, card);
  }
  else {
    card.appendChild(buildRows(q, ta));
    card.appendChild(ta);
    attachView(q, ta, card);
    if(q.type === "open") card.appendChild(klaarKnop(q, a, card, i + 1));
  }
  card.classList.toggle("done", isDone(q));
  if(isDone(q)) setFold(card, q, true);
  head.addEventListener("click", e => {
    if(e.target.closest(".tipbtn") || e.target.closest(".tip") || card.classList.contains("fs")) return;
    if($("questions").classList.contains("stap")) return;
    if(card.classList.contains("fold")) dbLijstAccordeon(card, true);   // open deze, klap de andere in
    else { setFold(card, q, true); card.classList.remove("dbopen"); }
  });
  return card;
}

function addMonthsKey(k, n){
  const d = parseKey(k), y = d.getFullYear(), m = d.getMonth() + n, day = d.getDate();
  const last = new Date(y, m + 1, 0).getDate();
  return keyOf(new Date(y, m, Math.min(day, last)));
}
function addDaysKey(k, n){ const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); }
function milestones(since){
  const list = isEn() ? [
    [1,"24 hours (1 day)","24 hours"],[30,"30 days (1 month)","30 days"],[60,"60 days (2 months)","60 days"],
    [90,"90 days (3 months)","90 days"],[120,"120 days (4 months)","120 days"],[150,"150 days (5 months)","150 days"],
    [180,"180 days (6 months)","180 days"],[270,"270 days (9 months)","270 days"]
  ].map(([n,l,sh]) => ({label: l, short: sh, key: addDaysKey(since, n)})) : [
    [1,"24 uur (1 dag)","24 uur"],[30,"30 dagen (1 maand)","30 dagen"],[60,"60 dagen (2 maanden)","60 dagen"],
    [90,"90 dagen (3 maanden)","90 dagen"],[120,"120 dagen (4 maanden)","120 dagen"],[150,"150 dagen (5 maanden)","150 dagen"],
    [180,"180 dagen (6 maanden)","180 dagen"],[270,"270 dagen (9 maanden)","270 dagen"]
  ].map(([n,l,sh]) => ({label: l, short: sh, key: addDaysKey(since, n)}));
  list.push({label: vt("18 maanden (1,5 jaar)", "18 months (1.5 years)"), short: vt("18 maanden", "18 months"), key: addMonthsKey(since, 18)});
  for(let y=1; y<=60; y++){ const l = y===1 ? vt("1 jaar", "1 year") : y + vt(" jaar", " years"); list.push({label: l, short: l, key: addMonthsKey(since, 12*y)}); }
  return list.sort((a,b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
}
let msOpen = false;
$("msDoneBtn").onclick = () => { msOpen = !msOpen; renderMilestones(); };
function renderMilestones(){
  const box = $("msBox"), cel = $("msCelebrate");
  if(!settings.since || curKey < settings.since){
    cel.classList.add("hidden"); box.classList.remove("hidden");
    $("msNext").textContent = settings.since ? vt("Mijlpalen beginnen vanaf je cleandatum.", "Milestones start from your clean date.") : vt("Mijlpalen: vul bij ‘Instellingen’ je cleandatum in, dan zie je hier je mijlpalen.", "Milestones: enter your clean date under ‘Settings’ and your milestones will appear here.");
    $("msBar").parentNode.classList.add("hidden"); $("msDone").classList.add("hidden"); $("msDoneBtn").classList.add("hidden");
    return;
  }
  $("msBar").parentNode.classList.remove("hidden");
  const list = milestones(settings.since);
  const today = list.find(m => m.key === curKey);
  cel.classList.toggle("hidden", !today);
  // tik op de felicitatiekaart → mijlpaal-overzicht (mijlpaal.js)
  cel.onclick = today ? () => openMijlpaal(today.key) : null;
  cel.onkeydown = today ? e => { if(e.key === "Enter" || e.key === " "){ e.preventDefault(); openMijlpaal(today.key); } } : null;
  if(today){
    $("msCelTitle").textContent = today.label + vt(" clean / nuchter!", " clean / sober!");
    $("msCelText").textContent = isEn()
      ? (curKey === todayKey() ? "Today" : "On this day") + " you are " + today.label + " sober/clean. Congratulations, be proud of yourself."
      : (curKey === todayKey() ? "Vandaag" : "Op deze dag") + " ben je " + today.label + " nuchter/clean. Gefeliciteerd, wees trots op jezelf.";
  }
  const done = list.filter(m => m.key <= curKey);
  const next = list.find(m => m.key > curKey);
  box.classList.remove("hidden");
  if(next){
    const prevKey = done.length ? done[done.length-1].key : settings.since;
    const left = Math.round((parseKey(next.key) - parseKey(curKey)) / 864e5);
    const span = Math.round((parseKey(next.key) - parseKey(prevKey)) / 864e5) || 1;
    $("msNext").textContent = isEn()
      ? "Next milestone: " + next.label + " — " + left + (left===1 ? " day" : " days") + " to go (" + shortDate(next.key) + ")"
      : "Volgende mijlpaal: " + next.label + " — nog " + left + (left===1 ? " dag" : " dagen") + " (" + shortDate(next.key) + ")";
    $("msBar").style.width = Math.max(2, Math.min(100, (1 - left/span) * 100)) + "%";
  }
  const btn = $("msDoneBtn"), listEl = $("msDone");
  btn.classList.toggle("hidden", !done.length);
  btn.textContent = (msOpen ? "▾ " : "▸ ") + vt("Behaald (", "Achieved (") + done.length + ")";
  listEl.classList.toggle("hidden", !msOpen || !done.length);
  listEl.innerHTML = "";
  done.forEach(m => {
    const r = document.createElement("div");
    r.style.cssText = "display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-top:1px solid var(--line);font-size:calc(15px*var(--ts))";
    const a = document.createElement("span"); a.textContent = "✓ " + m.label; a.style.fontWeight = "600";
    const b = document.createElement("span"); b.textContent = shortDate(m.key); b.style.color = "var(--muted)";
    r.appendChild(a); r.appendChild(b); listEl.appendChild(r);
  });
}
function renderInfo(){
  applyTheme(settings.theme);
  if(pickModus === null) pasModusToe(settings.modus);
  if(pickTekst === null) pasTekstToe(settings.tekstgrootte);
  renderMilestones();
  if(settings.since && curKey >= settings.since){ $("msDoneBtn").classList.add("hidden"); $("msDone").classList.add("hidden"); }  // behaalde mijlpalen: zie keytags / mijlpaal-overzicht
  renderKeytags();
  // dagen clean op de startpagina (die gaat altijd over vandaag)
  const d = daysClean(todayKey());
  $("homeDagen").textContent = d===null ? "" : aantal(d, "dag", "dagen", "day", "days") + " clean";
  $("homeDagen").classList.toggle("hidden", d===null);
  if(d !== null && d > 1 && !countedUp && curKey === todayKey()){ countedUp = true; countUp($("homeDagen"), d); }
  const ingesteld = !!(settings.naam || settings.since);
  $("openSettings").textContent = ingesteld ? vt("Gegevens wijzigen", "Change details") : vt("Gegevens instellen (eenmalig)", "Set up your details (one time)");
  $("openSettings").classList.toggle("hidden", ingesteld);
}

let countedUp = false;
function countUp(elx, to){
  if(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const fmt = n => aantal(n, "dag", "dagen", "day", "days") + " clean";
  elx.textContent = fmt(0);
  const go = () => {
    if(document.getElementById("splash")){ setTimeout(go, 200); return; }
    const t0 = performance.now(), dur = Math.min(1600, 600 + to * 2);
    const f = now => { const p = Math.min(1, (now - t0) / dur), k = 1 - Math.pow(1 - p, 3);
      if(elx.textContent.indexOf(vt("dag", "day")) < 0) return;
      elx.textContent = fmt(Math.round(to * k)); if(p < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  };
  setTimeout(go, 250);
}
function renderGreeting(){
  const g = $("greet"); if(!g) return;
  g.innerHTML = "";
  const h = (typeof ochKlok === "function" ? ochKlok() : new Date()).getHours();
  const word = isEn() ? (h < 6 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening")
    : (h < 6 ? "Goedenacht" : h < 12 ? "Goedemorgen" : h < 18 ? "Goedemiddag" : "Goedenavond");
  const night = h < 6 || h >= 18;
  const NS = "http://www.w3.org/2000/svg";
  const sv = document.createElementNS(NS, "svg"); sv.setAttribute("viewBox", "0 0 32 32"); sv.setAttribute("aria-hidden", "true");
  const mk = (t, a) => { const n = document.createElementNS(NS, t); Object.keys(a).forEach(k => n.setAttribute(k, a[k])); sv.appendChild(n); };
  if(night){
    mk("path", {d: "M21 5a11 11 0 1 0 6 18A9 9 0 0 1 21 5z", fill: "#f4b45f"});
    mk("circle", {cx: 25, cy: 7, r: 1.2, fill: "#f4b45f"}); mk("circle", {cx: 28, cy: 13, r: .9, fill: "#f4b45f"});
  } else {
    mk("circle", {cx: 16, cy: 16, r: 6, fill: "#f4b45f"});
    for(let i = 0; i < 8; i++){ const a = i * Math.PI / 4; mk("line", {x1: (16 + 9.5 * Math.cos(a)).toFixed(1), y1: (16 + 9.5 * Math.sin(a)).toFixed(1), x2: (16 + 13 * Math.cos(a)).toFixed(1), y2: (16 + 13 * Math.sin(a)).toFixed(1), stroke: "#f4b45f", "stroke-width": 2.6, "stroke-linecap": "round"}); }
  }
  g.appendChild(sv);
  const dt = $("homeDatum"); if(dt) dt.textContent = longDay(todayKey());
  const sky = $("sky"); if(sky) sky.dataset.tod = h < 6 ? "nacht" : h < 12 ? "ochtend" : h < 18 ? "middag" : h < 22 ? "avond" : "nacht";
  if(typeof renderDagboog === "function") renderDagboog();
  const first = (settings.naam || "").trim().split(/\s+/)[0];
  g.appendChild(document.createTextNode(word + (first ? ", " + first : "")));
}
function render(){
  pasTaalToe();
  renderGreeting();
  renderOchtendRij();
  $("dateLabel").textContent = niceDate(curKey);
  $("nextDay").disabled = curKey >= todayKey();
  renderInfo();
  renderPlan();
  renderGoalsMini();
  renderReviewBanner(); renderBackupReminder();
  renderMeetToday();
  renderGreetingWf();
  if(typeof renderJft === "function") try{ renderJft(); }catch(e){}
  const qs = $("questions"); qs.innerHTML="";
  if(typeof buildSlaapKaart === "function") qs.appendChild(buildSlaapKaart());   // slaap.js: vast blok bovenaan
  const ochKaart = buildOchtendKaart(); if(ochKaart) qs.appendChild(ochKaart);   // alleen op dagen met een ochtendvoornemen
  QUESTIONS.forEach((q,i)=>qs.appendChild(buildQuestion(q,i)));
  // het grote schrijfscherm (vraag 1) bestaat na opnieuw tekenen niet meer: pagina niet laten vastzitten
  if(!document.querySelector(".card.fs")) document.body.classList.remove("fsopen");
  renderStap();
  updateProgress();
  if(typeof renderHome === "function") renderHome();
  if(typeof renderExtra === "function") renderExtra();   // extra-vragen.js
}
function updateProgress(){
  const n = QUESTIONS.filter(isDone).length;
  $("summaryBtn").classList.toggle("notyet", n < QUESTIONS.length);
  $("progText").textContent = n + vt(" van ", " of ") + QUESTIONS.length + vt(" vragen", " questions");
  $("progBar").style.width = (n/QUESTIONS.length*100)+"%";
  const T = QUESTIONS.length;
  $("progArc").setAttribute("stroke-dashoffset", (113.1 * (1 - n / T)).toFixed(1));
  $("progNum").textContent = n;
  $("progRing").classList.toggle("full", n === T);
  if(typeof renderDbKnop === "function") renderDbKnop();
  renderStapKop();
}

$("prevDay").onclick = () => { const d=parseKey(curKey); d.setDate(d.getDate()-1); loadDay(keyOf(d)); window.scrollTo(0,0); };
$("nextDay").onclick = () => { const d=parseKey(curKey); d.setDate(d.getDate()+1); const k=keyOf(d); if(k<=todayKey()){ loadDay(k); window.scrollTo(0,0);} };

// ---------- dagbeschouwing: vraag voor vraag (optioneel, naast "Alles tegelijk") ----------
// settings.dagweergave = "stap" of "lijst". Niet ingesteld: nieuwe gebruikers (nog geen opgeslagen dagen) krijgen "stap", wie al dagen heeft houdt "lijst".
// De vraagkaarten zijn dezelfde als in de lijst (buildQuestion); er verandert niets aan het opslaan. Alleen welke kaart zichtbaar is.
let stapNu = 0, stapDag = "";
function stapModus(){
  let v = settings.dagweergave;
  if(v !== "stap" && v !== "lijst"){
    v = local.days().some(e => e && e.updated) ? "lijst" : "stap";
    settings.dagweergave = v; local.set("settings", settings);   // vastleggen, zodat de weergave niet verspringt zodra je de eerste antwoorden invult
  }
  return v;
}
const stapKaarten = () => Array.from($("questions").children);
function stapEersteOpen(){
  const k = stapKaarten(), i = k.findIndex(c => !c.classList.contains("done"));
  return i < 0 ? Math.max(0, k.length - 1) : i;
}
function renderStap(){
  const qs = $("questions"), stap = stapModus() === "stap";
  qs.classList.toggle("stap", stap);
  $("dwStap").classList.toggle("on", stap); $("dwStap").setAttribute("aria-pressed", stap ? "true" : "false");
  $("dwLijst").classList.toggle("on", !stap); $("dwLijst").setAttribute("aria-pressed", stap ? "false" : "true");
  $("stapKop").classList.toggle("hidden", !stap); $("stapNav").classList.toggle("hidden", !stap);
  const k = stapKaarten();
  dbBalk(stap);
  if(!stap){
    k.forEach(c => { c.classList.remove("stapweg"); c.removeAttribute("data-nr"); });
    // alles tegelijk: één vraag open (de eerste die nog niet klaar is), de rest ingeklapt tot een korte regel (dag-stijl.js)
    dbLijstAccordeon(null);
    return;
  }
  if(stapDag !== curKey){ stapDag = curKey; stapNu = stapEersteOpen(); }
  stapNu = Math.max(0, Math.min(k.length - 1, stapNu));
  k.forEach(c => c.classList.remove("fold"));   // vragen die al klaar waren, zijn bij het bouwen ingeklapt: in deze weergave nooit
  k.forEach((c, i) => { c.classList.toggle("stapweg", i !== stapNu); if(c.dataset.q) c.dataset.nr = String(QUESTIONS.findIndex(q => q.id === c.dataset.q) + 1); else c.removeAttribute("data-nr"); });
  renderStapKop();
}
function renderStapKop(){
  const qs = $("questions"); if(!qs || !qs.classList.contains("stap")) return;
  const k = stapKaarten(), kop = $("stapSeg"); if(!kop) return;
  kop.innerHTML = dbBoog(k, stapNu);   // zonneboog (dag-stijl.js); tik = alle vragen
  const nu = k[stapNu], vraagNr = nu && nu.dataset.q ? QUESTIONS.findIndex(q => q.id === nu.dataset.q) + 1 : 0, st = nu && DB_STIJL[nu.dataset.q];
  $("stapTeller").textContent = vraagNr ? vt("Vraag " + vraagNr + " van " + QUESTIONS.length, "Question " + vraagNr + " of " + QUESTIONS.length) + (st ? " · " + vt(st.t[0], st.t[1]) : "") : nu && nu.classList.contains("slaapkaart") ? vt("Slaap", "Sleep") : vt("Ochtend", "Morning");
  const laatste = stapNu >= k.length - 1;
  $("stapVorige").disabled = stapNu <= 0;
  $("stapVolgende").textContent = laatste ? vt("Afronden", "Finish") : vt("Volgende ›", "Next ›");
  dbBalk(true);
}
function stapNaar(i, zonderScroll){
  const k = stapKaarten(); if(!k.length) return;
  stapNu = Math.max(0, Math.min(k.length - 1, i));
  k.forEach((c, j) => c.classList.toggle("stapweg", j !== stapNu));
  const c = k[stapNu]; c.classList.remove("fadein"); void c.offsetWidth; c.classList.add("fadein");
  renderStapKop();
  if(!zonderScroll) window.scrollTo(0, 0);
}
function stapNaarKaart(card){ if($("questions").classList.contains("stap")){ const i = stapKaarten().indexOf(card); if(i >= 0) stapNaar(i); } }
function stapVolgendeNa(card){   // vraag afgevinkt: rustig door naar de volgende
  const qs = $("questions"); if(!qs.classList.contains("stap")) return;
  const k = stapKaarten(), i = k.indexOf(card);
  if(i >= 0 && i === stapNu && i < k.length - 1) setTimeout(() => { if(stapNu === i) stapNaar(i + 1); }, 650);
}
$("stapVorige").onclick = () => stapNaar(stapNu - 1);
$("stapVolgende").onclick = () => { if(stapNu >= stapKaarten().length - 1) $("summaryBtn").click(); else stapNaar(stapNu + 1); };
function zetDagweergave(v){ settings.dagweergave = v; stapDag = ""; renderStap(); saveSettingsNow(); window.scrollTo(0, 0); }
$("dwStap").onclick = () => zetDagweergave("stap");
$("dwLijst").onclick = () => zetDagweergave("lijst");
// vegen naar links/rechts en pijltoetsen (niet in invoervelden of in een horizontaal scrollende rij)
(function(){
  const qs = $("questions"); let x0 = null, y0 = 0;
  qs.addEventListener("touchstart", e => { x0 = null; if(!qs.classList.contains("stap") || e.touches.length !== 1) return;
    if(e.target.closest("textarea,input,select,.qwrap,.chips,.fs")) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, {passive: true});
  qs.addEventListener("touchend", e => { if(x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
    if(Math.abs(dx) > 70 && Math.abs(dy) < 45) stapNaar(stapNu + (dx < 0 ? 1 : -1)); }, {passive: true});
  document.addEventListener("keydown", e => {
    if(!qs.classList.contains("stap") || $("view-today").classList.contains("hidden") || e.altKey || e.ctrlKey || e.metaKey) return;
    if(e.target.closest && e.target.closest("textarea,input,select,[contenteditable]")) return;
    if(e.key === "ArrowRight" && stapNu < stapKaarten().length - 1) stapNaar(stapNu + 1);
    else if(e.key === "ArrowLeft" && stapNu > 0) stapNaar(stapNu - 1);
  });
})();
