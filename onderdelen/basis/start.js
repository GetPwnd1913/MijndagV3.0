// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- start ----------
render();
showView("home");
showSplash();
if(typeof ochtendAutomatisch === "function") ochtendAutomatisch();   // ochtend.js: vanaf 6:00 vanzelf, tot het is ingevuld
setInterval(() => { renderGreeting(); renderGreetingWf(); if(typeof ochtendAutomatisch === "function") ochtendAutomatisch(); }, 60000);
document.addEventListener("visibilitychange", () => { if(!document.hidden){ renderGreeting(); renderGreetingWf(); if(typeof renderDagRing === "function") renderDagRing(); } });
setStatus(baseStatus());
initDb().then(async ()=>{ setStatus(baseStatus()); if(col){ await syncSettings(); loadDay(curKey); } toonUitlegAlsNieuw(); if(typeof ochtendAutomatisch === "function") ochtendAutomatisch(); if(typeof luchtWeer === "function") luchtWeer(); });
