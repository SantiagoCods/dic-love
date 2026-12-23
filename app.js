(() => {
  "use strict";

  const C = window.CALENDARIO;
  const DIAS = [...C.dias].sort((a, b) => a.dia - b.dia);
  const N = DIAS.length;
  const porDia = new Map(DIAS.map((x) => [x.dia, x]));

  /* ---------- Diseño de los cajones (inspirado en ref-cal) ---------- */

  const FONDOS = {
    rosa: "#F3D3DC",
    marfil: "#F4EEE6",
    lila: "#EBCBD8",
    rosaMedio: "#E8B9CA",
    blush: "#F7E3E7"
  };
  const CINTAS = {
    rosa: "#E6CE9C",      // champaña
    marfil: "#E7A2B8",    // rosa satinado
    lila: "#FFF8F1",      // marfil satinado
    rosaMedio: "#E6CE9C",
    blush: "#E7A2B8"
  };

  // Con 13 días: cajones de distintos tamaños con los números revueltos, como en la referencia.
  // area = zona de la cuadrícula; forma: c = normal, a = alto, l = largo, g = grande.
  const POSICIONES = [
    { area: "b", forma: "c", motivo: "estrellas", fondo: "marfil" },   // 12
    { area: "f", forma: "a", motivo: "colgante", fondo: "marfil" },    // 13
    { area: "j", forma: "c", motivo: "esferas", fondo: "marfil" },     // 14
    { area: "a", forma: "c", motivo: "esquina", fondo: "rosa" },       // 15
    { area: "h", forma: "c", motivo: "copo", fondo: "rosaMedio" },     // 16
    { area: "e", forma: "a", motivo: "esferas", fondo: "lila" },       // 17
    { area: "l", forma: "c", motivo: "estrellas", fondo: "lila" },     // 18
    { area: "c", forma: "c", motivo: "arcoiris", fondo: "lila" },      // 19
    { area: "i", forma: "c", motivo: "corazones", fondo: "rosaMedio" },// 20
    { area: "d", forma: "a", motivo: "arbol", fondo: "rosaMedio" },    // 21
    { area: "g", forma: "l", motivo: "palabra", fondo: "blush" },      // 22
    { area: "k", forma: "c", motivo: "esquina", fondo: "rosa" },       // 23
    { area: "x", forma: "g", motivo: "aro", fondo: "rosa" }            // 24
  ];
  const conMosaico = N === POSICIONES.length;
  const MOTIVOS_LIBRES = ["estrellas", "esquina", "copo", "corazones", "arcoiris", "esferas"];
  const FONDOS_LIBRES = ["rosa", "marfil", "lila", "rosaMedio", "blush"];

  const params = new URLSearchParams(location.search);
  const CLAVE = `calendario-${C.anio}-abiertos`;
  const CLAVE_MUSICA = `calendario-${C.anio}-musica`;
  const CLAVE_RECUERDOS = `calendario-${C.anio}-recuerdos`;
  const CLAVE_ROMPECABEZAS = `calendario-${C.anio}-rompecabezas`;
  const CLAVE_JUEGOS = `calendario-${C.anio}-juegos`;

  // ?reiniciar borra lo que se ha abierto en este navegador.
  if (params.has("reiniciar")) {
    localStorage.removeItem(CLAVE);
    localStorage.removeItem(CLAVE_RECUERDOS);
    localStorage.removeItem(CLAVE_ROMPECABEZAS);
    localStorage.removeItem(CLAVE_JUEGOS);
    location.replace(location.pathname);
    return;
  }

  // Solo en el computador (localhost): en la página publicada no hace nada. ?prueba deja abrir todas sin guardar nada. ?prueba&fecha=2026-12-15 simula ese día.
  const prueba = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && params.has("prueba");
  const fechaSimulada = prueba && /^\d{4}-\d{2}-\d{2}$/.test(params.get("fecha") || "") ? params.get("fecha") : null;
  // La página se mueve siempre, aunque el celular o el computador pidan "menos movimiento" (así lo decidió quien la hizo).

  const $ = (id) => document.getElementById(id);
  const compartimentos = $("compartimentos");
  const estado = $("estado");
  const progreso = $("progreso");
  const aviso = $("aviso");
  const carta = $("carta");
  const audio = $("audio");
  const botonMusica = $("boton-musica");

  /* ---------- Fechas ---------- */

  const pad = (n) => String(n).padStart(2, "0");
  const fechaDe = (d) => `${C.anio}-12-${pad(d)}`;

  function hoy() {
    if (fechaSimulada) return fechaSimulada;
    const partes = {};
    new Intl.DateTimeFormat("en-CA", {
      timeZone: C.zonaHoraria || "America/Bogota",
      year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(new Date()).forEach((p) => { partes[p.type] = p.value; });
    return `${partes.year}-${partes.month}-${partes.day}`;
  }

  let hoyStr = hoy();
  const disponible = (d) => (prueba && !fechaSimulada) || fechaDe(d) <= hoyStr;
  const diasQueFaltan = (d) => Math.round((Date.parse(fechaDe(d)) - Date.parse(hoyStr)) / 864e5);
  const diaSemana = (d) => new Date(Date.UTC(C.anio, 11, d, 12)).toLocaleDateString("es-CO", { weekday: "long", timeZone: "UTC" });
  const fechaLarga = (d) => `${diaSemana(d)} ${d} de diciembre`;
  const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  /* ---------- Estado guardado ---------- */

  let abiertos = new Set();
  if (!prueba) {
    try { abiertos = new Set(JSON.parse(localStorage.getItem(CLAVE) || "[]")); } catch (e) { abiertos = new Set(); }
  }
  function guardar() {
    if (prueba) return;
    try { localStorage.setItem(CLAVE, JSON.stringify([...abiertos])); } catch (e) { /* navegador privado */ }
  }

  if (prueba) $("aviso-prueba").hidden = false;

  /* ---------- Dibujos en lámina dorada ---------- */

  const r1 = (n) => Math.round(n * 10) / 10;

  function destellito(x, y, r) {
    const k = r * 0.22;
    return `<path class="o-relleno" d="M${x} ${r1(y - r)}Q${r1(x + k)} ${r1(y - k)} ${r1(x + r)} ${y}Q${r1(x + k)} ${r1(y + k)} ${x} ${r1(y + r)}Q${r1(x - k)} ${r1(y + k)} ${r1(x - r)} ${y}Q${r1(x - k)} ${r1(y - k)} ${x} ${r1(y - r)}Z"/>`;
  }
  const punto = (x, y, r = 1.2) => `<circle class="o-relleno" cx="${x}" cy="${y}" r="${r}"/>`;

  function esfera(x, arriba, yBola, r) {
    const tapaY = yBola - r - 3.4;
    return `<path class="o-trazo fino" d="M${x} ${arriba}V${r1(tapaY)}"/>` +
      `<rect class="o-trazo fino" x="${r1(x - 2.6)}" y="${r1(tapaY)}" width="5.2" height="3.4" rx=".6"/>` +
      `<circle class="o-trazo" cx="${x}" cy="${yBola}" r="${r}"/>` +
      `<path class="o-trazo fino" d="M${r1(x - r)} ${yBola}Q${x} ${r1(yBola + r * 0.5)} ${r1(x + r)} ${yBola}M${r1(x - r * 0.8)} ${r1(yBola - r * 0.5)}Q${x} ${r1(yBola - r * 0.1)} ${r1(x + r * 0.8)} ${r1(yBola - r * 0.5)}"/>`;
  }

  function estrella5(x, y, r) {
    let d = "";
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      d += `${i ? "L" : "M"}${r1(x + rr * Math.cos(a))} ${r1(y + rr * Math.sin(a))}`;
    }
    return `<path class="o-trazo" d="${d}Z"/>`;
  }

  function copo(x, y, r) {
    let d = "";
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const ex = x + r * Math.cos(a), ey = y + r * Math.sin(a);
      d += `M${x} ${y}L${r1(ex)} ${r1(ey)}`;
      const mx = x + r * 0.62 * Math.cos(a), my = y + r * 0.62 * Math.sin(a);
      for (const s of [-1, 1]) {
        const b = a + s * 0.7;
        d += `M${r1(mx)} ${r1(my)}L${r1(mx + r * 0.3 * Math.cos(b))} ${r1(my + r * 0.3 * Math.sin(b))}`;
      }
    }
    return `<path class="o-trazo fino" d="${d}"/>`;
  }

  function corazon(x, y, s) {
    return `<path class="o-trazo" d="M${x} ${r1(y + s * 0.9)}C${r1(x - s * 1.4)} ${r1(y + s * 0.05)} ${r1(x - s * 0.85)} ${r1(y - s * 0.95)} ${x} ${r1(y - s * 0.3)}C${r1(x + s * 0.85)} ${r1(y - s * 0.95)} ${r1(x + s * 1.4)} ${r1(y + s * 0.05)} ${x} ${r1(y + s * 0.9)}Z"/>`;
  }

  function arcos(cx, cy, radios) {
    return radios.map((r) => `<path class="o-trazo" d="M${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx} ${cy - r}"/>`).join("");
  }

  function arbol(x, arriba, h) {
    const pts = [[x, arriba + 6], [x - 0.12 * h, arriba + 0.22 * h], [x + 0.18 * h, arriba + 0.4 * h], [x - 0.25 * h, arriba + 0.6 * h], [x + 0.32 * h, arriba + 0.8 * h], [x - 0.36 * h, arriba + h]];
    let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
      d += `Q${r1((ax + bx) / 2)} ${r1(Math.max(ay, by) + 0.07 * h)} ${r1(bx)} ${r1(by)}`;
    }
    const bolitas = pts.slice(1).map(([px, py], i) => punto(r1(px + (i % 2 ? -3 : 3)), r1(py + 4), 1.4)).join("");
    return `<path class="o-trazo" d="${d}"/>${bolitas}${destellito(x, arriba, 0.09 * h)}`;
  }

  const numero = (x, y, size, d) => `<text class="o-numero" x="${x}" y="${y}" font-size="${size}" text-anchor="middle">${d}</text>`;

  // Cada forma tiene su propio lienzo para que el dibujo no se deforme.
  const LIENZOS = { c: [128, 100], a: [100, 172], l: [270, 100], g: [124, 100] };

  function arte(forma, motivo, d) {
    if (forma === "g") {
      // La grande: el número dentro de una esfera, como el 12 de la referencia.
      return `<path class="o-trazo fino" d="M44 0V30"/><rect class="o-trazo" x="39.5" y="30" width="9" height="5" rx="1"/>` +
        `<circle class="o-trazo" cx="44" cy="62" r="27"/><circle class="o-trazo fino" cx="44" cy="62" r="23.5"/>` +
        numero(44, 72.5, 30, d) +
        destellito(12, 20, 6) + destellito(98, 62, 7) + destellito(112, 87, 4) + destellito(14, 86, 4.5) +
        punto(80, 14) + punto(24, 44, 1.1) + punto(84, 92, 1) + punto(110, 46, 1);
    }
    if (forma === "a") {
      const num = numero(34, 160, 52, d);
      if (motivo === "arbol") return arbol(32, 26, 82) + punto(88, 96) + destellito(88, 128, 5) + punto(86, 150, 1.1) + num;
      if (motivo === "colgante") return `<path class="o-trazo fino" d="M30 0V64"/>` + estrella5(30, 78, 12) + esfera(88, 0, 118, 7) + destellito(52, 102, 4) + punto(12, 104) + num;
      return esfera(22, 0, 92, 11) + esfera(48, 0, 62, 7) + esfera(88, 0, 122, 8) + punto(14, 120) + destellito(58, 104, 4) + num;
    }
    if (forma === "l") {
      return numero(44, 86, 56, d) +
        `<text class="o-palabra" x="156" y="66" font-size="30" text-anchor="middle">Navidad</text>` +
        `<path class="o-trazo fino" d="M112 75Q156 85 200 73"/>` +
        destellito(110, 26, 6) + destellito(204, 32, 4) + punto(132, 20) + punto(180, 22, 1) + destellito(254, 76, 6) + punto(246, 92, 1);
    }
    // Forma normal
    const num = numero(38, 87, 56, d);
    const deco = {
      estrellas: destellito(20, 17, 7) + destellito(56, 12, 3.6) + punto(38, 21, 1.3) + punto(72, 22, 1) + destellito(113, 66, 8) + punto(106, 88, 1.3) + punto(120, 80, 1) + destellito(114, 12, 3.2),
      esquina: `<path class="o-suave" d="M128 100L128 58Q112 82 90 100Z"/><path class="o-trazo fino" d="M128 50Q108 80 82 100"/>` + destellito(22, 16, 5) + punto(42, 12) + punto(60, 22, 1),
      arcoiris: arcos(128, 100, [12, 18, 24, 30]) + destellito(20, 16, 5) + punto(44, 12) + punto(62, 22, 0.9),
      copo: copo(113, 70, 11) + copo(22, 16, 6.5) + punto(46, 12) + punto(62, 22, 0.9) + punto(106, 92, 1),
      corazones: corazon(113, 68, 9) + corazon(119, 90, 4.5) + corazon(22, 16, 6) + punto(44, 12) + punto(62, 22, 0.9),
      esferas: esfera(113, 0, 72, 8) + destellito(22, 16, 5) + punto(42, 12) + punto(60, 22, 1)
    };
    return (deco[motivo] || deco.estrellas) + num;
  }

  const MONO =
    `<svg class="mono" viewBox="0 0 100 80" aria-hidden="true">` +
      `<path class="cola cola-a" d="M47 42L33 72L38 70L40 76L52 45Z"/>` +
      `<path class="cola cola-b" d="M53 42L67 72L62 70L60 76L48 45Z"/>` +
      `<g class="lazo-a"><path class="lazo" d="M50 38C38 18 12 20 16 36C19 50 38 47 50 38Z"/><ellipse class="lazo-hueco" cx="29" cy="35" rx="7" ry="3.6" transform="rotate(-10 29 35)"/><path class="lazo-brillo" d="M22 27Q30 23 38 28"/></g>` +
      `<g class="lazo-b"><path class="lazo" d="M50 38C62 18 88 20 84 36C81 50 62 47 50 38Z"/><ellipse class="lazo-hueco" cx="71" cy="35" rx="7" ry="3.6" transform="rotate(10 71 35)"/><path class="lazo-brillo" d="M62 28Q70 23 78 27"/></g>` +
      `<rect class="nudo" x="44.5" y="32" width="11" height="12" rx="3.5"/>` +
    `</svg>`;

  const PAPEL_SEDA =
    `<svg class="papel-seda" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">` +
      `<path d="M0 0L58 8L44 46L2 38Z"/><path d="M100 0L96 58L56 44L64 4Z"/><path d="M0 100L4 54L46 60L38 100Z"/><path d="M100 100L50 96L58 56L98 64Z"/>` +
    `</svg>`;

  function sobre(d) {
    return `<svg class="sobre" viewBox="0 0 60 42" aria-hidden="true">` +
      `<rect class="sobre-papel" x="1" y="1" width="58" height="40" rx="1.5"/>` +
      `<path class="sobre-solapa" d="M1.5 2L30 22L58.5 2"/>` +
      `<path class="sobre-sello" d="M30 25C26 22 26.5 19 28.3 19C29.3 19 29.8 19.7 30 20.3C30.2 19.7 30.7 19 31.7 19C33.5 19 34 22 30 25Z"/>` +
      `<text class="o-numero" x="30" y="37" font-size="10" text-anchor="middle">${d}</text>` +
    `</svg>`;
  }

  /* ---------- Armar el estuche ---------- */

  if (!conMosaico) compartimentos.classList.add("libre");

  const cajones = new Map();
  DIAS.forEach((info, k) => {
    const d = info.dia;
    const ultima = k === N - 1;
    const pos = conMosaico ? POSICIONES[k] : {
      area: null,
      forma: ultima ? "g" : "c",
      motivo: ultima ? "aro" : MOTIVOS_LIBRES[k % MOTIVOS_LIBRES.length],
      fondo: FONDOS_LIBRES[k % FONDOS_LIBRES.length]
    };

    const casilla = document.createElement("div");
    casilla.className = "casilla" + (pos.forma === "g" ? " grande" : "");
    if (pos.area) casilla.style.gridArea = pos.area;

    const b = document.createElement("button");
    b.type = "button";
    b.className = `cajon forma-${pos.forma}`;
    b.style.setProperty("--fondo", FONDOS[pos.fondo]);
    b.style.setProperty("--cinta", pos.forma === "g" ? "#FFF8F1" : CINTAS[pos.fondo]);
    const [w, h] = LIENZOS[pos.forma];
    b.innerHTML =
      `<span class="interior">${PAPEL_SEDA}${sobre(d)}</span>` +
      `<span class="tapa">` +
        `<svg class="arte" viewBox="0 0 ${w} ${h}" aria-hidden="true">${arte(pos.forma, pos.motivo, d)}</svg>` +
        `<span class="cinta cinta-v"></span><span class="cinta cinta-h"></span>` +
        MONO +
        `<span class="destello"></span>` +
      `</span>`;
    b.addEventListener("click", () => tocar(d, b));

    casilla.appendChild(b);
    compartimentos.appendChild(casilla);
    cajones.set(d, b);
  });

  /* ---------- Estado visible ---------- */

  function actualizar() {
    hoyStr = hoy();
    const pendientes = [];
    cajones.forEach((b, d) => {
      const disp = disponible(d);
      const abierto = abiertos.has(d);
      b.classList.toggle("bloqueado", !disp);
      b.classList.toggle("hoy", disp && !abierto && fechaDe(d) === hoyStr);
      if (disp && !abierto) pendientes.push(d);
      b.setAttribute("aria-label",
        abierto ? `Día ${d}, ya abierta. Volver a leer la cartita.`
        : disp ? `Día ${d}, toca para abrirla.`
        : `Día ${d}, se abre el ${fechaLarga(d)}.`);
    });

    const nombre = C.nombre ? `, ${C.nombre}` : "";
    const primera = DIAS[0].dia;
    let frase;
    if (abiertos.size >= N) frase = `Todas abiertas. Feliz Navidad${nombre}.`;
    else if (pendientes.length > 1) frase = `Tienes ${pendientes.length} cajitas por abrir${nombre}. Empieza por la ${pendientes[0]}.`;
    else if (pendientes.length === 1) frase = fechaDe(pendientes[0]) === hoyStr
      ? `Hoy se abre la ${pendientes[0]}${nombre}.`
      : `Te queda la ${pendientes[0]} por abrir${nombre}.`;
    else if (!disponible(primera)) frase = `La primera cajita se abre el ${fechaLarga(primera)}.`;
    else frase = `Ya abriste la de hoy${nombre}. Mañana hay otra.`;
    estado.textContent = frase;

    progreso.textContent = abiertos.size === 0 ? "" : `Llevas ${abiertos.size} de ${N} abiertas.`;
  }

  /* ---------- Sonido de apertura ---------- */

  // Cada roce está puesto donde ese movimiento va más rápido (medido cuadro por cuadro):
  // los dos tironcitos al moño, el moño que se afloja y se suelta, las dos cintas que se escurren
  // y la tapa que se despega y se levanta. Por eso el sonido y la animación tienen que arrancar juntos:
  // se usa Web Audio, con el sonido ya cargado, y la animación espera lo que tarda en salir por el parlante.
  const RUTA_ABRIR = "sonidos/abrir.mp3";
  const VOLUMEN_ABRIR = 0.9;
  const AC = window.AudioContext || window.webkitAudioContext;
  const bytesAbrir = AC
    ? fetch(RUTA_ABRIR).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)
    : Promise.resolve(null);
  let ctx = null;
  let bufferAbrir = null;

  function prepararSonido() {
    if (!AC) return false;
    if (!ctx) {
      try { ctx = new AC(); } catch (e) { return false; }
      // En iPhone, que suene aunque el celular esté en silencio, igual que la canción.
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* no importa */ }
    }
    if (!bufferAbrir) {
      bufferAbrir = bytesAbrir.then((b) => b && new Promise((ok) => {
        try { ctx.decodeAudioData(b.slice(0), ok, () => ok(null)); } catch (e) { ok(null); }
      }));
    }
    return true;
  }
  // Se prepara con el primer toque, así el sonido ya está listo cuando llega el clic.
  ["pointerdown", "touchstart", "keydown"].forEach((ev) =>
    document.addEventListener(ev, prepararSonido, { once: true, passive: true }));

  // Hace sonar la apertura y llama a empezar() cuando el sonido sale por el parlante.
  // Si el sonido tarda más de 300 ms, la animación no lo espera: el sonido entra después en el punto que le toca.
  function sonarApertura(empezar) {
    // Si la canción ya suena, se baja casi del todo mientras se abre la cajita, para que se oigan los roces
    // (que son muy suaves); vuelve a subir con la cartita.
    if (!audio.paused) fundirMusica(Math.min(volumenAhora(), (pista ? pista.volumen : VOLUMEN_FONDO) * 0.15), 0.4);

    let inicio = 0;
    const arrancar = (retrasoMs) => {
      if (inicio) return;
      inicio = performance.now() + retrasoMs;
      if (retrasoMs > 0) setTimeout(empezar, retrasoMs); else empezar();
    };
    const limite = setTimeout(() => arrancar(0), 300);

    if (!prepararSonido()) {
      // Navegador muy viejo, sin Web Audio: suena como antes, sin ajuste fino.
      try {
        const a = new Audio(RUTA_ABRIR);
        a.volume = VOLUMEN_ABRIR;
        const p = a.play();
        if (p) p.catch(() => {});
      } catch (e) { /* sin sonido */ }
      clearTimeout(limite);
      arrancar(0);
      return;
    }

    const despertar = ctx.state === "running" ? Promise.resolve() : Promise.resolve(ctx.resume()).catch(() => {});
    Promise.all([despertar, bufferAbrir]).then(([, buf]) => {
      if (!buf || ctx.state !== "running") { clearTimeout(limite); arrancar(0); return; }
      const fuente = ctx.createBufferSource();
      fuente.buffer = buf;
      const volumen = ctx.createGain();
      volumen.gain.value = VOLUMEN_ABRIR;
      fuente.connect(volumen);
      volumen.connect(ctx.destination);
      const margen = 0.02;
      const salida = Math.min(0.25, (ctx.outputLatency || 0) + (ctx.baseLatency || 0));
      if (!inicio) {
        clearTimeout(limite);
        fuente.start(ctx.currentTime + margen);
        arrancar(Math.round((margen + salida) * 1000));
      } else {
        // La animación ya va corriendo: el sonido entra justo en el punto donde va.
        const yaVa = (performance.now() - inicio) / 1000 + margen + salida;
        if (yaVa < buf.duration - 0.3) fuente.start(ctx.currentTime + margen, Math.max(0, yaVa));
      }
    });
  }

  /* ---------- Sonido propio de una cartita ---------- */

  // Campo "sonido" de un día: suena cuando aparece la cartita (y con el botón "Oír otra vez").
  // Mientras suena, la canción de fondo baja casi del todo; vuelve a subir cuando termina o al cerrar.
  const VOLUMEN_SONIDO_DIA = 0.9;
  const sonidosDia = new Map();   // ruta → promesa del sonido ya decodificado (o null)
  let sonidoDia = null;           // el que está sonando o por sonar: { parar }
  let vezSonido = 0;              // cambia al cerrar o repetir, para descartar esperas viejas

  function cargarSonidoDia(ruta) {
    if (!prepararSonido()) return Promise.resolve(null);
    if (!sonidosDia.has(ruta)) {
      sonidosDia.set(ruta, fetch(ruta)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((b) => b && new Promise((ok) => {
          try { ctx.decodeAudioData(b, ok, () => ok(null)); } catch (e) { ok(null); }
        }))
        .catch(() => null));
    }
    return sonidosDia.get(ruta);
  }

  function pararSonidoDia(subir = true) {
    vezSonido++;
    if (!sonidoDia) return;
    const s = sonidoDia;
    sonidoDia = null;
    s.parar();
    if (subir) subirMusica();
  }

  function sonarDia(d) {
    const dia = porDia.get(d);
    pararSonidoDia(false);
    if (dia && dia.sonido) sonarClip(dia.sonido, VOLUMEN_SONIDO_DIA, 0.3);   // cuando la cartita ya subió
  }

  // Hace sonar un audio corto (el de una cartita, el del gatito) con la canción casi en silencio.
  function sonarClip(ruta, volumenClip, retraso) {
    pararSonidoDia(false);
    const miVez = vezSonido;
    const yo = { parar: () => {} };
    const termino = () => { if (sonidoDia === yo) { sonidoDia = null; subirMusica(); } };
    sonidoDia = yo;   // desde ya, para que la canción no suba encima
    if (!audio.paused) fundirMusica(Math.min(volumenAhora(), (pista ? pista.volumen : VOLUMEN_FONDO) * 0.15), 0.4);
    const despertar = ctx && ctx.state !== "running" ? Promise.resolve(ctx.resume()).catch(() => {}) : Promise.resolve();
    Promise.all([cargarSonidoDia(ruta), despertar]).then(([buf]) => {
      if (miVez !== vezSonido) return;   // cerraron la cartita o lo volvieron a pedir
      if (buf && ctx && ctx.state === "running") {
        const fuente = ctx.createBufferSource();
        const volumen = ctx.createGain();
        volumen.gain.value = volumenClip;
        fuente.buffer = buf;
        fuente.connect(volumen);
        volumen.connect(ctx.destination);
        fuente.onended = termino;
        fuente.start(ctx.currentTime + retraso);
        yo.parar = () => { try { fuente.stop(); } catch (e) { /* ya había parado */ } };
      } else {
        // Sin Web Audio: un <audio> normal. Si el navegador no lo deja sonar solo, queda "Oír otra vez".
        const a = new Audio(ruta);
        a.volume = Math.min(1, volumenClip);
        a.onended = termino;
        yo.parar = () => a.pause();
        const p = a.play();
        if (p) p.catch(termino);
      }
    });
  }

  /* ---------- Gatito enojado: cuando se equivoca en un juego ---------- */

  const ENOJO = C.alEquivocarse || null;
  const capaGato = $("gato");
  const videoGato = $("gato-video");
  const gatoArriba = typeof capaGato.showPopover === "function";   // popover: queda encima de la cartita
  const VOLUMEN_ENOJO = 1.4;    // el sonido de Among Us viene bajito
  const TIEMPO_GATO = 5200;     // lo que dura el sonido y un poquito más
  let esperaGato = 0;

  // Se carga cuando se abre una cartita con juego, para que salga sin demora.
  function prepararEnojo() {
    if (!ENOJO) return;
    if (ENOJO.video && !videoGato.getAttribute("src")) {
      videoGato.muted = true;
      videoGato.preload = "auto";
      videoGato.src = ENOJO.video;
    }
    if (ENOJO.sonido) cargarSonidoDia(ENOJO.sonido);
  }
  function gatoVisible() {
    return capaGato.classList.contains("a-mano") || (gatoArriba && capaGato.matches(":popover-open"));
  }
  function enojarse() {
    if (!ENOJO) return;
    prepararEnojo();
    if (ENOJO.sonido) sonarClip(ENOJO.sonido, VOLUMEN_ENOJO, 0);
    if (!ENOJO.video) return;
    clearTimeout(esperaGato);
    capaGato.classList.remove("sale", "entra");
    if (gatoArriba) {
      // Con la cartita abierta, lo de afuera no recibe toques: el gatito va dentro de ella para poder cerrarlo.
      // Se vuelve a abrir para quedar encima de la cartita, que también está en la capa de arriba.
      const casa = carta.open ? carta : document.body;
      try {
        if (capaGato.matches(":popover-open")) capaGato.hidePopover();
        if (capaGato.parentNode !== casa) casa.append(capaGato);
        capaGato.showPopover();
      } catch (e) { /* nada */ }
    } else {
      (carta.open ? carta : document.body).append(capaGato);
      capaGato.classList.add("a-mano");
    }
    void capaGato.offsetWidth;
    capaGato.classList.add("entra");
    try { videoGato.currentTime = 0; } catch (e) { /* todavía cargando */ }
    const p = videoGato.play();
    if (p) p.catch(() => {});
    esperaGato = setTimeout(esconderGato, TIEMPO_GATO);
  }
  function esconderGato() {
    clearTimeout(esperaGato);
    if (!gatoVisible()) return;
    capaGato.classList.remove("entra");
    capaGato.classList.add("sale");
    esperaGato = setTimeout(() => {
      videoGato.pause();
      capaGato.classList.remove("sale", "a-mano");
      try { if (gatoArriba && capaGato.matches(":popover-open")) capaGato.hidePopover(); } catch (e) { /* nada */ }
    }, 280);
  }
  // Un toque lo cierra y calla el sonido.
  capaGato.addEventListener("click", () => { esconderGato(); pararSonidoDia(); });

  /* ---------- Interacción ---------- */

  const DURACION = 2600;
  let ocupado = false;

  function tocar(d, b) {
    if (ocupado) return;
    if (!disponible(d)) {
      if (musicaFallo) reproducir();
      b.classList.remove("sacudir");
      void b.offsetWidth;
      b.classList.add("sacudir");
      const faltan = diasQueFaltan(d);
      mostrarAviso(faltan === 1
        ? "Esta se abre mañana. Un poquito de paciencia."
        : `Esta se abre el ${fechaLarga(d)}. Faltan ${faltan} días.`);
      return;
    }
    const conSonido = porDia.get(d);
    if (conSonido && conSonido.sonido) cargarSonidoDia(conSonido.sonido);   // listo para cuando salga la cartita
    // La caja con video (el 24): la carta de antes (campo "antes"), el video de su canción y después la cartita
    const conVideo = !!(conSonido && conSonido.video && conSonido.musica);
    const conAntes = conVideo && !!conSonido.antes;
    if (abiertos.has(d)) {
      if (conAntes) { ponerPista(null); abrirCarta(d, true); subirMusica(); return; }
      if (conVideo) { prepararVideo(d); verVideo(d); return; }
      ponerPista(d); abrirCarta(d); subirMusica(); return;
    }

    abiertos.add(d);
    guardar();
    // Primero se quita el moñito y se abre la caja; después aparece la cartita y entra la canción.
    ocupado = true;
    if (conAntes) ponerPista(null); else if (conVideo) prepararVideo(d); else ponerPista(d);
    sonarApertura(() => {
      b.classList.add("desamarrando");
      // Las chispitas salen cuando la tapa se despega (59 % de la animación).
      setTimeout(() => chispitas(b), Math.round(DURACION * 0.6));
      setTimeout(() => {
        b.classList.remove("desamarrando");
        b.classList.add("abierto");
        actualizar();
      }, DURACION);
      setTimeout(() => {
        ocupado = false;
        if (conVideo && !conAntes) { verVideo(d); return; }
        abrirCarta(d, conAntes);
        subirMusica();
      }, DURACION + 150);
    });
  }

  let temporizadorAviso;
  function mostrarAviso(texto) {
    aviso.textContent = texto;
    aviso.classList.add("visible");
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(() => aviso.classList.remove("visible"), 3200);
  }

  /* ---------- Cartita ---------- */

  // El vale puede ser un texto ("Vale por una tarde de películas") o un bloque con
  // titulo, icono y lineas ("Válido: cuando tú quieras"), como el del día 13.
  const ICONOS_VALE = new Set(["masaje", "corazon", "palomitas"]);

  function armarVale(d, v) {
    const vale = $("carta-vale");
    vale.hidden = !v;
    if (!v) return;
    const datos = typeof v === "string" ? { titulo: v } : v;
    let titulo = String(datos.titulo || "").trim();
    let encabezado = datos.encabezado || "Vale por";
    const conVale = titulo.match(/^vale\s+por\s+/i);
    if (conVale) titulo = titulo.slice(conVale[0].length);
    else if (typeof v === "string") encabezado = "Vale";
    $("vale-encabezado").textContent = encabezado;
    $("vale-titulo").textContent = mayuscula(titulo);

    const lineas = $("vale-lineas");
    lineas.replaceChildren();
    for (const linea of [].concat(datos.lineas || [])) {
      const [, etiqueta, valor] = String(linea).match(/^([^:]{1,20}):\s*(.*)$/) || [];
      const dd = document.createElement("dd");
      if (etiqueta) {
        const dt = document.createElement("dt");
        dt.textContent = etiqueta.trim() + ":";
        dd.textContent = valor;
        lineas.append(dt, dd);
      } else {
        dd.className = "sola";
        dd.textContent = linea;
        lineas.append(dd);
      }
    }

    $("vale-icono").setAttribute("href", "#icono-" + (ICONOS_VALE.has(datos.icono) ? datos.icono : "corazon"));
    $("vale-numero").textContent = String(d);
  }

  let diaCarta = null;   // el día de la cartita que está abierta

  let antesDe = null;    // el día cuya carta de antes está abierta: al cerrarla empieza su video

  // antes: muestra la carta que va antes del video (campo "antes") en vez de la del día
  function abrirCarta(d, antes = false) {
    const dia = antes ? { boton: "Ver el video", ...porDia.get(d).antes } : porDia.get(d);
    antesDe = antes ? d : null;
    // Mientras la lee, el video se va alistando (después de que la carta termine de entrar)
    if (antes) setTimeout(() => cargaVideo.then(() => window.VideoCancion && window.VideoCancion.preparar()).catch(() => {}), 700);
    carta.style.setProperty("--c", cajones.get(d).style.getPropertyValue("--fondo"));
    $("carta-fecha").textContent = mayuscula(fechaLarga(d));
    $("carta-titulo").textContent = dia.titulo || `Día ${d}`;

    const mensaje = $("carta-mensaje");
    mensaje.replaceChildren(...String(dia.mensaje || "").split("\n").filter((t) => t.trim()).map((t) => {
      const p = document.createElement("p");
      p.textContent = t;
      return p;
    }));

    armarVale(d, dia.vale);

    const figura = $("carta-foto");
    const img = $("carta-img");
    if (dia.foto) {
      figura.hidden = false;
      img.onerror = () => { figura.hidden = true; };
      img.alt = `Foto del ${d} de diciembre`;
      img.src = dia.foto;
    } else {
      figura.hidden = true;
      img.removeAttribute("src");
    }

    const galeria = $("carta-galeria");
    const fotos = [].concat(dia.fotos || []).filter(Boolean);
    galeria.hidden = !fotos.length;
    galeria.replaceChildren(...fotos.map((ruta, i) => {
      const fig = document.createElement("figure");
      fig.className = "polaroid";
      const im = document.createElement("img");
      im.alt = `Foto ${i + 1} del ${d} de diciembre`;
      im.onerror = () => { fig.hidden = true; };
      im.src = ruta;
      fig.append(im);
      return fig;
    }));
    $("carta-oir").hidden = !dia.sonido;
    $("carta-video").hidden = !(dia.video && dia.musica);
    diaCarta = d;

    armarRecuerdos(d);
    armarRompecabezas(d);
    armarJuegos(d);

    const boton = $("carta-boton");
    boton.hidden = !dia.boton;
    boton.textContent = dia.boton || "";

    const enlace = $("carta-enlace");
    if (dia.enlace && dia.enlace.url) {
      enlace.hidden = false;
      enlace.href = dia.enlace.url;
      enlace.textContent = dia.enlace.texto || "Abrir";
    } else {
      enlace.hidden = true;
    }

    $("carta-firma").textContent = C.firma || "";
    if (!carta.open) carta.showModal();
    chispasSobreCarta();
    carta.querySelector(".hoja").scrollTop = 0;
    sonarDia(d);
  }

  // El botón de la cartita (campo "boton"): si hay una foto esperando la revela;
  // si no, lanza chispitas grandes.
  $("carta-boton").addEventListener("click", (e) => {
    if (antesDe !== null) { carta.close(); return; }
    if (!siguienteRecuerdo()) chispitas(e.currentTarget, true);
  });

  /* ---------- Recuerdos: fotos que aparecen con el botón ---------- */

  // Campo "recuerdos" de un día: al abrir la cartita no se ve ninguna foto. Cada vez que presionan el botón
  // cae la siguiente, difuminada y con un candadito; un momento después el candado se abre y la foto se
  // revela con chispitas. Cuántas lleva reveladas se guarda, para que sigan ahí al volver a abrir la cartita.
  let reveladas = {};
  if (!prueba) {
    try { reveladas = JSON.parse(localStorage.getItem(CLAVE_RECUERDOS) || "{}") || {}; } catch (e) { reveladas = {}; }
  }
  function guardarReveladas() {
    if (prueba) return;
    try { localStorage.setItem(CLAVE_RECUERDOS, JSON.stringify(reveladas)); } catch (e) { /* navegador privado */ }
  }

  const cajaRecuerdos = $("carta-recuerdos");
  const ESPERA_DIFUMINADA = 1000;   // ms que se ve difuminada antes de revelarse
  let diaRecuerdos = null;          // el día cuyos recuerdos están en la cartita
  let tanda = 0;                    // cambia cada vez que se arma la cartita, para descartar esperas viejas
  let revelando = false;

  const CANDADO =
    '<svg class="candado" viewBox="0 0 48 48" aria-hidden="true">' +
    '<path class="arco" d="M16.5 22v-5.5a7.5 7.5 0 0 1 15 0V22" fill="none" stroke="url(#oro-vale)" stroke-width="3" stroke-linecap="round" />' +
    '<rect x="11.5" y="21" width="25" height="19.5" rx="4" fill="url(#oro-claro)" stroke="url(#oro-vale)" stroke-width="1.6" />' +
    '<circle cx="24" cy="29" r="2.5" fill="url(#oro-vale)" />' +
    '<rect x="22.9" y="29.5" width="2.2" height="5.2" rx="1.1" fill="url(#oro-vale)" />' +
    "</svg>";

  function listaRecuerdos(d) {
    const dia = porDia.get(d);
    return [].concat((dia && dia.recuerdos) || []).filter(Boolean).map((r, i) => {
      const datos = typeof r === "string" ? { foto: r } : r;
      const texto = String(datos.texto || "").trim();
      return { foto: datos.foto, texto, alt: texto || `Foto ${i + 1} del ${d} de diciembre` };
    }).filter((r) => r.foto);
  }

  function crearRecuerdo(r, oculta) {
    const fig = document.createElement("figure");
    fig.className = "recuerdo" + (oculta ? " oculta" : "");
    const marco = document.createElement("div");
    marco.className = "recuerdo-marco";
    const img = document.createElement("img");
    img.alt = oculta ? "" : r.alt;
    img.src = r.foto;
    const velo = document.createElement("span");
    velo.className = "recuerdo-velo";
    velo.innerHTML = CANDADO;
    marco.append(img, velo);
    const pie = document.createElement("figcaption");
    pie.textContent = r.texto;
    fig.append(marco, pie);
    return fig;
  }

  // Al abrir la cartita: solo las fotos que ya se revelaron.
  function armarRecuerdos(d) {
    tanda++;
    revelando = false;
    const lista = listaRecuerdos(d);
    diaRecuerdos = lista.length ? d : null;
    cajaRecuerdos.replaceChildren();
    const n = Math.min(reveladas[d] || 0, lista.length);
    for (let i = 0; i < n; i++) cajaRecuerdos.append(crearRecuerdo(lista[i], false));
    cajaRecuerdos.hidden = n === 0;
    for (const r of lista.slice(n)) new Image().src = r.foto;   // precarga, para que caigan de una
  }

  // Botón: trae la siguiente foto. Devuelve false si ya no quedan (o si una se está revelando).
  function siguienteRecuerdo() {
    if (diaRecuerdos === null || revelando) return false;
    const d = diaRecuerdos;
    const lista = listaRecuerdos(d);
    const ya = Math.min(reveladas[d] || 0, lista.length);
    if (ya >= lista.length) return false;
    revelando = true;
    const miTanda = tanda;
    reveladas[d] = ya + 1;
    guardarReveladas();

    const r = lista[ya];
    const fig = crearRecuerdo(r, true);
    fig.classList.add("nueva");
    cajaRecuerdos.hidden = false;
    cajaRecuerdos.append(fig);
    const img = fig.querySelector("img");
    const marco = fig.querySelector(".recuerdo-marco");

    const revelar = () => {
      if (miTanda !== tanda) return;
      mostrarEnHoja(fig);
      setTimeout(() => {
        if (miTanda !== tanda) return;
        fig.classList.remove("oculta");
        fig.classList.add("revelando");
        img.alt = r.alt;
        setTimeout(() => chispitas(marco, true), 250);   // cuando se suelta el candado
        setTimeout(() => {
          if (miTanda !== tanda) return;
          fig.classList.remove("revelando");
          revelando = false;
        }, 1700);
      }, ESPERA_DIFUMINADA);
    };
    const fallo = () => {   // si la foto no carga, se salta
      if (miTanda !== tanda) return;
      fig.remove();
      cajaRecuerdos.hidden = !cajaRecuerdos.children.length;
      revelando = false;
    };
    if (img.complete) (img.naturalWidth ? revelar : fallo)();
    else {
      img.addEventListener("load", revelar, { once: true });
      img.addEventListener("error", fallo, { once: true });
    }
    return true;
  }

  /* ---------- Rompecabezas ---------- */

  // Campo "rompecabezas" de un día: { foto, piezas (máximo 50), texto }. En la cartita sale la foto
  // difuminada con una ficha dorada; al tocarla se abre la mesa a pantalla completa con las piezas revueltas.
  // Cada pieza encaja sola cuando la sueltan cerca de su puesto. Cuando está armado, se guarda.
  const MAX_PIEZAS = 50;
  let armados = {};
  if (!prueba) {
    try { armados = JSON.parse(localStorage.getItem(CLAVE_ROMPECABEZAS) || "{}") || {}; } catch (e) { armados = {}; }
  }
  function guardarArmados() {
    if (prueba) return;
    try { localStorage.setItem(CLAVE_ROMPECABEZAS, JSON.stringify(armados)); } catch (e) { /* navegador privado */ }
  }

  const mesa = $("mesa");
  const area = $("mesa-area");
  const tablero = $("mesa-tablero");
  const guia = $("mesa-guia");
  const botonPista = $("mesa-pista");
  const finMesa = $("mesa-fin");
  const cajaRompe = $("carta-rompecabezas");
  const juegos = new Map();     // día → partida a medias (mientras la página siga abierta)
  let juego = null;             // la partida que está en la mesa
  let arrastre = null;          // { p, id, dx, dy }: la pieza que tienen agarrada
  const probador = document.createElement("canvas").getContext("2d");
  const nitidez = () => Math.min(2, window.devicePixelRatio || 1);
  const dentro = (v, min, max) => (max < min ? (min + max) / 2 : Math.min(max, Math.max(min, v)));

  // Ficha dorada de rompecabezas para la portada
  const FICHA =
    '<svg class="candado" viewBox="0 0 48 48" aria-hidden="true">' +
    '<path d="M12 16h8c0-4 1.8-6.6 4-6.6s4 2.6 4 6.6h8v8c4 0 6.6 1.8 6.6 4s-2.6 4-6.6 4v8H12v-8c3.2 0 5-1.7 5-4s-1.8-4-5-4z" ' +
    'fill="url(#oro-claro)" stroke="url(#oro-vale)" stroke-width="1.6" stroke-linejoin="round" />' +
    '<path d="M15.5 21.5c.6-1.6 1.8-2.4 3.4-2.6" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round" opacity=".85" />' +
    "</svg>";

  function datosRompe(d) {
    const dia = porDia.get(d);
    const r = dia && dia.rompecabezas;
    const datos = typeof r === "string" ? { foto: r } : r;
    if (!datos || !datos.foto) return null;
    return {
      foto: datos.foto,
      piezas: Math.max(4, Math.min(MAX_PIEZAS, Math.round(Number(datos.piezas) || 35))),
      texto: datos.texto || `¡Lo armaste, ${C.nombre || "mi amor"}!`
    };
  }

  // Columnas y filas: lo más cerca de las piezas pedidas (sin pasarse) y con piezas casi cuadradas.
  function cuadricula(aspecto, piezas) {
    let mejor = [2, 2], menor = Infinity;
    for (let cols = 2; cols <= 12; cols++) {
      for (let filas = 2; filas <= 12; filas++) {
        if (cols * filas > piezas) continue;
        const error = Math.abs(Math.log(aspecto * filas / cols)) * 3 + (piezas - cols * filas) / piezas;
        if (error < menor) { menor = error; mejor = [cols, filas]; }
      }
    }
    return mejor;
  }

  // La portada en la cartita: antes de armarlo, la foto difuminada con la ficha; después, la foto nítida.
  function armarRompecabezas(d) {
    const datos = datosRompe(d);
    cajaRompe.replaceChildren();
    cajaRompe.hidden = !datos;
    if (!datos) return;
    const listo = !!armados[d];

    const fig = document.createElement("figure");
    fig.className = "recuerdo rc-portada" + (listo ? "" : " oculta");
    const marco = document.createElement("button");
    marco.type = "button";
    marco.className = "recuerdo-marco";
    marco.setAttribute("aria-label", listo ? "Armar el rompecabezas otra vez" : "Armar el rompecabezas");
    const img = document.createElement("img");
    img.alt = listo ? datos.texto : "";
    img.src = datos.foto;
    const velo = document.createElement("span");
    velo.className = "recuerdo-velo";
    velo.innerHTML = FICHA;
    marco.append(img, velo);
    const pie = document.createElement("figcaption");
    pie.textContent = listo ? datos.texto : "Rompecabezas";
    if (!listo) {
      img.addEventListener("load", () => {
        const [cols, filas] = cuadricula(img.naturalWidth / img.naturalHeight, datos.piezas);
        pie.textContent = `Rompecabezas de ${cols * filas} piezas`;
      }, { once: true });
    }
    fig.append(marco, pie);

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = listo ? "rc-otra" : "boton-chispas";
    boton.textContent = listo ? "Armarlo otra vez" : "¡Ármalo!";
    const abrir = () => abrirMesa(d, listo);
    marco.addEventListener("click", abrir);
    boton.addEventListener("click", abrir);
    cajaRompe.append(fig, boton);
  }

  async function abrirMesa(d, deNuevo) {
    const datos = datosRompe(d);
    if (!datos) return;
    let j = deNuevo ? null : juegos.get(d);
    if (!j) {
      const img = new Image();
      img.src = datos.foto;
      try { await img.decode(); } catch (e) { return; }
      const [cols, filas] = cuadricula(img.naturalWidth / img.naturalHeight, datos.piezas);
      // Cada borde interior: hacia dónde sale la lengüeta (s), y un poquito de variación para que no
      // queden todas iguales. Va en unidades de pieza, así sirve para cualquier tamaño de pantalla.
      const borde = () => ({ s: Math.random() < 0.5 ? 1 : -1, d: azar(-0.05, 0.05), a: azar(0.9, 1.08) });
      const h = [], v = [];
      for (let f = 0; f <= filas; f++) h.push(Array.from({ length: cols }, () => (f === 0 || f === filas ? null : borde())));
      for (let f = 0; f < filas; f++) v.push(Array.from({ length: cols + 1 }, (_, c) => (c === 0 || c === cols ? null : borde())));
      const piezas = [];
      for (let f = 0; f < filas; f++) {
        for (let c = 0; c < cols; c++) {
          const el = document.createElement("canvas");
          el.className = "pieza";
          el.dataset.f = f;
          el.dataset.c = c;
          piezas.push({ f, c, fx: null, fy: null, puesta: false, z: 0, el });
        }
      }
      j = { d, datos, img, cols, filas, h, v, piezas, puestas: 0, resuelto: false, pista: false, zTope: 10 };
      juegos.set(d, j);
    }

    juego = j;
    arrastre = null;
    area.querySelectorAll(".pieza").forEach((e) => e.remove());
    area.append(...j.piezas.map((p) => p.el));
    $("mesa-fantasma").src = $("mesa-final").src = datos.foto;
    tablero.classList.remove("completo");
    finMesa.hidden = true;
    mostrarPista();
    if (!mesa.open) mesa.showModal();
    acomodar();
    contar();
  }

  // Tablero y bandejas según la pantalla: celular parado, tablero arriba y piezas abajo;
  // pantalla ancha, tablero al centro y piezas a los lados.
  function acomodar() {
    const j = juego;
    if (!j) return;
    const W = area.clientWidth, H = area.clientHeight;
    if (!W || !H) return;
    const asp = j.img.naturalWidth / j.img.naturalHeight;
    const m = Math.max(10, Math.min(W, H) * 0.03);
    let bw, bh, bx, by, bandejas;
    if (W / H < 1.05) {
      bw = Math.min(W - 2 * m, H * 0.5 * asp);
      bh = bw / asp;
      bx = (W - bw) / 2;
      by = m;
      const arriba = by + bh + m * 1.6;
      bandejas = [{ x: m, y: arriba, w: W - 2 * m, h: H - arriba - m }];
    } else {
      bh = Math.min(H - 2 * m, (W * 0.46) / asp);
      bw = bh * asp;
      bx = (W - bw) / 2;
      by = (H - bh) / 2;
      const lado = (W - bw) / 2 - 2 * m;
      bandejas = [{ x: m, y: m, w: lado, h: H - 2 * m }, { x: bx + bw + m, y: m, w: lado, h: H - 2 * m }];
    }
    const cw = bw / j.cols, ch = bh / j.filas, k = Math.min(cw, ch);
    Object.assign(j, { W, H, bx, by, bw, bh, cw, ch, k, pad: Math.ceil(0.36 * k + 6) });
    Object.assign(tablero.style, { left: bx + "px", top: by + "px", width: bw + "px", height: bh + "px" });

    for (const p of j.piezas) p.camino = caminoPieza(j, p);
    const dpr = nitidez();
    pintarGuia(j, dpr);
    for (const p of j.piezas) pintarPieza(j, p, dpr);
    if (j.piezas.some((p) => !p.puesta && p.fx === null)) revolver(j, bandejas);
    for (const p of j.piezas) colocar(p);
  }

  // Forma clásica de la lengüeta, de (0,0) a (1,0): u va a lo largo del borde y v hacia afuera.
  const LENGUETA = [
    [0.12, 0, 0.24, 0, 0.34, 0],
    [0.40, 0, 0.42, 0.06, 0.39, 0.12],
    [0.33, 0.22, 0.38, 0.32, 0.50, 0.32],
    [0.62, 0.32, 0.67, 0.22, 0.61, 0.12],
    [0.58, 0.06, 0.60, 0, 0.66, 0],
    [0.76, 0, 0.88, 0, 1, 0]
  ];
  // Un borde en coordenadas del tablero, de P a Q; la lengüeta sale hacia N (o al revés, según el signo).
  function segmentosBorde(P, Q, N, b, k) {
    if (!b) return { P, segs: [[P, Q, Q]] };
    const L = [Q[0] - P[0], Q[1] - P[1]];
    const pt = (u, w) => {
      const uu = u > 0 && u < 1 ? u + b.d : u;
      const ww = w * b.a * b.s * k;
      return [P[0] + L[0] * uu + N[0] * ww, P[1] + L[1] * uu + N[1] * ww];
    };
    return { P, segs: LENGUETA.map(([a, bb, c, dd, e, f]) => [pt(a, bb), pt(c, dd), pt(e, f)]) };
  }
  function agregarBorde(camino, { P, segs }, ox, oy, alReves) {
    if (!alReves) {
      for (const [c1, c2, e] of segs) camino.bezierCurveTo(c1[0] + ox, c1[1] + oy, c2[0] + ox, c2[1] + oy, e[0] + ox, e[1] + oy);
    } else {
      for (let i = segs.length - 1; i >= 0; i--) {
        const [c1, c2] = segs[i];
        const ini = i > 0 ? segs[i - 1][2] : P;
        camino.bezierCurveTo(c2[0] + ox, c2[1] + oy, c1[0] + ox, c1[1] + oy, ini[0] + ox, ini[1] + oy);
      }
    }
  }
  // La silueta de una pieza, en las coordenadas de su propio lienzo (con margen para las lengüetas).
  function caminoPieza(j, p) {
    const { cw, ch, k, pad } = j;
    const { f, c } = p;
    const ox = pad - c * cw, oy = pad - f * ch;
    const horizontal = (ff, cc) => segmentosBorde([cc * cw, ff * ch], [(cc + 1) * cw, ff * ch], [0, 1], j.h[ff][cc], k);
    const vertical = (ff, cc) => segmentosBorde([cc * cw, ff * ch], [cc * cw, (ff + 1) * ch], [1, 0], j.v[ff][cc], k);
    const camino = new Path2D();
    camino.moveTo(c * cw + ox, f * ch + oy);
    agregarBorde(camino, horizontal(f, c), ox, oy, false);       // arriba
    agregarBorde(camino, vertical(f, c + 1), ox, oy, false);     // derecha
    agregarBorde(camino, horizontal(f + 1, c), ox, oy, true);    // abajo
    agregarBorde(camino, vertical(f, c), ox, oy, true);          // izquierda
    camino.closePath();
    return camino;
  }

  function pintarPieza(j, p, dpr) {
    const ancho = j.cw + 2 * j.pad, alto = j.ch + 2 * j.pad;
    const cv = p.el;
    cv.width = Math.round(ancho * dpr);
    cv.height = Math.round(alto * dpr);
    cv.style.width = ancho + "px";
    cv.style.height = alto + "px";
    const g = cv.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, ancho, alto);
    if (!p.puesta) {   // sombrita de las piezas sueltas
      g.save();
      g.shadowColor = "rgba(70, 20, 45, 0.4)";
      g.shadowBlur = 5 * dpr;
      g.shadowOffsetY = 2 * dpr;
      g.fillStyle = "#FFFFFF";
      g.fill(p.camino);
      g.restore();
    }
    g.save();
    g.clip(p.camino);
    g.drawImage(j.img, j.pad - p.c * j.cw, j.pad - p.f * j.ch, j.bw, j.bh);
    // Relieve: luz arriba a la izquierda y sombra abajo a la derecha
    g.lineWidth = Math.max(1.6, j.k * 0.05);
    g.translate(1.2, 1.2);
    g.strokeStyle = "rgba(255, 255, 255, 0.5)";
    g.stroke(p.camino);
    g.translate(-2.4, -2.4);
    g.strokeStyle = "rgba(60, 20, 40, 0.3)";
    g.stroke(p.camino);
    g.restore();
    g.lineWidth = 0.8;
    g.strokeStyle = "rgba(60, 20, 40, 0.3)";
    g.stroke(p.camino);
  }

  // Las siluetas de todas las piezas dibujadas suavecito en el tablero, como guía.
  function pintarGuia(j, dpr) {
    guia.width = Math.round(j.bw * dpr);
    guia.height = Math.round(j.bh * dpr);
    const g = guia.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, j.bw, j.bh);
    g.strokeStyle = "rgba(176, 128, 52, 0.4)";
    g.lineWidth = 1;
    for (const p of j.piezas) {
      g.save();
      g.translate(p.c * j.cw - j.pad, p.f * j.ch - j.pad);
      g.stroke(p.camino);
      g.restore();
    }
  }

  // Reparte las piezas sueltas por las bandejas, en una rejilla desordenada para que no queden amontonadas.
  function revolver(j, bandejas) {
    const sueltas = j.piezas.filter((p) => !p.puesta).sort(() => Math.random() - 0.5);
    const total = bandejas.reduce((t, b) => t + Math.max(1, b.w * b.h), 0);
    const puestos = [];
    const alcance = j.k * 0.35;   // lo que sobresalen las lengüetas: que no se corten en la orilla
    for (const b of bandejas) {
      const n = Math.ceil((sueltas.length * Math.max(1, b.w * b.h)) / total);
      const cols = Math.max(1, Math.round(Math.sqrt((n * Math.max(b.w, 1)) / Math.max(b.h, 1))));
      const filas = Math.max(1, Math.ceil(n / cols));
      const pw = b.w / cols, ph = b.h / filas;
      for (let f = 0; f < filas; f++) {
        for (let c = 0; c < cols; c++) {
          const x = b.x + (c + 0.5) * pw - j.cw / 2 + azar(-1, 1) * Math.min(pw * 0.2, j.cw * 0.25);
          const y = b.y + (f + 0.5) * ph - j.ch / 2 + azar(-1, 1) * Math.min(ph * 0.2, j.ch * 0.25);
          puestos.push([
            dentro(x, b.x + alcance, b.x + b.w - j.cw - alcance),
            dentro(y, b.y + alcance, b.y + b.h - j.ch - alcance)
          ]);
        }
      }
    }
    puestos.sort(() => Math.random() - 0.5);
    sueltas.forEach((p, i) => {
      const [x, y] = puestos[i % puestos.length];
      p.fx = x / j.W;
      p.fy = y / j.H;
      p.z = ++j.zTope;
    });
  }

  // Esquina de arriba a la izquierda de la pieza (sin las lengüetas), en la mesa.
  function posicion(j, p) {
    return p.puesta ? [j.bx + p.c * j.cw, j.by + p.f * j.ch] : [p.fx * j.W, p.fy * j.H];
  }
  function colocar(p) {
    const [x, y] = posicion(juego, p);
    p.el.style.transform = `translate(${x - juego.pad}px, ${y - juego.pad}px)`;
    p.el.style.zIndex = p.puesta ? 1 : p.z;
  }

  // Qué pieza hay debajo del dedo: primero por la silueta exacta; si no, la más cercana (para dedos gruesos).
  function piezaEn(x, y) {
    const j = juego;
    const sueltas = j.piezas.filter((p) => !p.puesta).sort((a, b) => b.z - a.z);
    for (const p of sueltas) {
      const [px, py] = posicion(j, p);
      const lx = x - px + j.pad, ly = y - py + j.pad;
      if (lx < 0 || ly < 0 || lx > j.cw + 2 * j.pad || ly > j.ch + 2 * j.pad) continue;
      if (probador.isPointInPath(p.camino, lx, ly)) return p;
    }
    let mejor = null, cerca = j.k * 0.7;
    for (const p of sueltas) {
      const [px, py] = posicion(j, p);
      const dist = Math.hypot(x - (px + j.cw / 2), y - (py + j.ch / 2));
      if (dist < cerca) { cerca = dist; mejor = p; }
    }
    return mejor;
  }

  const enArea = (e) => {
    const r = area.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  area.addEventListener("pointerdown", (e) => {
    if (!juego || juego.resuelto || arrastre) return;
    const [x, y] = enArea(e);
    const p = piezaEn(x, y);
    if (!p) return;
    e.preventDefault();
    const [px, py] = posicion(juego, p);
    arrastre = { p, id: e.pointerId, dx: x - px, dy: y - py };
    p.z = ++juego.zTope;
    p.el.style.zIndex = p.z;
    p.el.classList.add("levantada");
    try { area.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
  });
  area.addEventListener("pointermove", (e) => {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    const j = juego;
    const [x, y] = enArea(e);
    // Que no se pueda sacar una pieza de la mesa
    arrastre.p.fx = dentro(x - arrastre.dx, -j.cw * 0.3, j.W - j.cw * 0.7) / j.W;
    arrastre.p.fy = dentro(y - arrastre.dy, -j.ch * 0.3, j.H - j.ch * 0.7) / j.H;
    colocar(arrastre.p);
  });
  const soltar = (e) => {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    const p = arrastre.p;
    arrastre = null;
    p.el.classList.remove("levantada");
    const j = juego;
    const [x, y] = posicion(j, p);
    if (Math.hypot(x - (j.bx + p.c * j.cw), y - (j.by + p.f * j.ch)) < Math.max(12, j.k * 0.3)) encajar(p);
  };
  area.addEventListener("pointerup", soltar);
  area.addEventListener("pointercancel", soltar);

  function encajar(p) {
    const j = juego;
    p.puesta = true;
    j.puestas++;
    pintarPieza(j, p, nitidez());   // ya puesta, sin sombra
    p.el.classList.add("encajando");
    colocar(p);
    setTimeout(() => p.el.classList.remove("encajando"), 250);
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { /* sin vibración */ }
    chispitas(p.el);
    contar();
    if (j.puestas === j.piezas.length) setTimeout(terminar, 350);
  }

  function contar() {
    if (juego) $("mesa-cuenta").textContent = `${juego.puestas} de ${juego.piezas.length} piezas`;
  }

  function terminar() {
    const j = juego;
    if (!j || j.resuelto) return;
    j.resuelto = true;
    juegos.delete(j.d);   // la próxima vez empieza revuelto otra vez
    armados[j.d] = true;
    guardarArmados();
    tablero.classList.add("completo");
    chispitas(tablero, true);
    setTimeout(() => chispitas(tablero, true), 700);
    $("mesa-felicidades").textContent = j.datos.texto;
    setTimeout(() => { if (juego === j) finMesa.hidden = false; }, 900);
  }

  function mostrarPista() {
    const si = !!(juego && juego.pista);
    tablero.classList.toggle("con-pista", si);
    botonPista.setAttribute("aria-pressed", String(si));
    botonPista.textContent = si ? "Ocultar la foto" : "Ver la foto";
  }
  botonPista.addEventListener("click", () => {
    if (!juego) return;
    juego.pista = !juego.pista;
    mostrarPista();
  });

  const cerrarMesa = () => { if (mesa.open) mesa.close(); };
  $("mesa-cerrar").addEventListener("click", cerrarMesa);
  $("mesa-volver").addEventListener("click", cerrarMesa);
  mesa.addEventListener("close", () => {
    arrastre = null;
    const d = juego ? juego.d : null;
    juego = null;
    if (d !== null && carta.open) armarRompecabezas(d);   // la cartita muestra cómo quedó
  });
  window.addEventListener("resize", () => { if (mesa.open) requestAnimationFrame(acomodar); });

  /* ---------- Juegos de la cartita ---------- */

  // Lo que ya resolvió en cada juego (candado abierto, parejas, trivia, arbolito). En ?prueba no se guarda.
  let jugados = {};
  if (!prueba) {
    try { jugados = JSON.parse(localStorage.getItem(CLAVE_JUEGOS) || "{}") || {}; } catch (e) { jugados = {}; }
  }
  function guardarJugado(clave, datos) {
    jugados[clave] = datos;
    if (prueba) return;
    try { localStorage.setItem(CLAVE_JUEGOS, JSON.stringify(jugados)); } catch (e) { /* navegador privado */ }
  }
  const hojaCarta = carta.querySelector(".hoja");
  function nodo(etiqueta, clase, texto) {
    const e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (texto != null) e.textContent = texto;
    if (etiqueta === "button") e.type = "button";
    return e;
  }
  function revolverLista(lista) {
    const a = lista.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const escoger = (lista) => lista[Math.floor(Math.random() * lista.length)];
  // Cada juego guarda en su caja un "turno"; si la cartita se vuelve a armar, las esperas viejas no hacen nada.
  const nuevoTurno = (caja) => (caja._turno = {});

  function armarJuegos(d) {
    const dia = porDia.get(d);
    if (dia.candado || dia.memoria || dia.trivia) prepararEnojo();
    armarSobre(d);
    armarRuleta(d);
    armarPalomitas(d);
    armarStickers(d);
    armarRaspa(d);
    armarConstelacion(d);
    armarCandado(d);
    armarMemoria(d);
    armarTrivia(d);
    armarArbolito(d);
  }

  /* --- Carta en sobre: el mensaje llega dentro de un sobre con sello de cera; se abre al romper el sello --- */

  // Borde de la cera, con ondas como una gota que se aplastó (siempre igual)
  function bordeCera() {
    const p = [];
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2;
      const r = 44 + (k % 2 ? 3.2 : -0.6) + Math.sin(k * 2.7) * 1.4;
      p.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    let d = "";
    for (let k = 0; k < p.length; k++) {
      const a = p[k], b = p[(k + 1) % p.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      d += k === 0 ? `M${m[0].toFixed(1)} ${m[1].toFixed(1)}` : "";
      const n = p[(k + 1) % p.length], m2 = [(n[0] + p[(k + 2) % p.length][0]) / 2, (n[1] + p[(k + 2) % p.length][1]) / 2];
      d += ` Q${n[0].toFixed(1)} ${n[1].toFixed(1)} ${m2[0].toFixed(1)} ${m2[1].toFixed(1)}`;
    }
    return d + "Z";
  }
  function selloDeCera() {
    const cera =
      `<path d="${bordeCera()}" fill="url(#cera-sello)" />` +
      '<circle r="29" fill="none" stroke="#7E1C3B" stroke-width="2.2" opacity=".55" />' +
      '<circle r="29" fill="none" stroke="#F49AB4" stroke-width="1" opacity=".45" transform="translate(-.8 -.8)" />' +
      // corazón hundido en la cera
      '<path d="M0 17C-11 9.5-17 3.6-17-4.2-17-9.6-13-13.6-8-13.6-4.6-13.6-1.6-11.6 0-8.6 1.6-11.6 4.6-13.6 8-13.6 13-13.6 17-9.6 17-4.2 17 3.6 11 9.5 0 17Z" fill="#8E2445" />' +
      '<path d="M0 15.4C-10 8.6-15.4 3.2-15.4-4-15.4-8.6-12-12-7.8-12" fill="none" stroke="#5E1229" stroke-width="1.6" opacity=".6" />' +
      '<path d="M2 15C11 8.4 15.6 3 15.6-4" fill="none" stroke="#F59BB5" stroke-width="1.4" opacity=".55" />' +
      '<ellipse cx="-17" cy="-22" rx="9" ry="5" fill="#FFFFFF" opacity=".22" transform="rotate(-30 -17 -22)" />';
    const grieta = "L5 -26 L-4 -8 L6 8 L-3 24 L4 60";
    return '<svg viewBox="-50 -50 100 100" aria-hidden="true"><defs>' +
      '<radialGradient id="cera-sello" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#EE7C9C" /><stop offset=".5" stop-color="#C2456A" /><stop offset="1" stop-color="#8A2141" /></radialGradient>' +
      `<clipPath id="sello-izq"><path d="M-60 -60 H-2 ${grieta} H-60Z" /></clipPath>` +
      `<clipPath id="sello-der"><path d="M60 -60 H-2 ${grieta} H60Z" /></clipPath></defs>` +
      `<g class="mitad izq"><g clip-path="url(#sello-izq)">${cera}</g></g>` +
      `<g class="mitad der"><g clip-path="url(#sello-der)">${cera}</g></g></svg>`;
  }

  function armarSobre(d) {
    const caja = $("carta-sobre");
    const cfg = porDia.get(d).sobre;
    const cerrado = !!cfg && !jugados[`sobre-${d}`];
    const turno = nuevoTurno(caja);
    hojaCarta.classList.toggle("con-sobre", cerrado);
    caja.classList.remove("fuera");
    caja.replaceChildren();
    caja.hidden = !cerrado;
    if (!cerrado) return;
    const para = (typeof cfg === "object" && cfg.para) || `Para: ${C.nombre}`;

    const estado = nodo("p", "juego-estado", "Te llegó una carta");
    const sobre = nodo("div", "cerrada");
    sobre.innerHTML =
      '<div class="cerrada-fondo"></div>' +
      '<div class="cerrada-carta"></div>' +
      '<svg class="cerrada-bolsillo" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 6 L150 112 L0 200Z" fill="#F3C1CF" />' +
      '<path d="M300 6 L150 112 L300 200Z" fill="#EFB7C8" />' +
      '<path d="M0 200 L150 98 L300 200Z" fill="#F6CDD9" />' +
      '<path d="M0 200 L150 98 L300 200" fill="none" stroke="#E2A0B5" stroke-width="1.2" />' +
      "</svg>" +
      '<svg class="cerrada-solapa" viewBox="0 0 300 124" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="solapa-sobre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2BACB" /><stop offset="1" stop-color="#E9A6BB" /></linearGradient></defs>' +
      '<path d="M0 0 H300 L158 116 Q150 122 142 116 Z" fill="url(#solapa-sobre)" stroke="#DE97AD" stroke-width="1.2" />' +
      "</svg>";
    sobre.querySelector(".cerrada-carta").textContent = para;
    const sello = nodo("button", "sello");
    sello.setAttribute("aria-label", "Romper el sello y abrir la carta");
    sello.innerHTML = selloDeCera();
    sobre.append(sello);
    const pista = nodo("p", "cerrada-pista", "Toca el sello para abrirla");
    caja.append(estado, sobre, pista);

    let abriendo = false;
    sello.addEventListener("click", () => {
      if (abriendo) return;
      abriendo = true;
      guardarJugado(`sobre-${d}`, { abierto: true });
      pista.textContent = "";
      sello.classList.add("apretado");
      try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) { /* sin vibración */ }
      const despues = (ms, fn) => setTimeout(() => { if (caja._turno === turno) fn(); }, ms);
      despues(140, () => { sello.classList.remove("apretado"); sello.classList.add("roto"); chispitas(sello); });
      despues(480, () => sobre.classList.add("abierta"));
      despues(1050, () => { sobre.classList.add("sale-carta"); estado.textContent = "¡Es para ti!"; });
      despues(1400, () => chispitas(sobre, true));
      despues(2500, () => caja.classList.add("fuera"));
      despues(3100, () => {
        caja.hidden = true;
        hojaCarta.classList.remove("con-sobre");
        hojaCarta.classList.add("recien-abierta");
        hojaCarta.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  }

  /* --- Ruleta: una o varias ruletas seguidas; lo que sale queda escrito en el vale del día --- */

  const COLORES_GAJO = ["#F7D3DF", "#FFFDF8", "#F1BCCD", "#FCEBD6"];
  const FLECHA_RULETA = '<svg viewBox="0 0 40 52" aria-hidden="true"><path d="M20 50 L4 14 A17 17 0 1 1 36 14 Z" fill="url(#oro-vale)" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round" /><circle cx="20" cy="15" r="5.5" fill="#FFF6E2" /></svg>';

  function ruedaSVG(opciones) {
    const n = opciones.length, paso = 360 / n, R = 100;
    const punto = (ang, r) => {
      const a = ((ang - 90) * Math.PI) / 180;
      return [(Math.cos(a) * r).toFixed(2), (Math.sin(a) * r).toFixed(2)];
    };
    let gajos = "", textos = "", focos = "";
    opciones.forEach((op, i) => {
      const a0 = i * paso, a1 = (i + 1) * paso;
      const [x0, y0] = punto(a0, R), [x1, y1] = punto(a1, R);
      // Que el último no quede del mismo color que el primero, que es su vecino
      const color = i === n - 1 && i % COLORES_GAJO.length === 0 && i > 0 ? COLORES_GAJO[2] : COLORES_GAJO[i % COLORES_GAJO.length];
      gajos += `<path class="gaj" data-i="${i}" d="M0 0 L${x0} ${y0} A${R} ${R} 0 ${paso > 180 ? 1 : 0} 1 ${x1} ${y1} Z" fill="${color}" stroke="#D9B676" stroke-width="1.2" />`;
      const medio = a0 + paso / 2;
      const largo = String(op).length;
      const tam = largo > 9 ? 10.5 : largo > 6 ? 12 : 13.5;
      textos += `<text transform="rotate(${medio.toFixed(2)}) translate(0 -64)" font-size="${tam}" text-anchor="middle" dominant-baseline="central">${String(op).replace(/[<&>]/g, "")}</text>`;
    });
    for (let k = 0; k < 24; k++) {
      const [x, y] = punto(k * 15, R + 6);
      focos += `<circle class="foco-ruleta" cx="${x}" cy="${y}" r="2.6" fill="${k % 2 ? "#FFF3C4" : "#FFD27A"}" style="animation-delay:-${((k % 6) * 0.23).toFixed(2)}s" />`;
    }
    return '<svg class="ruleta-rueda" viewBox="-114 -114 228 228" aria-hidden="true">' +
      `<circle r="${R + 7}" fill="none" stroke="url(#oro-vale)" stroke-width="9" />` +
      `<g class="gira">${gajos}<g fill="#24398F" font-family="Gochi Hand, Segoe Print, cursive">${textos}</g></g>` +
      `${focos}</svg>`;
  }

  function armarRuleta(d, nuevo = false) {
    const caja = $("carta-ruleta");
    const cfg = porDia.get(d).ruleta;
    const ruedas = [].concat(cfg || []).filter((r) => r && [].concat(r.opciones || []).length >= 2);
    const turno = nuevoTurno(caja);
    caja.replaceChildren();
    // Las líneas que la ruleta le había escrito al vale se quitan; se vuelven a poner si ya tiene resultado
    $("vale-lineas").querySelectorAll("[data-ruleta]").forEach((e) => e.remove());
    caja.hidden = !ruedas.length;
    if (!ruedas.length) return;
    const clave = `ruleta-${d}`;
    const guardado = !nuevo && jugados[clave] && jugados[clave].resultados;
    const resultados = [];

    function escribirEnVale(lista, brillar) {
      const vale = $("vale-lineas");
      vale.querySelectorAll("[data-ruleta]").forEach((e) => e.remove());
      lista.forEach((valor, k) => {
        const etiqueta = ruedas[k] && ruedas[k].etiqueta;
        if (!etiqueta) return;
        const dt = nodo("dt", brillar ? "nueva-linea" : "", etiqueta + ":");
        const dd = nodo("dd", brillar ? "nueva-linea" : "", valor);
        dt.dataset.ruleta = dd.dataset.ruleta = "1";
        vale.append(dt, dd);
      });
    }
    function resumen(lista, recien) {
      caja.replaceChildren();
      const estado = nodo("p", "juego-estado", "¡Listo!");
      const texto = nodo("p", "juego-final", `Te tocó: ${lista.join(" · ")}`);
      const nota = nodo("p", "ruleta-resultado", $("carta-vale").hidden ? "" : "Quedó anotado en tu vale.");
      const otra = nodo("button", "rc-otra", "Girar otra vez");
      otra.addEventListener("click", () => armarRuleta(d, true));
      caja.append(estado, texto, nota, otra);
      escribirEnVale(lista, recien);
      if (recien && !$("carta-vale").hidden) {
        setTimeout(() => { if (caja._turno === turno) $("carta-vale").scrollIntoView({ block: "center", behavior: "smooth" }); }, 900);
      }
    }
    if (guardado && guardado.length === ruedas.length) { resumen(guardado, false); return; }

    function mostrar(k) {
      caja.replaceChildren();
      const rueda = ruedas[k];
      const opciones = [].concat(rueda.opciones).map(String);
      const estado = nodo("p", "juego-estado", ruedas.length > 1 ? `Ruleta ${k + 1} de ${ruedas.length}` : "Gira la ruleta");
      const titulo = nodo("p", "ruleta-titulo", rueda.titulo || "¡Gira la ruleta!");
      const ruleta = nodo("div", "ruleta");
      ruleta.innerHTML = ruedaSVG(opciones);
      const flecha = nodo("div", "ruleta-flecha");
      flecha.innerHTML = FLECHA_RULETA;
      const centro = nodo("button", "ruleta-centro", "¡Gira!");
      ruleta.append(flecha, centro);
      const resultado = nodo("p", "ruleta-resultado");
      resultado.setAttribute("aria-live", "polite");
      const siguiente = nodo("button", "boton-chispas", k + 1 < ruedas.length ? "Siguiente ruleta" : "Ver mi resultado");
      siguiente.hidden = true;
      caja.append(estado, titulo, ruleta, resultado, siguiente);
      const gira = ruleta.querySelector(".gira");
      const paso = 360 / opciones.length;
      let angulo = 0;

      centro.addEventListener("click", () => {
        centro.disabled = true;
        const gana = Math.floor(Math.random() * opciones.length);
        // La flecha está arriba: el gajo ganador tiene que quedar con su centro (más o menos) en 0°
        const dentro = (0.5 + (Math.random() - 0.5) * 0.6) * paso;
        const destino = angulo + 360 * 5 + (360 - ((angulo % 360) + gana * paso + dentro) % 360);
        const desde = angulo, dur = 4800, inicio = performance.now();
        let gajoAntes = -1;
        function cuadro(ahora) {
          if (caja._turno !== turno) return;
          const x = Math.min(1, (ahora - inicio) / dur);
          angulo = desde + (destino - desde) * (1 - Math.pow(1 - x, 4));
          gira.setAttribute("transform", `rotate(${angulo.toFixed(2)})`);
          // La flecha "golpea" cada vez que pasa un gajo
          const gajo = Math.floor(((angulo % 360) + 360) % 360 / paso);
          if (gajo !== gajoAntes && gajoAntes !== -1 && flecha.animate) {
            flecha.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(-16deg)" }, { transform: "rotate(0deg)" }], { duration: 140, easing: "ease-out" });
          }
          gajoAntes = gajo;
          if (x < 1) { requestAnimationFrame(cuadro); return; }
          const valor = opciones[gana];
          resultados[k] = valor;
          const ganador = gira.querySelector(`.gaj[data-i="${gana}"]`);
          if (ganador) ganador.classList.add("gano");
          resultado.innerHTML = "";
          resultado.append("¡Te tocó: ", nodo("b", null, valor), "!");
          chispitas(ruleta, true);
          try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) { /* sin vibración */ }
          siguiente.hidden = false;
        }
        requestAnimationFrame(cuadro);
      });
      siguiente.addEventListener("click", () => {
        if (k + 1 < ruedas.length) { mostrar(k + 1); caja.scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
        guardarJugado(clave, { resultados: resultados.slice() });
        resumen(resultados, true);
      });
    }
    mostrar(0);
  }

  /* --- Atrapa las palomitas: caen crispetas y ella las atrapa con el balde; al ganar aparece el vale --- */

  let spritePalomita = null;
  function prepararPalomita() {
    if (spritePalomita) return;
    spritePalomita = document.createElement("canvas");
    spritePalomita.width = spritePalomita.height = 64;
    const c = spritePalomita.getContext("2d");
    for (const [x, y, r] of [[24, 34, 13], [40, 32, 14], [32, 20, 13], [30, 44, 11], [44, 45, 10]]) {
      const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      g.addColorStop(0, "#FFFFFF");
      g.addColorStop(0.6, "#FFF4DC");
      g.addColorStop(1, "#EED39A");
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, r, 0, 6.283);
      c.fill();
    }
    c.fillStyle = "#E9B949";
    c.beginPath();
    c.ellipse(34, 50, 5, 3.4, 0.4, 0, 6.283);
    c.fill();
  }

  function armarPalomitas(d, nuevo = false) {
    const caja = $("carta-palomitas");
    const cfg = porDia.get(d).palomitas;
    const turno = nuevoTurno(caja);
    if (caja._observador) caja._observador.disconnect();
    if (caja._medidor) caja._medidor.disconnect();
    caja.replaceChildren();
    caja.hidden = !cfg;
    $("carta-vale").classList.remove("ganado");
    if (!cfg) { hojaCarta.classList.remove("vale-por-ganar"); return; }
    prepararPalomita();
    const clave = `palomitas-${d}`;
    const meta = Math.max(3, Math.min(40, Math.round(Number(cfg.meta) || 15)));
    const yaGano = !!(jugados[clave] && jugados[clave].hecho);
    hojaCarta.classList.toggle("vale-por-ganar", !yaGano);

    const estado = nodo("p", "juego-estado", yaGano && !nuevo ? "¡Ganaste tu boleta!" : `Atrapa ${meta} palomitas para ganar tu boleta`);
    const cine = nodo("div", "cine");
    const lienzo = nodo("canvas");
    lienzo.tabIndex = 0;
    lienzo.setAttribute("role", "img");
    lienzo.setAttribute("aria-label", `Juego: atrapa ${meta} palomitas con el balde. Se mueve con el dedo o con las flechas.`);
    const aviso = nodo("button", "cine-aviso");
    cine.append(lienzo, aviso);
    const otra = nodo("button", "rc-otra", "Jugar otra vez");
    otra.hidden = !(yaGano && !nuevo);
    otra.addEventListener("click", () => armarPalomitas(d, true));
    caja.append(estado, cine, otra);
    const cx = lienzo.getContext("2d");

    function ponerAviso(html) { aviso.innerHTML = html; aviso.hidden = false; }
    let fase = yaGano && !nuevo ? "ganado" : "espera";
    if (fase === "ganado") ponerAviso('<span class="grande">¡Ganaste!</span><span>Tu boleta está arriba</span>');
    else ponerAviso(`<span class="grande">¡Función de palomitas!</span><span>Mueve el balde y atrapa ${meta}</span><small>Toca para empezar</small>`);

    let w = 0, h = 0, fondo = null, t = 0, antes = 0, corriendo = false, visible = false;
    let puntos = 0, proxima = 0.4, caen = [], chispas = [], letreros = [], balde = 0.5, objetivo = 0.5, rebota = 0;
    // Montoncito de palomitas encima del balde, que crece con cada una
    const monton = Array.from({ length: meta }, (_, k) => [((k * 0.618) % 1) - 0.5, Math.floor(k / 5), (k * 1.7) % 6.28]);

    function medir() {
      const r = lienzo.getBoundingClientRect();
      if (!r.width) return false;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width; h = r.height;
      lienzo.width = Math.round(w * dpr);
      lienzo.height = Math.round(h * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fondo = pintarSala(Math.round(w * dpr), Math.round(h * dpr), dpr);
      return true;
    }
    // La sala de cine (se pinta una sola vez por tamaño): telón, cortinas y piso
    function pintarSala(W, H, dpr) {
      const f = document.createElement("canvas");
      f.width = W; f.height = H;
      const c = f.getContext("2d");
      c.scale(dpr, dpr);
      let g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#2A0D1A");
      g.addColorStop(1, "#4D1A2E");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      g = c.createRadialGradient(w / 2, h * 0.2, 0, w / 2, h * 0.2, w * 0.7);
      g.addColorStop(0, "rgba(255, 226, 190, 0.16)");
      g.addColorStop(1, "rgba(255, 226, 190, 0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // Cortinas a los lados, con pliegues
      const ancho = w * 0.12;
      for (const lado of [0, 1]) {
        const x0 = lado ? w - ancho : 0;
        g = c.createLinearGradient(x0, 0, x0 + ancho, 0);
        for (let k = 0; k <= 4; k++) g.addColorStop(k / 4, k % 2 ? "#A8284D" : "#5E1028");
        c.fillStyle = g;
        c.beginPath();
        if (lado) { c.moveTo(w, 0); c.lineTo(x0, 0); c.quadraticCurveTo(x0 + ancho * 0.55, h * 0.5, x0 + ancho * 0.15, h); c.lineTo(w, h); }
        else { c.moveTo(0, 0); c.lineTo(ancho, 0); c.quadraticCurveTo(ancho * 0.45, h * 0.5, ancho * 0.85, h); c.lineTo(0, h); }
        c.fill();
      }
      // Cenefa de arriba con ondas y fleco dorado
      const alto = h * 0.085;
      c.fillStyle = "#8E1F3C";
      c.beginPath();
      c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, alto * 0.7);
      const ondas = 7;
      for (let k = ondas; k > 0; k--) {
        const xa = (k / ondas) * w, xb = ((k - 1) / ondas) * w;
        c.quadraticCurveTo((xa + xb) / 2, alto * 1.35, xb, alto * 0.7);
      }
      c.closePath();
      c.fill();
      c.strokeStyle = "#D9B865";
      c.lineWidth = 2;
      c.stroke();
      // Piso
      c.fillStyle = "#1E0811";
      c.fillRect(0, h * 0.93, w, h * 0.07);
      return f;
    }

    const anchoBalde = () => w * 0.27;
    const arribaBalde = () => h * 0.75;
    function dibujarBalde(x) {
      const bw = anchoBalde(), bh = h * 0.17, y = arribaBalde() + rebota * 4;
      const abajo = bw * 0.76;
      // Montón de palomitas
      const s = w * 0.085;
      for (let k = 0; k < Math.min(puntos, meta); k++) {
        const [u, fila, giro] = monton[k];
        const px = x + u * bw * (0.85 - fila * 0.14), py = y - s * 0.25 - fila * s * 0.42;
        cx.save();
        cx.translate(px, py);
        cx.rotate(giro);
        cx.drawImage(spritePalomita, -s / 2, -s / 2, s, s);
        cx.restore();
      }
      // Balde con rayas
      cx.save();
      cx.beginPath();
      cx.moveTo(x - bw / 2, y);
      cx.lineTo(x + bw / 2, y);
      cx.lineTo(x + abajo / 2, y + bh);
      cx.lineTo(x - abajo / 2, y + bh);
      cx.closePath();
      cx.fillStyle = "#FFF8F3";
      cx.fill();
      cx.clip();
      cx.fillStyle = "#E8708F";
      for (let k = -3; k <= 3; k += 2) {
        cx.beginPath();
        cx.moveTo(x + (k / 7) * bw, y);
        cx.lineTo(x + ((k + 1) / 7) * bw, y);
        cx.lineTo(x + ((k + 1) / 7) * abajo, y + bh);
        cx.lineTo(x + (k / 7) * abajo, y + bh);
        cx.fill();
      }
      cx.restore();
      // Borde de arriba y corazón dorado
      cx.fillStyle = "#F4E3EA";
      cx.strokeStyle = "#D9B865";
      cx.lineWidth = 1.5;
      cx.beginPath();
      if (cx.roundRect) cx.roundRect(x - bw / 2 - 3, y - 3, bw + 6, 7, 3); else cx.rect(x - bw / 2 - 3, y - 3, bw + 6, 7);
      cx.fill();
      cx.stroke();
      const hc = bw * 0.12, hy = y + bh * 0.55;
      cx.fillStyle = "#E5BE62";
      cx.beginPath();
      cx.moveTo(x, hy + hc * 0.6);
      cx.bezierCurveTo(x - hc * 1.3, hy - hc * 0.3, x - hc * 0.5, hy - hc * 1.2, x, hy - hc * 0.45);
      cx.bezierCurveTo(x + hc * 0.5, hy - hc * 1.2, x + hc * 1.3, hy - hc * 0.3, x, hy + hc * 0.6);
      cx.fill();
    }

    function soltarPalomita(prog) {
      const s = w * (0.075 + Math.random() * 0.02);
      caen.push({ x: w * (0.2 + Math.random() * 0.6), y: -s, s, vy: h * (0.3 + 0.24 * prog) * (0.9 + Math.random() * 0.25),
        bamboleo: 4 + Math.random() * 9, fase: Math.random() * 6.28, giro: Math.random() * 6.28, vgiro: (Math.random() - 0.5) * 4, x0: 0 });
      caen[caen.length - 1].x0 = caen[caen.length - 1].x;
    }

    function ganar() {
      fase = "ganado";
      guardarJugado(clave, { hecho: true });
      estado.textContent = "¡Ganaste tu boleta!";
      chispitas(cine, true);
      try { if (navigator.vibrate) navigator.vibrate([20, 60, 20]); } catch (e) { /* sin vibración */ }
      const vale = $("carta-vale");
      hojaCarta.classList.remove("vale-por-ganar");
      vale.classList.remove("ganado");
      void vale.offsetWidth;
      vale.classList.add("ganado");
      setTimeout(() => {
        if (caja._turno !== turno) return;
        ponerAviso('<span class="grande">¡Ganaste!</span><span>Tu boleta apareció arriba</span>');
        otra.hidden = false;
      }, 700);
      setTimeout(() => { if (caja._turno === turno && !vale.hidden) vale.scrollIntoView({ block: "center", behavior: "smooth" }); }, 1500);
    }

    function dibujar(dt) {
      cx.drawImage(fondo, 0, 0, w, h);
      // Bombillitos de la cenefa
      for (let k = 0; k < 9; k++) {
        const x = w * (0.08 + (k * 0.84) / 8), y = h * 0.085 * 0.72;
        cx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 4 + k * 1.3);
        cx.fillStyle = k % 2 ? "#FFE7A6" : "#FFC66B";
        cx.beginPath();
        cx.arc(x, y, Math.max(2, w * 0.009), 0, 6.283);
        cx.fill();
      }
      cx.globalAlpha = 1;
      if (fase === "jugando") {
        const prog = puntos / meta;
        proxima -= dt;
        if (proxima <= 0 && caen.length < 5) { soltarPalomita(prog); proxima = 0.85 - 0.38 * prog + Math.random() * 0.2; }
      }
      balde += (objetivo - balde) * Math.min(1, dt * 14);
      const bx = Math.max(anchoBalde() / 2, Math.min(w - anchoBalde() / 2, balde * w));
      rebota = Math.max(0, rebota - dt * 6);
      const arriba = arribaBalde(), mitad = anchoBalde() / 2;
      caen = caen.filter((p) => {
        p.y += p.vy * dt;
        p.x = p.x0 + Math.sin(t * 2.6 + p.fase) * p.bamboleo;
        p.giro += p.vgiro * dt;
        if (fase === "jugando" && p.y > arriba - p.s * 0.4 && p.y < arriba + h * 0.06 && Math.abs(p.x - bx) < mitad + p.s * 0.15) {
          puntos++;
          rebota = 1;
          letreros.push({ x: p.x, y: arriba - 10, vida: 0 });
          for (let k = 0; k < 7; k++) {
            const a = Math.random() * 6.28, v = 40 + Math.random() * 60;
            chispas.push({ x: p.x, y: arriba - 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, vida: 0 });
          }
          if (puntos >= meta) ganar();
          return false;
        }
        cx.save();
        cx.translate(p.x, p.y);
        cx.rotate(p.giro);
        cx.drawImage(spritePalomita, -p.s / 2, -p.s / 2, p.s, p.s);
        cx.restore();
        return p.y < h + p.s;
      });
      dibujarBalde(bx);
      chispas = chispas.filter((c) => (c.vida += dt) < 0.6);
      for (const c of chispas) {
        c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 160 * dt;
        cx.globalAlpha = 1 - c.vida / 0.6;
        cx.fillStyle = "#FFE7A6";
        cx.fillRect(c.x - 1.5, c.y - 1.5, 3, 3);
      }
      letreros = letreros.filter((l) => (l.vida += dt) < 0.8);
      cx.font = `${Math.round(w * 0.06)}px "Gochi Hand", cursive`;
      cx.textAlign = "center";
      for (const l of letreros) {
        cx.globalAlpha = 1 - l.vida / 0.8;
        cx.fillStyle = "#FFE7A6";
        cx.fillText("+1", l.x, l.y - l.vida * 40);
      }
      cx.globalAlpha = 1;
      // Contador
      if (fase !== "espera") {
        cx.font = `${Math.round(w * 0.075)}px "Gochi Hand", cursive`;
        cx.fillStyle = "#FFF4E2";
        cx.shadowColor = "rgba(0,0,0,.45)";
        cx.shadowBlur = 6;
        cx.fillText(`${Math.min(puntos, meta)} / ${meta}`, w / 2, h * 0.17);
        cx.shadowBlur = 0;
      }
    }

    function cuadro(ahora) {
      if (caja._turno !== turno || !lienzo.isConnected || !carta.open || !visible) { corriendo = false; return; }
      const dt = Math.min(0.05, antes ? (ahora - antes) / 1000 : 0.016);
      antes = ahora;
      if (!w && !medir()) { requestAnimationFrame(cuadro); return; }
      t += dt;
      dibujar(dt);
      requestAnimationFrame(cuadro);
    }
    function seguir() {
      if (corriendo) return;
      corriendo = true;
      antes = 0;
      requestAnimationFrame(cuadro);
    }
    const observador = new IntersectionObserver((entradas) => {
      if (caja._turno !== turno) { observador.disconnect(); return; }
      visible = entradas[entradas.length - 1].isIntersecting;
      if (visible) seguir();
    }, { threshold: [0, 0.2] });
    observador.observe(cine);
    caja._observador = observador;
    caja._medidor = new ResizeObserver(() => { if (caja._turno === turno) medir(); });
    caja._medidor.observe(lienzo);

    aviso.addEventListener("click", () => {
      if (fase === "ganado") return;
      fase = "jugando";
      aviso.hidden = true;
      estado.textContent = `Atrapa ${meta} palomitas`;
      try { lienzo.focus({ preventScroll: true }); } catch (e) { /* nada */ }
    });
    const seguirDedo = (e) => {
      if (fase !== "jugando" || !w) return;
      const r = lienzo.getBoundingClientRect();
      objetivo = (e.clientX - r.left) / r.width;
    };
    cine.addEventListener("pointerdown", (e) => { seguirDedo(e); if (fase === "jugando") e.preventDefault(); });
    cine.addEventListener("pointermove", seguirDedo);
    lienzo.addEventListener("keydown", (e) => {
      if (fase !== "jugando") return;
      if (e.key === "ArrowLeft") objetivo = Math.max(0, objetivo - 0.12);
      else if (e.key === "ArrowRight") objetivo = Math.min(1, objetivo + 0.12);
      else return;
      e.preventDefault();
    });
  }

  /* --- Stickers: decorar una foto arrastrando stickers encima --- */

  // Cada sticker se dibuja dos veces: primero todo en blanco y gordito (el borde del sticker) y encima a color.
  const pegatinaSVG = (formas) => `<svg viewBox="0 0 100 100" aria-hidden="true"><g class="pegatina-borde">${formas}</g>${formas}</svg>`;
  const STICKERS = {
    gafas: pegatinaSVG(
      '<path d="M6 36 H94 V45 H6Z" fill="#1E1A24" />' +
      '<path d="M9 41 C9 63 19 70 31 70 C43 70 47 60 47 45 V41Z" fill="#1E1A24" />' +
      '<path d="M53 41 V45 C53 60 57 70 69 70 C81 70 91 63 91 41Z" fill="#1E1A24" />' +
      '<path d="M15 47 H27 L17 62Z" fill="#E98FB0" opacity=".75" /><path d="M59 47 H71 L61 62Z" fill="#E98FB0" opacity=".75" />'),
    gorro: pegatinaSVG(
      '<path d="M16 70 C24 42 42 20 64 16 C77 14 86 22 84 33 C80 29 73 29 70 33 C76 45 80 58 84 70Z" fill="#D8344F" />' +
      '<path d="M62 18 C70 20 77 25 81 31" fill="none" stroke="#A9203A" stroke-width="2.5" stroke-linecap="round" />' +
      '<rect x="10" y="64" width="80" height="17" rx="8.5" fill="#FFFFFF" stroke="#E4DCE1" stroke-width="2" />' +
      '<circle cx="84" cy="35" r="9.5" fill="#FFFFFF" stroke="#E4DCE1" stroke-width="2" />'),
    bigote: pegatinaSVG(
      '<path d="M50 42 C44 33 30 31 22 39 C16 46 10 48 3 44 C7 57 21 64 34 58 C42 54 47 50 50 50 C53 50 58 54 66 58 C79 64 93 57 97 44 C90 48 84 46 78 39 C70 31 56 33 50 42Z" fill="#2A1C18" />'),
    corona: pegatinaSVG(
      '<path d="M14 72 L9 33 L30 52 L50 22 L70 52 L91 33 L86 72Z" fill="url(#oro-claro)" stroke="#B8862F" stroke-width="2.5" stroke-linejoin="round" />' +
      '<rect x="13" y="68" width="74" height="13" rx="3" fill="#E9C46A" stroke="#B8862F" stroke-width="2.5" />' +
      '<circle cx="50" cy="57" r="5.5" fill="#E05A86" /><circle cx="30" cy="62" r="3.8" fill="#6FB7E9" /><circle cx="70" cy="62" r="3.8" fill="#6FB7E9" />' +
      '<circle cx="9" cy="31" r="4.5" fill="#F3D58E" /><circle cx="50" cy="20" r="4.5" fill="#F3D58E" /><circle cx="91" cy="31" r="4.5" fill="#F3D58E" />'),
    corazon: pegatinaSVG(
      '<path d="M50 87 C24 69 8 55 8 34 C8 20 18 10 31 10 C40 10 46 15 50 22 C54 15 60 10 69 10 C82 10 92 20 92 34 C92 55 76 69 50 87Z" fill="#E8577F" />' +
      '<path d="M21 31 C22 24 27 19 34 18" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" opacity=".7" />'),
    botso: pegatinaSVG(
      '<path d="M34 28 C34 13 66 13 66 28" fill="none" stroke="#5C5A60" stroke-width="7" stroke-linecap="round" />' +
      '<rect x="19" y="25" width="62" height="66" rx="16" fill="#7A7680" />' +
      '<rect x="27" y="53" width="46" height="30" rx="8" fill="#8F8B95" stroke="#5C5A60" stroke-width="2.5" />' +
      '<path d="M31 61 H69" stroke="#C9A05A" stroke-width="3" stroke-linecap="round" /><circle cx="66" cy="61" r="3.4" fill="#C9A05A" />' +
      '<path d="M29 36 C40 31 60 31 71 36" fill="none" stroke="#5C5A60" stroke-width="2.5" stroke-linecap="round" />'),
    brillo: pegatinaSVG(
      '<path d="M48 6 C52 33 63 44 90 48 C63 52 52 63 48 90 C44 63 33 52 6 48 C33 44 44 33 48 6Z" fill="url(#oro-claro)" stroke="#C99A45" stroke-width="2.5" stroke-linejoin="round" />' +
      '<path d="M81 62 C82 70 85 73 93 74 C85 75 82 78 81 86 C80 78 77 75 69 74 C77 73 80 70 81 62Z" fill="#F3D58E" stroke="#C99A45" stroke-width="1.5" />'),
    globo: pegatinaSVG(
      '<path d="M8 22 C8 12 16 7 27 7 H75 C86 7 94 12 94 22 V54 C94 64 86 69 75 69 H44 L24 89 L29 69 H27 C16 69 8 64 8 54Z" fill="#FFFFFF" stroke="#24398F" stroke-width="3" stroke-linejoin="round" />' +
      '<text x="51" y="40" font-family="Gochi Hand, Segoe Print, cursive" font-size="23" text-anchor="middle" dominant-baseline="central" fill="#B8336A">¡Botso!</text>')
  };
  const NOMBRES_STICKERS = { gafas: "Gafas", gorro: "Gorro de Navidad", bigote: "Bigote", corona: "Corona", corazon: "Corazón", botso: "Botso", brillo: "Brillo", globo: "Globo que dice ¡Botso!" };
  const GIRAR_ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6" /><path d="M20 4v5h-5" /></svg>';

  function armarStickers(d) {
    const caja = $("carta-stickers");
    const dia = porDia.get(d);
    const cfg = dia.stickers;
    const turno = nuevoTurno(caja);
    caja.replaceChildren();
    const fotos = cfg ? [].concat((typeof cfg === "object" && cfg.fotos) || dia.fotos || []).filter(Boolean) : [];
    caja.hidden = !fotos.length;
    if (!fotos.length) return;
    $("carta-galeria").hidden = true;   // las fotos se decoran aquí; la galería de arriba sobraría
    const clave = `stickers-${d}`;
    const datos = JSON.parse(JSON.stringify((jugados[clave] && jugados[clave].fotos) || {}));
    let actual = 0, elegida = null;

    const estado = nodo("p", "juego-estado", (typeof cfg === "object" && cfg.titulo) || "Decora la foto");
    caja.append(estado);
    let pestanas = [];
    if (fotos.length > 1) {
      const tabs = nodo("div", "pegatinas-fotos");
      pestanas = fotos.map((_, i) => {
        const b = nodo("button", null, `Foto ${i + 1}`);
        b.setAttribute("aria-pressed", String(i === 0));
        b.addEventListener("click", () => cambiar(i));
        tabs.append(b);
        return b;
      });
      caja.append(tabs);
    }
    const marco = nodo("div", "pegatinas-marco");
    const foto = nodo("div", "pegatinas-foto");
    const img = nodo("img");
    img.draggable = false;
    // Los stickers van en su propia capa encima de la foto, sin recorte: así pueden salirse un poquito
    // hacia el marco blanco y sus botones (× y ↻) nunca quedan escondidos
    const capa = nodo("div", "pegatinas-capa");
    foto.append(img);
    marco.append(foto, capa);
    const bandeja = nodo("div", "pegatinas-bandeja");
    const ayuda = nodo("p", "pegatinas-ayuda", "Arrastra los stickers a la foto. Toca uno para moverlo; con ↻ lo giras o lo agrandas y con × lo quitas.");
    const limpiar = nodo("button", "rc-otra", "Quitar todos");
    caja.append(marco, bandeja, ayuda, limpiar);

    const lista = () => datos[actual] || (datos[actual] = []);
    const guardar = () => guardarJugado(clave, { fotos: datos });
    const dentro = (v) => Math.max(-0.2, Math.min(1.2, v));
    function ubicar(el, p) {
      el.style.left = (p.x * 100).toFixed(2) + "%";
      el.style.top = (p.y * 100).toFixed(2) + "%";
      el.style.setProperty("--s", p.s.toFixed(3));
      el.style.setProperty("--r", p.r.toFixed(1));
    }
    function elegir(el) {
      if (elegida) elegida.classList.remove("elegida");
      elegida = el;
      if (el) el.classList.add("elegida");
    }
    function quitar(el) {
      const l = lista(), i = l.indexOf(el._p);
      if (i >= 0) l.splice(i, 1);
      if (elegida === el) elegida = null;
      el.remove();
      guardar();
    }
    // Sigue el dedo con pointer capture y avisa al soltar
    function arrastrar(el, e, mover, soltar) {
      e.preventDefault();
      e.stopPropagation();
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
      const alMover = (ev) => { if (ev.pointerId === e.pointerId) mover(ev); };
      const alSoltar = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        el.removeEventListener("pointermove", alMover);
        el.removeEventListener("pointerup", alSoltar);
        el.removeEventListener("pointercancel", alSoltar);
        soltar(ev);
      };
      el.addEventListener("pointermove", alMover);
      el.addEventListener("pointerup", alSoltar);
      el.addEventListener("pointercancel", alSoltar);
    }
    function crear(p, recien) {
      const el = nodo("div", "pegatina" + (recien ? " nueva" : ""));
      el.innerHTML = STICKERS[p.t] || "";
      el._p = p;
      const quitarAsa = nodo("button", "asa asa-quitar", "×");
      quitarAsa.setAttribute("aria-label", "Quitar sticker");
      const girarAsa = nodo("button", "asa asa-girar");
      girarAsa.setAttribute("aria-label", "Girar o cambiar de tamaño");
      girarAsa.innerHTML = GIRAR_ICONO;
      el.append(quitarAsa, girarAsa);
      ubicar(el, p);
      el.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".asa")) return;
        elegir(el);
        const r = foto.getBoundingClientRect();
        const dx = e.clientX - (r.left + p.x * r.width), dy = e.clientY - (r.top + p.y * r.height);
        arrastrar(el, e, (ev) => {
          p.x = dentro((ev.clientX - dx - r.left) / r.width);
          p.y = dentro((ev.clientY - dy - r.top) / r.height);
          ubicar(el, p);
        }, () => {
          // Si lo sacan de la foto, se quita
          if (p.x < -0.08 || p.x > 1.08 || p.y < -0.08 || p.y > 1.08) quitar(el); else guardar();
        });
      });
      quitarAsa.addEventListener("pointerdown", (e) => e.stopPropagation());
      quitarAsa.addEventListener("click", (e) => { e.stopPropagation(); quitar(el); });
      girarAsa.addEventListener("pointerdown", (e) => {
        const c = el.getBoundingClientRect();
        const cx0 = c.left + c.width / 2, cy0 = c.top + c.height / 2;
        const a0 = Math.atan2(e.clientY - cy0, e.clientX - cx0), d0 = Math.max(10, Math.hypot(e.clientX - cx0, e.clientY - cy0));
        const s0 = p.s, r0 = p.r;
        arrastrar(girarAsa, e, (ev) => {
          const a = Math.atan2(ev.clientY - cy0, ev.clientX - cx0);
          p.r = r0 + ((a - a0) * 180) / Math.PI;
          p.s = Math.max(0.35, Math.min(3, (s0 * Math.hypot(ev.clientX - cx0, ev.clientY - cy0)) / d0));
          ubicar(el, p);
        }, guardar);
      });
      return el;
    }
    function pintar() {
      elegida = null;
      capa.replaceChildren(...lista().map((p) => crear(p, false)));
    }
    function cambiar(i) {
      actual = i;
      img.src = fotos[i];
      img.alt = `Foto ${i + 1} para decorar`;
      pestanas.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
      pintar();
    }
    function pegar(t, x, y) {
      const p = { t, x: dentro(x), y: dentro(y), s: 1, r: Math.round(Math.random() * 24 - 12) };
      lista().push(p);
      const el = crear(p, true);
      capa.append(el);
      elegir(el);
      guardar();
    }
    cambiar(0);

    for (const t of Object.keys(STICKERS)) {
      const b = nodo("button");
      b.innerHTML = STICKERS[t];
      b.setAttribute("aria-label", `Poner sticker: ${NOMBRES_STICKERS[t]}`);
      b.addEventListener("pointerdown", (e) => {
        if (e.button > 0) return;
        const x0 = e.clientX, y0 = e.clientY;
        let fantasma = null;
        arrastrar(b, e, (ev) => {
          if (!fantasma && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) {
            fantasma = nodo("div", "pegatina-fantasma");
            fantasma.innerHTML = STICKERS[t];
            carta.append(fantasma);   // dentro de la cartita, que está en la capa de arriba
          }
          if (fantasma) { fantasma.style.left = ev.clientX + "px"; fantasma.style.top = ev.clientY + "px"; }
        }, (ev) => {
          const r = foto.getBoundingClientRect();
          if (fantasma) {
            fantasma.remove();
            const x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
            if (x >= -0.05 && x <= 1.05 && y >= -0.05 && y <= 1.05) pegar(t, x, y);
          } else {
            // Un toque: lo pega cerca del centro
            pegar(t, 0.5 + (Math.random() - 0.5) * 0.3, 0.4 + (Math.random() - 0.5) * 0.3);
          }
        });
      });
      b.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        pegar(t, 0.5, 0.4);
      });
      bandeja.append(b);
    }
    marco.addEventListener("pointerdown", (e) => { if (!e.target.closest(".pegatina")) elegir(null); });
    limpiar.addEventListener("click", () => { datos[actual] = []; pintar(); guardar(); });
  }

  /* --- Raspa y descubre: la foto viene tapada con una lámina rosada que se raspa con el dedo --- */

  const RASPA_ANCHO = 600, RASPA_ALTO = 800;   // la lámina por dentro (3 × 4, como el marco)
  const RASPA_PINCEL = 46;                     // radio del dedo, en esas medidas
  const RASPA_LISTO = 0.6;                     // con el 60 % raspado, el resto se cae solo
  const CELDA_RASPA = 40;

  function corazonEn(cx, x, y, t) {
    cx.beginPath();
    cx.moveTo(x, y + t * 0.35);
    cx.bezierCurveTo(x - t * 1.1, y - t * 0.4, x - t * 0.35, y - t * 1.05, x, y - t * 0.4);
    cx.bezierCurveTo(x + t * 0.35, y - t * 1.05, x + t * 1.1, y - t * 0.4, x, y + t * 0.35);
    cx.fill();
  }
  function destelloEn(cx, x, y, t) {
    cx.beginPath();
    cx.moveTo(x, y - t);
    cx.quadraticCurveTo(x, y, x + t, y);
    cx.quadraticCurveTo(x, y, x, y + t);
    cx.quadraticCurveTo(x, y, x - t, y);
    cx.quadraticCurveTo(x, y, x, y - t);
    cx.fill();
  }
  function pintarLamina(cx) {
    const w = RASPA_ANCHO, h = RASPA_ALTO;
    cx.save();
    cx.globalCompositeOperation = "source-over";
    const g = cx.createLinearGradient(0, 0, w, h);
    [[0, "#E4A9BC"], [0.26, "#F7DCE4"], [0.5, "#D791A8"], [0.74, "#F4D2DC"], [1, "#C47A94"]].forEach(([p, c]) => g.addColorStop(p, c));
    cx.fillStyle = g;
    cx.fillRect(0, 0, w, h);
    // Franjas de brillo, como papel metalizado
    cx.fillStyle = "rgba(255, 255, 255, 0.18)";
    for (let k = -3; k < 5; k++) {
      const x = k * 190;
      cx.beginPath();
      cx.moveTo(x, 0); cx.lineTo(x + 70, 0); cx.lineTo(x + 70 + h * 0.55, h); cx.lineTo(x + h * 0.55, h);
      cx.fill();
    }
    // Corazoncitos y destellos (siempre en el mismo sitio)
    let semilla = 11;
    const azarFijo = () => (semilla = (semilla * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < 54; k++) {
      const x = azarFijo() * w, y = azarFijo() * h, t = 8 + azarFijo() * 12;
      cx.globalAlpha = 0.28 + azarFijo() * 0.32;
      cx.fillStyle = k % 3 ? "#FFFFFF" : "#B5597A";
      if (k % 2) corazonEn(cx, x, y, t); else destelloEn(cx, x, y, t);
    }
    // Letrero del centro
    cx.globalAlpha = 1;
    cx.fillStyle = "rgba(255, 255, 255, 0.72)";
    cx.beginPath();
    if (cx.roundRect) cx.roundRect(w * 0.12, h * 0.4, w * 0.76, h * 0.2, 40); else cx.rect(w * 0.12, h * 0.4, w * 0.76, h * 0.2);
    cx.fill();
    cx.textAlign = "center";
    cx.textBaseline = "middle";
    cx.fillStyle = "#7A2E4C";
    cx.font = `86px ${getComputedStyle(document.documentElement).getPropertyValue("--mano") || "cursive"}`;
    cx.fillText("Raspa aquí", w / 2, h * 0.475);
    cx.font = `40px ${getComputedStyle(document.documentElement).getPropertyValue("--mano") || "cursive"}`;
    cx.fillStyle = "#9A4A68";
    cx.fillText("con el dedo", w / 2, h * 0.555);
    cx.restore();
  }

  function armarRaspa(d, nuevo = false) {
    const caja = $("carta-raspa");
    const cfg = porDia.get(d).raspa;
    const foto = cfg && (typeof cfg === "string" ? cfg : cfg.foto);
    const turno = nuevoTurno(caja);
    caja.replaceChildren();
    caja.hidden = !foto;
    if (!foto) return;
    const clave = `raspa-${d}`;
    const texto = (cfg && cfg.texto) || "";

    const estado = nodo("p", "juego-estado");
    const fig = nodo("figure", "recuerdo raspa");
    const marco = nodo("div", "recuerdo-marco");
    const img = nodo("img");
    img.src = foto;
    img.alt = texto || "Foto sorpresa";
    img.draggable = false;
    const pie = nodo("figcaption");
    marco.append(img);
    fig.append(marco, pie);
    const otra = nodo("button", "rc-otra", "Raspar otra vez");
    otra.addEventListener("click", () => armarRaspa(d, true));
    caja.append(estado, fig, otra);

    function mostrarDescubierta() {
      estado.textContent = "¡Descubierta!";
      pie.textContent = texto;
      fig.classList.add("descubierta");
      otra.hidden = false;
    }
    if (!nuevo && jugados[clave] && jugados[clave].hecho) { mostrarDescubierta(); return; }

    estado.textContent = "Raspa la tarjeta para descubrir la foto";
    otra.hidden = true;
    const capa = nodo("canvas", "raspa-capa");
    capa.width = RASPA_ANCHO;
    capa.height = RASPA_ALTO;
    capa.setAttribute("role", "img");
    capa.setAttribute("aria-label", "Tarjeta para raspar");
    marco.append(capa);
    const cx = capa.getContext("2d");
    pintarLamina(cx);
    // La letra escrita a mano puede tardar en llegar: se vuelve a pintar si todavía no ha raspado
    if (document.fonts && document.fonts.load) {
      document.fonts.load('86px "Gochi Hand"').then(() => {
        if (caja._turno === turno && !raspadas.size) pintarLamina(cx);
      }).catch(() => {});
    }

    const columnas = Math.ceil(RASPA_ANCHO / CELDA_RASPA), filas = Math.ceil(RASPA_ALTO / CELDA_RASPA);
    const raspadas = new Set();
    let ultimo = null, listo = false;

    function marcar(x, y) {
      const r = RASPA_PINCEL;
      for (let f = Math.max(0, Math.floor((y - r) / CELDA_RASPA)); f <= Math.min(filas - 1, Math.floor((y + r) / CELDA_RASPA)); f++) {
        for (let c = Math.max(0, Math.floor((x - r) / CELDA_RASPA)); c <= Math.min(columnas - 1, Math.floor((x + r) / CELDA_RASPA)); c++) {
          if (Math.hypot((c + 0.5) * CELDA_RASPA - x, (f + 0.5) * CELDA_RASPA - y) <= r) raspadas.add(f * columnas + c);
        }
      }
    }
    function raspar(a, b) {
      cx.globalCompositeOperation = "destination-out";
      cx.lineCap = "round";
      cx.lineJoin = "round";
      cx.lineWidth = RASPA_PINCEL * 2;
      cx.beginPath();
      cx.moveTo(a[0], a[1]);
      cx.lineTo(b[0] + 0.01, b[1]);
      cx.stroke();
      const pasos = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (RASPA_PINCEL / 2)));
      for (let k = 0; k <= pasos; k++) marcar(a[0] + ((b[0] - a[0]) * k) / pasos, a[1] + ((b[1] - a[1]) * k) / pasos);
    }
    function punto(e) {
      const r = capa.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * RASPA_ANCHO, ((e.clientY - r.top) / r.height) * RASPA_ALTO];
    }
    function revisar() {
      if (!listo && raspadas.size / (columnas * filas) >= RASPA_LISTO) descubrir();
    }
    function descubrir() {
      listo = true;
      ultimo = null;
      guardarJugado(clave, { hecho: true });
      capa.classList.add("cae");
      fig.classList.add("revelando");
      chispitas(marco, true);
      try { if (navigator.vibrate) navigator.vibrate(20); } catch (e) { /* sin vibración */ }
      mostrarDescubierta();
      setTimeout(() => {
        if (caja._turno !== turno) return;
        capa.remove();
        fig.classList.remove("revelando");
      }, 1500);
    }

    capa.addEventListener("pointerdown", (e) => {
      if (listo) return;
      e.preventDefault();
      try { capa.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
      ultimo = punto(e);
      raspar(ultimo, ultimo);
    });
    capa.addEventListener("pointermove", (e) => {
      if (!ultimo || listo) return;
      const lista = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const ev of lista.length ? lista : [e]) {
        const p = punto(ev);
        raspar(ultimo, p);
        ultimo = p;
      }
      revisar();
    });
    const soltar = () => { ultimo = null; revisar(); };
    capa.addEventListener("pointerup", soltar);
    capa.addEventListener("pointercancel", soltar);
  }

  /* --- Constelación: las estrellas salen una por una y se unen con trazos de luz formando una letra --- */

  // La letra va en cursiva, como escrita a mano: cada trazo es una curva en un cuadro de 0 a 1, con su punto
  // de inicio y luego tramos de 3 puntos [control, control, llegada]. En el inicio y en cada llegada hay una
  // estrella; "brillos" dice qué tan fuerte brilla cada una. "sueltas" son estrellas cerca que no se unen.
  const LETRAS_CONSTELACION = {
    A: {
      trazos: [
        { // ganchito de entrada, subida en curva hasta la punta, bajada y colita
          puntos: [[0.05, 0.79], [0.03, 0.95], [0.12, 0.96], [0.16, 0.88], [0.21, 0.74], [0.26, 0.56], [0.34, 0.4],
            [0.42, 0.22], [0.52, 0.08], [0.61, 0.04], [0.63, 0.3], [0.65, 0.62], [0.7, 0.84], [0.73, 0.95], [0.83, 0.94], [0.92, 0.82]],
          brillos: [0.55, 0.72, 0.7, 1, 0.86, 0.62]
        },
        { // barra ondulada que cruza la letra y termina en un rulito
          puntos: [[0.17, 0.62], [0.33, 0.5], [0.5, 0.68], [0.67, 0.57], [0.77, 0.5], [0.81, 0.41], [0.74, 0.39]],
          brillos: [0.62, 0.8, 0.55]
        }
      ],
      sueltas: [[0.9, 0.22, 0.34], [0.1, 0.36, 0.3], [0.5, 0.86, 0.22], [0.28, 0.14, 0.3], [0.95, 0.6, 0.22]]
    }
  };
  // Pasa las curvas a puntitos seguidos (en el cuadro de 0 a 1) y anota dónde cae cada estrella
  function muestrearTrazo(trazo) {
    const P = trazo.puntos, pts = [P[0]], anclas = [0];
    for (let i = 1; i + 2 < P.length; i += 3) {
      const a = P[i - 1], b = P[i], c = P[i + 1], d = P[i + 2];
      for (let k = 1; k <= 28; k++) {
        const s = k / 28, r = 1 - s;
        pts.push([0, 1].map((e) => r * r * r * a[e] + 3 * r * r * s * b[e] + 3 * r * s * s * c[e] + s * s * s * d[e]));
      }
      anclas.push(pts.length - 1);
    }
    return { pts, anclas, brillos: trazo.brillos || [] };
  }
  const T_ESTRELLAS = 0.5, PASO_ESTRELLA = 0.22, T_TRAZOS = 2.5;
  const DURACION_TRAZO = [3.4, 1.5], PAUSA_TRAZO = 0.3;
  const T_COMPLETA = T_TRAZOS + DURACION_TRAZO[0] + PAUSA_TRAZO + DURACION_TRAZO[1] + 0.2;
  const COLORES_ESTELA = ["255,236,200", "255,214,150", "255,190,210", "255,255,255"];

  // Brillo de estrella ya pintado (se dibuja como imagen: mucho más liviano que pintar degradados cada cuadro)
  let spriteEstrella = null, spriteDestello = null;
  function prepararSprites() {
    if (spriteEstrella) return;
    spriteEstrella = document.createElement("canvas");
    spriteEstrella.width = spriteEstrella.height = 64;
    let c = spriteEstrella.getContext("2d");
    let g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.12, "rgba(255,248,228,0.95)");
    g.addColorStop(0.32, "rgba(255,214,160,0.35)");
    g.addColorStop(0.6, "rgba(255,180,200,0.1)");
    g.addColorStop(1, "rgba(255,180,200,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    spriteDestello = document.createElement("canvas");
    spriteDestello.width = spriteDestello.height = 128;
    c = spriteDestello.getContext("2d");
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      g = dx ? c.createLinearGradient(0, 64, 128, 64) : c.createLinearGradient(64, 0, 64, 128);
      g.addColorStop(0, "rgba(255,240,210,0)");
      g.addColorStop(0.5, "rgba(255,248,232,0.9)");
      g.addColorStop(1, "rgba(255,240,210,0)");
      c.fillStyle = g;
      if (dx) c.fillRect(0, 62.6, 128, 2.8); else c.fillRect(62.6, 0, 2.8, 128);
    }
  }
  const suave = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const rebote = (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const c1 = 1.9, c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };

  function armarConstelacion(d) {
    const caja = $("carta-constelacion");
    const cfg = porDia.get(d).constelacion;
    const turno = nuevoTurno(caja);
    if (caja._observador) caja._observador.disconnect();
    caja.replaceChildren();
    caja.hidden = !cfg;
    if (!cfg) return;
    prepararSprites();
    const letra = String((cfg && cfg.letra) || "A").toUpperCase();
    const forma = LETRAS_CONSTELACION[letra] || LETRAS_CONSTELACION.A;
    const curvas = forma.trazos.map(muestrearTrazo);
    // Las estrellas de la letra, en el orden en que se escribe
    const estrellasLetra = curvas.flatMap((c, n) => c.anclas.map((idx, j) => ({ n, idx, b: c.brillos[j] != null ? c.brillos[j] : 0.7 })));

    const estado = nodo("p", "juego-estado", "Mira el cielo…");
    const cielo = nodo("div", "cielo");
    const lienzo = nodo("canvas", "cielo-lienzo");
    lienzo.setAttribute("role", "img");
    lienzo.setAttribute("aria-label", `Una constelación con forma de ${letra}`);
    cielo.append(lienzo);
    const final = nodo("p", "juego-final");
    final.hidden = true;
    const otra = nodo("button", "rc-otra", "Verla otra vez");
    otra.hidden = true;
    caja.append(estado, cielo, final, otra);
    const cx = lienzo.getContext("2d");

    // Estrellas del fondo (en fracciones del cielo, para que no cambien al cambiar de tamaño)
    const fondo = Array.from({ length: 130 }, () => ({
      x: Math.random(), y: Math.random() * 0.84, r: 0.5 + Math.random() ** 3 * 1.6,
      fase: Math.random() * 6.28, vel: 0.8 + Math.random() * 2.2, entra: Math.random() * 1.2
    }));
    let w = 0, h = 0, t = 0, antes = 0, corriendo = false, visible = false, empezo = false, completa = false;
    let chispas = [], ondas = [], fugaces = [], proximaFugaz = 0, alcanzados = new Set();

    const pos = ([u, v]) => [(0.07 + u * 0.86) * w, (0.06 + v * 0.74) * h];
    function medir() {
      const r = lienzo.getBoundingClientRect();
      if (!r.width) return false;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width; h = r.height;
      lienzo.width = Math.round(w * dpr);
      lienzo.height = Math.round(h * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return true;
    }
    // Las curvas en píxeles (se recalculan solo si cambia el tamaño del cielo)
    let enPx = null, medidaPx = "";
    function curvasPx() {
      if (medidaPx !== w + "x" + h) {
        medidaPx = w + "x" + h;
        enPx = curvas.map((c) => {
          const pts = c.pts.map(pos), acum = [0];
          for (let k = 1; k < pts.length; k++) acum.push(acum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
          return { pts, acum, total: acum[acum.length - 1], anclas: c.anclas };
        });
      }
      return enPx;
    }
    function brillo(x, y, tam, alfa) {
      cx.globalAlpha = alfa;
      cx.drawImage(spriteEstrella, x - tam / 2, y - tam / 2, tam, tam);
    }
    function fugaz(x, y) {
      const izq = Math.random() < 0.5;
      const ang = ((izq ? 155 : 25) + (Math.random() * 14 - 7)) * Math.PI / 180;
      const vel = Math.max(w, 240) * 1.25;
      fugaces.push({ x: x != null ? x : (0.15 + Math.random() * 0.7) * w, y: y != null ? y : (0.04 + Math.random() * 0.3) * h,
        vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, vida: 0, dura: 0.85 });
    }
    function estallar(x, y, n, fuerza) {
      for (let k = 0; k < n; k++) {
        const a = Math.random() * 6.28, v = fuerza * (0.3 + Math.random() * 0.7);
        chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0, dura: 0.6 + Math.random() * 0.6,
          tam: 2 + Math.random() * 3.5, color: COLORES_ESTELA[k % COLORES_ESTELA.length] });
      }
    }

    // Colinas con pinitos al fondo, para que se sienta un cielo de verdad
    function colinas() {
      cx.globalAlpha = 1;
      cx.fillStyle = "#1E1838";
      cx.beginPath();
      cx.moveTo(0, h * 0.86);
      cx.bezierCurveTo(w * 0.25, h * 0.8, w * 0.42, h * 0.9, w * 0.62, h * 0.85);
      cx.bezierCurveTo(w * 0.8, h * 0.81, w * 0.92, h * 0.84, w, h * 0.82);
      cx.lineTo(w, h); cx.lineTo(0, h); cx.closePath();
      cx.fill();
      cx.fillStyle = "#120F26";
      cx.beginPath();
      cx.moveTo(0, h * 0.93);
      cx.bezierCurveTo(w * 0.3, h * 0.87, w * 0.55, h * 0.96, w, h * 0.9);
      cx.lineTo(w, h); cx.lineTo(0, h); cx.closePath();
      cx.fill();
      for (const [u, v, s] of [[0.08, 0.915, 1], [0.13, 0.905, 0.7], [0.78, 0.9, 0.85], [0.85, 0.895, 1.1], [0.9, 0.9, 0.7]]) {
        const x = u * w, y = v * h, a = h * 0.07 * s;
        cx.beginPath();
        cx.moveTo(x, y - a); cx.lineTo(x + a * 0.32, y); cx.lineTo(x - a * 0.32, y); cx.closePath();
        cx.fill();
      }
    }

    function dibujar(dt) {
      cx.clearRect(0, 0, w, h);
      cx.globalCompositeOperation = "lighter";
      // 1. Estrellas del fondo: titilan y se corren despacito
      for (const e of fondo) {
        const entra = suave((t - e.entra) / 0.8);
        if (!entra) continue;
        const x = ((e.x * w + t * 3.5) % (w + 8)) - 4, y = e.y * h;
        const a = (0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * e.vel + e.fase))) * entra;
        brillo(x, y, e.r * 5, a);
      }
      for (const [u, v, b] of forma.sueltas) {
        const [x, y] = pos([u, v]);
        brillo(x, y, 10 + b * 16, (0.5 + 0.3 * Math.sin(t * 1.7 + u * 9)) * suave((t - 0.3) / 1));
      }

      // 2. Trazos de luz que van escribiendo la letra, como una pluma: finos al subir y gruesos al bajar
      let inicio = T_TRAZOS;
      const conPx = curvasPx();
      const grosor = Math.max(1, w / 300);
      conPx.forEach(({ pts, acum, total, anclas }, n) => {
        const dur = DURACION_TRAZO[n] || 1;
        const p = suave((t - inicio) / dur);
        inicio += dur + PAUSA_TRAZO;
        if (!p) return;
        const hasta = p * total;
        const respira = completa ? 0.8 + 0.2 * Math.sin((t - T_COMPLETA) * 2.2) : 1;
        // Hasta dónde va la pluma
        let ultimo = 0, cabeza = pts[0];
        for (let k = 1; k < pts.length; k++) {
          if (acum[k] <= hasta) { ultimo = k; cabeza = pts[k]; continue; }
          const f = (hasta - acum[k - 1]) / (acum[k] - acum[k - 1]);
          cabeza = [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f];
          break;
        }
        cx.lineCap = "round";
        cx.lineJoin = "round";
        // Resplandor: un solo camino parejo
        cx.beginPath();
        cx.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k <= ultimo; k++) cx.lineTo(pts[k][0], pts[k][1]);
        cx.lineTo(cabeza[0], cabeza[1]);
        cx.globalAlpha = 0.2 * respira;
        cx.strokeStyle = "rgb(255, 196, 150)";
        cx.lineWidth = 7.5 * grosor;
        cx.stroke();
        // Tinta de luz: tramo por tramo, más gruesa donde el trazo baja
        cx.globalCompositeOperation = "source-over";
        cx.globalAlpha = 0.92 * respira;
        cx.strokeStyle = "rgb(255, 240, 218)";
        for (let k = 1; k <= ultimo + 1 && k < pts.length; k++) {
          const a = pts[k - 1], b = k <= ultimo ? pts[k] : cabeza;
          const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (largo < 0.01) continue;
          cx.lineWidth = (1 + 2.1 * Math.max(0, (b[1] - a[1]) / largo)) * grosor;
          cx.beginPath();
          cx.moveTo(a[0], a[1]);
          cx.lineTo(b[0], b[1]);
          cx.stroke();
        }
        cx.globalCompositeOperation = "lighter";
        // Al llegar a cada estrella, una onda de luz
        anclas.forEach((idx, j) => {
          const clave = `${n}-${j}`;
          if (j > 0 && acum[idx] <= hasta && !alcanzados.has(clave)) {
            alcanzados.add(clave);
            ondas.push({ x: pts[idx][0], y: pts[idx][1], vida: 0, dura: 0.8, radio: 22 });
            estallar(pts[idx][0], pts[idx][1], 6, 40);
          }
        });
        // La punta del trazo es un cometa que va soltando chispitas
        if (p < 1) {
          brillo(cabeza[0], cabeza[1], 30, 1);
          if (Math.random() < 0.9) chispas.push({ x: cabeza[0], y: cabeza[1], vx: (Math.random() - 0.5) * 22, vy: (Math.random() - 0.5) * 22 + 8,
            vida: 0, dura: 0.5 + Math.random() * 0.5, tam: 1.5 + Math.random() * 2.5, color: COLORES_ESTELA[(Math.random() * 4) | 0] });
        }
      });

      // 3. Las estrellas de la letra: salen una por una con un rebote y titilan
      estrellasLetra.forEach(({ n, idx, b }, k) => {
        const [x, y] = conPx[n].pts[idx];
        const i = k;
        const aparece = t - (T_ESTRELLAS + k * PASO_ESTRELLA);
        const esc = rebote(aparece / 0.55);
        if (!esc) return;
        if (aparece >= 0 && aparece < dt + 0.001) ondas.push({ x, y, vida: 0, dura: 0.7, radio: 16 });
        const tit = 0.86 + 0.14 * Math.sin(t * 2.4 + i * 1.7);
        const extra = completa ? 1 + 0.25 * Math.max(0, 1 - (t - T_COMPLETA) / 1.2) : 1;
        const tam = (14 + b * 20) * esc * tit * extra;
        brillo(x, y, tam * 2.1, 0.55);
        brillo(x, y, tam, 1);
        if (b >= 0.7) {
          const f = tam * (1.5 + 0.25 * Math.sin(t * 1.3 + i));
          cx.save();
          cx.translate(x, y);
          cx.rotate(0.12 * Math.sin(t * 0.6 + i));
          cx.globalAlpha = 0.75 * esc;
          cx.drawImage(spriteDestello, -f / 2, -f / 2, f, f);
          cx.restore();
        }
      });

      // 4. Ondas, chispitas y estrellas fugaces
      ondas = ondas.filter((o) => (o.vida += dt) < o.dura);
      for (const o of ondas) {
        const q = o.vida / o.dura;
        cx.globalAlpha = 0.7 * (1 - q);
        cx.strokeStyle = "rgb(255, 226, 180)";
        cx.lineWidth = 1.4;
        cx.beginPath();
        cx.arc(o.x, o.y, 3 + o.radio * suave(q), 0, 6.283);
        cx.stroke();
      }
      chispas = chispas.filter((c) => (c.vida += dt) < c.dura);
      for (const c of chispas) {
        c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 12 * dt;
        cx.globalAlpha = 1 - c.vida / c.dura;
        cx.fillStyle = `rgb(${c.color})`;
        cx.fillRect(c.x - c.tam / 4, c.y - c.tam / 4, c.tam / 2, c.tam / 2);
        cx.drawImage(spriteEstrella, c.x - c.tam, c.y - c.tam, c.tam * 2, c.tam * 2);
      }
      fugaces = fugaces.filter((f) => (f.vida += dt) < f.dura);
      for (const f of fugaces) {
        f.x += f.vx * dt; f.y += f.vy * dt;
        const q = f.vida / f.dura, a = Math.sin(Math.PI * q);
        const largo = 0.22 * Math.max(w, 240), v = Math.hypot(f.vx, f.vy);
        const cola = cx.createLinearGradient(f.x, f.y, f.x - (f.vx / v) * largo, f.y - (f.vy / v) * largo);
        cola.addColorStop(0, `rgba(255,244,226,${0.95 * a})`);
        cola.addColorStop(1, "rgba(255,200,220,0)");
        cx.globalAlpha = 1;
        cx.strokeStyle = cola;
        cx.lineWidth = 2;
        cx.beginPath();
        cx.moveTo(f.x, f.y);
        cx.lineTo(f.x - (f.vx / v) * largo, f.y - (f.vy / v) * largo);
        cx.stroke();
        brillo(f.x, f.y, 14, a);
      }

      // 5. Al completarse: un anillo de luz sale de la letra
      if (completa) {
        const q = (t - T_COMPLETA) / 1.6;
        if (q < 1) {
          const centro = pos([0.5, 0.55]);
          cx.globalAlpha = 0.55 * (1 - q);
          cx.strokeStyle = "rgb(255, 214, 170)";
          cx.lineWidth = 2.5 * (1 - q) + 0.5;
          cx.beginPath();
          cx.arc(centro[0], centro[1], suave(q) * Math.max(w, h) * 0.75, 0, 6.283);
          cx.stroke();
          brillo(centro[0], centro[1], Math.max(w, h) * 1.1, 0.35 * (1 - q));
        }
      }
      cx.globalCompositeOperation = "source-over";
      colinas();
      cx.globalAlpha = 1;
    }

    function terminar() {
      completa = true;
      estado.textContent = `Constelación ${letra}`;
      if (cfg.texto) { final.textContent = cfg.texto; final.hidden = false; }
      otra.hidden = false;
      chispitas(cielo, true);
      fugaz();
      proximaFugaz = t + 2.5 + Math.random() * 2;
    }
    function cuadro(ahora) {
      if (caja._turno !== turno || !lienzo.isConnected || !carta.open || !visible) { corriendo = false; return; }
      const dt = Math.min(0.05, antes ? (ahora - antes) / 1000 : 0.016);
      antes = ahora;
      if (!w && !medir()) { requestAnimationFrame(cuadro); return; }
      t += dt;
      if (!completa && t >= T_COMPLETA) terminar();
      if (completa && t >= proximaFugaz) { fugaz(); proximaFugaz = t + 3.5 + Math.random() * 4; }
      dibujar(dt);
      requestAnimationFrame(cuadro);
    }
    function seguir() {
      if (corriendo) return;
      corriendo = true;
      antes = 0;
      requestAnimationFrame(cuadro);
    }

    // Empieza cuando ella ya ve el cielo (y se pausa si se va de la pantalla, para no gastar batería)
    const observador = new IntersectionObserver((entradas) => {
      if (caja._turno !== turno) { observador.disconnect(); return; }
      const e = entradas[entradas.length - 1];
      if (!empezo && e.intersectionRatio >= 0.45) empezo = true;
      visible = empezo && e.isIntersecting;
      if (visible) seguir();
    }, { threshold: [0, 0.45, 1] });
    observador.observe(cielo);
    caja._observador = observador;
    new ResizeObserver(() => { if (caja._turno === turno) medir(); }).observe(lienzo);

    // Un toque en el cielo: chispitas y una estrella fugaz desde ahí
    cielo.addEventListener("click", (e) => {
      if (!w) return;
      const r = lienzo.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      estallar(x, y, 14, 70);
      fugaz(x, y);
      if (!corriendo && visible) seguir();
    });
    otra.addEventListener("click", () => {
      t = 0;
      completa = false;
      chispas = []; ondas = []; fugaces = []; alcanzados = new Set();
      estado.textContent = "Mira el cielo…";
      final.hidden = true;
      otra.hidden = true;
      cielo.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  /* --- Candado con clave: esconde el mensaje hasta que ponga la clave --- */

  const AVISOS_CANDADO = ["Esa no es… intenta otra vez.", "¡Casi! Piensa en una fecha nuestra.", "Mmm, tampoco. Tú puedes, mi amor."];
  const FLECHA_ARRIBA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>';
  const FLECHA_ABAJO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>';

  function armarCandado(d) {
    const caja = $("carta-candado");
    const cfg = porDia.get(d).candado;
    const clave = cfg ? String(cfg.clave || "").replace(/\D/g, "").slice(0, 6) : "";
    // "12-34-56" → ruedas en grupos de 2, con un guion entre grupos
    const cortes = new Set();
    if (cfg) String(cfg.clave || "").split(/\D+/).filter(Boolean).reduce((n, g) => { cortes.add(n + g.length); return n + g.length; }, 0);
    const cerrado = clave.length >= 2 && !jugados[`candado-${d}`];
    const turno = nuevoTurno(caja);
    hojaCarta.classList.toggle("con-candado", cerrado);
    hojaCarta.classList.remove("recien-abierta");
    caja.classList.remove("abierto", "fuera");
    caja.replaceChildren();
    caja.hidden = !cerrado;
    if (!cerrado) return;

    const digitos = Array(clave.length).fill(0);
    let fallos = 0, abriendo = false;

    const dibujo = nodo("div", "candado-dibujo" + (clave.length > 4 ? " largo" : ""));
    dibujo.innerHTML =
      '<svg class="candado-arco" viewBox="0 0 120 84" aria-hidden="true">' +
      '<path d="M26 84V46a34 34 0 0 1 68 0v38" fill="none" stroke="url(#oro-vale)" stroke-width="15" stroke-linecap="round" />' +
      '<path d="M22.5 76V46a37.5 37.5 0 0 1 22-34" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="2.5" stroke-linecap="round" />' +
      "</svg>";
    const cuerpo = nodo("div", "candado-cuerpo");
    cuerpo.append(nodo("span", "candado-grabado", cfg.grabado || "Nuestra clave"));
    const ruedas = nodo("div", "ruedas");
    const nums = digitos.map((_, i) => {
      const rueda = nodo("div", "rueda");
      rueda.tabIndex = 0;
      rueda.setAttribute("role", "spinbutton");
      rueda.setAttribute("aria-label", `Número ${i + 1} de ${digitos.length}`);
      rueda.setAttribute("aria-valuemin", "0");
      rueda.setAttribute("aria-valuemax", "9");
      const mas = nodo("button");
      mas.tabIndex = -1;
      mas.setAttribute("aria-label", "Subir");
      mas.innerHTML = FLECHA_ARRIBA;
      const num = nodo("span", "rueda-num");
      const menos = nodo("button");
      menos.tabIndex = -1;
      menos.setAttribute("aria-label", "Bajar");
      menos.innerHTML = FLECHA_ABAJO;
      mas.addEventListener("click", () => girar(i, 1));
      menos.addEventListener("click", () => girar(i, -1));
      num.addEventListener("click", () => girar(i, 1));
      rueda.addEventListener("keydown", (e) => {
        if (e.key === "ArrowUp") girar(i, 1);
        else if (e.key === "ArrowDown") girar(i, -1);
        else if (/^\d$/.test(e.key)) {
          poner(i, Number(e.key));
          if (nums[i + 1]) nums[i + 1].rueda.focus();
        } else if (e.key === "Enter") probar();
        else return;
        e.preventDefault();
      });
      rueda.append(mas, num, menos);
      ruedas.append(rueda);
      if (cortes.has(i + 1) && i + 1 < digitos.length) ruedas.append(nodo("span", "rueda-guion"));
      return { rueda, num };
    });
    cuerpo.append(ruedas, nodo("span", "candado-ojo"));
    dibujo.append(cuerpo);

    const controles = nodo("div", "candado-controles");
    const aviso = nodo("p", "candado-aviso");
    aviso.setAttribute("aria-live", "polite");
    const abrir = nodo("button", "boton-chispas", "Abrir");
    abrir.addEventListener("click", () => probar());
    controles.append(aviso, abrir);
    let ayuda = null, pista = null;
    if (cfg.pista) {
      ayuda = nodo("button", "rc-otra", "¿Una pista?");
      pista = nodo("p", "candado-pista", "Pista: " + cfg.pista);
      pista.hidden = true;
      ayuda.addEventListener("click", () => { pista.hidden = false; ayuda.hidden = true; });
      controles.append(ayuda, pista);
    }
    caja.append(dibujo, controles);

    function pintar(i, paso) {
      const { rueda, num } = nums[i];
      num.classList.remove("sube", "baja");
      if (paso) num.classList.add(paso > 0 ? "sube" : "baja");
      num.replaceChildren(nodo("span", null, String(digitos[i])));
      rueda.setAttribute("aria-valuenow", String(digitos[i]));
    }
    function girar(i, paso) {
      if (abriendo) return;
      digitos[i] = (digitos[i] + paso + 10) % 10;
      pintar(i, paso);
      aviso.textContent = "";
    }
    function poner(i, valor) {
      if (abriendo) return;
      digitos[i] = valor;
      pintar(i, 1);
    }
    digitos.forEach((_, i) => pintar(i, 0));

    function probar() {
      if (abriendo) return;
      if (digitos.join("") === clave) { abrirCandado(); return; }
      fallos++;
      aviso.textContent = AVISOS_CANDADO[(fallos - 1) % AVISOS_CANDADO.length];
      dibujo.classList.remove("sacude");
      void dibujo.offsetWidth;
      dibujo.classList.add("sacude");
      enojarse();
      if (fallos >= 3 && pista && pista.hidden) { pista.hidden = false; ayuda.hidden = true; }
    }
    function abrirCandado() {
      abriendo = true;
      guardarJugado(`candado-${d}`, { abierto: true });
      aviso.textContent = "¡Lo abriste!";
      caja.classList.add("abierto");
      setTimeout(() => chispitas(cuerpo, true), 200);
      setTimeout(() => { if (caja._turno === turno) caja.classList.add("fuera"); }, 1300);
      setTimeout(() => {
        if (caja._turno !== turno) return;
        caja.hidden = true;
        hojaCarta.classList.remove("con-candado");
        hojaCarta.classList.add("recien-abierta");
        hojaCarta.scrollTo({ top: 0, behavior: "smooth" });
      }, 1900);
    }
  }

  /* --- Parejas de memoria --- */

  function armarMemoria(d, nuevo = false) {
    const caja = $("carta-memoria");
    const cfg = porDia.get(d).memoria;
    const fotos = cfg ? [].concat(cfg.fotos || []).filter(Boolean).slice(0, 8) : [];
    const turno = nuevoTurno(caja);
    caja.replaceChildren();
    caja.hidden = fotos.length < 2;
    if (caja.hidden) return;
    const clave = `memoria-${d}`;
    const guardado = !nuevo && jugados[clave];

    const estado = nodo("p", "juego-estado");
    const tablero = nodo("div", "memoria-tablero");
    const final = nodo("p", "juego-final");
    final.hidden = true;
    const otra = nodo("button", "rc-otra", "Jugar otra vez");
    otra.hidden = true;
    otra.addEventListener("click", () => armarMemoria(d, true));
    caja.append(estado, tablero, final, otra);

    let primera = null, bloqueo = false, intentos = 0, halladas = 0;
    const veces = (n) => `${n} ${n === 1 ? "intento" : "intentos"}`;
    const mazo = revolverLista(fotos.flatMap((ruta, par) => [{ ruta, par }, { ruta, par }]));
    const cartas = mazo.map((c, i) => {
      const b = nodo("button", "carta-mem");
      b.setAttribute("aria-label", `Carta ${i + 1}`);
      b.dataset.par = c.par;
      b.innerHTML =
        '<span class="giro"><span class="cara dorso"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#icono-corazon" /></svg></span>' +
        '<span class="cara frente"></span></span>';
      const img = nodo("img");
      img.alt = `Foto ${c.par + 1}`;
      img.draggable = false;
      img.src = c.ruta;
      b.querySelector(".frente").append(img);
      b.addEventListener("click", () => voltear(b));
      tablero.append(b);
      return b;
    });

    function contar() { estado.textContent = `Encuentra las parejas · ${veces(intentos)}`; }
    function terminar(guardar) {
      estado.textContent = `¡Listo en ${veces(intentos)}!`;
      final.textContent = cfg.mensaje || "¡Encontraste todas las parejas!";
      final.hidden = false;
      otra.hidden = false;
      if (guardar) {
        guardarJugado(clave, { hecho: true, intentos });
        chispitas(tablero, true);
      }
    }
    if (guardado && guardado.hecho) {
      intentos = guardado.intentos || 0;
      cartas.forEach((b) => b.classList.add("encontrada"));
      terminar(false);
    } else {
      contar();
    }

    function voltear(b) {
      if (caja._turno !== turno || bloqueo || b.classList.contains("volteada") || b.classList.contains("encontrada")) return;
      b.classList.add("volteada");
      if (!primera) { primera = b; return; }
      const a = primera;
      primera = null;
      intentos++;
      contar();
      if (a.dataset.par === b.dataset.par) {
        halladas++;
        const todas = halladas === fotos.length;
        setTimeout(() => {
          if (caja._turno !== turno) return;
          a.classList.replace("volteada", "encontrada");
          b.classList.replace("volteada", "encontrada");
          chispitas(b);
          if (todas) setTimeout(() => { if (caja._turno === turno) terminar(true); }, 450);
        }, 450);
      } else {
        bloqueo = true;
        setTimeout(() => { if (caja._turno === turno) enojarse(); }, 350);
        setTimeout(() => {
          a.classList.remove("volteada");
          b.classList.remove("volteada");
          bloqueo = false;
        }, 950);
      }
    }
  }

  /* --- Trivia: la primera opción de cada pregunta es la correcta; aquí salen revueltas --- */

  const BIEN = ["¡Exacto!", "¡Eso es!", "¡Me conoces muy bien!", "¡Correcto, mi amor!"];
  const MAL = ["¡Uy, casi!", "Mmm… no era esa.", "Te perdono, pero no era esa."];
  const ESTRELLA_TRIVIA = '<path d="M12 2.5l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17.4l-6.1 3.5 1.5-6.8L2.2 9.5l6.9-.7z" />';

  function armarTrivia(d, nuevo = false) {
    const caja = $("carta-trivia");
    const cfg = porDia.get(d).trivia;
    const preguntas = cfg
      ? [].concat(cfg.preguntas || []).filter((q) => q && q.pregunta && [].concat(q.opciones || []).length >= 2)
      : [];
    const turno = nuevoTurno(caja);
    caja.replaceChildren();
    caja.hidden = !preguntas.length;
    if (caja.hidden) return;
    const clave = `trivia-${d}`;
    const total = preguntas.length;
    const marcas = [];
    let i = 0, puntos = 0;
    if (!nuevo && jugados[clave] && jugados[clave].hecho) { resultado(jugados[clave].puntos || 0, false); return; }
    pregunta();

    function pregunta() {
      caja.replaceChildren();
      const q = preguntas[i];
      const estado = nodo("p", "juego-estado", `Pregunta ${i + 1} de ${total}`);
      const progreso = nodo("div", "trivia-puntos");
      for (let k = 0; k < total; k++) progreso.append(nodo("i", marcas[k] || (k === i ? "ahora" : "")));
      const texto = nodo("p", "trivia-pregunta", q.pregunta);
      const opciones = nodo("div", "trivia-opciones");
      const reaccion = nodo("p", "trivia-reaccion");
      reaccion.setAttribute("aria-live", "polite");
      const siguiente = nodo("button", "boton-chispas", i + 1 < total ? "Siguiente" : "Ver mi resultado");
      siguiente.hidden = true;
      const botones = revolverLista([].concat(q.opciones).map((t, k) => ({ texto: String(t), bien: k === 0 }))).map((op) => {
        const b = nodo("button", "trivia-opcion", op.texto);
        b.addEventListener("click", () => {
          if (caja._turno !== turno) return;
          botones.forEach((x) => { x.boton.disabled = true; });
          if (op.bien) {
            b.classList.add("correcta");
            puntos++;
            marcas[i] = "bien";
            reaccion.textContent = escoger(BIEN);
            chispitas(b);
          } else {
            b.classList.add("incorrecta");
            marcas[i] = "mal";
            reaccion.textContent = escoger(MAL);
            botones.find((x) => x.bien).boton.classList.add("correcta");
            enojarse();
          }
          progreso.children[i].className = marcas[i];
          siguiente.hidden = false;
        });
        opciones.append(b);
        return { boton: b, bien: op.bien };
      });
      siguiente.addEventListener("click", () => {
        if (caja._turno !== turno) return;
        i++;
        if (i < total) pregunta();
        else resultado(puntos, true);
        caja.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
      caja.append(estado, progreso, texto, opciones, reaccion, siguiente);
    }

    function resultado(n, guardar) {
      caja.replaceChildren();
      const estado = nodo("p", "juego-estado", "Tu resultado");
      const titulo = nodo("p", "trivia-resultado", `Acertaste ${n} de ${total}`);
      const estrellas = nodo("div", "trivia-estrellas");
      estrellas.innerHTML = Array.from({ length: total }, (_, k) =>
        `<svg viewBox="0 0 24 24" class="${k < n ? "llena" : ""}" aria-hidden="true">${ESTRELLA_TRIVIA}</svg>`).join("");
      const premio = nodo("p", "juego-final", cfg.premio || (n === total ? "¡Me conoces de memoria!" : "¡Gracias por jugar conmigo!"));
      const otra = nodo("button", "rc-otra", "Jugar otra vez");
      otra.addEventListener("click", () => armarTrivia(d, true));
      caja.append(estado, titulo, estrellas, premio, otra);
      if (guardar) {
        guardarJugado(clave, { hecho: true, puntos: n, total });
        chispitas(titulo, true);
      }
    }
  }

  /* --- Decora el arbolito: medidas en unidades de un lienzo de 200 × 300 --- */

  const NIVELES_ARBOL = [   // [x del pico, y del pico, y de la base, media anchura], de abajo hacia arriba
    [100, 104, 216, 78],
    [100, 58, 152, 58],
    [100, 24, 92, 40]
  ];
  const PUNTO_ESTRELLA = [100, 20];
  const ADORNOS = [
    { id: "b1", tipo: "bola", color: "#E98FB0" },
    { id: "b2", tipo: "bola", color: "#D8B25C" },
    { id: "e", tipo: "estrella" },
    { id: "b3", tipo: "bola", color: "#B8336A" },
    { id: "b4", tipo: "bola", color: "#FFF4E2" },
    { id: "c1", tipo: "corazon", color: "#D84C7E" },
    { id: "b5", tipo: "bola", color: "#B99BD6" },
    { id: "l1", tipo: "lazo", color: "#E06C93" },
    { id: "b6", tipo: "bola", color: "#F6C1D3" }
  ];
  const BANDEJA = [[28, 266], [64, 266], [100, 266], [136, 266], [172, 266], [46, 287], [82, 287], [118, 287], [154, 287]];

  function puntasEstrella(cx, cy, R, r) {
    const p = [];
    for (let k = 0; k < 10; k++) {
      const ang = -Math.PI / 2 + (k * Math.PI) / 5;
      const rr = k % 2 ? r : R;
      p.push(`${(cx + rr * Math.cos(ang)).toFixed(1)},${(cy + rr * Math.sin(ang)).toFixed(1)}`);
    }
    return p.join(" ");
  }
  // Un piso del árbol: triángulo con la base en ondas
  function nivelCamino([x, y, base, m]) {
    const n = Math.max(2, Math.round(m / 13)), w = (2 * m) / n;
    let d = `M${x} ${y} L${x + m} ${base}`;
    for (let k = 0; k < n; k++) {
      const x0 = x + m - k * w, x1 = x0 - w;
      d += ` Q${((x0 + x1) / 2).toFixed(1)} ${base + 7} ${x1.toFixed(1)} ${base}`;
    }
    return d + " Z";
  }
  function enArbol(x, y) {
    return NIVELES_ARBOL.some(([px, py, base, m]) =>
      y >= py + 6 && y <= base + 2 && Math.abs(x - px) <= (m * (y - py)) / (base - py) - 3);
  }
  function dibujoArbol() {
    const guirnaldas = [[[38, 198], [100, 224], [160, 186]], [[54, 138], [100, 156], [144, 128]], [[70, 80], [100, 94], [130, 76]]];
    const colores = ["#FFF1B8", "#FFC9D9", "#FFE08A", "#FFFFFF"];
    let luces = "", k = 0;
    guirnaldas.forEach(([p0, p1, p2], g) => {
      const n = [7, 6, 4][g];
      for (let j = 0; j < n; j++) {
        const t = 0.08 + (0.84 * j) / (n - 1);
        const x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0];
        const y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1];
        luces += `<circle class="luz" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="${colores[k % 4]}" style="animation-delay:-${((k * 0.29) % 1.6).toFixed(2)}s" />`;
        k++;
      }
    });
    return '<svg class="arbol-dibujo" viewBox="0 0 200 300" aria-hidden="true">' +
      '<defs><linearGradient id="arbol-verde" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#80AD86" /><stop offset="1" stop-color="#3E6A4E" /></linearGradient>' +
      '<filter id="brillo-luz" x="-0.1" y="-0.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation="1.8" result="b" />' +
      '<feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>' +
      '<rect class="arbol-bandeja" x="10" y="254" width="180" height="42" rx="12" fill="rgba(255,255,255,0.65)" stroke="#E7CF9F" stroke-width="1.2" />' +
      '<rect x="92" y="208" width="16" height="24" fill="#8A5A3C" />' +
      NIVELES_ARBOL.map((n) => `<path d="${nivelCamino(n)}" fill="url(#arbol-verde)" stroke="#36604A" stroke-width="1" stroke-linejoin="round" />`).join("") +
      guirnaldas.map(([a, b, c]) => `<path d="M${a} Q${b} ${c}" fill="none" stroke="#D9B865" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="0.1 4.2" />`).join("") +
      `<g filter="url(#brillo-luz)">${luces}</g>` +
      '<rect x="82" y="230" width="36" height="20" rx="2.5" fill="#EBA9BE" />' +
      '<rect x="79" y="226" width="42" height="7" rx="2" fill="#E393AE" />' +
      '<rect x="97" y="226" width="6" height="24" fill="#D9B865" />' +
      `<polygon class="arbol-guia-estrella" points="${puntasEstrella(100, 20, 12, 5.2)}" fill="rgba(255,255,255,0.55)" stroke="#C99A45" stroke-width="1" stroke-dasharray="2 2" />` +
      "</svg>";
  }
  function svgAdorno(a) {
    const gancho = '<rect x="8.6" y="1" width="2.8" height="3" rx="0.8" fill="url(#oro-vale)" />';
    if (a.tipo === "estrella") {
      return `<svg viewBox="0 0 20 20" aria-hidden="true"><polygon points="${puntasEstrella(10, 10, 9.5, 4.2)}" fill="url(#oro-claro)" stroke="url(#oro-vale)" stroke-width="1.1" stroke-linejoin="round" /></svg>`;
    }
    if (a.tipo === "corazon") {
      return `<svg viewBox="0 0 20 20" aria-hidden="true">${gancho}<path d="M10 18.4C4.6 14.7 2 11.8 2 8.3 2 5.9 3.8 4 6.1 4c1.6 0 3 .9 3.9 2.3C10.9 4.9 12.3 4 13.9 4 16.2 4 18 5.9 18 8.3c0 3.5-2.6 6.4-8 10.1z" fill="${a.color}" />` +
        '<path d="M5 8.2c.2-1.2 1-2 2.1-2.1" fill="none" stroke="#FFFFFF" stroke-width="1" stroke-linecap="round" opacity=".7" /></svg>';
    }
    if (a.tipo === "lazo") {
      return `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 9C7 5 2.5 4.6 2.5 7.8S7 11.6 10 9z" fill="${a.color}" /><path d="M10 9c3-4 7.5-4.4 7.5-1.2S13 11.6 10 9z" fill="${a.color}" />` +
        `<path d="M9.2 9.6L6.4 17.6l2.2-.8 1.4 1.6zM10.8 9.6l2.8 8-2.2-.8-1.4 1.6z" fill="${a.color}" opacity=".85" /><circle cx="10" cy="9" r="2" fill="#B83A64" /></svg>`;
    }
    const borde = a.color === "#FFF4E2" ? "#C99A45" : "rgba(80,20,40,.2)";
    return `<svg viewBox="0 0 20 20" aria-hidden="true">${gancho}<circle cx="10" cy="11.6" r="7.4" fill="${a.color}" stroke="${borde}" stroke-width=".7" />` +
      '<path d="M3.6 12.8a6.6 6.6 0 0 0 12.8 0" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1" />' +
      '<circle cx="7.4" cy="8.9" r="2.1" fill="#FFFFFF" opacity=".6" /></svg>';
  }

  function armarArbolito(d, nuevo = false) {
    const caja = $("carta-arbolito");
    const cfg = porDia.get(d).arbolito;
    const turno = nuevoTurno(caja);
    caja.replaceChildren();
    caja.hidden = !cfg;
    if (!cfg) return;
    const clave = `arbolito-${d}`;
    const guardado = !nuevo && jugados[clave];

    const estado = nodo("p", "juego-estado");
    const mesaArbol = nodo("div", "arbol-mesa");
    mesaArbol.innerHTML = dibujoArbol();
    const final = nodo("p", "juego-final");
    final.hidden = true;
    const otra = nodo("button", "rc-otra", "Decorarlo otra vez");
    otra.hidden = true;
    otra.addEventListener("click", () => armarArbolito(d, true));
    caja.append(estado, mesaArbol, final, otra);

    const adornos = ADORNOS.map((a, k) => {
      const b = nodo("button", "adorno " + a.tipo);
      b.setAttribute("aria-label", a.tipo === "estrella" ? "La estrella" : `Adorno ${k + 1}`);
      b.innerHTML = svgAdorno(a);
      b.style.setProperty("--retraso", `-${(k * 0.37).toFixed(2)}s`);
      mesaArbol.append(b);
      return { ...a, b, casa: BANDEJA[k], x: BANDEJA[k][0], y: BANDEJA[k][1], colgado: false };
    });
    const estrella = adornos.find((it) => it.tipo === "estrella");
    const ubicar = (it) => { it.b.style.left = it.x / 2 + "%"; it.b.style.top = it.y / 3 + "%"; };
    const listo = () => adornos.every((it) => it.colgado);
    if (guardado && guardado.pos) {
      for (const it of adornos) {
        const p = guardado.pos[it.id];
        if (p) { [it.x, it.y] = p; it.colgado = true; it.b.classList.add("colgado"); }
      }
    }
    adornos.forEach(ubicar);
    let terminado = !!(guardado && guardado.hecho && listo());

    function contar() {
      estado.textContent = `Arrastra los adornos al arbolito · ${adornos.filter((it) => it.colgado).length} de ${adornos.length}`;
      mesaArbol.classList.toggle("con-estrella", estrella.colgado);
    }
    function encender(guardar) {
      mesaArbol.classList.add("encendido", "con-estrella");
      estado.textContent = "¡Arbolito listo!";
      final.textContent = cfg.mensaje || "¡Quedó precioso!";
      final.hidden = false;
      otra.hidden = false;
      if (guardar) {
        const pos = {};
        adornos.forEach((it) => { pos[it.id] = [Math.round(it.x * 10) / 10, Math.round(it.y * 10) / 10]; });
        guardarJugado(clave, { hecho: true, pos });
        chispitas(mesaArbol, true);
      }
    }
    if (terminado) encender(false); else contar();

    // Un toque (o Enter) cuelga el adorno solo, en el lugar más despejado del árbol
    function lugarLibre() {
      let mejor = [100, 170], lejos = -1;
      for (let k = 0; k < 120; k++) {
        const x = 25 + Math.random() * 150, y = 40 + Math.random() * 170;
        if (!enArbol(x, y)) continue;
        const cerca = Math.min(999, ...adornos.filter((o) => o.colgado).map((o) => Math.hypot(o.x - x, o.y - y)));
        if (cerca > lejos) { lejos = cerca; mejor = [x, y]; }
        if (cerca > 32) break;
      }
      return mejor;
    }
    function dejar(it, x, y, suave) {
      let ok;
      if (it.tipo === "estrella") {
        ok = Math.hypot(x - PUNTO_ESTRELLA[0], y - PUNTO_ESTRELLA[1]) < 28;
        if (ok) [x, y] = PUNTO_ESTRELLA;
      } else {
        ok = enArbol(x, y);
      }
      if (!ok) [x, y] = it.casa;
      if (suave || !ok) {
        it.b.classList.add("volviendo");
        setTimeout(() => it.b.classList.remove("volviendo"), 320);
      }
      it.x = x;
      it.y = y;
      it.colgado = ok;
      it.b.classList.toggle("colgado", ok);
      ubicar(it);
      contar();
      if (ok) { try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) { /* sin vibración */ } }
      if (listo()) {
        terminado = true;
        setTimeout(() => { if (caja._turno === turno) encender(true); }, 450);
      }
    }

    let agarre = null;
    const enUnidades = (e) => {
      const r = mesaArbol.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * 200, ((e.clientY - r.top) / r.height) * 300];
    };
    for (const it of adornos) {
      it.b.addEventListener("pointerdown", (e) => {
        if (terminado || agarre) return;
        e.preventDefault();
        it.b._sinClic = false;
        const [ux, uy] = enUnidades(e);
        agarre = { id: e.pointerId, dx: ux - it.x, dy: uy - it.y, x0: e.clientX, y0: e.clientY, movio: false, it };
        it.b.classList.remove("volviendo");
        it.b.classList.add("arrastrando");
        try { it.b.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
      });
      it.b.addEventListener("pointermove", (e) => {
        if (!agarre || agarre.it !== it || e.pointerId !== agarre.id) return;
        if (!agarre.movio && Math.hypot(e.clientX - agarre.x0, e.clientY - agarre.y0) < 6) return;
        agarre.movio = true;
        const [ux, uy] = enUnidades(e);
        it.x = dentro(ux - agarre.dx, 6, 194);
        it.y = dentro(uy - agarre.dy, 6, 294);
        ubicar(it);
      });
      const soltarAdorno = (e) => {
        if (!agarre || agarre.it !== it || e.pointerId !== agarre.id) return;
        const movio = agarre.movio;
        agarre = null;
        it.b.classList.remove("arrastrando");
        if (!movio) return;   // fue un toque: lo maneja el clic
        it.b._sinClic = true;
        dejar(it, it.x, it.y, false);
      };
      it.b.addEventListener("pointerup", soltarAdorno);
      it.b.addEventListener("pointercancel", soltarAdorno);
      it.b.addEventListener("click", () => {
        if (it.b._sinClic) { it.b._sinClic = false; return; }
        if (terminado || it.colgado || caja._turno !== turno) return;
        const [x, y] = it.tipo === "estrella" ? PUNTO_ESTRELLA : lugarLibre();
        dejar(it, x, y, true);
      });
    }
  }

  // Baja la cartita lo justo para ver la foto nueva y el botón de abajo, sin cortar la foto por arriba.
  function mostrarEnHoja(el) {
    const hoja = carta.querySelector(".hoja");
    const h = hoja.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const boton = $("carta-boton");
    const fin = boton.hidden ? r.bottom : Math.max(r.bottom, boton.getBoundingClientRect().bottom);
    const destino = Math.min(hoja.scrollTop + fin + 16 - h.bottom, hoja.scrollTop + r.top - h.top - 24);
    if (destino > hoja.scrollTop + 2) hoja.scrollTo({ top: destino, behavior: "smooth" });
  }

  $("carta-oir").addEventListener("click", () => { if (diaCarta !== null) sonarDia(diaCarta); });
  $("carta-video").addEventListener("click", () => {
    const d = diaCarta;
    if (d === null) return;
    carta.close();
    prepararVideo(d);   // en el mismo toque, para que el navegador deje sonar la canción
    verVideo(d);
  });
  carta.addEventListener("close", () => {
    pararSonidoDia();
    esconderGato();
    // La carta de antes: se cierre con el botón o con la ×, sigue el video
    if (antesDe === null) return;
    const d = antesDe;
    antesDe = null;
    prepararVideo(d);
    verVideo(d);
  });

  $("cerrar").addEventListener("click", () => {
    carta.close();
  });
  carta.addEventListener("click", (e) => { if (e.target === carta) carta.close(); });

  /* ---------- Música ---------- */

  // Todos los días suena la canción de fondo (C.musica) muy bajita, desde que entra a la página; un día puede
  // tener la suya (dia.musica, como el 24) con su propio volumen, que entra en silencio al tocar la cajita y sube
  // cuando aparece la cartita. Casi ningún navegador (y nunca el iPhone) deja sonar música antes de que la persona
  // toque algo: si la bloquea al entrar, arranca con el primer toque en cualquier parte de la página.
  // El volumen va por Web Audio cuando se puede, porque en iPhone el volumen de un <audio> no se puede cambiar.
  const VOLUMEN_FONDO = 0.15;
  const VOLUMEN_DIA = 0.55;
  let pausadaAMano = localStorage.getItem(CLAVE_MUSICA) === "pausada";
  let musicaFallo = false;
  let pista = null;             // la canción puesta: { src, volumen }
  let enVideo = false;          // mientras está el video de la canción (el 24) la música es suya
  let pistaVideo = null;
  let gananciaMusica = null;    // nodo de Web Audio con el volumen de la música
  // El volumen de Web Audio se lleva aquí: el navegador puede reportar el valor viejo justo después de un cambio.
  let rampa = { desde: 0, hasta: 0, t0: 0, t1: 0 };
  let fundido;

  const volumenValido = (v, otro) => (typeof v === "number" && v >= 0 && v <= 1 ? v : otro);
  function pistaDe(d) {
    const dia = d == null ? null : porDia.get(d);
    if (dia && dia.musica) return { src: dia.musica, volumen: volumenValido(dia.volumen, VOLUMEN_DIA) };
    return C.musica ? { src: C.musica, volumen: volumenValido(C.volumen, VOLUMEN_FONDO) } : null;
  }

  // Pasa la música por Web Audio (una sola vez) y despierta el audio. Se llama siempre desde un toque.
  function activarAudio() {
    if (!gananciaMusica && /^https?:$/.test(location.protocol) && prepararSonido()) {
      try {
        const fuente = ctx.createMediaElementSource(audio);
        gananciaMusica = ctx.createGain();
        const v = audio.paused ? 0 : audio.volume;
        gananciaMusica.gain.value = v;
        rampa = { desde: v, hasta: v, t0: 0, t1: 0 };
        fuente.connect(gananciaMusica);
        gananciaMusica.connect(ctx.destination);
        audio.volume = 1;
      } catch (e) { gananciaMusica = null; }
    }
    if (ctx && ctx.state !== "running") Promise.resolve(ctx.resume()).catch(() => {});
  }

  function valorRampa(t) {
    if (t >= rampa.t1) return rampa.hasta;
    if (t <= rampa.t0) return rampa.desde;
    return rampa.desde + (rampa.hasta - rampa.desde) * (t - rampa.t0) / (rampa.t1 - rampa.t0);
  }
  const volumenAhora = () => (gananciaMusica ? valorRampa(ctx.currentTime) : audio.volume);

  function fundirMusica(destino, segundos = 0.8) {
    clearInterval(fundido);
    if (gananciaMusica) {
      const g = gananciaMusica.gain, t = ctx.currentTime;
      const desde = segundos > 0 ? valorRampa(t) : destino;
      g.cancelScheduledValues(t);
      g.setValueAtTime(desde, t);
      if (segundos > 0) g.linearRampToValueAtTime(destino, t + segundos);
      rampa = { desde, hasta: destino, t0: t, t1: t + Math.max(0, segundos) };
      return;
    }
    const desde = audio.volume, inicio = performance.now();
    if (segundos <= 0) { audio.volume = destino; return; }
    fundido = setInterval(() => {
      const k = Math.min(1, (performance.now() - inicio) / (segundos * 1000));
      audio.volume = desde + (destino - desde) * k;
      if (k >= 1) clearInterval(fundido);
    }, 50);
  }

  function arrancar(alSonar) {
    const r = audio.play();
    if (!r) { musicaFallo = false; if (alSonar) alSonar(); return; }
    r.then(() => { musicaFallo = false; if (alSonar) alSonar(); })
      // Algunos celulares solo dejan sonar música justo después de un toque: se reintenta en el siguiente.
      .catch((e) => {
        if (e && e.name === "AbortError") return;   // se cambió de canción antes de que sonara: no es un bloqueo
        musicaFallo = !pausadaAMano;
      });
  }

  // Con el toque: deja puesta, en silencio, la canción que le toca al día d (o la de fondo).
  function ponerPista(d) {
    const p = pistaDe(d);
    if (!p || pausadaAMano) return;
    activarAudio();
    const otra = audio.getAttribute("src") !== p.src;
    pista = p;
    if (!otra && !audio.paused) return;   // ya suena: se baja al abrir y sube con la cartita
    fundirMusica(0, 0);
    if (otra) audio.src = p.src;
    arrancar();
  }

  // Cuando aparece la cartita: la canción sube hasta su volumen.
  function subirMusica() {
    if (enVideo || !pista || pausadaAMano) return;
    if (sonidoDia) return;   // sube cuando termine el sonido de la cartita
    if (audio.paused) { arrancar(() => fundirMusica(pista.volumen, 1.2)); return; }
    fundirMusica(pista.volumen, 1.2);
  }

  /* ---------- Video de la canción (campo "video", el 24) ---------- */

  // Al abrir la caja sale el video de la canción del día (dia.musica) con la letra animada y las fotos de
  // dia.video.fotos (cancion.js); se espera 1,5 s y arrancan juntos. Cuando termina aparece la cartita.
  const cargaVideo = DIAS.some((x) => x.video && x.musica) ? new Promise((ok) => {
    const s = document.createElement("script");
    s.src = "cancion.js?" + (document.querySelector('script[src^="cerradura.js"]').getAttribute("src").split("?")[1] || "");   // la misma versión de index.html
    s.onload = ok;
    s.onerror = ok;
    document.body.append(s);
  }) : Promise.resolve();

  // Con el toque: deja la canción del video sonando en silencio (así después el navegador la deja sonar).
  // Suena aunque hayan pausado la música, porque el video es con su canción.
  function prepararVideo(d) {
    const dia = porDia.get(d);
    enVideo = true;
    pararSonidoDia(false);
    activarAudio();
    pistaVideo = { src: dia.musica, volumen: volumenValido(dia.volumen, VOLUMEN_DIA) };
    pista = pistaVideo;
    fundirMusica(0, 0);
    audio.loop = false;
    if (audio.getAttribute("src") !== pistaVideo.src) audio.src = pistaVideo.src;
    arrancar();
  }

  // La llama el video cuando ya pasó la espera: la canción vuelve al principio y sube de una.
  function empezarCancion(desde) {
    if (!pistaVideo) return Promise.resolve(false);
    activarAudio();
    audio.loop = false;
    if (audio.getAttribute("src") !== pistaVideo.src) audio.src = pistaVideo.src;
    // Para saltar a un segundo hace falta que el audio ya sepa cuánto dura
    const cargado = audio.readyState >= 1 || !desde ? Promise.resolve() : new Promise((ok) => {
      audio.addEventListener("loadedmetadata", ok, { once: true });
      setTimeout(ok, 4000);
    });
    return cargado.then(() => {
      try { audio.currentTime = desde || 0; } catch (e) { /* no se pudo: arranca del principio */ }
      fundirMusica(pistaVideo ? pistaVideo.volumen : 0, 0.05);
      return Promise.resolve(audio.play()).then(() => true, () => false);
    });
  }

  function verVideo(d) {
    const dia = porDia.get(d);
    ocupado = true;
    cargaVideo.then(() => {
      const terminar = (como) => {
        ocupado = false;
        terminarVideo(d, como);
      };
      if (!window.VideoCancion) { terminar("sin video"); return; }
      const v = typeof dia.video === "object" ? dia.video : {};
      window.VideoCancion.abrir({
        audio,
        fotos: [].concat(v.fotos || []),
        espera: 1.5,
        // ?prueba&dia=24&video=60 empieza en el segundo 60
        desde: prueba ? Number(params.get("video")) || 0 : 0,
        latencia: () => (gananciaMusica && ctx && ctx.outputLatency) || 0,
        empezar: empezarCancion,
        alTerminar: terminar,
      });
    });
  }

  // Al terminar (o al saltarlo con la ×): vuelve la música de fondo bajita y aparece la cartita.
  function terminarVideo(d, como) {
    enVideo = false;
    pistaVideo = null;
    audio.loop = true;
    const fondo = pistaDe(null);
    const seguir = () => {
      if (enVideo) return;   // ya lo pidieron otra vez
      pista = fondo;
      if (!fondo || pausadaAMano) { audio.pause(); return; }
      fundirMusica(0, 0);
      if (audio.getAttribute("src") !== fondo.src) audio.src = fondo.src;
      arrancar(() => fundirMusica(fondo.volumen, 2.5));
    };
    if (como === "saltar" && !audio.paused) { fundirMusica(0, 0.4); setTimeout(seguir, 450); } else seguir();
    abrirCarta(d);
  }

  // Desde el botón o al reintentar después de un toque.
  function reproducir() {
    if (!pista) pista = pistaDe(null);
    if (!pista) return;
    activarAudio();
    if (audio.getAttribute("src") !== pista.src) audio.src = pista.src;
    fundirMusica(0, 0);
    arrancar(() => fundirMusica(volumenObjetivo(), 0.8));
  }
  // Mientras se abre una cajita o suena el audio de una cartita, la canción va casi en silencio.
  const volumenObjetivo = () => (ocupado || sonidoDia ? pista.volumen * 0.15 : pista.volumen);

  // Apenas entra, la canción de fondo intenta sonar (sube despacito).
  function musicaAlEntrar() {
    if (pausadaAMano || !audio.paused) return;
    pista = pistaDe(null);
    if (!pista) return;
    audio.src = pista.src;
    audio.volume = 0;
    arrancar(() => fundirMusica(volumenObjetivo(), 2));
  }
  // Si el navegador no la dejó sonar, arranca con el primer toque o tecla en cualquier parte.
  // Las cajitas y el botón de música ya ponen su propia música, por eso no se tocan aquí.
  function alPrimerToque(e) {
    if (!musicaFallo || enVideo) return;
    if (e.target && e.target.closest && e.target.closest(".cajon, #boton-musica")) return;
    reproducir();
  }
  // En el celular, el toque que vale para el navegador es el que se suelta (pointerup / touchend).
  ["pointerdown", "pointerup", "touchend", "keydown"].forEach((ev) =>
    document.addEventListener(ev, alPrimerToque, { capture: true, passive: true }));

  if (C.musica || C.dias.some((x) => x.musica)) {
    botonMusica.hidden = false;
    botonMusica.addEventListener("click", () => {
      if (audio.paused) {
        pausadaAMano = false;
        localStorage.removeItem(CLAVE_MUSICA);
        reproducir();
      } else {
        audio.pause();
        pausadaAMano = true;
        musicaFallo = false;
        localStorage.setItem(CLAVE_MUSICA, "pausada");
      }
    });
    const pintarBoton = () => {
      const sonando = !audio.paused;
      botonMusica.classList.toggle("sonando", sonando);
      $("texto-musica").textContent = sonando ? "Pausar música" : "Poner música";
    };
    audio.addEventListener("play", pintarBoton);
    audio.addEventListener("pause", pintarBoton);
  }

  const azar = (a, b) => a + Math.random() * (b - a);

  /* ---------- Luces cálidas en las esquinas de arriba ---------- */

  // En cada esquina: una cuerda que cae en dos arcos por arriba y otra que baja en arco por el lado,
  // amarradas con un moñito. Medidas en un dibujo de 400 × 190; la esquina derecha es la misma volteada.
  const COLORES_LUZ = ["#FFC65C", "#FF9A5C", "#FFE3A6", "#FF8172", "#FFB067"];
  // Al tocar un bombillito va pasando por estos (los cálidos de siempre y unos navideños)
  const COLORES_FOCO = [...COLORES_LUZ, "#FF7AB8", "#FF5A5A", "#7FD69A"];
  const CUERDAS_LUZ = [
    [[-8, 3], [100, 112], [212, 9]],
    [[212, 9], [312, 66], [410, 1]],
    [[3, -8], [74, 86], [10, 182]]
  ];
  const PASO_LUZ = 30;
  function dibujarLuces() {
    const caja = $("luces");
    if (!caja) return;
    const defs = "<defs>" + COLORES_FOCO.map((c, i) =>
      `<radialGradient id="halo-luz-${i}"><stop offset="0" stop-color="${c}" stop-opacity=".8" />` +
      `<stop offset=".45" stop-color="${c}" stop-opacity=".3" /><stop offset="1" stop-color="${c}" stop-opacity="0" /></radialGradient>`).join("") + "</defs>";
    let cables = "", focos = "", k = 0;
    for (const [p0, p1, p2] of CUERDAS_LUZ) {
      const punto = (t) => [0, 1].map((e) => (1 - t) ** 2 * p0[e] + 2 * (1 - t) * t * p1[e] + t * t * p2[e]);
      const tangente = (t) => [0, 1].map((e) => 2 * (1 - t) * (p1[e] - p0[e]) + 2 * t * (p2[e] - p1[e]));
      cables += `<path d="M${p0} Q${p1} ${p2}" fill="none" stroke="#9C7448" stroke-width="1.7" stroke-linecap="round" />`;
      // Bombillitos repartidos a lo largo de la cuerda, cada uno colgando hacia afuera del arco
      const largos = [];
      let largo = 0, antes = punto(0);
      for (let i = 1; i <= 240; i++) {
        const q = punto(i / 240);
        largo += Math.hypot(q[0] - antes[0], q[1] - antes[1]);
        largos.push([i / 240, largo]);
        antes = q;
      }
      const n = Math.max(1, Math.round(largo / PASO_LUZ));
      for (let j = 0; j < n; j++) {
        const t = largos.find((m) => m[1] >= ((j + 0.5) * largo) / n)[0];
        const [x, y] = punto(t);
        if (x < 4 || y < 2 || x > 398) continue;   // fuera del dibujo
        let [tx, ty] = tangente(t);
        const l = Math.hypot(tx, ty);
        tx /= l; ty /= l;
        let nx = -ty, ny = tx;
        if (ny < 0 || (Math.abs(ny) < 0.35 && nx < 0)) { nx = -nx; ny = -ny; }
        const giro = (Math.atan2(ny, nx) * 180) / Math.PI - 90 + (k % 2 ? 11 : -11);
        const c = k % COLORES_LUZ.length;
        focos +=
          `<g class="foco" data-c="${c}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${giro.toFixed(1)})" style="--d:-${((k * 0.27) % 2.8).toFixed(2)}s">` +
          `<circle class="halo" cx="0" cy="12" r="19" fill="url(#halo-luz-${c})" />` +
          '<rect x="-2.9" y="-1" width="5.8" height="6" rx="1.2" fill="#8A6538" />' +
          `<path class="vidrio" d="M0 4.5C5.2 6 5.9 12.4 5 15.8 4.1 19.2 1.8 20.8 0 20.8-1.8 20.8-4.1 19.2-5 15.8-5.9 12.4-5.2 6 0 4.5Z" fill="${COLORES_LUZ[c]}" />` +
          '<ellipse cx="-1.8" cy="11" rx="1.2" ry="3" fill="#FFFFFF" opacity=".6" />' +
          "</g>";
        k++;
      }
    }
    const mono =
      '<g transform="translate(19 16) rotate(-40)">' +
      '<path d="M0 0C-9-10-21-6-18 3-15 10-6 6 0 0Z" fill="#E58AA6" stroke="#C9A05A" stroke-width=".8" />' +
      '<path d="M0 0C9-10 21-6 18 3 15 10 6 6 0 0Z" fill="#E58AA6" stroke="#C9A05A" stroke-width=".8" />' +
      '<path d="M-1.5 1-7 15-3 13.4-.4 17ZM1.5 1 6.5 15 2.6 13.4.4 17Z" fill="#D87496" />' +
      '<circle r="3.4" fill="#CF6A8D" stroke="#C9A05A" stroke-width=".8" /></g>';
    const svg = (lado, conDefs) =>
      `<svg class="luces-esquina ${lado}" viewBox="0 0 400 190">${conDefs ? defs : ""}<g class="cuerda">${cables}${focos}${mono}</g></svg>`;
    caja.innerHTML = svg("izq", true) + svg("der", false);
  }

  /* ---------- Nieve sutil, detrás del estuche ---------- */

  // Cae siempre: el fondo tiene que verse vivo.
  // Tres planos dan profundidad: lejos, copos pequeños, lentos y tenues; cerca, un poco más grandes y rápidos.
  // Una brisa leve, que cambia despacio, los inclina a ratos hacia un lado.
  // Además responde al dedo (o al ratón): los copos cercanos se apartan y se dejan llevar por el movimiento.
  const dedoNieve = { x: 0, y: 0, vx: 0, vy: 0, t: 0, hasta: 0 };
  // Suelta una ráfaga de copos (y corazoncitos) en un punto de la pantalla; la usan el fondo y el muñeco
  let rafagaNieve = () => {};
  // Y un copito que queda en el camino del dedo al arrastrar
  let rastroNieve = () => {};
  function nevar() {
    const lienzo = $("nieve");
    const ctx = lienzo.getContext("2d");

    // Cada copo es una imagen dibujada una sola vez y pintada a su tamaño: así caben muchos copos sin que el
    // celular se ponga lento. "nitido": círculo blanco con halo rosado. "suave": copo grande y difuminado.
    function molde(suave) {
      const m = document.createElement("canvas");
      m.width = m.height = 64;
      const g = m.getContext("2d");
      if (suave) {
        const rad = g.createRadialGradient(32, 32, 0, 32, 32, 30);
        rad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
        rad.addColorStop(0.45, "rgba(255, 255, 255, 0.7)");
        rad.addColorStop(0.75, "rgba(240, 200, 215, 0.25)");
        rad.addColorStop(1, "rgba(240, 200, 215, 0)");
        g.fillStyle = rad;
        g.fillRect(0, 0, 64, 64);
      } else {
        g.fillStyle = "#FFFFFF";
        g.shadowColor = "rgba(176, 84, 126, 0.85)";   // halo rosado: sin él, el blanco se pierde en el fondo claro
        g.shadowBlur = 11;
        g.beginPath();
        g.arc(32, 32, 14, 0, Math.PI * 2);
        g.fill();
      }
      return m;
    }
    const NITIDO = molde(false), SUAVE = molde(true);
    // Corazoncitos de las ráfagas, uno por color, dibujados una sola vez
    const CORAZONES = ["#E8577F", "#FF8FB1", "#B8336A"].map((color) => {
      const m = document.createElement("canvas");
      m.width = m.height = 48;
      const g = m.getContext("2d");
      g.fillStyle = color;
      g.shadowColor = "rgba(110, 42, 72, 0.3)";
      g.shadowBlur = 4;
      g.shadowOffsetY = 1;
      g.translate(24, 25);
      g.scale(1.6, 1.6);
      g.beginPath();
      g.moveTo(0, 9);
      g.bezierCurveTo(-11, 1, -11, -9, -5.5, -9);
      g.bezierCurveTo(-2.5, -9, -0.8, -7, 0, -5);
      g.bezierCurveTo(0.8, -7, 2.5, -9, 5.5, -9);
      g.bezierCurveTo(11, -9, 11, 1, 0, 9);
      g.fill();
      return m;
    });
    const extras = [];
    rastroNieve = (x, y) => {
      if (extras.length >= 220) return;
      const ang = azar(0, Math.PI * 2), vel = azar(10, 45);
      extras.push({
        x: x + azar(-6, 6), y: y + azar(-6, 6), corazon: false,
        vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel - 20,
        r: azar(1.6, 3.4), molde: NITIDO, vida: 0, dur: azar(1.3, 2.1), fase: Math.random() * Math.PI * 2
      });
    };
    rafagaNieve = (x, y, copos = 14, corazones = 4) => {
      for (let k = 0; k < copos + corazones && extras.length < 220; k++) {
        const corazon = k >= copos;
        // Los copos salen para todos lados; los corazoncitos, hacia arriba
        const ang = corazon ? azar(-Math.PI * 0.85, -Math.PI * 0.15) : azar(0, Math.PI * 2);
        const vel = corazon ? azar(60, 150) : azar(70, 240);
        extras.push({
          x, y, corazon,
          vx: Math.cos(ang) * vel,
          vy: Math.sin(ang) * vel - (corazon ? 0 : 60),
          r: corazon ? azar(6.5, 10.5) : azar(2, 4.6),
          molde: corazon ? CORAZONES[k % CORAZONES.length] : NITIDO,
          vida: 0,
          dur: corazon ? azar(1.7, 2.4) : azar(2.2, 3.2),
          fase: Math.random() * Math.PI * 2
        });
      }
    };

    // Cuatro planos: lejos copos pequeños y lentos; cerca, más grandes y rápidos; y unos pocos copos grandes
    // y difuminados adelante, como desenfocados, que dan profundidad.
    const PLANOS = [
      { parte: 0.4, r: [1.1, 1.8], v: [9, 16], a: [0.7, 0.9], amp: [3, 8], brisa: 0.4, molde: NITIDO, copos: [] },
      { parte: 0.33, r: [1.8, 2.8], v: [16, 26], a: [0.85, 1], amp: [6, 13], brisa: 0.7, molde: NITIDO, copos: [] },
      { parte: 0.2, r: [2.8, 4.2], v: [26, 38], a: [0.9, 1], amp: [9, 18], brisa: 1, molde: NITIDO, copos: [] },
      { parte: 0.07, r: [5.5, 9], v: [38, 52], a: [0.55, 0.8], amp: [12, 24], brisa: 1.3, molde: SUAVE, copos: [] }
    ];
    let w = 0, h = 0;

    const nuevo = (pl, arriba) => ({
      x: azar(-20, w + 20),
      y: arriba ? -azar(10, 40) : Math.random() * h,
      r: azar(pl.r[0], pl.r[1]),
      v: azar(pl.v[0], pl.v[1]),
      a: azar(pl.a[0], pl.a[1]),
      amp: azar(pl.amp[0], pl.amp[1]),
      giro: azar(0.4, 0.9),
      fase: Math.random() * Math.PI * 2,
      vx: 0,   // empujón del dedo, que se va apagando
      vy: 0
    });

    function medir() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = innerWidth;
      h = innerHeight;
      lienzo.width = Math.round(w * dpr);
      lienzo.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Cuántos copos: según el tamaño de la pantalla, con un 50 % más de lo que tenía al principio,
      // y nunca menos de 100 (así en el celular siempre caen 100)
      const ABUNDANCIA = 1.5;
      const total = Math.min(180 * ABUNDANCIA, Math.max(100, ((w * h) / 6500) * ABUNDANCIA));
      for (const pl of PLANOS) {
        const cantidad = Math.max(2, Math.round(total * pl.parte));
        while (pl.copos.length < cantidad) pl.copos.push(nuevo(pl, false));
        pl.copos.length = cantidad;
      }
    }

    let antes = performance.now();
    function cuadro(t) {
      // con el video de la canción encima no se ve: descansa para dejarle el equipo al video
      if (document.documentElement.classList.contains("vc-tapa")) { antes = t; requestAnimationFrame(cuadro); return; }
      const dt = Math.min(0.05, (t - antes) / 1000);
      antes = t;
      const brisa = Math.sin(t / 9000) * 9 + Math.sin(t / 3700) * 4;   // px/s, va y viene despacio
      ctx.clearRect(0, 0, w, h);
      // El dedo empuja los copos que tiene cerca: los aparta y se los lleva en la dirección en que se mueve.
      // Los planos de adelante reaccionan más que los de atrás (así se nota la profundidad).
      const empuja = t < dedoNieve.hasta;
      const fvx = Math.max(-1600, Math.min(1600, dedoNieve.vx)), fvy = Math.max(-1600, Math.min(1600, dedoNieve.vy));
      const RADIO = 120, freno = Math.exp(-2.4 * dt);
      for (const pl of PLANOS) {
        // En el molde nítido el círculo mide 14 de radio sobre 64; en el suave, el copo ocupa casi todo el molde.
        const escala = pl.molde === NITIDO ? 64 / 14 : 64 / 30;
        for (const c of pl.copos) {
          if (empuja) {
            const ddx = c.x + Math.sin(c.fase) * c.amp - dedoNieve.x, ddy = c.y - dedoNieve.y;
            const d2 = ddx * ddx + ddy * ddy;
            if (d2 < RADIO * RADIO) {
              const d = Math.sqrt(d2) || 1, f = (1 - d / RADIO) * pl.brisa;
              c.vx += ((ddx / d) * 1100 + (fvx - c.vx) * 7) * f * dt;
              c.vy += ((ddy / d) * 1100 + (fvy - c.vy) * 7) * f * dt;
            }
          }
          c.vx *= freno;
          c.vy *= freno;
          c.y += (c.v + c.vy) * dt;
          c.x += (brisa * pl.brisa + c.vx) * dt;
          if (c.y < -60) { c.y = -60; c.vy = Math.max(0, c.vy); }
          c.fase += c.giro * dt;
          if (c.y > h + 20) Object.assign(c, nuevo(pl, true));
          if (c.x < -40) c.x += w + 80;
          else if (c.x > w + 40) c.x -= w + 80;
          const d = c.r * escala;
          ctx.globalAlpha = c.a;
          ctx.drawImage(pl.molde, c.x + Math.sin(c.fase) * c.amp - d / 2, c.y - d / 2, d, d);
        }
      }
      // Las ráfagas: salen disparadas, se frenan y luego los copos caen y los corazoncitos suben
      const aire = Math.exp(-2.2 * dt);
      for (let i = extras.length - 1; i >= 0; i--) {
        const p = extras[i];
        p.vida += dt;
        if (p.vida >= p.dur) { extras.splice(i, 1); continue; }
        p.vx *= aire;
        p.vy = p.vy * aire + (p.corazon ? -45 : 80) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.fase += 2.2 * dt;
        ctx.globalAlpha = Math.min(1, (1 - p.vida / p.dur) * 2.5);
        const crece = Math.min(1, p.vida / 0.15);
        if (p.corazon) {
          const s = p.r * 2 * crece;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.sin(p.fase) * 0.3);
          ctx.drawImage(p.molde, -s, -s, s * 2, s * 2);
          ctx.restore();
        } else {
          const d = p.r * (64 / 14) * crece;
          ctx.drawImage(NITIDO, p.x + Math.sin(p.fase) * 4 - d / 2, p.y - d / 2, d, d);
        }
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(cuadro);
    }

    addEventListener("resize", medir);
    medir();
    requestAnimationFrame(cuadro);
  }

  /* ---------- Fondo que responde: luces que se tocan, nieve que sigue el dedo y el muñeco de nieve ---------- */

  // Las luces de las esquinas: tocar cerca de la cuerda la mece desde la esquina y los bombillitos destellan
  // en ola desde donde tocó; tocar justo un bombillito además lo cambia de color.
  function destellar(foco, espera) {
    const halo = foco.querySelector(".halo"), vidrio = foco.querySelector(".vidrio");
    if (!halo.animate) return;
    const color = COLORES_FOCO[+foco.dataset.c];
    halo.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(1.9)", opacity: 1, offset: 0.35 }, { transform: "scale(1)", opacity: 1 }],
      { duration: 700, delay: espera, easing: "ease-out" });
    vidrio.animate([{ fill: color, opacity: 1 }, { fill: "#FFF8E6", opacity: 1, offset: 0.3 }, { fill: color, opacity: 1 }], { duration: 700, delay: espera });
  }
  function tocarLuces(x, y) {
    const focos = [...document.querySelectorAll("#luces .foco")].map((f) => {
      const r = f.querySelector(".vidrio").getBoundingClientRect();
      return { f, x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    let mejor = null, lejos = Infinity;
    for (const p of focos) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < lejos) { lejos = d; mejor = p; }
    }
    if (!mejor || lejos > 64) return false;
    const svg = mejor.f.closest("svg");
    if (lejos < 26) {
      const c = (+mejor.f.dataset.c + 1) % COLORES_FOCO.length;
      mejor.f.dataset.c = c;
      mejor.f.querySelector(".vidrio").setAttribute("fill", COLORES_FOCO[c]);
      mejor.f.querySelector(".halo").setAttribute("fill", `url(#halo-luz-${c})`);
    }
    const cuerda = svg.querySelector(".cuerda");
    if (cuerda.animate) {
      cuerda.animate([0, 4.5, -3, 1.8, -0.9, 0.3, 0].map((g) => ({ transform: `rotate(${g}deg)`, easing: "ease-in-out" })), { duration: 2600 });
    }
    focos.filter((p) => p.f.closest("svg") === svg).forEach((p) => destellar(p.f, Math.hypot(p.x - x, p.y - y) * 2.6));
    return true;
  }

  // Dónde está el dedo (o el ratón), para que la nieve lo esquive; arrastrando, además deja copitos
  const ultimoRastro = { x: 0, y: 0 };
  function seguirDedo(x, y, rastro) {
    if (carta.open || (mesa && mesa.open)) return;
    const t = performance.now();
    if (t - dedoNieve.t < 150) {
      const dt = Math.max(0.008, (t - dedoNieve.t) / 1000);
      dedoNieve.vx = dedoNieve.vx * 0.5 + ((x - dedoNieve.x) / dt) * 0.5;
      dedoNieve.vy = dedoNieve.vy * 0.5 + ((y - dedoNieve.y) / dt) * 0.5;
    } else {
      dedoNieve.vx = dedoNieve.vy = 0;
    }
    dedoNieve.x = x;
    dedoNieve.y = y;
    dedoNieve.t = t;
    dedoNieve.hasta = t + 160;
    if (rastro && Math.hypot(x - ultimoRastro.x, y - ultimoRastro.y) > 20) {
      rastroNieve(x, y);
      if (Math.random() < 0.5) rastroNieve(x, y);
      ultimoRastro.x = x;
      ultimoRastro.y = y;
    }
  }

  function activarFondo() {
    // Solo escucha (passive): ni el desplazamiento de la página ni los toques a las cajitas cambian en nada
    addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") seguirDedo(e.clientX, e.clientY, (e.buttons & 1) === 1); }, { passive: true });
    addEventListener("touchstart", (e) => {
      const q = e.touches[0];
      if (!q) return;
      dedoNieve.t = 0;
      ultimoRastro.x = q.clientX;
      ultimoRastro.y = q.clientY;
      seguirDedo(q.clientX, q.clientY, false);
    }, { passive: true });
    addEventListener("touchmove", (e) => { const q = e.touches[0]; if (q) seguirDedo(q.clientX, q.clientY, true); }, { passive: true });
    // Un toque en el fondo: si fue en las luces, se mecen; si no, cae una ráfaga de copos con corazoncitos
    document.addEventListener("pointerdown", (e) => {
      if (e.button > 0 || !e.isPrimary) return;
      const en = e.target && e.target.closest ? e.target : document.body;
      if (en.closest("dialog, button, a, input, .cajon, .gato")) return;
      if (tocarLuces(e.clientX, e.clientY)) return;
      if (en.closest(".estuche, .aviso-prueba, .progreso")) return;
      rafagaNieve(e.clientX, e.clientY, 14, 4);
    });
  }

  // El muñeco de nieve, abajo a la izquierda (detrás del estuche, para no tapar nunca una cajita).
  // Con tres toques se arma: la bola de abajo, la del medio con los brazos y la cabeza con bufanda y sombrero.
  // Ya armado saluda de vez en cuando; si lo toca se ríe o se le cae el sombrero. Queda guardado.
  const SVG_MUNECO =
    '<svg class="muneco-dibujo" viewBox="0 0 120 170" aria-hidden="true">' +
    '<defs><radialGradient id="muneco-nieve" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".65" stop-color="#FCF5F8"/><stop offset="1" stop-color="#EAD0DC"/></radialGradient></defs>' +
    '<ellipse cx="60" cy="161" rx="52" ry="6.5" fill="#E2BCCB" opacity=".5"/>' +
    '<path class="m-monton" d="M10 161C16 146 36 139 60 140 84 139 104 146 110 161Z" fill="url(#muneco-nieve)" stroke="#E3C3D1" stroke-width="1.5"/>' +
    '<g class="m-base"><circle cx="60" cy="129" r="31" fill="url(#muneco-nieve)" stroke="#E3C3D1" stroke-width="1.5"/></g>' +
    '<g class="m-medio">' +
    '<g class="m-brazo m-brazo-izq"><path d="M40 84L15 70M23 75 19 64M23 75 11 77"/></g>' +
    '<g class="m-brazo m-brazo-der"><path d="M80 84L104 67M95 73 97 61M95 73 108 75"/></g>' +
    '<circle cx="60" cy="86" r="22" fill="url(#muneco-nieve)" stroke="#E3C3D1" stroke-width="1.5"/>' +
    '<circle cx="60" cy="80" r="2.4" fill="#3B2A35"/><circle cx="60" cy="89" r="2.4" fill="#3B2A35"/><circle cx="60" cy="98" r="2.4" fill="#3B2A35"/></g>' +
    '<g class="m-cabeza">' +
    '<circle cx="60" cy="50" r="17" fill="url(#muneco-nieve)" stroke="#E3C3D1" stroke-width="1.5"/>' +
    '<circle cx="50" cy="55" r="3.2" fill="#F7A8C0" opacity=".75"/><circle cx="70" cy="55" r="3.2" fill="#F7A8C0" opacity=".75"/>' +
    '<g class="m-ojos"><circle cx="54" cy="46" r="2.3" fill="#2B1F28"/><circle cx="66" cy="46" r="2.3" fill="#2B1F28"/></g>' +
    '<path class="m-ojos-risa" d="M51 47q3-4 6 0M63 47q3-4 6 0" fill="none" stroke="#2B1F28" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path d="M60 50 76 53.5 60 55.5Z" fill="#F08A3C" stroke="#D2691E" stroke-width=".8" stroke-linejoin="round"/>' +
    '<path class="m-boca" d="M54 59q6 5 12 0" fill="none" stroke="#2B1F28" stroke-width="1.6" stroke-linecap="round"/></g>' +
    '<g class="m-bufanda">' +
    '<g class="m-cola"><path d="M67 69 74 89 67.5 90.5 62 71Z" fill="#B8336A"/><path d="M68 90.2 69 94M71 89.6 72.4 93.4" stroke="#B8336A" stroke-width="1.6" stroke-linecap="round"/></g>' +
    '<path d="M43 63.5Q60 72 77 63.5V70Q60 78.5 43 70Z" fill="#C93D78"/>' +
    '<path d="M50 66.8V73.4M57 68.3V75M64 68.3V75M71 66.6V73.2" stroke="#F6B3C8" stroke-width="2"/></g>' +
    '<g class="m-sombrero">' +
    '<rect x="43" y="30" width="34" height="4.5" rx="2.2" fill="#3B2A3A"/>' +
    '<rect x="48.5" y="11" width="23" height="21" rx="2.5" fill="#3B2A3A"/>' +
    '<rect x="48.5" y="25.5" width="23" height="4" fill="#B8336A"/>' +
    '<ellipse cx="72" cy="24" rx="3.4" ry="1.7" fill="#4CA36A" transform="rotate(-30 72 24)"/><ellipse cx="68" cy="23.5" rx="3.4" ry="1.7" fill="#4CA36A" transform="rotate(25 68 23.5)"/>' +
    '<circle cx="70" cy="26.5" r="1.7" fill="#D62839"/><circle cx="72.6" cy="27" r="1.5" fill="#D62839"/></g>' +
    "</svg>";

  function armarMuneco() {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "muneco";
    b.setAttribute("aria-label", "Muñeco de nieve: tócalo");
    b.innerHTML = SVG_MUNECO + '<span class="muneco-pista" aria-hidden="true">toca la nieve</span><span class="muneco-globo" aria-hidden="true"></span>';
    document.body.insertBefore(b, document.querySelector(".escena"));
    const pista = b.querySelector(".muneco-pista"), globo = b.querySelector(".muneco-globo");
    const PISTAS = ["toca la nieve", "¡otra vez!", "¡una más!"];
    let paso = 0, reacciones = 0, ocupado = false;
    const soplo = (alto, copos, corazones) => {
      const r = b.getBoundingClientRect();
      rafagaNieve(r.left + r.width / 2, r.top + r.height * alto, copos, corazones);
    };
    const reiniciarClase = (el, clase) => { el.classList.remove(clase); void el.offsetWidth; el.classList.add(clase); };
    const saludar = () => reiniciarClase(b, "saluda");
    function subir(callado) {
      paso++;
      b.classList.add("p" + paso);
      pista.textContent = PISTAS[paso] || "";
      if (paso === 3) {
        pista.hidden = true;
        setTimeout(saludar, 1300);
      }
      if (!callado) soplo([0, 0.8, 0.55, 0.3][paso], paso === 3 ? 16 : 12, paso === 3 ? 8 : 0);
    }
    b.addEventListener("click", () => {
      if (paso < 3) {
        subir(false);
        if (paso === 3) guardarJugado("muneco", { hecho: true });
        return;
      }
      if (ocupado) return;
      ocupado = true;
      const cual = reacciones++ % 2 ? "sin-sombrero" : "rie";
      b.classList.add(cual);
      globo.textContent = cual === "rie" ? "¡jijiji!" : "¡ups!";
      reiniciarClase(globo, "ve");
      soplo(0.35, 6, 3);
      setTimeout(() => { b.classList.remove(cual); ocupado = false; }, cual === "rie" ? 1300 : 2500);
    });
    setInterval(() => { if (paso === 3 && !ocupado && !document.hidden) saludar(); }, 9000);
    // Si ya lo había armado, se arma solito al entrar
    if (jugados.muneco && jugados.muneco.hecho) {
      pista.hidden = true;
      [700, 1100, 1500].forEach((ms) => setTimeout(() => subir(true), ms));
    }
  }

  /* ---------- Chispitas al abrir ---------- */

  // Cuando se levanta la tapa se escapan chispitas como nieve: puntitos blancos y estrellitas de cuatro puntas
  // con brillo dorado. Suben un poquito, se frenan, caen meciéndose y se desvanecen.
  const lienzoChispas = $("chispas");
  const pincel = lienzoChispas.getContext("2d");
  const COLORES_CHISPA = ["#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFF6E2", "#F3D58E", "#FFE6EF"];
  const chispas = [];
  let anchoCh = 0, altoCh = 0, corriendoCh = false, antesCh = 0;

  function medirChispas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    anchoCh = innerWidth;
    altoCh = innerHeight;
    lienzoChispas.width = Math.round(anchoCh * dpr);
    lienzoChispas.height = Math.round(altoCh * dpr);
    pincel.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  medirChispas();
  addEventListener("resize", medirChispas);

  // En la capa superior (popover) las chispitas pueden seguir cayendo encima de la cartita.
  const capaSuperior = typeof lienzoChispas.showPopover === "function";
  function mostrarChispas(alFrente) {
    if (!capaSuperior) return;
    try {
      if (alFrente && lienzoChispas.matches(":popover-open")) lienzoChispas.hidePopover();
      if (!lienzoChispas.matches(":popover-open")) lienzoChispas.showPopover();
    } catch (e) { /* queda debajo de la cartita */ }
  }
  function ocultarChispas() {
    if (!capaSuperior) return;
    try { if (lienzoChispas.matches(":popover-open")) lienzoChispas.hidePopover(); } catch (e) { /* nada */ }
  }
  // Cuando aparece la cartita, las chispitas que siguen cayendo se ponen encima de ella.
  function chispasSobreCarta() {
    if (corriendoCh) mostrarChispas(true);
  }

  // grandes: las del botón de la cartita, más grandes, más brillantes, más fuertes y más cantidad.
  function chispitas(b, grandes = false) {
    const r = b.getBoundingClientRect();
    const s = grandes ? 1.6 : Math.min(1.3, Math.max(0.7, r.width / 200));   // fuerza; en el celular las cajas son más pequeñas
    const k = grandes ? 2.2 : Math.max(1, s);                                 // tamaño; mínimo 1 para que se vean en el celular
    const cuantas = grandes ? 120 : Math.round(Math.min(110, 34 + (r.width * r.height) / 700));
    for (let i = 0; i < cuantas; i++) {
      const estrella = Math.random() < 0.28;
      const p = {
        estrella,
        color: estrella ? (Math.random() < 0.5 ? "#FFFFFF" : "#F3D58E") : COLORES_CHISPA[i % COLORES_CHISPA.length],
        tam: estrella ? azar(4, 7.5) * k : azar(1.3, 3) * k,
        a: azar(0.75, 1),
        edad: 0,
        brillo: azar(7, 14),
        fase: Math.random() * Math.PI * 2,
        halo: grandes ? 9 : 5,
        retraso: Math.random() * (grandes ? 0.3 : 0.6)
      };
      // Salen de adentro de la caja hacia arriba y a los lados.
      p.x = r.left + scrollX + r.width * azar(0.15, 0.85);
      p.y = r.top + scrollY + r.height * azar(0.2, 0.7);
      p.vx = azar(-190, 190) * s;
      p.vy = -azar(200, 520) * s;
      p.caida = azar(22, 52) * s;      // velocidad final, como un copo
      p.amp = azar(4, 12) * s;
      p.mece = azar(1.5, 3);
      p.vida = grandes ? azar(2.8, 4.2) : azar(2.2, 3.6);
      chispas.push(p);
    }
    mostrarChispas(carta.open);   // con la cartita abierta, el lienzo se pone encima de ella
    if (!corriendoCh) {
      corriendoCh = true;
      antesCh = performance.now();
      requestAnimationFrame(cuadroChispas);
    }
  }

  function dibujarEstrella(x, y, t) {
    pincel.beginPath();
    pincel.moveTo(x, y - t);
    pincel.quadraticCurveTo(x, y, x + t, y);
    pincel.quadraticCurveTo(x, y, x, y + t);
    pincel.quadraticCurveTo(x, y, x - t, y);
    pincel.quadraticCurveTo(x, y, x, y - t);
    pincel.fill();
  }

  function cuadroChispas(t) {
    const dt = Math.min(0.05, (t - antesCh) / 1000);
    antesCh = t;
    pincel.clearRect(0, 0, anchoCh, altoCh);
    pincel.save();
    pincel.translate(-scrollX, -scrollY);
    pincel.shadowColor = "rgba(186, 116, 46, 0.85)";
    for (let i = chispas.length - 1; i >= 0; i--) {
      const p = chispas[i];
      if (p.retraso > 0) { p.retraso -= dt; continue; }
      p.edad += dt;
      if (p.edad >= p.vida) { chispas.splice(i, 1); continue; }
      const freno = Math.exp(-2.2 * dt);
      p.vx *= freno;
      p.vy = Math.min(p.caida, p.vy * freno + 320 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.fase += p.mece * dt;
      const x = p.x + Math.sin(p.fase) * p.amp * Math.min(1, p.edad / 0.9);
      const k = p.edad / p.vida;
      let alfa = Math.min(1, p.edad / 0.12) * (k > 0.55 ? (1 - k) / 0.45 : 1);
      alfa *= p.estrella ? 0.55 + 0.45 * Math.sin(p.edad * p.brillo + p.fase) : 0.85 + 0.15 * Math.sin(p.edad * p.brillo);
      pincel.globalAlpha = Math.max(0, alfa) * p.a;
      pincel.shadowBlur = p.halo;
      pincel.fillStyle = p.color;
      if (p.estrella) {
        dibujarEstrella(x, p.y, p.tam);
      } else {
        pincel.beginPath();
        pincel.arc(x, p.y, p.tam, 0, Math.PI * 2);
        pincel.fill();
      }
    }
    pincel.restore();
    if (chispas.length) {
      requestAnimationFrame(cuadroChispas);
    } else {
      corriendoCh = false;
      pincel.clearRect(0, 0, anchoCh, altoCh);
      ocultarChispas();
    }
  }

  /* ---------- Arranque ---------- */

  abiertos.forEach((d) => { if (cajones.has(d)) cajones.get(d).classList.add("abierto"); });
  actualizar();
  dibujarLuces();
  nevar();
  armarMuneco();
  activarFondo();
  musicaAlEntrar();

  // Si la página queda abierta después de medianoche, se desbloquea la nueva.
  setInterval(actualizar, 60 * 1000);

  // ?prueba&dia=15 abre directamente la cartita de ese día (para revisar cómo se ve).
  // Si el día tiene video (el 24) sale su carta de antes y el video; ?prueba&dia=24&video=60 lo empieza en el segundo 60.
  const diaDirecto = Number(params.get("dia"));
  if (prueba && cajones.has(diaDirecto)) {
    abiertos.add(diaDirecto);
    cajones.get(diaDirecto).classList.add("abierto");
    actualizar();
    const dd = porDia.get(diaDirecto);
    if (dd.video && dd.musica && dd.antes && !params.has("video")) abrirCarta(diaDirecto, true);
    else if (dd.video && dd.musica) { prepararVideo(diaDirecto); verVideo(diaDirecto); } else abrirCarta(diaDirecto);
  }
})();
