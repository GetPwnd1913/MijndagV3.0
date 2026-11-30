// © 2026 Roy van Dalem. Alle rechten voorbehouden.
// ---------- "Jouw reis" in 3D (three.js, lokaal in externe-bibliotheken/three; pas geladen als het filmpje opent) ----------
// reisStart(key): probeert de 3D-versie; lukt WebGL of het laden niet (of staat "minder beweging" aan), dan de 2D-versie (reis.js).
// De wereld: een glooiend landschap (ruis, rond de weg vlak), een weg met een gloeiende middenlijn, bomen en lantaarns
// (InstancedMesh), keytags langs de weg (Sprite met het keytag-plaatje), seizoenen langs de weg (kleur van gras, bomen, sneeuw),
// een lucht-shader van nacht (sterren, maan) naar zonsopkomst, wolken, mist, dwarrelende deeltjes en een gloed-effect
// (bloom: heldere delen eruit halen, vervagen en weer optellen; daarna filmische kleur, vignet en een beetje korrel).
// Teksten, namen en de titel zijn gewone HTML over het beeld heen (scherp, Fraunces/Figtree).
// Testhaakje: window.__reis3d = {zetTijd(sec), duur()}.
async function threeLaden(){
  const base = "externe-bibliotheken/three/";   // bouw-artifact.py vervangt dit pad door het CDN
  if(!window.THREE) await loadScript(base + "three.min.js");
  return window.THREE;
}
function reisWebglKan(){ try{ const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }catch(e){ return false; } }
async function reisStart(key){
  if(reisOpen) return;
  const muziek = typeof reisMuziek === "function" ? reisMuziek() : null;   // meteen, nog binnen de tik (anders geen geluid op de iPhone)
  if(KT_RUSTIG()) return openReis(key, muziek);
  // eerst de versie met echte filmbeelden (reis-film.js); lukt die niet, dan 3D, dan 2D
  if(typeof openReisFilm === "function"){ try{ return await openReisFilm(key, muziek); }catch(e){} }
  if(!reisWebglKan()) return openReis(key, muziek);
  try{ await openReis3D(key, muziek); }
  catch(err){ try{ if(reisOpen && reisOpen.id === "reisFilm"){ reisOpen.remove(); reisOpen = null; document.body.classList.remove("reisopen"); } }catch(e){} openReis(key, muziek); }
}

async function openReis3D(key, muziek){
  const since = settings.since; if(!since || !key || reisOpen) return;
  const s = mpSoort(since, key); if(!s) return;
  const eind = mpKeytag(since, key, s);
  try{ localStorage.setItem("dagbeschouwing:reis:" + key, "1"); }catch(e){}
  // scherm meteen tonen (zwart met "Jouw reis"), dan in de achtergrond laden
  const back = el("div", "reisfilm reis3d"); back.id = "reisFilm"; reisOpen = back;
  back.setAttribute("role", "dialog"); back.setAttribute("aria-modal", "true"); back.setAttribute("aria-label", vt("Jouw reis naar ", "Your journey to ") + mpTitel(s).replace(/!$/, ""));
  const laag = el("div", "r3laag");     // teksten en namen
  const x = el("button", "reisx"); x.type = "button"; x.appendChild(icon("x", 22)); x.setAttribute("aria-label", vt("Sluiten", "Close"));
  const knoppen = el("div", "reisknoppen");
  const opnieuw = el("button", "ghost", "↻ " + vt("Opnieuw", "Replay")); opnieuw.type = "button";
  const dicht = el("button", "primary", vt("Sluiten", "Close")); dicht.type = "button";
  knoppen.appendChild(opnieuw); knoppen.appendChild(dicht);
  const hint = el("div", "reishint", vt("Tik om door te gaan naar het eind", "Tap to skip to the end"));
  const intro = el("div", "r3intro"); intro.appendChild(el("div", "r3introt", vt("Jouw reis", "Your journey"))); intro.appendChild(el("div", "r3introd", shortDate(since) + "  →  " + shortDate(key)));
  const titel = el("div", "r3titel"); titel.appendChild(el("div", "r3titelt", mpTitel(s)));
  const titelSub = el("div", "r3titels"), titelDatum = el("div", "r3titeld", vt("Behaald op ", "Achieved on ") + shortDate(key) + vt(" · één dag tegelijk", " · one day at a time"));
  titel.appendChild(titelSub); titel.appendChild(titelDatum);
  const sr = el("div", "sr-only");
  const bron = el("div", "reisbron", vt("Muziek: ", "Music: ") + "‘Ascension’ by Scott Buckley – CC BY 4.0 · www.scottbuckley.com.au");   // naamsvermelding (verplicht)
  [laag, intro, titel, bron, x, knoppen, hint, sr].forEach(n => back.appendChild(n));
  const gk = reisGeluidKnop(muziek); if(gk) back.appendChild(gk);
  document.body.appendChild(back); document.body.classList.add("reisopen");
  requestAnimationFrame(() => back.classList.add("show"));
  let gesloten = false;
  const sluit = () => {
    if(gesloten) return; gesloten = true; if(reisOpen === back) reisOpen = null; if(muziek) muziek.stop();
    document.removeEventListener("keydown", toets); window.removeEventListener("resize", maat);
    back.classList.remove("show"); document.body.classList.remove("reisopen");
    setTimeout(() => { back.remove(); try{ opruimen(); }catch(e){} }, 400);
  };
  const toets = e => { if(e.key === "Escape") sluit(); };
  document.addEventListener("keydown", toets);
  x.onclick = sluit; dicht.onclick = sluit;
  let opruimen = () => {}, maat = () => {};

  const [THREE, geg] = await Promise.all([threeLaden(), reisGegevens(key)]);
  if(gesloten) return;
  const {tags, eigen} = geg;
  sr.textContent = [mpTitel(s), vt("Van ", "From ") + shortDate(since) + vt(" tot ", " to ") + shortDate(key)].concat(eigen).join(". ");
  const beelden = await Promise.all(tags.concat(eind ? [eind] : []).map(reisTagBeeld));
  try{ await Promise.race([Promise.all([document.fonts.load("600 40px Fraunces"), document.fonts.load("700 20px Figtree")]), new Promise(r => setTimeout(r, 1200))]); }catch(e){}
  if(gesloten) return;

  // ---- renderer en beeld ----
  const renderer = new THREE.WebGLRenderer({antialias: false, powerPreference: "high-performance"});
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 1);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const cv = renderer.domElement; cv.setAttribute("aria-hidden", "true");
  back.insertBefore(cv, laag);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 1, .3, 2200);
  const lin = rgb => new THREE.Color(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255).convertSRGBToLinear();

  // ---- de reis langs z (camera rijdt naar -z) ----
  const n = tags.length, SEG = 70;
  const L = Math.max(3, n) * SEG + 60;                 // lengte van de weg
  const tagZ = i => -(40 + (L - 130) * (n <= 1 ? .3 : i / (n - 1)));
  const Z_END = -L;                                    // de nieuwe keytag
  const padX = z => 16 * Math.sin(z * .011) + 7 * Math.sin(z * .027 + 1.3);
  const padY = z => 3 * Math.sin(z * .008 + .5) + 1.2 * Math.sin(z * .021);
  const ms0 = parseKey(since).getTime(), msEnd = parseKey(key).getTime();
  const msOp = z => {   // datum bij plek z: tussen de keytags in de echte tijd
    const pts = [[20, ms0]].concat(tags.map((t, i) => [tagZ(i), parseKey(t.key).getTime()]), [[Z_END, msEnd]]);
    if(z >= pts[0][0]) return ms0;
    for(let i = 0; i < pts.length - 1; i++) if(z >= pts[i + 1][0]) return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (pts[i][0] - z) / (pts[i][0] - pts[i + 1][0]);
    return msEnd;
  };
  // ruis voor het landschap
  const hsh = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const ruis = (x0, z0) => { const xi = Math.floor(x0), zi = Math.floor(z0), xf = x0 - xi, zf = z0 - zi, u = xf * xf * (3 - 2 * xf), w = zf * zf * (3 - 2 * zf);
    const a = hsh(xi, zi), b = hsh(xi + 1, zi), c = hsh(xi, zi + 1), d = hsh(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; };
  const fbm = (x0, z0) => { let v = 0, a = .5, f = 1; for(let o = 0; o < 4; o++){ v += a * ruis(x0 * f, z0 * f); f *= 2.03; a *= .5; } return v; };
  const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hoogte = (x0, z0) => {
    const d = Math.abs(x0 - padX(z0)), basis = padY(z0) - .15, t = sm(6, 34, d);
    const heuvel = (fbm(x0 * .011 + 3, z0 * .011) - .45) * 46 + (fbm(x0 * .045, z0 * .045) - .5) * 6;
    const bergen = sm(140, 420, d) * (fbm(x0 * .004 + 9, z0 * .004) * 190);
    return basis + t * (heuvel + d * .05) + bergen;
  };
  const seizOp = z => reisSeizoenOp(msOp(z));

  // ---- landschap ----
  const tW = 1100, tZ0 = 120, tZ1 = Z_END - 700, tL = tZ0 - tZ1;
  const segX = 170, segZ = Math.min(460, Math.round(tL / 4));
  const tGeo = new THREE.PlaneGeometry(tW, tL, segX, segZ); tGeo.rotateX(-Math.PI / 2);
  const tPos = tGeo.attributes.position, tKl = new Float32Array(tPos.count * 3);
  const sneeuw = lin([236, 242, 250]), aarde = lin([112, 92, 70]);
  for(let i = 0; i < tPos.count; i++){
    const vx = tPos.getX(i), vz = tPos.getZ(i) + (tZ0 + tZ1) / 2, y = hoogte(vx, vz);
    tPos.setXYZ(i, vx, y, vz);
    const se = seizOp(vz), d = Math.abs(vx - padX(vz)), rel = y - padY(vz);
    const g0 = lin(se.g[0]).multiplyScalar(.82), g1 = lin(se.g[1]).multiplyScalar(.78);
    const c = g0.clone().lerp(g1, Math.min(1, Math.max(0, rel / 30 + (fbm(vx * .05, vz * .05) - .5) * .8)));
    if(d < 4.2) c.lerp(aarde, .6 * (1 - sm(2.5, 4.2, d)));                        // berm van zand en aarde
    if(se.naam === "winter" || (se.naam === "herfst" && rel > 80)) c.lerp(sneeuw, se.naam === "winter" ? .8 : sm(80, 160, rel));
    if(rel > 110) c.lerp(sneeuw, sm(110, 200, rel) * .85);                           // besneeuwde bergtoppen
    const rots = sm(60, 140, rel) * (1 - (se.naam === "winter" ? 1 : 0)); c.lerp(lin([118, 112, 104]), rots * .55);   // kale rots hoog op de bergen
    tKl[i * 3] = c.r; tKl[i * 3 + 1] = c.g; tKl[i * 3 + 2] = c.b;
  }
  tGeo.setAttribute("color", new THREE.BufferAttribute(tKl, 3));
  tGeo.computeVertexNormals();
  // fijne variatie in de grond (plekken, sprietjes, aarde) per pixel, zodat het geen egaal vlak is
  const ruisGLSL = "float rh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n" +
    "float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1.0, 0.0)), f.x), mix(rh(i + vec2(0.0, 1.0)), rh(i + vec2(1.0, 1.0)), f.x), f.y); }\n";
  const grondMat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, metalness: 0});
  grondMat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;\n" + ruisGLSL)
      .replace("#include <color_fragment>", "#include <color_fragment>\n float n1 = rn(vWp.xz * .32), n2 = rn(vWp.xz * 2.7), n3 = rn(vWp.xz * .045), n4 = rn(vWp.xz * 9.0);\n" +
        " diffuseColor.rgb *= .72 + .3 * n1 + .14 * n2 + .1 * n4;\n diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, 1.02, .78), n3 * .6);");
  };
  const grond = new THREE.Mesh(tGeo, grondMat); grond.receiveShadow = true; scene.add(grond);

  // ---- de weg (asfalt met structuur) en de gloeiende middenlijn ----
  const lint = (breed, hoger, van, tot, uvLen) => {
    const st = Math.max(2, Math.round((van - tot) / 1.2)), pos = new Float32Array((st + 1) * 6), uvs = new Float32Array((st + 1) * 4), idx = [];
    let afst = 0;
    for(let k = 0; k <= st; k++){
      // loodrecht op de rijrichting (dx, -0.5): (0.5, dx) genormaliseerd
      const z0 = van - (van - tot) * k / st, xr = padX(z0), y = padY(z0) + hoger, dx = padX(z0 - .5) - xr, len = Math.hypot(dx, .5), px = .5 / len * breed, pz = dx / len * breed;
      pos.set([xr - px, y, z0 - pz, xr + px, y, z0 + pz], k * 6);
      if(k) afst += Math.hypot(xr - padX(z0 + (van - tot) / st), (van - tot) / st);
      uvs.set([0, afst / (uvLen || 4), 1, afst / (uvLen || 4)], k * 4);
      if(k < st) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  // asfalt: korrels, vlekken en lichtere, versleten randen (getekend op een canvas, herhaald over de weg)
  const asfaltTex = (() => { const c = document.createElement("canvas"); c.width = 256; c.height = 512; const g = c.getContext("2d");
    g.fillStyle = "#4d4a47"; g.fillRect(0, 0, 256, 512);
    for(let k = 0; k < 9000; k++){ const v = 50 + Math.random() * 70; g.fillStyle = "rgba(" + v + "," + (v - 3) + "," + (v - 6) + "," + (.25 + Math.random() * .4) + ")"; g.fillRect(Math.random() * 256, Math.random() * 512, 1 + Math.random() * 2, 1 + Math.random() * 2); }
    for(let k = 0; k < 18; k++){ const x0 = Math.random() * 256, y0 = Math.random() * 512, r = 10 + Math.random() * 40, gr = g.createRadialGradient(x0, y0, 0, x0, y0, r); gr.addColorStop(0, "rgba(30,28,26,.18)"); gr.addColorStop(1, "rgba(30,28,26,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 512); }
    [[0, 26], [230, 26]].forEach(([x0, w]) => { const gr = g.createLinearGradient(x0 ? 256 : 0, 0, x0 ? 230 : 26, 0); gr.addColorStop(0, "rgba(150,140,125,.55)"); gr.addColorStop(1, "rgba(150,140,125,0)"); g.fillStyle = gr; g.fillRect(x0, 0, w, 512); });
    const t2 = new THREE.CanvasTexture(c); t2.wrapS = t2.wrapT = THREE.RepeatWrapping; t2.encoding = THREE.sRGBEncoding; t2.anisotropy = 8; return t2; })();
  const weg = new THREE.Mesh(lint(2.3, .03, 60, Z_END - 4, 9), new THREE.MeshStandardMaterial({map: asfaltTex, roughness: .92, metalness: 0}));
  weg.receiveShadow = true; scene.add(weg);
  const lijnMat = new THREE.MeshBasicMaterial({color: new THREE.Color(.95, .74, .42), transparent: true, opacity: .9});
  const lijn = new THREE.Mesh(lint(.055, .06, 60, Z_END + 2), lijnMat); scene.add(lijn);
  const lijnGloed = new THREE.Mesh(lint(.14, .055, 60, Z_END + 2), new THREE.MeshBasicMaterial({color: new THREE.Color(1, .62, .25), transparent: true, opacity: .05, depthWrite: false, blending: THREE.AdditiveBlending}));
  scene.add(lijnGloed);

  // ---- textuurtjes (zachte gloed, vonk, maan, wolk, stralen) ----
  const tex = (w, h, teken) => { const c = document.createElement("canvas"); c.width = w; c.height = h; teken(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
  const gloedTex = tex(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.18, "rgba(255,255,255,.55)"); r.addColorStop(.5, "rgba(255,255,255,.12)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const vonkTex = tex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.25, "rgba(255,255,255,.6)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); g.fillStyle = "#fff"; g.fillRect(30, 4, 4, 56); g.fillRect(4, 30, 56, 4); });
  const maanTex = tex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 20, 64, 64, 64); r.addColorStop(0, "rgba(255,248,230,.35)"); r.addColorStop(1, "rgba(255,248,230,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#fbf3dc"; g.beginPath(); g.arc(64, 64, 22, 0, 6.29); g.fill(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(75, 57, 20, 0, 6.29); g.fill(); });
  const wolkTex = tex(256, 128, (g) => { for(let k = 0; k < 26; k++){ const cx = 30 + Math.random() * 196, cy = 50 + Math.random() * 40, rr = 18 + Math.random() * 30; const r = g.createRadialGradient(cx, cy, 0, cx, cy, rr); r.addColorStop(0, "rgba(255,255,255,.55)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 256, 128); } });
  const stralenTex = tex(512, 512, (g) => { g.translate(256, 256); for(let k = 0; k < 18; k++){ const a = k * Math.PI * 2 / 18, br = k % 2 ? .05 : .09; const r = g.createRadialGradient(0, 0, 0, 0, 0, 256); r.addColorStop(0, "rgba(255,255,255,.9)"); r.addColorStop(.4, "rgba(255,255,255,.25)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 256, a - br, a + br); g.closePath(); g.fill(); } });
  const blaadTex = tex(64, 64, (g) => { g.fillStyle = "#fff"; g.beginPath(); g.ellipse(32, 32, 26, 13, .6, 0, 6.29); g.fill(); });

  // ---- lucht: natuurkundig model voor daglicht (Preetham: verstrooiing door lucht en stof), plus nacht, sterren, melkweg en wolken ----
  const luchtU = {sunPosition: {value: new THREE.Vector3(0, -1, -1)}, up: {value: new THREE.Vector3(0, 1, 0)}, rayleigh: {value: 2.2}, turbidity: {value: 6.5},
    mieCoefficient: {value: .006}, mieDirectionalG: {value: .82}, uNacht: {value: 1}, uTijd: {value: 0}, uNachtTop: {value: new THREE.Color()}, uNachtHor: {value: new THREE.Color()},
    uZonKl: {value: new THREE.Color()}, uDag: {value: 1}, uWolkLicht: {value: new THREE.Color()}, uWolkDonker: {value: new THREE.Color()}};
  const lucht = new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 24), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: luchtU,
    vertexShader: [
      "uniform vec3 sunPosition; uniform float rayleigh, turbidity, mieCoefficient; uniform vec3 up;",
      "varying vec3 vR, vSunDirection, vBetaR, vBetaM; varying float vSunfade, vSunE;",
      "const float e = 2.718281828459045; const float pi = 3.141592653589793;",
      "const vec3 totalRayleigh = vec3(5.804542996261093E-6, 1.3562911419845635E-5, 3.0265902468824876E-5);",
      "const vec3 MieConst = vec3(1.8399918514433978E14, 2.7798023919660528E14, 4.0790479543861094E14);",
      "const float cutoffAngle = 1.6110731556870734; const float steepness = 1.5; const float EE = 1000.0;",
      "float sunIntensity(float c){ c = clamp(c, -1.0, 1.0); return EE * max(0.0, 1.0 - pow(e, -((cutoffAngle - acos(c)) / steepness))); }",
      "vec3 totalMie(float T){ float c = (0.2 * T) * 10E-18; return 0.434 * c * MieConst; }",
      "void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vR = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w;",
      " vSunDirection = normalize(sunPosition); vSunE = sunIntensity(dot(vSunDirection, up));",
      " vSunfade = 1.0 - clamp(1.0 - exp(sunPosition.y / 450000.0), 0.0, 1.0);",
      " vBetaR = totalRayleigh * (rayleigh - (1.0 - vSunfade)); vBetaM = totalMie(turbidity) * mieCoefficient; }"].join("\n"),
    fragmentShader: [
      "varying vec3 vR, vSunDirection, vBetaR, vBetaM; varying float vSunfade, vSunE;",
      "uniform float mieDirectionalG, uNacht, uTijd, uDag; uniform vec3 up, uNachtTop, uNachtHor, uZonKl, uWolkLicht, uWolkDonker;",
      "const float pi = 3.141592653589793; const float rayleighZenithLength = 8.4E3; const float mieZenithLength = 1.25E3;",
      "const float sunAngularDiameterCos = 0.99995;",
      "float rPhase(float c){ return 0.05968310365946075 * (1.0 + c * c); }",
      "float hgPhase(float c, float g){ float g2 = g * g; return 0.07957747154594767 * ((1.0 - g2) / pow(1.0 - 2.0 * g * c + g2, 1.5)); }",
      "float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }",
      "float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
      "float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }",
      "float fbm(vec2 p){ float v = 0.0, a = .5; for(int i = 0; i < 6; i++){ v += a * n2(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return v; }",
      "void main(){ vec3 d = normalize(vR);",
      " float za = acos(max(0.0, dot(up, d)));",
      " float inv = 1.0 / (cos(za) + 0.15 * pow(93.885 - ((za * 180.0) / pi), -1.253));",
      " vec3 Fex = exp(-(vBetaR * rayleighZenithLength * inv + vBetaM * mieZenithLength * inv));",
      " float ct = dot(d, vSunDirection);",
      " vec3 bRT = vBetaR * rPhase(ct * 0.5 + 0.5), bMT = vBetaM * hgPhase(ct, mieDirectionalG);",
      " vec3 Lin = pow(vSunE * ((bRT + bMT) / (vBetaR + vBetaM)) * (1.0 - Fex), vec3(1.5));",
      " Lin *= mix(vec3(1.0), pow(vSunE * ((bRT + bMT) / (vBetaR + vBetaM)) * Fex, vec3(0.5)), clamp(pow(1.0 - dot(up, vSunDirection), 5.0), 0.0, 1.0));",
      " vec3 L0 = vec3(0.1) * Fex + (vSunE * 19000.0 * Fex) * smoothstep(sunAngularDiameterCos, sunAngularDiameterCos + 0.00002, ct);",
      " vec3 dag = pow((Lin + L0) * 0.04 + vec3(0.0, 0.0003, 0.00075), vec3(1.0 / (1.2 + 1.2 * vSunfade))) * uDag;",
      " float e = d.y;",
      " vec3 nacht = mix(uNachtHor, uNachtTop, pow(clamp(e, 0.0, 1.0), .45));",
      " vec3 c = dag + nacht * uNacht;",
      // sterren en melkweg
      " if(e > 0.0 && uNacht > .01){ vec3 q = floor(d * 600.0); float s = h3(q); float tw = .5 + .5 * sin(uTijd * 2.1 + s * 70.0);",
      "  c += vec3(.92, .96, 1.0) * step(.9975, s) * uNacht * tw * smoothstep(.0, .22, e) * (.5 + 2.5 * step(.9994, s));",
      "  float mw = exp(-pow(dot(d, normalize(vec3(.32, .42, -.85))), 2.0) * 26.0); c += vec3(.5, .55, .8) * mw * .09 * uNacht * smoothstep(0.0, .3, e) * (.4 + 1.2 * fbm(d.xz * 14.0)); }",
      // wolken: een laag op hoogte, gezien vanaf de grond; van onderen verlicht door de zon
      " if(e > 0.0){ vec2 wp = d.xz / (e + .08) * 1.15 + vec2(uTijd * .006, uTijd * .002);",
      "  float dichth = fbm(wp * 1.3) * .75 + fbm(wp * 4.1 + 3.0) * .25;",
      "  float bedekking = smoothstep(.5, .78, dichth) * smoothstep(.0, .12, e);",
      "  float rand = smoothstep(.5, .9, dichth);",
      "  float naarZon = pow(max(ct, 0.0), 3.0);",
      "  vec3 wk = mix(uWolkDonker, uWolkLicht, .35 + .65 * (1.0 - rand) + naarZon * .6);",
      "  wk += uZonKl * naarZon * (1.0 - rand) * .8;",
      "  c = mix(c, wk, bedekking * .92); }",
      " if(e < 0.0) c = mix(c, uNachtHor * uNacht + dag * .6, clamp(-e * 8.0, 0.0, 1.0));",
      " gl_FragColor = vec4(c, 1.0); }"].join("\n")}));
  lucht.renderOrder = -1; scene.add(lucht);
  const maan = new THREE.Sprite(new THREE.SpriteMaterial({map: maanTex, transparent: true, depthWrite: false, fog: false})); maan.scale.set(90, 90, 1); scene.add(maan);
  const wolken = [];   // (wolken zitten nu in de lucht-shader)
  const mist = new THREE.FogExp2(0x000000, .0042); scene.fog = mist;

  // ---- licht (met schaduwen van de laagstaande zon) ----
  const hemi = new THREE.HemisphereLight(0xffffff, 0x223322, .4); scene.add(hemi);
  const zonL = new THREE.DirectionalLight(0xffffff, 1); scene.add(zonL); scene.add(zonL.target);
  zonL.castShadow = true; zonL.shadow.mapSize.set(1536, 1536);
  Object.assign(zonL.shadow.camera, {left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 600}); zonL.shadow.bias = -.0008; zonL.shadow.normalBias = .6;
  const maanL = new THREE.DirectionalLight(new THREE.Color(.55, .65, 1), .25); maanL.position.set(-300, 200, -500); scene.add(maanL);

  // ---- bomen (dennen en loofbomen, rond en onregelmatig, kleur naar het seizoen op die plek) ----
  const dennen = [], loof = [];
  let zaad = 11; const rnd = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647;
  const aantalB = Math.min(1700, Math.round(L * 4.4));
  for(let k = 0; k < aantalB; k++){
    const z0 = 60 - rnd() * (L + 260), kant = rnd() < .5 ? -1 : 1, af = 7 + Math.pow(rnd(), 1.5) * 170, x0 = padX(z0) + kant * af;
    const se = seizOp(z0), sc = .8 + rnd() * .8;
    (rnd() < .55 || se.naam === "winter" ? dennen : loof).push({x: x0, y: hoogte(x0, z0) - .2, z: z0, sc, se, r: rnd()});
  }
  const boomKleur = (b, den) => {
    const n2 = b.se.naam;
    if(den) return n2 === "winter" ? lin([150, 172, 166]).lerp(sneeuw, .45) : lin([30, 62, 44]).lerp(lin([52, 88, 56]), b.r);
    if(n2 === "lente") return b.r < .35 ? lin([250, 214, 224]) : lin([104, 160, 78]);
    if(n2 === "zomer") return lin([62, 116, 46]).lerp(lin([108, 150, 62]), b.r);
    if(n2 === "herfst") return [lin([206, 102, 36]), lin([176, 50, 32]), lin([222, 164, 46]), lin([140, 92, 40])][Math.floor(b.r * 4)];
    return lin([120, 140, 120]);
  };
  const plaats = (geo, mat, lijst, maatF, kleurF, schaduw) => {
    const im = new THREE.InstancedMesh(geo, mat, Math.max(1, lijst.length)), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), as = new THREE.Vector3(0, 1, 0);
    lijst.forEach((b, i) => { const sc = maatF(b); m4.compose(v.set(b.x, b.y, b.z), q.setFromAxisAngle(as, b.r * 6.28), new THREE.Vector3(sc[0], sc[1], sc[2])); im.setMatrixAt(i, m4); if(kleurF) im.setColorAt(i, kleurF(b)); });
    im.count = lijst.length; if(schaduw){ im.castShadow = true; im.receiveShadow = true; } scene.add(im); return im;
  };
  // onregelmatige vormen: punten een beetje naar buiten/binnen duwen met ruis, dan zachte normalen
  const knobbel = (geo, sterk, schaal) => { const p = geo.attributes.position, v = new THREE.Vector3();
    for(let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i); const r = 1 + (Math.sin(v.x * schaal + 1.3) * Math.sin(v.y * schaal * 1.7 + .4) * Math.sin(v.z * schaal + 2.1)) * sterk + (Math.sin(v.y * schaal * 4.3 + v.x * 3.1) * sterk * .35); p.setXYZ(i, v.x * r, v.y, v.z * r); }
    geo.computeVertexNormals(); return geo; };
  const knobbelRond = (geo, sterk, schaal) => { const p = geo.attributes.position, v = new THREE.Vector3();
    for(let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i); const r = 1 + (Math.sin(v.x * schaal + .7) * Math.sin(v.y * schaal + 1.9) * Math.sin(v.z * schaal + .2)) * sterk; v.multiplyScalar(r); p.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals(); return geo; };
  const denLaag = (r, h, y) => { const g = new THREE.ConeGeometry(r, h, 14, 4, true); knobbel(g, .16, 2.2); g.translate(0, y, 0); return g; };
  const boomMat = new THREE.MeshStandardMaterial({roughness: .88, metalness: 0});
  const stamMat = new THREE.MeshStandardMaterial({color: lin([68, 52, 40]), roughness: 1});
  const stamGeo = new THREE.CylinderGeometry(.16, .28, 2.6, 7); stamGeo.translate(0, 1.3, 0);
  plaats(stamGeo, stamMat, dennen.concat(loof), b => [b.sc, b.sc, b.sc], null, true);
  [[2.1, 4.2, 3.6, 1], [1.65, 3.6, 5.6, .92], [1.15, 3.0, 7.4, .84], [.6, 2.2, 9.0, .78]].forEach(([r, h, y, licht2]) =>
    plaats(denLaag(r, h, y), boomMat, dennen, b => [b.sc, b.sc * (1 + b.r * .35), b.sc], b => { const c = boomKleur(b, true); if(b.se.naam === "winter" && licht2 < .9) c.lerp(sneeuw, .3); return c.multiplyScalar(licht2 + .08); }, true));
  // loofboom: een kruin van een paar onregelmatige bollen
  [[0, 5.2, 0, 2.5], [1.3, 4.6, .6, 1.8], [-1.2, 4.8, -.5, 1.9], [.2, 6.4, -.3, 1.7]].forEach(([ox, oy, oz, r], k) => {
    const g = knobbelRond(new THREE.IcosahedronGeometry(r, 3), .14, 1.6 + k * .3); g.translate(ox, oy, oz);
    plaats(g, boomMat, loof, b => [b.sc, b.sc * (.92 + b.r * .25), b.sc], b => boomKleur(b, false).multiplyScalar(.85 + k * .07), true);
  });

  // ---- gras: tienduizenden sprietjes langs de weg die in de wind bewegen ----
  const gras = [];
  const grasN = Math.min(70000, Math.round(L * 130));
  for(let k = 0; k < grasN; k++){
    const z0 = 40 - rnd() * (L + 40), kant = rnd() < .5 ? -1 : 1, af = 2.6 + Math.pow(rnd(), 1.4) * 16, x0 = padX(z0) + kant * af;
    const se = seizOp(z0); if(se.naam === "winter") continue;   // in de winter ligt er sneeuw
    gras.push({x: x0, y: hoogte(x0, z0) - .02, z: z0, sc: .6 + rnd() * .9, se, r: rnd()});
  }
  const sprietGeo = new THREE.PlaneGeometry(.09, .62, 1, 4); sprietGeo.translate(0, .31, 0);
  { const p = sprietGeo.attributes.position; for(let i = 0; i < p.count; i++){ const y = p.getY(i), f = 1 - y / .62; p.setX(i, p.getX(i) * f); p.setZ(i, y * y * .25); } }
  const grasMat = new THREE.MeshStandardMaterial({side: THREE.DoubleSide, roughness: .8});
  const grasU = {uTijd: {value: 0}};
  grasMat.onBeforeCompile = sh => {
    sh.uniforms.uTijd = grasU.uTijd;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTijd; varying float vH;")
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0.0, 1.0, 0.0);")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n float hh = clamp(position.y / .62, 0.0, 1.0); vH = hh;\n vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);\n" +
        " float wnd = sin(uTijd * 1.7 + ip.x * .31 + ip.z * .23) * .14 + sin(uTijd * 3.3 + ip.z * .9) * .04;\n transformed.x += wnd * hh * hh; transformed.z += wnd * .6 * hh * hh;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vH;").replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb *= .55 + .55 * vH;");
  };
  const grasKleur = b => { const n2 = b.se.naam, basis = n2 === "herfst" ? lin([150, 128, 60]) : n2 === "winter" ? lin([170, 176, 160]) : n2 === "zomer" ? lin([96, 140, 52]) : lin([86, 150, 64]); return basis.lerp(lin([180, 190, 90]), b.r * .35); };
  const grasIm = plaats(sprietGeo, grasMat, gras, b => [b.sc, b.sc * (.7 + b.r * .7), b.sc], grasKleur, false); grasIm.receiveShadow = true;
  // bloemetjes in het gras (lente/zomer): kleine stipjes
  const bloem = gras.filter(b => (b.se.naam === "lente" || b.se.naam === "zomer") && b.r > .93);
  if(bloem.length){ const bg = new THREE.IcosahedronGeometry(.05, 0); bg.translate(0, .45, 0);
    plaats(bg, new THREE.MeshBasicMaterial({}), bloem, b => [1, 1, 1], b => [lin([250, 250, 240]), lin([250, 210, 70]), lin([230, 120, 170]), lin([150, 140, 240])][Math.floor(b.r * 1000) % 4].multiplyScalar(.7)); }

  // ---- lantaarns langs de weg (paal, lampje, lichtplas op de grond) ----
  const lampen = [];
  for(let z0 = 10, k = 0; z0 > Z_END + 14; z0 -= 26, k++){ const kant = k % 2 ? 1 : -1, x0 = padX(z0) + kant * 3.1; lampen.push({x: x0, y: padY(z0), z: z0, kant}); }
  const paalGeo = new THREE.CylinderGeometry(.06, .09, 4.2, 6); paalGeo.translate(0, 2.1, 0);
  plaats(paalGeo, new THREE.MeshStandardMaterial({color: lin([40, 40, 46]), roughness: .6, metalness: .4}), lampen, () => [1, 1, 1]);
  const lampKopMat = new THREE.MeshBasicMaterial({color: new THREE.Color(1, .86, .6), fog: false});
  const kopGeo = new THREE.SphereGeometry(.2, 10, 8); kopGeo.translate(0, 4.25, 0);
  plaats(kopGeo, lampKopMat, lampen, () => [1, 1, 1]);
  const lampGloeden = lampen.map(l => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: gloedTex, color: new THREE.Color(1, .72, .38), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
    sp.position.set(l.x, l.y + 4.25, l.z); sp.scale.set(1.4, 1.4, 1); scene.add(sp);
    const plas = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({map: gloedTex, color: new THREE.Color(1, .6, .3), transparent: true, opacity: .32, depthWrite: false, blending: THREE.AdditiveBlending}));
    plas.rotation.x = -Math.PI / 2; plas.position.set(l.x - l.kant * 1.6, l.y + .06, l.z); scene.add(plas); return [sp, plas]; });

  // ---- keytags langs de weg en de nieuwe keytag aan het eind ----
  const tagTex = beelden.map(b => { if(!b) return null; const c = document.createElement("canvas"); c.width = 240; c.height = 416; c.getContext("2d").drawImage(b, 0, 0, 240, 416); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; });
  const tagRgb = ktFeestKleuren(eind ? eind.c : "#2f6f62")[0];
  const tagObj = tags.map((tg, i) => {
    const z0 = tagZ(i), kant = i % 2 ? 1 : -1, x0 = padX(z0) + kant * 3.6, y0 = padY(z0);
    const paal = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, 1.6, 6), new THREE.MeshStandardMaterial({color: lin([210, 205, 195]), roughness: .5})); paal.position.set(x0, y0 + .8, z0); scene.add(paal);
    const kl = ktFeestKleuren(tg.c)[0];
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: gloedTex, color: lin(kl), transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false})); halo.position.set(x0, y0 + 2.5, z0); halo.scale.set(4.5, 4.5, 1); scene.add(halo);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: tagTex[i] || gloedTex, transparent: true, fog: false, color: new THREE.Color(.85, .85, .85)})); sp.position.set(x0, y0 + 2.55, z0); sp.scale.set(1.05, 1.82, 1); scene.add(sp);
    const lab = el("div", "r3label"); lab.appendChild(el("b", null, tg.key === since ? vt("Je begin", "Your start") : tg.label)); lab.appendChild(el("span", null, shortDate(tg.key))); laag.appendChild(lab);
    return {tg, i, x: x0, y: y0, z: z0, kant, sp, halo, lab, voorbij: false};
  });
  const eX = padX(Z_END), eY = padY(Z_END);
  const eindHalo = new THREE.Sprite(new THREE.SpriteMaterial({map: gloedTex, color: lin(tagRgb), transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false})); eindHalo.position.set(eX, eY + 3.8, Z_END); eindHalo.scale.set(9, 9, 1); scene.add(eindHalo);
  const stralen = new THREE.Sprite(new THREE.SpriteMaterial({map: stralenTex, color: new THREE.Color(1, .78, .5), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false})); stralen.position.set(eX, eY + 3.8, Z_END - 6); stralen.scale.set(40, 40, 1); scene.add(stralen);
  const eindTag = new THREE.Sprite(new THREE.SpriteMaterial({map: tagTex[tags.length] || gloedTex, transparent: true, fog: false, color: new THREE.Color(.82, .82, .82)})); eindTag.position.set(eX, eY + 3.8, Z_END); eindTag.scale.set(2.1, 3.64, 1); scene.add(eindTag);
  const eindPlas = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({map: gloedTex, color: new THREE.Color(1, .7, .4), transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending}));
  eindPlas.rotation.x = -Math.PI / 2; eindPlas.position.set(eX, eY + .07, Z_END); scene.add(eindPlas);

  // ---- deeltjes: seizoen rond de camera, en vonken bij keytags ----
  const ND = 700, dPos = new Float32Array(ND * 3), dSnel = new Float32Array(ND);
  for(let k = 0; k < ND; k++){ dPos.set([(rnd() - .5) * 60, rnd() * 22, -rnd() * 70], k * 3); dSnel[k] = .5 + rnd(); }
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
  const dMat = new THREE.PointsMaterial({size: .16, map: gloedTex, transparent: true, depthWrite: false, color: 0xffffff, opacity: .9});
  const deeltjes = new THREE.Points(dGeo, dMat); deeltjes.frustumCulled = false; scene.add(deeltjes);
  const NV = 500, vPos = new Float32Array(NV * 3), vSnel = new Float32Array(NV * 3), vLeven = new Float32Array(NV), vKl = new Float32Array(NV * 3);
  const vGeo = new THREE.BufferGeometry(); vGeo.setAttribute("position", new THREE.BufferAttribute(vPos, 3)); vGeo.setAttribute("color", new THREE.BufferAttribute(vKl, 3));
  const vonken = new THREE.Points(vGeo, new THREE.PointsMaterial({size: .22, map: vonkTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
  vonken.frustumCulled = false; scene.add(vonken);
  let vIdx = 0;
  const knal = (x0, y0, z0, aantal, kracht, kleuren) => { for(let k = 0; k < aantal; k++){ const i = vIdx++ % NV, a = rnd() * 6.28, b = rnd() * 3.14 - 1.57, sn = (.4 + rnd()) * kracht, c = kleuren[Math.floor(rnd() * kleuren.length)];
    vPos.set([x0, y0, z0], i * 3); vSnel.set([Math.cos(a) * Math.cos(b) * sn, Math.sin(b) * sn + kracht * .6, Math.sin(a) * Math.cos(b) * sn], i * 3); vLeven[i] = 1; vKl.set([c.r, c.g, c.b], i * 3); } };

  // ---- nabewerking: gloed (bloom), filmische kleur, vignet en korrel ----
  const isGL2 = renderer.capabilities.isWebGL2;
  const rtOpt = {type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter};
  const rtBeeld = new THREE.WebGLRenderTarget(4, 4, Object.assign({samples: isGL2 ? 4 : 0}, rtOpt));
  const rtA = new THREE.WebGLRenderTarget(4, 4, rtOpt), rtB = new THREE.WebGLRenderTarget(4, 4, rtOpt);
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), vlak = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), nb = new THREE.Scene(); nb.add(vlak);
  const vs = "varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  const helder = new THREE.ShaderMaterial({uniforms: {t: {value: null}}, vertexShader: vs, fragmentShader: "uniform sampler2D t; varying vec2 vU; void main(){ vec3 c = texture2D(t, vU).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.78, 1.6, l), 1.0); }"});
  const vaag = new THREE.ShaderMaterial({uniforms: {t: {value: null}, r: {value: new THREE.Vector2()}}, vertexShader: vs,
    fragmentShader: "uniform sampler2D t; uniform vec2 r; varying vec2 vU; void main(){ vec3 c = texture2D(t, vU).rgb * .227; c += (texture2D(t, vU + r * 1.385).rgb + texture2D(t, vU - r * 1.385).rgb) * .316; c += (texture2D(t, vU + r * 3.23).rgb + texture2D(t, vU - r * 3.23).rgb) * .07; gl_FragColor = vec4(c, 1.0); }"});
  const samen = new THREE.ShaderMaterial({uniforms: {t: {value: null}, g: {value: null}, sterk: {value: .9}, bel: {value: 1}, tijd: {value: 0}, fade: {value: 1}}, vertexShader: vs,
    fragmentShader: [
      "uniform sampler2D t, g; uniform float sterk, bel, tijd, fade; varying vec2 vU;",
      "vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0.0, 1.0); }",
      "void main(){ vec3 c = texture2D(t, vU).rgb + texture2D(g, vU).rgb * sterk;",
      " c = aces(c * bel); c = pow(c, vec3(1.0 / 2.2));",
      " float v = smoothstep(1.05, .35, length(vU - .5) * 1.35); c *= mix(.62, 1.0, v);",
      " float k = fract(sin(dot(vU * 917.3 + tijd, vec2(12.9898, 78.233))) * 43758.5453); c += (k - .5) * .025;",
      " gl_FragColor = vec4(c * fade, 1.0); }"].join("\n")});
  const pass = (mat, doel) => { vlak.material = mat; renderer.setRenderTarget(doel); renderer.render(nb, ortho); };
  let W = 0, H = 0;
  maat = () => {
    W = innerWidth; H = innerHeight; renderer.setSize(W, H, false); cv.style.width = W + "px"; cv.style.height = H + "px";
    camera.aspect = W / H; camera.fov = W / H < .7 ? 62 : 52; camera.updateProjectionMatrix();
    const pw = Math.round(W * dpr), ph = Math.round(H * dpr); rtBeeld.setSize(pw, ph); rtA.setSize(Math.max(2, pw >> 2), Math.max(2, ph >> 2)); rtB.setSize(Math.max(2, pw >> 2), Math.max(2, ph >> 2));
  };
  maat(); window.addEventListener("resize", maat);

  // ---- teksten (HTML) ----
  const kies = (l, i) => vt(l[i % l.length][0], l[i % l.length][1]);
  // teksten per stuk van de reis (van keytag naar keytag): wat je in díe periode deed, op de weg tussen die twee keytags
  const teksten = [];
  geg.segmenten.forEach((seg, k) => {
    const a = tagZ(k), b = k < n - 1 ? tagZ(k + 1) : Z_END + 30, lijst = reisSegmentTeksten(seg, k);
    teksten.push({k, lijst});   // wanneer ze komen, wordt hieronder in de tijdlijn bepaald
  });
  titelSub.textContent = kies(REIS_TEKST.compliment, eigen.length + n);

  // ---- tijdlijn ----
  // per stuk tussen twee keytags ruim tijd voor twee rustige teksten (langere reis = langer filmpje; tik = door naar het eind)
  const T_INTRO = 3.4, T_REIS = Math.max(18, Math.min(66, 4 + n * 8.4)), T_EIND = T_INTRO + T_REIS;
  const Z0 = 30, Z_STOP = Z_END + 13;
  const camZop = t => {
    if(t <= T_INTRO) return Z0;
    if(t >= T_EIND) return Z_STOP;
    const u = (t - T_INTRO) / T_REIS, a = .12, b = .28, v = 1 / (1 - a / 2 - b / 2);
    const s2 = u < a ? v * u * u / (2 * a) : u < 1 - b ? v * (u - a / 2) : 1 - v * (1 - u) * (1 - u) / (2 * b);
    return Z0 + (Z_STOP - Z0) * s2;
  };
  // op welk moment is de camera bij plek z? (camZop loopt alleen maar af, dus zoeken door halveren)
  const tijdBij = z => { let a = T_INTRO, b = T_EIND; for(let i = 0; i < 40; i++){ const m = (a + b) / 2; if(camZop(m) > z) a = m; else b = m; } return (a + b) / 2; };
  // teksten in tijdvakken: per stuk van de reis, na het passeren van de keytag; nooit twee tegelijk
  const tekstVakken = [];
  teksten.forEach(({k, lijst}) => {
    const tA = Math.max(T_INTRO + .8, tijdBij(tagZ(k)) + .7), tB = (k < n - 1 ? tijdBij(tagZ(k + 1)) : T_EIND) - .3;
    const duur = tB - tA; if(duur < 2.6) return;
    const keuze = duur >= 7.2 ? lijst : lijst.slice(0, 1), vak = duur / keuze.length;
    keuze.forEach((tx, j) => { const n2 = el("div", "r3tekst r3" + tx.soort, tx.t); laag.appendChild(n2); tekstVakken.push({n: n2, van: tA + j * vak, lang: Math.min(vak - .35, 4.6)}); });
  });
  const kleurStops = [[0, [4, 7, 22], [26, 30, 64], [8, 10, 20], [255, 140, 90]], [.5, [12, 18, 60], [92, 62, 112], [20, 18, 34], [255, 120, 80]],
    [.82, [36, 58, 124], [238, 140, 96], [40, 32, 46], [255, 150, 90]], [1, [58, 104, 176], [255, 196, 140], [70, 60, 64], [255, 196, 130]]];
  const kleurOp = p => { let i = 0; while(i < kleurStops.length - 2 && p > kleurStops[i + 1][0]) i++; const a = kleurStops[i], b = kleurStops[i + 1], f = sm(a[0], b[0], p);
    return [1, 2, 3, 4].map(k => lin(a[k]).lerp(lin(b[k]), f)); };
  let t0 = performance.now(), sprong = 0, stil = null, vorige = 0, klaarGezet = false, eindKnal = false, camY = 0, muziekT = -1, muziekEind = false;
  const v3 = new THREE.Vector3(), kijkNaar = new THREE.Vector3();
  const frame = nu => {
    if(gesloten) return;
    const dt = Math.min(.05, (nu - (vorige || nu)) / 1000) || .016; vorige = nu;
    const t = stil != null ? stil : (nu - t0) / 1000 + sprong;
    const cz = camZop(t), reis = Math.max(0, Math.min(1, (Z0 - cz) / (Z0 - Z_STOP))), eindT = Math.max(0, t - T_EIND);
    const p = Math.min(1, reis * .88 + sm(0, 3.5, eindT) * .12);
    if(muziek){ if(t - muziekT > .5){ muziekT = t; muziek.voortgang(reis); } if(eindT > 0 && !muziekEind){ muziekEind = true; muziek.finale(); } }
    // camera: op ooghoogte boven de weg, kijkt een stuk vooruit; aan het eind iets omhoog en naar de keytag
    const kijkVer = 16, cx = padX(cz) * .85 + padX(cz - 6) * .15;
    const doelY = padY(cz) + 1.75 + Math.sin(t * 1.7) * .03 + sm(0, 3, eindT) * .6;
    camY = camY ? camY + (doelY - camY) * Math.min(1, dt * 4) : doelY;
    camera.position.set(cx, camY, cz);
    const naarEind = sm(.8, 1, reis);
    kijkNaar.set(padX(cz - kijkVer) * (1 - naarEind) + eX * naarEind, (padY(cz - kijkVer) + 1.5) * (1 - naarEind) + (eY + 3.4) * naarEind, cz - kijkVer);
    camera.lookAt(kijkNaar);
    // lucht, licht en mist: de zon komt langzaam van onder de horizon op
    const el2 = -.2 + p * .245, az = .1;   // eindigt laag boven de horizon: gouden uur
    const zonDir = v3.set(Math.sin(az) * Math.cos(el2), Math.sin(el2), -Math.cos(az) * Math.cos(el2)).normalize();
    luchtU.sunPosition.value.copy(zonDir).multiplyScalar(400000);
    const nachtF = 1 - sm(-.14, .03, el2);
    luchtU.uNacht.value = nachtF; luchtU.uTijd.value = t;
    luchtU.uNachtTop.value.copy(lin([3, 6, 20])); luchtU.uNachtHor.value.copy(lin([20, 24, 56]).lerp(lin([84, 52, 96]), sm(.3, .75, p)));
    const zonKl = lin([255, 112, 56]).lerp(lin([255, 206, 160]), sm(0, .12, el2));
    luchtU.uZonKl.value.copy(zonKl).multiplyScalar(sm(-.14, .02, el2));
    luchtU.uDag.value = .85;
    luchtU.uWolkDonker.value.copy(lin([8, 10, 22]).lerp(lin([70, 56, 86]), sm(.25, .8, p)).lerp(lin([140, 128, 150]), sm(.85, 1, p)));
    luchtU.uWolkLicht.value.copy(lin([26, 30, 54]).lerp(lin([236, 140, 120]), sm(.4, .9, p)).lerp(lin([255, 224, 196]), sm(.9, 1, p)));
    lucht.position.copy(camera.position);
    maan.position.set(camera.position.x - 520, camera.position.y + 330 - p * 120, camera.position.z - 700); maan.material.opacity = nachtF;
    const kHor = lin([20, 24, 56]).lerp(lin([110, 80, 116]), sm(.35, .75, p)).lerp(lin([246, 184, 132]), sm(.75, 1, p));
    mist.color.copy(kHor); mist.density = .0058 - p * .0038;
    hemi.color.copy(lin([36, 46, 96]).lerp(lin([176, 186, 226]), sm(.5, 1, p))); hemi.groundColor.copy(lin([16, 18, 22]).lerp(lin([90, 80, 60]), sm(.5, 1, p)));
    hemi.intensity = .4 + .5 * sm(.4, 1, p);
    zonL.color.copy(zonKl); zonL.intensity = 3.4 * sm(-.03, .08, el2);
    zonL.position.set(camera.position.x, camera.position.y, camera.position.z - 30).addScaledVector(zonDir, 300); zonL.target.position.set(camera.position.x, camera.position.y, camera.position.z - 30);
    maanL.intensity = .45 * nachtF;
    grasU.uTijd.value = t;
    // lantaarns: 's nachts fel, bij daglicht zachter
    const lampA = 1 - sm(.7, 1, p) * .7;
    lampGloeden.forEach(([sp, plas]) => { sp.material.opacity = lampA * (.85 + .15 * Math.sin(t * 9 + sp.position.z)); plas.material.opacity = .18 * lampA; });
    lampKopMat.color.setRGB(1, .86, .6).multiplyScalar(.5 + .5 * lampA);
    // keytags: namen naast de keytag (HTML), vonken bij het passeren
    tagObj.forEach(o => {
      const afst = cz - o.z;
      o.sp.material.rotation = Math.sin(t * 1.8 + o.i) * .05;
      o.halo.material.opacity = (.35 + .45 * sm(60, 8, afst)) * sm(1, 9, afst);   // vlak bij de camera weg: geen grote vlek
      if(!o.voorbij && afst < 6){ o.voorbij = true; knal(o.x, o.y + 2.5, o.z, 60, 2.2, [lin(ktFeestKleuren(o.tg.c)[0]), new THREE.Color(1, .85, .5), new THREE.Color(1, 1, 1)]); }
      const zicht = sm(46, 22, afst) * (1 - sm(7, 2.5, afst));
      if(zicht > .01){ v3.set(o.x + o.kant * .2, o.y + 2.9, o.z).project(camera); const px = (v3.x * .5 + .5) * W, py = (-v3.y * .5 + .5) * H;
        o.lab.style.opacity = zicht.toFixed(3); o.lab.style.transform = "translate(" + Math.round(px + (o.kant > 0 ? 34 : -34)) + "px," + Math.round(py) + "px) translate(" + (o.kant > 0 ? "0" : "-100%") + ",-50%)"; o.lab.classList.toggle("rechts", o.kant > 0); }
      else o.lab.style.opacity = "0";
    });
    // zwevende teksten: komen op je af als je hun plek nadert
    // teksten: één tegelijk, rustig in beeld (vervagen naar scherp), blijven staan, en zacht omhoog weg
    tekstVakken.forEach(tx => {
      const u = t - tx.van;
      if(u < 0 || u > tx.lang){ if(tx.n.style.opacity !== "0") tx.n.style.opacity = "0"; return; }
      const inn = sm(0, .9, u), uit = sm(tx.lang - .8, tx.lang, u), a = inn * (1 - uit);
      tx.n.style.opacity = a.toFixed(3);
      tx.n.style.transform = "translate(-50%,-50%) translateY(" + Math.round((1 - inn) * 26 - uit * 22) + "px) scale(" + (.95 + .05 * inn).toFixed(3) + ")";
      tx.n.style.filter = "blur(" + ((1 - inn + uit) * 5).toFixed(1) + "px)";
    });
    // de nieuwe keytag: lichtpunt aan de horizon, aan het eind stralen, vonken en de titel
    const naE = sm(0, 1.4, eindT);
    eindTag.material.rotation = Math.sin(t * 1.4) * .04;
    eindTag.position.y = eY + 3.8 + Math.sin(t * 1.6) * .08;
    eindHalo.material.opacity = .45 - .15 * naE + .06 * Math.sin(t * 3);
    stralen.material.opacity = 0;   // geen nep-stralen: de echte zon en de gloed doen het werk
    eindPlas.material.opacity = .3 + .2 * naE;
    if(eindT > .3 && !eindKnal){ eindKnal = true; knal(eX, eY + 3.8, Z_END, 220, 3.2, [lin(tagRgb), new THREE.Color(1, .85, .5), new THREE.Color(1, 1, 1)]); }
    if(eindT > .6 && rnd() < .3) knal(eX + (rnd() - .5) * 2, eY + 2.6, Z_END, 2, .8, [new THREE.Color(1, .85, .5), lin(tagRgb)]);
    // deeltjes van het seizoen (rond de camera, vallen of zweven)
    const se = seizOp(cz - 20), soort = se.p;
    dMat.color.copy(soort === "sneeuw" ? new THREE.Color(1, 1, 1) : soort === "bloesem" ? lin([255, 196, 214]) : soort === "blad" ? lin([232, 128, 46]) : lin([255, 220, 140]));
    dMat.size = soort === "sneeuw" ? .075 : soort === "pluis" ? .05 : .13; dMat.map = soort === "bloesem" || soort === "blad" ? blaadTex : gloedTex;
    dMat.blending = soort === "pluis" ? THREE.AdditiveBlending : THREE.NormalBlending;
    for(let k = 0; k < ND; k++){
      const i3 = k * 3, val = soort === "pluis" ? -.4 : (soort === "sneeuw" ? 1.6 : 1.1);
      dPos[i3 + 1] -= val * dSnel[k] * dt; dPos[i3] += Math.sin(t * 1.3 + k) * .6 * dt;
      let wx = dPos[i3], wy = dPos[i3 + 1], wz = dPos[i3 + 2];
      if(wy < -2) dPos[i3 + 1] = 22; if(wy > 24) dPos[i3 + 1] = -1;
      // meebewegen met de camera: deeltjes blijven om je heen
      const rz = wz - cz; if(rz > 4) dPos[i3 + 2] -= 74; if(rz < -70) dPos[i3 + 2] += 74;
      const rx = wx - camera.position.x; if(rx > 30) dPos[i3] -= 60; if(rx < -30) dPos[i3] += 60;
    }
    if(!deeltjes.userData.gezet){ deeltjes.userData.gezet = true; for(let k = 0; k < ND; k++){ dPos[k * 3] += camera.position.x; dPos[k * 3 + 1] += camY - 6; dPos[k * 3 + 2] += cz; } }
    dGeo.attributes.position.needsUpdate = true; dMat.needsUpdate = true;
    for(let i = 0; i < NV; i++){ if(vLeven[i] <= 0) continue; const i3 = i * 3; vSnel[i3 + 1] -= 2.4 * dt; vPos[i3] += vSnel[i3] * dt; vPos[i3 + 1] += vSnel[i3 + 1] * dt; vPos[i3 + 2] += vSnel[i3 + 2] * dt; vLeven[i] -= dt * .55;
      const f = Math.max(0, vLeven[i]); vKl[i3] *= .995; if(vLeven[i] <= 0){ vPos[i3 + 1] = -999; } }
    vGeo.attributes.position.needsUpdate = true; vGeo.attributes.color.needsUpdate = true;
    // intro, eindtitel en knoppen
    const ia = sm(.3, 1.3, t) * (1 - sm(2.6, 3.8, t));
    intro.style.opacity = ia.toFixed(3); intro.style.transform = "translate(-50%,-50%) scale(" + (1 + t * .015).toFixed(3) + ")";
    const ta = sm(.9, 2.3, eindT);
    titel.style.opacity = ta.toFixed(3); titel.style.transform = "translateX(-50%) translateY(" + Math.round((1 - ta) * 18) + "px)";
    titelSub.style.opacity = sm(1.8, 3, eindT).toFixed(3); titelDatum.style.opacity = sm(2.3, 3.4, eindT).toFixed(3);
    if(!klaarGezet && eindT > 3.4){ klaarGezet = true; knoppen.classList.add("toon"); if(muziek && muziek.echt) bron.classList.add("toon"); hint.classList.add("weg"); dicht.focus({preventScroll: true}); }
    // tekenen: scène → gloed → samenvoegen
    renderer.setRenderTarget(rtBeeld); renderer.render(scene, camera);
    helder.uniforms.t.value = rtBeeld.texture; pass(helder, rtA);
    for(let k = 0; k < 2; k++){
      vaag.uniforms.t.value = rtA.texture; vaag.uniforms.r.value.set(1 / rtA.width, 0); pass(vaag, rtB);
      vaag.uniforms.t.value = rtB.texture; vaag.uniforms.r.value.set(0, 1 / rtA.height); pass(vaag, rtA);
    }
    samen.uniforms.t.value = rtBeeld.texture; samen.uniforms.g.value = rtA.texture; samen.uniforms.tijd.value = t % 10;
    samen.uniforms.bel.value = 1.1 + (1 - p) * .5; samen.uniforms.sterk.value = .85;
    samen.uniforms.fade.value = Math.min(1, sm(0, 1.4, t) + (stil != null ? 1 : 0));
    pass(samen, null);
    requestAnimationFrame(frame);
  };
  opruimen = () => { renderer.dispose(); [rtBeeld, rtA, rtB].forEach(r => r.dispose()); scene.traverse(o => { if(o.geometry) o.geometry.dispose(); if(o.material){ if(o.material.map) o.material.map.dispose(); o.material.dispose(); } }); };
  opnieuw.onclick = () => { t0 = performance.now(); sprong = 0; stil = null; eindKnal = false; muziekEind = false; if(muziek) muziek.start(); klaarGezet = false; tagObj.forEach(o => o.voorbij = false); vLeven.fill(0); knoppen.classList.remove("toon"); bron.classList.remove("toon"); hint.classList.remove("weg"); };
  cv.addEventListener("click", () => { const nuT = (performance.now() - t0) / 1000 + sprong; if(nuT < T_EIND) sprong += T_EIND - nuT; });
  window.__reis3d = {zetTijd: sec => { stil = sec; }, door: () => { stil = null; }, duur: () => T_EIND + 4, vakken: () => tekstVakken.map(v => [+v.van.toFixed(1), +v.lang.toFixed(1), v.n.textContent])};
  t0 = performance.now(); if(muziek) muziek.start();
  requestAnimationFrame(frame);
}
