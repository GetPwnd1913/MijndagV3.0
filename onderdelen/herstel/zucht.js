// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- zucht-hulp (in het noodplan en het terugvalpreventieplan) ----------
// Een rustig scherm dat je door een zucht heen helpt, zoals in de verslavingszorg:
//   1. hoe sterk is de zucht (0-10)  2. HALT: honger, boos, eenzaam, moe?  3. de film doorspelen (met je eigen woorden)
//   4. de golf uitzitten (ademhaling + timer)  5. hoe sterk nu + waar was je  6. uitkomst.
// Elk moment wordt bewaard: settings.zucht = [{t, voor, na, halt:[], waar:[], min}] (max 300). Daaruit: zhLeerKaart.
// Als-dan plan bij gevaarlijke situaties: settings.terugval.alsdan = {"feestjes": "ik ga nooit alleen…"} (sleutel = Nederlandse situatie).
const ZH_HALT = [
  {k: "honger", nl: "Honger", en: "Hungry", ic: '<path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M17 21V3c-2.2 0-3.5 2.5-3.5 6.5S15 14 17 14"/>',
   tip: ["Eet of drink iets. Met een lege maag voelt de zucht sterker.", "Eat or drink something. On an empty stomach a craving feels stronger."]},
  {k: "boos", nl: "Boos", en: "Angry", ic: '<path d="M12 21c-4 0-7-2.8-7-6.6 0-3.6 3.2-5.6 3.6-9.4 2.6 1.6 4 4 4.2 6.4 1-1 1.6-2.4 1.6-3.8 2.4 1.8 3.6 4.4 3.6 6.8 0 3.8-2.8 6.6-6 6.6z"/>',
   tip: ["Zeg het hardop tegen iemand of schrijf het op. Doe niets voordat je iemand gesproken hebt.", "Say it out loud to someone or write it down. Do nothing until you have talked to someone."]},
  {k: "eenzaam", nl: "Eenzaam", en: "Lonely", ic: '<circle cx="12" cy="8" r="3.5"/><path d="M5 21a7 7 0 0 1 14 0"/>',
   tip: ["Bel of app iemand van je lijst. Of zoek een meeting op, ook online kan.", "Call or message someone on your list. Or find a meeting, online is fine too."]},
  {k: "moe", nl: "Moe", en: "Tired", ic: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
   tip: ["Ga even liggen of doe rustig aan. Als je moe bent, neem je geen goede beslissingen.", "Lie down for a while or take it easy. When you're tired, you don't make good decisions."]}
];
const ZH_GOLF_ZINNEN = [
  ["Een zucht is als een golf. Hij komt op, wordt hoger en zakt dan weer.", "A craving is like a wave. It rises, gets higher and then falls again."],
  ["Je hoeft niets te doen. Alleen blijven ademen en blijven waar je bent.", "You don't have to do anything. Just keep breathing and stay where you are."],
  ["Waar voel je de zucht in je lijf? In je buik, je borst, je handen? Kijk er alleen naar.", "Where do you feel the craving in your body? Your stomach, your chest, your hands? Just look at it."],
  ["Je bent niet je zucht. Het is een gevoel dat langskomt.", "You are not your craving. It is a feeling passing by."],
  ["De meeste zuchten zijn binnen twintig minuten een stuk zwakker.", "Most cravings are much weaker within twenty minutes."],
  ["Elke minuut dat je blijft zitten, wordt je sterker.", "Every minute you stay put, you get stronger."],
  ["Adem rustig uit. Langer uit dan in, dat kalmeert je lijf.", "Breathe out calmly. Longer out than in, that calms your body."],
  ["Je hoeft het alleen nu te doen. Alleen dit moment.", "You only have to do it now. Just this moment."]
];
const ZH_TIJD = [["ochtend", "'s ochtends", "in the morning"], ["middag", "'s middags", "in the afternoon"], ["avond", "'s avonds", "in the evening"], ["nacht", "'s nachts", "at night"]];
const zhDeel = t => { const u = new Date(t).getHours(); return u >= 6 && u < 12 ? 0 : u >= 12 && u < 18 ? 1 : u >= 18 ? 2 : 3; };
const zhLog = () => Array.isArray(settings.zucht) ? settings.zucht : [];
const zhIc = (pad, size) => { const s = icon("x", size || 22); s.innerHTML = pad; return s; };
const zhKleur = v => "hsl(" + Math.round(145 - v * 14.5) + " 62% 58%)";
const zhWoord = v => v === 0 ? vt("Geen zucht", "No craving") : v <= 3 ? vt("Licht", "Mild") : v <= 6 ? vt("Flink", "Noticeable") : v <= 8 ? vt("Sterk", "Strong") : vt("Heel sterk", "Very strong");
const zhBellers = () => ((settings.sos || {}).contacts || []).filter(c => c.phone);
const zhNaam = c => /^(mijn|my) sponsor$/i.test((c.name || "").trim()) ? vt("mijn sponsor", "my sponsor") : (c.name || fmtPhone(c.phone)).replace(/^(Mijn|My) /, m => m.toLowerCase());
function zhBelKnop(c, cls){ const a = el("a", cls || "zhbel", vt("Bel ", "Call ") + zhNaam(c)); a.href = "tel:" + c.phone.replace(/[^\d+]/g, ""); return a; }

let zh = null;   // de open zucht-hulp
// knop die de zucht-hulp opent (noodplan, rood in "Waar sta ik nu?")
function zhStartKnop(){
  const b = el("button", "zhstart"); b.type = "button";
  const ic = el("span", "zhstartic"); ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/><path d="M2 19.5c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/><path d="M6.5 10C7 6.5 9.6 4 13 4c2.3 0 4 1 5 2.6-1.6-.6-4-.4-5 1.4"/></svg>';
  b.appendChild(ic);
  const t = el("span", "zhstarttx"); t.appendChild(el("b", null, vt("Help me door de zucht heen", "Help me through the craving")));
  t.appendChild(el("small", null, vt("Stap voor stap, in een kwartier. Je hoeft niets voor te bereiden.", "Step by step, in about fifteen minutes. No preparation needed.")));
  b.appendChild(t); b.appendChild(el("span", "zhstartpijl", "›"));
  b.onclick = () => zhOpen();
  return b;
}

function zhOpen(){
  if($("zhScherm")) return;
  zh = {stap: 0, voor: 5, na: null, halt: [], waar: [], min: 10, film: 0, t: Date.now(), golfStart: 0, klok: null, lock: null, bewaard: false, terug: document.activeElement, eigen: false};
  const ov = el("div", "zhscherm"); ov.id = "zhScherm"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-labelledby", "zhKop");
  const lucht = el("div", "zhlucht"); lucht.setAttribute("aria-hidden", "true");
  let sterren = ""; let z = 11; const r = () => (z = (z * 16807) % 2147483647) / 2147483647;
  for(let i = 0; i < 38; i++) sterren += '<i style="left:' + (r() * 100).toFixed(1) + '%;top:' + (r() * 55).toFixed(1) + '%;animation-delay:' + (-r() * 5).toFixed(1) + 's"></i>';
  lucht.innerHTML = '<div class="zhsterren">' + sterren + '</div><svg class="zhgolven" viewBox="0 0 1200 200" preserveAspectRatio="none"><path class="g1" d="M0 120 Q150 70 300 120 T600 120 T900 120 T1200 120 T1500 120 T1800 120 T2100 120 T2400 120 V200 H0z"/><path class="g2" d="M0 140 Q150 105 300 140 T600 140 T900 140 T1200 140 T1500 140 T1800 140 T2100 140 T2400 140 V200 H0z"/><path class="g3" d="M0 165 Q150 140 300 165 T600 165 T900 165 T1200 165 T1500 165 T1800 165 T2100 165 T2400 165 V200 H0z"/></svg>';
  ov.appendChild(lucht);
  const inh = el("div", "zhinhoud");
  const boven = el("div", "zhboven");
  const sluit = el("button", "zhrond"); sluit.type = "button"; sluit.appendChild(icon("x", 22)); sluit.setAttribute("aria-label", vt("Sluiten", "Close")); sluit.onclick = zhSluit;
  const stip = el("div", "zhstippen"); stip.setAttribute("aria-hidden", "true"); for(let i = 0; i < 5; i++) stip.appendChild(el("i"));
  boven.appendChild(sluit); boven.appendChild(stip);
  const eerste = zhBellers()[0];
  if(eerste){ const a = zhBelKnop(eerste, "zhbelklein"); a.textContent = ""; a.appendChild(zhIc('<path d="M5 4h3.5l1.6 4.2-2.2 1.4a11 11 0 0 0 6.5 6.5l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z"/>', 18)); a.appendChild(document.createTextNode(vt("Bel", "Call"))); a.setAttribute("aria-label", vt("Bel ", "Call ") + zhNaam(eerste)); boven.appendChild(a); }
  else boven.appendChild(el("span", "zhplek"));
  inh.appendChild(boven);
  inh.appendChild(el("div", "zhstap"));
  ov.appendChild(inh);
  document.body.appendChild(ov);
  document.documentElement.classList.add("zhopen");
  document.addEventListener("keydown", zhToets);
  zhTeken();
  requestAnimationFrame(() => ov.classList.add("aan"));
}
function zhToets(e){ if(e.key === "Escape") zhSluit(); }
function zhStopGolf(){
  if(zh && zh.klok){ clearInterval(zh.klok); zh.klok = null; }
  if(zh && zh.lock){ try{ zh.lock.release(); }catch(e){} zh.lock = null; }
}
async function zhBewaar(){
  if(!zh || zh.bewaard) return;
  zh.bewaard = true;
  const rec = {t: zh.t, voor: zh.voor, na: zh.na, halt: zh.halt.slice(), waar: zh.waar.slice(), min: zh.golfStart ? Math.max(1, Math.round((Date.now() - zh.golfStart) / 60000)) : 0};
  settings.zucht = zhLog().concat([rec]).slice(-300);
  await saveSettingsNow();
}
function zhSluit(){
  const ov = $("zhScherm"); if(!ov || !zh) return;
  zhStopGolf();
  // halverwege gesloten na de eerste vraag: toch bewaren (zonder "na")
  if(!zh.bewaard && zh.stap > 0) zhBewaar();
  document.removeEventListener("keydown", zhToets);
  document.documentElement.classList.remove("zhopen");
  ov.classList.remove("aan"); setTimeout(() => ov.remove(), 450);
  const terug = zh.terug; zh = null;
  if($("sosBox")) renderSos();
  if(typeof renderWerkboek === "function" && $("view-werkboek") && !$("view-werkboek").classList.contains("hidden")) renderWerkboek();
  if(terug && terug.focus && document.contains(terug)) try{ terug.focus(); }catch(e){}
}
function zhNaar(i){ if(zh.stap === 3 && i !== 3) zhStopGolf(); zh.stap = i; zhTeken(); }

// knoppenrij onderaan een stap
function zhKnoppen(hoofd, fn, extra){
  const r = el("div", "zhknoppen");
  const b = el("button", "zhhoofd", hoofd); b.type = "button"; b.onclick = fn; r.appendChild(b);
  if(extra){ const e = el("button", "zhlicht", extra[0]); e.type = "button"; e.onclick = extra[1]; r.appendChild(e); }
  return r;
}
function zhKop(stap, kick, titel, sub){
  stap.appendChild(el("div", "zhkick", kick));
  const h = el("h2", null, titel); h.id = "zhKop"; h.tabIndex = -1; stap.appendChild(h);
  if(sub) stap.appendChild(el("p", "zhsub", sub));
}
// schuif 0-10 met groot getal
function zhSchaal(waarde, zet){
  const w = el("div", "zhschaal");
  const g = el("div", "zhgetal"), n = el("b"), wd = el("span");
  g.appendChild(n); g.appendChild(wd); w.appendChild(g);
  const inp = el("input", "zhschuif"); inp.type = "range"; inp.min = 0; inp.max = 10; inp.step = 1; inp.value = waarde;
  inp.setAttribute("aria-label", vt("Hoe sterk, van 0 tot 10", "How strong, from 0 to 10"));
  const lab = el("div", "zhschaallab"); lab.appendChild(el("span", null, vt("0 · niets", "0 · nothing"))); lab.appendChild(el("span", null, vt("10 · heel sterk", "10 · very strong")));
  const toon = () => { const v = +inp.value; n.textContent = v; wd.textContent = zhWoord(v); w.style.setProperty("--zk", zhKleur(v)); w.style.setProperty("--zp", (v * 10) + "%"); inp.setAttribute("aria-valuetext", v + " · " + zhWoord(v)); };
  inp.oninput = () => { toon(); zet(+inp.value); };
  toon(); w.appendChild(inp); w.appendChild(lab);
  return w;
}

function zhTeken(){
  const ov = $("zhScherm"); if(!ov || !zh) return;
  const oud = ov.querySelector(".zhstap"), stap = el("div", "zhstap");
  ov.querySelectorAll(".zhstippen i").forEach((d, i) => { d.classList.toggle("on", i === Math.min(zh.stap, 4)); d.classList.toggle("af", i < zh.stap); });
  ov.dataset.stap = zh.stap;
  [zhStap0, zhStap1, zhStap2, zhStap3, zhStap4, zhStap5][zh.stap](stap);
  oud.replaceWith(stap);
  ov.querySelector(".zhinhoud").scrollTop = 0; ov.scrollTop = 0;
  requestAnimationFrame(() => { const h = stap.querySelector("h2"); if(h) h.focus({preventScroll: true}); });
}

// 1. hoe sterk
function zhStap0(s){
  zhKop(s, vt("Je bent hier. Goed zo.", "You are here. Good."), vt("Hoe sterk is de zucht nu?", "How strong is the craving right now?"),
    vt("Je hoeft niets te doen. Kijk alleen even hoe sterk hij is. Daarna lopen we samen een paar stappen door.", "You don't have to do anything. Just notice how strong it is. Then we'll go through a few steps together."));
  s.appendChild(zhSchaal(zh.voor, v => { zh.voor = v; hint(); }));
  const h = el("div", "zhhint"); s.appendChild(h);
  const hint = () => {
    h.innerHTML = "";
    if(zh.voor < 8) return;
    h.appendChild(el("p", null, vt("Dat is sterk. Bel eerst iemand als dat kan, en loop de stappen dan samen door.", "That's strong. Call someone first if you can, then go through the steps together.")));
    zhBellers().slice(0, 2).forEach(c => h.appendChild(zhBelKnop(c)));
  };
  hint();
  s.appendChild(zhKnoppen(vt("Verder", "Continue"), () => zhNaar(1)));
}
// 2. HALT
function zhStap1(s){
  zhKop(s, vt("Stap 1 · Wat heb je nodig?", "Step 1 · What do you need?"), vt("Honger, boos, eenzaam of moe?", "Hungry, angry, lonely or tired?"),
    vt("Een zucht komt vaak als je lijf of hoofd iets mist. Tik aan wat bij jou past. Soms is de zucht eigenlijk honger of moeheid.", "A craving often comes when your body or mind is missing something. Tap what fits you. Sometimes the craving is really hunger or tiredness."));
  const grid = el("div", "zhhalt");
  const tips = el("div", "zhtips");
  const tekenTips = () => {
    tips.innerHTML = "";
    ZH_HALT.filter(h => zh.halt.indexOf(h.k) >= 0).forEach(h => {
      const t = el("div", "zhtip"); t.appendChild(zhIc(h.ic, 20));
      const tx = el("div"); tx.appendChild(el("b", null, vt(h.nl, h.en))); tx.appendChild(el("span", null, vt(h.tip[0], h.tip[1])));
      if(h.k === "eenzaam"){ const c = zhBellers()[0]; if(c) tx.appendChild(zhBelKnop(c)); }
      t.appendChild(tx); tips.appendChild(t);
    });
  };
  ZH_HALT.forEach(h => {
    const on = zh.halt.indexOf(h.k) >= 0;
    const b = el("button", "zhhaltknop" + (on ? " on" : "")); b.type = "button"; b.setAttribute("aria-pressed", on ? "true" : "false");
    const ic = el("span", "zhhaltic"); ic.appendChild(zhIc(h.ic, 26)); b.appendChild(ic);
    b.appendChild(el("b", null, vt(h.nl, h.en)));
    b.onclick = () => {
      const j = zh.halt.indexOf(h.k); if(j >= 0) zh.halt.splice(j, 1); else zh.halt.push(h.k);
      const aan = j < 0; b.classList.toggle("on", aan); b.setAttribute("aria-pressed", aan ? "true" : "false"); tekenTips();
    };
    grid.appendChild(b);
  });
  s.appendChild(grid); s.appendChild(tips); tekenTips();
  s.appendChild(zhKnoppen(vt("Verder", "Continue"), () => zhNaar(2), [vt("‹ Terug", "‹ Back"), () => zhNaar(0)]));
}
// 3. de film doorspelen
function zhFilmBeelden(){
  const d = daysClean(todayKey());
  const bal = typeof wbLees === "function" ? ((wbLees().balans || {}).items || {}) : {};
  const kost = (bal.ngebruik || []).slice(0, 6), levert = (bal.vclean || []).slice(0, 6);
  const reden = ((settings.sos || {}).reason || "").trim();
  return [
    {k: vt("Het eerste moment", "The first moment"), t: vt("Stel: je gebruikt nu.", "Imagine: you use now."),
     x: vt("Hoe lang voelt het echt goed? Een kwartier? Een uur? Is het zo fijn als de zucht je belooft?", "How long does it really feel good? Fifteen minutes? An hour? Is it as good as the craving promises?")},
    {k: vt("Vannacht", "Tonight"), t: vt("Je ligt in bed.", "You're lying in bed."),
     x: vt("Wat gaat er door je hoofd? Kun je slapen? Wie probeer je te ontlopen?", "What goes through your mind? Can you sleep? Who are you trying to avoid?")},
    {k: vt("Morgenochtend", "Tomorrow morning"), t: vt("Je wordt wakker.", "You wake up."),
     x: vt("Hoe voel je je? Wie moet je het vertellen?", "How do you feel? Who do you have to tell?") + (d > 0 ? " " + vt("Je teller van " + aantal(d, "dag", "dagen", "day", "days") + " staat weer op nul.", "Your count of " + aantal(d, "dag", "dagen", "day", "days") + " is back to zero.") : "")},
    {k: vt("Over een week", "A week from now"), t: vt("Wat ben je dan kwijt?", "What have you lost by then?"),
     x: kost.length ? vt("Dit schreef je zelf op, toen je helder was:", "You wrote this yourself, when you were clear-headed:") : vt("Denk aan je geld, je mensen, je rust, je vertrouwen en alles wat je hebt opgebouwd.", "Think of your money, your people, your peace, your trust and everything you've built."), tags: kost},
    {k: vt("En als je het niet doet?", "And if you don't?"), t: vt("Morgen word je wakker met een helder hoofd.", "Tomorrow you wake up with a clear head."), licht: true,
     x: reden ? vt("Waarom je clean blijft, in je eigen woorden:", "Why you stay clean, in your own words:") : vt("Trots, rust, en weer een dag erbij. Dat is wat je wint.", "Pride, peace, and another day added. That's what you win."), citaat: reden, tags: levert}
  ];
}
function zhStap2(s){
  const B = zhFilmBeelden(), i = Math.min(zh.film, B.length - 1), b = B[i];
  zhKop(s, vt("Stap 2 · Speel de film door", "Step 2 · Play the tape through"), vt("Kijk verder dan het eerste moment", "Look beyond the first moment"));
  const f = el("div", "zhfilm" + (b.licht ? " licht" : "")); f.setAttribute("aria-live", "polite");
  f.appendChild(el("div", "zhfilmrand"));
  const tx = el("div", "zhfilmtx");
  tx.appendChild(el("div", "zhfilmnr", (i + 1) + " / " + B.length + " · " + b.k));
  tx.appendChild(el("div", "zhfilmt", b.t));
  tx.appendChild(el("p", null, b.x));
  if(b.citaat) tx.appendChild(el("blockquote", null, b.citaat));
  if(b.tags && b.tags.length){ const w = el("div", "zhtags"); b.tags.forEach(t => w.appendChild(el("span", null, tvCap(tvT(t))))); tx.appendChild(w); }
  f.appendChild(tx); f.appendChild(el("div", "zhfilmrand"));
  s.appendChild(f);
  const laatste = i === B.length - 1;
  s.appendChild(zhKnoppen(laatste ? vt("Verder", "Continue") : vt("Volgend beeld ›", "Next scene ›"), () => { if(laatste) zhNaar(3); else { zh.film++; zhTeken(); } },
    [vt("‹ Terug", "‹ Back"), () => { if(i > 0){ zh.film--; zhTeken(); } else zhNaar(1); }]));
}
// 4. de golf uitzitten
function zhStap3(s){
  zhKop(s, vt("Stap 3 · Laat de golf voorbijgaan", "Step 3 · Let the wave pass"), vt("Adem mee met de cirkel", "Breathe along with the circle"));
  const tijden = el("div", "zhtijden"); tijden.setAttribute("role", "group"); tijden.setAttribute("aria-label", vt("Hoe lang?", "How long?"));
  const adem = el("div", "zhadem"); adem.setAttribute("aria-hidden", "true");
  adem.appendChild(el("i", "r1")); adem.appendChild(el("i", "r2")); const kern = el("div", "zhkern"); adem.appendChild(kern);
  const woord = el("div", "zhademwoord"), klok = el("div", "zhklok");
  kern.appendChild(woord); kern.appendChild(klok);
  const zin = el("p", "zhgolfzin"); zin.setAttribute("aria-live", "polite");
  [5, 10, 15].forEach(m => {
    const b = el("button", "zhtijd" + (zh.min === m ? " on" : ""), m + " min"); b.type = "button"; b.setAttribute("aria-pressed", zh.min === m ? "true" : "false");
    b.onclick = () => { zh.min = m; zh.golfStart = Date.now(); tijden.querySelectorAll("button").forEach(x => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); }); tik(); };
    tijden.appendChild(b);
  });
  s.appendChild(tijden); s.appendChild(adem); s.appendChild(zin);
  const knoppen = zhKnoppen(vt("Verder", "Continue"), () => zhNaar(4));
  s.appendChild(knoppen);
  if(!zh.golfStart) zh.golfStart = Date.now();
  adem.style.animationDelay = "0s";
  let laatsteZin = -1, klaar = false;
  const tik = () => {
    if(!zh || zh.stap !== 3) return;
    const t = (Date.now() - zh.golfStart) / 1000, rest = Math.max(0, zh.min * 60 - t);
    // 10 tellen: 4 in, 6 uit (zelfde als de css-animatie)
    woord.textContent = (t % 10) < 4 ? vt("Adem in", "Breathe in") : vt("Adem uit", "Breathe out");
    klok.textContent = Math.floor(rest / 60) + ":" + String(Math.floor(rest % 60)).padStart(2, "0");
    const zi = Math.floor(t / 25) % ZH_GOLF_ZINNEN.length;
    if(zi !== laatsteZin){ laatsteZin = zi; zin.classList.remove("in"); void zin.offsetWidth; zin.textContent = vt(ZH_GOLF_ZINNEN[zi][0], ZH_GOLF_ZINNEN[zi][1]); zin.classList.add("in"); }
    if(rest <= 0 && !klaar){
      klaar = true; adem.classList.add("stil");
      woord.textContent = vt("Klaar", "Done"); zin.textContent = vt("De tijd is om. Je hebt het volgehouden. Hoe is het nu?", "Time's up. You stuck with it. How is it now?");
      try{ if(navigator.vibrate) navigator.vibrate([120, 80, 120]); }catch(e){}
    } else if(rest > 0 && klaar){ klaar = false; adem.classList.remove("stil"); }
  };
  zhStopGolf();
  zh.klok = setInterval(tik, 250); tik();
  try{ if(navigator.wakeLock) navigator.wakeLock.request("screen").then(l => { if(zh && zh.stap === 3) zh.lock = l; else l.release(); }).catch(() => {}); }catch(e){}
}
// 5. hoe sterk nu + waar was je
function zhStap4(s){
  if(zh.na === null) zh.na = zh.voor;
  zhKop(s, vt("Stap 4 · Even terugkijken", "Step 4 · Looking back"), vt("Hoe sterk is hij nu?", "How strong is it now?"),
    vt("Eerst was het een " + zh.voor + ".", "At first it was a " + zh.voor + "."));
  s.appendChild(zhSchaal(zh.na, v => { zh.na = v; }));
  s.appendChild(el("div", "zhlabel", vt("Waar was je, of wat ging eraan vooraf? (mag je overslaan)", "Where were you, or what came before? (you can skip this)")));
  const chips = el("div", "zhchips");
  const eigen = typeof tvGet === "function" ? tvGet("situaties") : [];
  const basis = eigen.length ? eigen : (TV_LIJSTEN.situaties || []).map(p => p[0]).slice(0, 9);
  const teken = () => {
    chips.innerHTML = "";
    basis.concat(zh.waar.filter(x => basis.indexOf(x) < 0)).forEach(w => {
      const on = zh.waar.indexOf(w) >= 0;
      const b = el("button", "zhchip" + (on ? " on" : ""), tvCap(tvT(w))); b.type = "button"; b.setAttribute("aria-pressed", on ? "true" : "false");
      b.onclick = () => { const j = zh.waar.indexOf(w); if(j >= 0) zh.waar.splice(j, 1); else zh.waar.push(w); teken(); };
      chips.appendChild(b);
    });
    if(zh.eigen){
      const f = el("div", "zhinvoer"); const inp = el("input"); inp.placeholder = vt("Typ het zelf…", "Type it yourself…"); inp.setAttribute("aria-label", vt("Eigen situatie", "Own situation"));
      const ok = el("button", "zhchip on", vt("Toevoegen", "Add")); ok.type = "button";
      const doe = () => { const v = inp.value.trim().replace(/\s+/g, " "); if(v){ const val = v.charAt(0).toLowerCase() + v.slice(1); if(zh.waar.indexOf(val) < 0) zh.waar.push(val); } zh.eigen = false; teken(); };
      ok.onclick = doe; inp.onkeydown = e => { if(e.key === "Enter"){ e.preventDefault(); doe(); } };
      f.appendChild(inp); f.appendChild(ok); chips.appendChild(f); requestAnimationFrame(() => inp.focus());
    } else { const p = el("button", "zhchip plus", vt("+ Eigen", "+ Own")); p.type = "button"; p.onclick = () => { zh.eigen = true; teken(); }; chips.appendChild(p); }
  };
  teken(); s.appendChild(chips);
  s.appendChild(zhKnoppen(vt("Bewaren", "Save"), () => { zhBewaar(); zhNaar(5); }, [vt("‹ Nog even de golf", "‹ A bit more of the wave"), () => zhNaar(3)]));
}
// 6. uitkomst
function zhStap5(s){
  const v = zh.voor, n = zh.na === null ? v : zh.na, gezakt = n < v;
  const g = el("div", "zhuitkomst");
  const pijl = el("div", "zhvannaar");
  const b1 = el("b", null, String(v)); b1.style.color = zhKleur(v);
  const b2 = el("b", null, String(n)); b2.style.color = zhKleur(n);
  pijl.appendChild(b1); pijl.appendChild(el("span", null, "→")); pijl.appendChild(b2);
  g.appendChild(pijl); s.appendChild(g);
  if(gezakt){
    zhKop(s, vt("Bewaard", "Saved"), vt("De golf is gezakt. Dat heb jij gedaan.", "The wave has eased. You did that."),
      vt("Onthoud dit gevoel: een zucht gaat voorbij, ook als het even niet zo voelt. Elke keer dat je dit doet, wordt het makkelijker.", "Remember this feeling: a craving passes, even when it doesn't feel that way. Every time you do this, it gets easier."));
  } else {
    zhKop(s, vt("Bewaard", "Saved"), vt("Hij is nog sterk. Blijf er niet alleen mee.", "It's still strong. Don't stay alone with it."),
      vt("Dat is niet erg en het zegt niets over jou. Bel nu iemand, of ga naar een plek waar je veilig bent.", "That's okay and it says nothing about you. Call someone now, or go to a place where you're safe."));
    const bl = el("div", "zhbellijst"); zhBellers().slice(0, 3).forEach(c => bl.appendChild(zhBelKnop(c))); if(bl.children.length) s.appendChild(bl);
  }
  // wat je eerder liet zien
  const log = zhLog().filter(x => x.na !== null && x.na !== undefined);
  if(log.length >= 2){
    const zakte = log.filter(x => x.na < x.voor).length;
    s.appendChild(el("p", "zhbewijs", vt("Van je " + log.length + " zuchtmomenten zakte de zucht " + zakte + " keer. Dat is je eigen bewijs.", "Of your " + log.length + " craving moments, the craving eased " + zakte + " times. That is your own proof.")));
  }
  const r = el("div", "zhknoppen");
  const k = el("button", "zhhoofd", vt("Klaar", "Done")); k.type = "button"; k.onclick = zhSluit; r.appendChild(k);
  if(!gezakt){
    const rd = el("button", "zhlicht", vt("Open rood in mijn plan", "Open red in my plan")); rd.type = "button";
    rd.onclick = () => { zhSluit(); showView("sos"); tvOpen = "rood"; tvZetKleur("rood"); renderSos(); requestAnimationFrame(() => { const p = document.querySelector("#sosBox .tvnu"); if(p) p.scrollIntoView({block: "start", behavior: "smooth"}); }); };
    r.appendChild(rd);
  } else {
    const nog = el("button", "zhlicht", vt("Nog een keer de golf", "The wave once more")); nog.type = "button";
    nog.onclick = () => { zh.golfStart = Date.now(); zh.bewaard = false; zh.t = Date.now(); zh.voor = n; zh.na = null; zhNaar(3); };
    r.appendChild(nog);
  }
  s.appendChild(r);
}

// ---- wat je zuchtmomenten je leren (noodplan en plan) ----
function zhLeerKaart(){
  const log = zhLog(); if(!log.length) return null;
  const c = el("div", "card zhleer");
  c.appendChild(el("div", "qtitle", vt("Wat je zuchtmomenten je leren", "What your craving moments teach you")));
  const af = log.filter(x => x.na !== null && x.na !== undefined);
  const gem = k => af.length ? Math.round(af.reduce((a, x) => a + x[k], 0) / af.length * 10) / 10 : 0;
  const sub = vt("Je hebt " + aantal(log.length, "keer", "keer", "time", "times") + " een zucht doorstaan met de zucht-hulp.", "You've got through a craving " + aantal(log.length, "keer", "keer", "time", "times") + " with the craving help.");
  const n = note(sub); n.style.marginTop = "4px"; c.appendChild(n);
  if(af.length){
    const st = el("div", "zhleerstat");
    const a = el("div"); a.appendChild(el("b", null, String(gem("voor")).replace(".", isEn() ? "." : ","))); a.appendChild(el("small", null, vt("gemiddeld ervoor", "average before"))); st.appendChild(a);
    st.appendChild(el("span", "zhleerpijl", "→"));
    const b = el("div", "na"); b.appendChild(el("b", null, String(gem("na")).replace(".", isEn() ? "." : ","))); b.appendChild(el("small", null, vt("gemiddeld erna", "average after"))); st.appendChild(b);
    c.appendChild(st);
    // laatste 10 momenten: balkje ervoor (licht) en erna (vol)
    const g = el("div", "zhgrafiek"); g.setAttribute("role", "img");
    const laatst = af.slice(-10);
    g.setAttribute("aria-label", vt("De laatste " + laatst.length + " zuchtmomenten: ", "The last " + laatst.length + " craving moments: ") + laatst.map(x => x.voor + "→" + x.na).join(", "));
    laatst.forEach(x => {
      const k = el("div", "zhkolom");
      const p = el("div", "zhpaar");
      const v = el("i", "v"); v.style.height = (x.voor * 10) + "%";
      const nn = el("i", "n"); nn.style.height = Math.max(4, x.na * 10) + "%"; nn.style.background = zhKleur(x.na);
      p.appendChild(v); p.appendChild(nn); k.appendChild(p);
      k.appendChild(el("small", null, new Date(x.t).toLocaleDateString(locale(), {day: "numeric", month: "numeric"})));
      g.appendChild(k);
    });
    c.appendChild(g);
    const leg = el("div", "zhlegenda"); leg.appendChild(el("span", "v", vt("ervoor", "before"))); leg.appendChild(el("span", "n", vt("erna", "after"))); c.appendChild(leg);
  }
  // patronen: HALT, moment van de dag, situaties
  const tel = lijst => { const m = {}; lijst.forEach(x => m[x] = (m[x] || 0) + 1); return Object.keys(m).sort((a, b) => m[b] - m[a]); };
  const halt = tel(log.reduce((a, x) => a.concat(x.halt || []), []));
  const dagdeel = tel(log.map(x => String(zhDeel(x.t))));
  const waar = tel(log.reduce((a, x) => a.concat(x.waar || []), []));
  const pat = el("div", "zhpatronen");
  const regel = (pad, kop, items) => { if(!items.length) return; const r = el("div", "zhpatroon"); r.appendChild(zhIc(pad, 20)); const t = el("div"); t.appendChild(el("small", null, kop)); const w = el("div", "tvtags"); items.forEach(i => w.appendChild(el("span", "tvtag", i))); t.appendChild(w); r.appendChild(t); pat.appendChild(r); };
  regel('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', vt("Meestal", "Usually"), dagdeel.slice(0, 2).map(d => vt(ZH_TIJD[d][1], ZH_TIJD[d][2])));
  regel('<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>', vt("Vaak als ik dit voel", "Often when I feel"), halt.slice(0, 3).map(k => { const h = ZH_HALT.find(x => x.k === k); return h ? vt(h.nl, h.en) : k; }));
  regel('<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17v.5"/>', vt("Vaak bij", "Often with"), waar.slice(0, 3).map(w => tvCap(tvT(w))));
  if(pat.children.length){ c.appendChild(pat); const t = note(vt("Neem deze patronen mee in je plan bij oranje en in je als-dan plan.", "Take these patterns into your plan under orange and into your if-then plan.")); t.style.marginTop = "10px"; c.appendChild(t); }
  return c;
}

// ---- als-dan plan bij gevaarlijke situaties (opdracht "Gevaarlijke situaties") ----
const zhAlsDanData = () => ((settings.terugval || {}).alsdan) || {};
// alleen situaties die nog gekozen zijn
const zhAlsDanLijst = () => (typeof tvGet === "function" ? tvGet("situaties") : []).map(s => [s, (zhAlsDanData()[s] || "").trim()]);
let zhAlsDanDoos = null, zhAlsDanSleutel = "";
function zhAlsDan(){
  const w = el("div", "zhalsdan"); zhAlsDanDoos = w; zhAlsDanSleutel = "";
  zhAlsDanVernieuw(true);
  return w;
}
function zhAlsDanVernieuw(nieuw){
  const w = zhAlsDanDoos; if(!w || (!nieuw && !document.contains(w))) return;
  const sits = typeof tvGet === "function" ? tvGet("situaties") : [], sl = sits.join("|") + "|" + (isEn() ? "en" : "nl");
  if(sl === zhAlsDanSleutel) return;   // niet opnieuw tekenen tijdens het typen
  zhAlsDanSleutel = sl; w.innerHTML = "";
  w.appendChild(el("div", "label", vt("Mijn als-dan plan", "My if-then plan")));
  const n = note(sits.length ? vt("Schrijf bij elke situatie wat je dan doet. Hoe concreter, hoe beter: wie, wat, wanneer.", "For each situation, write what you will do. The more concrete the better: who, what, when.")
                             : vt("Kies hierboven eerst je gevaarlijke situaties. Dan kun je per situatie opschrijven wat je dan doet.", "First choose your risky situations above. Then you can write down what you do for each one."));
  n.style.marginTop = "2px"; w.appendChild(n);
  sits.forEach(s => {
    const r = el("div", "zhalsdanrij");
    const als = el("div", "zhals"); als.appendChild(el("small", null, vt("Als", "If"))); als.appendChild(el("b", null, tvCap(tvT(s)))); r.appendChild(als);
    const dan = el("div", "zhdan"); dan.appendChild(el("small", null, vt("dan", "then")));
    const ta = el("textarea"); ta.rows = 2; ta.value = zhAlsDanData()[s] || ""; ta.setAttribute("aria-label", vt("Als ", "If ") + tvT(s) + vt(", dan…", ", then…"));
    ta.placeholder = vt("Bijvoorbeeld: ik ga niet alleen, ik spreek vooraf een tijd af om weg te gaan en bel mijn sponsor.", "For example: I don't go alone, I agree a time to leave beforehand and call my sponsor.");
    const groei = () => { ta.style.height = "auto"; ta.style.height = (ta.scrollHeight + 2) + "px"; };
    requestAnimationFrame(groei);
    ta.oninput = () => { groei(); const d = tvData(); d.alsdan = Object.assign({}, d.alsdan || {}); if(ta.value.trim()) d.alsdan[s] = ta.value; else delete d.alsdan[s]; tvBewaar(); };
    dan.appendChild(ta); r.appendChild(dan); w.appendChild(r);
  });
}
// overzicht (plan en noodplan): alleen ingevulde regels
function zhAlsDanOverzicht(){
  const l = zhAlsDanLijst().filter(p => p[1]); if(!l.length) return null;
  const w = el("div", "zhalsdanlijst");
  l.forEach(([s, t]) => {
    const r = el("div", "zhalsdanitem");
    const a = el("div", "zhals"); a.appendChild(el("small", null, vt("Als", "If"))); a.appendChild(el("b", null, tvCap(tvT(s)))); r.appendChild(a);
    const d = el("div", "zhdan"); d.appendChild(el("small", null, vt("dan", "then"))); d.appendChild(el("span", null, t)); r.appendChild(d);
    w.appendChild(r);
  });
  return w;
}
