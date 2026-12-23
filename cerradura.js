/* Cerradura de la página: antes de mostrar nada pide la contraseña.
   Los mensajes y las fotos no están en el código: están cifrados en cerrado/ (los cifra "node cifrar.mjs").
   Con la contraseña se saca la llave (PBKDF2), se descifra todo (AES-GCM) y recién ahí arranca app.js.
   Si la contraseña no es, no hay forma de leerlo, ni con "Inspeccionar" ni viendo el código fuente.
   En ese celular queda recordada; ?cerrar la olvida.
   Antes de la hora de data-abre (12 de diciembre a medianoche) se ve una cuenta regresiva en vez de la contraseña. */
(() => {
  "use strict";

  const LLAVE_GUARDADA = "calendario-llave";
  const params = new URLSearchParams(location.search);
  if (params.has("cerrar")) {
    try { localStorage.removeItem(LLAVE_GUARDADA); } catch (e) { /* navegador privado */ }
  }

  /* --- Que no se pueda inspeccionar: sin clic derecho ni atajos de las herramientas de desarrollo --- */

  const bloquear = (e) => { e.preventDefault(); e.stopPropagation(); };
  window.addEventListener("contextmenu", bloquear, { capture: true });
  window.addEventListener("keydown", (e) => {
    const c = e.code, mod = e.ctrlKey || e.metaKey;
    if (e.key === "F12" || c === "F12" ||
        (mod && e.shiftKey && ["KeyI", "KeyJ", "KeyC", "KeyK", "KeyE", "KeyM"].includes(c)) ||   // herramientas, consola, elegir elemento
        (e.metaKey && e.altKey && ["KeyI", "KeyJ", "KeyC", "KeyU"].includes(c)) ||               // lo mismo en Mac
        (mod && !e.shiftKey && !e.altKey && ["KeyU", "KeyS"].includes(c))) {                     // ver código, guardar página
      bloquear(e);
    }
  }, { capture: true });
  // Las fotos no se arrastran fuera de la página
  window.addEventListener("dragstart", (e) => {
    if (e.target && e.target.closest && e.target.closest("img, canvas, video, svg")) e.preventDefault();
  }, { capture: true });

  /* --- La pantalla de la contraseña --- */

  const $ = (id) => document.getElementById(id);
  const capa = $("cerradura");
  const formulario = $("cerradura-formulario");
  const campo = $("cerradura-clave");
  const ojo = $("cerradura-ojo");
  const aviso = $("cerradura-aviso");
  const boton = $("cerradura-entrar");
  const sutil = window.crypto && window.crypto.subtle;

  // Corazoncitos que suben despacio por detrás
  const cielo = capa.querySelector(".cerradura-corazones");
  for (let k = 0; k < 14; k++) {
    const c = document.createElement("span");
    c.textContent = k % 3 ? "♥" : "✦";
    c.style.left = ((k * 37) % 100) + 2 + "%";
    c.style.setProperty("--t", (11 + ((k * 7) % 9)) + "s");
    c.style.setProperty("--d", -((k * 2.3) % 14).toFixed(1) + "s");
    c.style.setProperty("--s", (0.7 + ((k * 13) % 10) / 12).toFixed(2));
    cielo.append(c);
  }

  /* --- Al tocar o arrastrar el dedo por el fondo salen corazones, luces y muñecos de galleta.
         Cada 15 segundos pasa volando el reno de la nariz roja, sin tocar nada. --- */

  const fondo = document.createElement("div");
  fondo.className = "cerradura-fondo";
  fondo.setAttribute("aria-hidden", "true");
  capa.prepend(fondo);
  const adornos = document.createElement("div");
  adornos.className = "cerradura-adornos";
  adornos.setAttribute("aria-hidden", "true");
  capa.append(adornos);

  const SVG_CORAZON = '<svg viewBox="0 0 24 24"><path d="M12 21C5.5 16.3 2 12.6 2 8.5 2 5.4 4.4 3 7.4 3c1.9 0 3.6 1 4.6 2.6C13 4 14.7 3 16.6 3 19.6 3 22 5.4 22 8.5c0 4.1-3.5 7.8-10 12.5Z"/></svg>';
  const SVG_LUZ = (color) => '<svg viewBox="0 0 20 30"><path d="M10 6.5C3.4 9.6 3.2 19.6 10 28.5 16.8 19.6 16.6 9.6 10 6.5Z" fill="' + color + '"/>' +
    '<ellipse cx="7.6" cy="15" rx="1.5" ry="4" fill="#fff" opacity=".55"/><rect x="6" y=".8" width="8" height="7" rx="1.6" fill="#D4AF5F" stroke="#8E7436"/></svg>';
  const SVG_GALLETA = '<svg viewBox="0 0 40 44">' +
    '<path d="M20 2.5a7.5 7.5 0 0 1 7.5 7.5c0 2.6-1.3 4.6-3.2 5.9h7.2a3.4 3.4 0 0 1 0 6.8h-5v4.1l5.4 10.4a3.4 3.4 0 0 1-6 3.2L20 31.6l-5.9 8.8a3.4 3.4 0 0 1-6-3.2l5.4-10.4v-4.1h-5a3.4 3.4 0 0 1 0-6.8h7.2c-1.9-1.3-3.2-3.3-3.2-5.9A7.5 7.5 0 0 1 20 2.5Z" fill="#C47A3C" stroke="#8C4A1F" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<g fill="none" stroke="#FFF8EE" stroke-width="1.3" stroke-linecap="round"><path d="M29.4 17q1.3 1.2 0 2.4t0 2.4M10.6 17q-1.3 1.2 0 2.4t0 2.4M9.8 36.6q2 1.5 4.2.3M26 36.9q2.2 1.2 4.2-.3M16.8 12.3q3.2 2.6 6.4 0"/></g>' +
    '<circle cx="17.2" cy="8.8" r="1.2" fill="#3A2213"/><circle cx="22.8" cy="8.8" r="1.2" fill="#3A2213"/>' +
    '<circle cx="20" cy="20" r="1.7" fill="#E8577F"/><circle cx="20" cy="24.6" r="1.7" fill="#4CB86B"/></svg>';
  const COLORES_CORAZON = ["#E8577F", "#FF6B9A", "#B8336A", "#FF8FB1", "#E0263F"];
  const COLORES_LUZ = ["#FF5A5A", "#FFC23D", "#FF8A3D", "#FF7AB8", "#62D48A"];
  const azar = (a, b) => a + Math.random() * (b - a);
  const uno = (lista) => lista[Math.floor(Math.random() * lista.length)];

  // Un adorno que sale de (x, y), vuela un poco y se desvanece
  function adorno(tipo, x, y, lejos) {
    if (adornos.childElementCount > 90) return;
    const el = document.createElement("span");
    el.className = "adorno adorno-" + tipo;
    if (tipo === "corazon") { el.innerHTML = SVG_CORAZON; el.style.color = uno(COLORES_CORAZON); el.style.width = azar(20, 34) + "px"; }
    else if (tipo === "luz") { const c = uno(COLORES_LUZ); el.innerHTML = SVG_LUZ(c); el.style.setProperty("--brillo", c); el.style.width = azar(18, 26) + "px"; }
    else if (tipo === "galleta") { el.innerHTML = SVG_GALLETA; el.style.width = azar(40, 52) + "px"; }
    else { el.textContent = "✦"; el.style.color = uno(["#F6C453", "#FFE08A", "#FFFFFF"]); el.style.fontSize = azar(9, 15) + "px"; }
    el.style.left = x + "px";
    el.style.top = y + "px";
    adornos.append(el);
    if (!el.animate) { setTimeout(() => el.remove(), 900); return; }
    const ang = azar(0, Math.PI * 2), d = lejos * azar(0.5, 1);
    const dx = Math.cos(ang) * d, dy = Math.sin(ang) * d;
    const giro = tipo === "luz" ? azar(-260, 260) : tipo === "galleta" ? azar(-25, 25) : azar(-35, 35);
    const caida = tipo === "corazon" ? -azar(50, 110) : tipo === "estrella" ? azar(10, 40) : azar(60, 130);
    const salto = tipo === "galleta" ? 45 : 0;   // el muñeco de galleta brinca antes de caer
    const en = (f, c, extra) => `translate(calc(-50% + ${dx * f}px), calc(-50% + ${dy * f + c}px)) ${extra}`;
    // Sale disparado, flota bien visible casi todo el camino y solo al final se desvanece
    el.animate([
      { transform: en(0, 0, "scale(0) rotate(0deg)"), opacity: 1, easing: "cubic-bezier(0.2, 0.8, 0.4, 1)" },
      { transform: en(0.55, -salto, `scale(1) rotate(${giro * 0.4}deg)`), opacity: 1, offset: 0.25, easing: "ease-in-out" },
      { transform: en(0.85, caida * 0.6, `scale(0.95) rotate(${giro * 0.8}deg)`), opacity: 1, offset: 0.72, easing: "ease-in" },
      { transform: en(1, caida, `scale(0.85) rotate(${giro}deg)`), opacity: 0 }
    ], { duration: tipo === "galleta" ? azar(1600, 2100) : azar(1200, 1800), fill: "forwards" })
      .onfinish = () => el.remove();
  }
  function estallido(x, y) {
    for (let k = 0; k < 6; k++) adorno("corazon", x, y, 120);
    for (let k = 0; k < 4; k++) adorno("luz", x, y, 110);
    adorno("galleta", x, y, 70);
  }
  function rastro(x, y) {
    const r = Math.random();
    adorno(r < 0.5 ? "corazon" : r < 0.88 ? "luz" : "galleta", x, y, 40);
  }

  let dedo = null, ultimo = null;
  fondo.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") {
      if (e.button !== 0) return;
      e.preventDefault();   // que arrastrar con el ratón no seleccione texto
    }
    dedo = e.pointerId;
    ultimo = { x: e.clientX, y: e.clientY };
    try { fondo.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
    estallido(e.clientX, e.clientY);
  });
  fondo.addEventListener("pointermove", (e) => {
    if (e.pointerId !== dedo) return;
    if (Math.hypot(e.clientX - ultimo.x, e.clientY - ultimo.y) < 22) return;
    ultimo = { x: e.clientX, y: e.clientY };
    rastro(e.clientX, e.clientY);
  });
  const soltar = (e) => { if (e.pointerId === dedo) dedo = null; };
  fondo.addEventListener("pointerup", soltar);
  fondo.addEventListener("pointercancel", soltar);

  // El reno: cruza la parte de arriba de la pantalla, una vez hacia cada lado, dejando polvito de estrellas
  const reno = document.createElement("div");
  reno.className = "reno";
  reno.innerHTML = '<div class="reno-giro"><svg class="reno-cuerpo" viewBox="0 0 170 120">' +
    '<defs><radialGradient id="reno-halo"><stop offset="0" stop-color="#FF4040" stop-opacity=".85"/><stop offset=".45" stop-color="#FF4040" stop-opacity=".35"/><stop offset="1" stop-color="#FF4040" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="reno-nariz" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#FF8A80"/><stop offset=".5" stop-color="#E5232B"/><stop offset="1" stop-color="#A3121A"/></radialGradient></defs>' +
    '<g class="pata pata-a1" style="transform-origin:52px 76px"><path d="M52 76L44 94 36 100"/><circle cx="36" cy="100" r="3.6" fill="#3E2618"/></g>' +
    '<g class="pata pata-d1" style="transform-origin:96px 78px"><path d="M96 78L108 92 118 94"/><circle cx="118" cy="94" r="3.6" fill="#3E2618"/></g>' +
    '<ellipse cx="30" cy="60" rx="8" ry="5" fill="#F3E2CC" transform="rotate(-25 30 60)"/>' +
    '<ellipse cx="68" cy="66" rx="40" ry="19" fill="#A5683F"/><ellipse cx="70" cy="74" rx="28" ry="9" fill="#D9A877"/>' +
    '<path d="M90 58C98 46 106 38 114 32L126 42C116 50 110 60 106 70Z" fill="#A5683F"/>' +
    '<g class="pata pata-a2" style="transform-origin:60px 78px"><path d="M60 78L54 96 46 104"/><circle cx="46" cy="104" r="3.6" fill="#3E2618"/></g>' +
    '<g class="pata pata-d2" style="transform-origin:102px 74px"><path d="M102 74L116 86 126 86"/><circle cx="126" cy="86" r="3.6" fill="#3E2618"/></g>' +
    '<path d="M94 54C100 62 110 60 116 52" fill="none" stroke="#C8102E" stroke-width="5" stroke-linecap="round"/>' +
    '<circle cx="104" cy="62" r="4.5" fill="#F2C14E" stroke="#B8862F" stroke-width="1.2"/>' +
    '<path d="M114 26C110 14 106 9 99 5M108 15C104 15 100 13 97 11M122 25C124 13 130 8 137 4M127 14C131 14 134 12 136 10" fill="none" stroke="#6B4226" stroke-width="3.6" stroke-linecap="round"/>' +
    '<ellipse cx="110" cy="30" rx="8" ry="3.8" fill="#8A5433" transform="rotate(-28 110 30)"/>' +
    '<ellipse cx="124" cy="36" rx="15" ry="11.5" fill="#A5683F" transform="rotate(-12 124 36)"/>' +
    '<ellipse cx="138" cy="41" rx="10" ry="7.5" fill="#B97D4E"/>' +
    '<circle cx="125" cy="32" r="2.6" fill="#2B1A12"/><circle cx="125.9" cy="31.2" r=".9" fill="#fff"/>' +
    '<path d="M135 46q3 2 6 0" fill="none" stroke="#5A3420" stroke-width="1.4" stroke-linecap="round"/>' +
    '<circle class="reno-halo" cx="147" cy="40" r="16" fill="url(#reno-halo)"/>' +
    '<circle cx="147" cy="40" r="6.5" fill="url(#reno-nariz)"/><circle cx="145" cy="38" r="1.8" fill="#fff" opacity=".8"/>' +
    '</svg></div>';
  let vuelos = 0, renoVolando = false;
  function pasaElReno() {
    if (document.hidden || renoVolando || !capa.isConnected || !reno.animate) return;
    renoVolando = true;
    const derecha = vuelos++ % 2 === 0;
    reno.classList.toggle("al-reves", !derecha);
    reno.style.top = Math.round(innerHeight * azar(0.03, 0.16)) + "px";
    adornos.append(reno);
    const w = reno.offsetWidth;
    const desde = derecha ? -w - 30 : innerWidth + 30, hasta = derecha ? innerWidth + 30 : -w - 30;
    const vuelo = reno.animate([{ transform: `translateX(${desde}px)` }, { transform: `translateX(${hasta}px)` }],
      { duration: Math.min(9000, Math.max(5500, innerWidth * 5)), easing: "linear" });
    const polvo = setInterval(() => {
      const r = reno.getBoundingClientRect();
      adorno("estrella", derecha ? r.left + r.width * 0.2 : r.right - r.width * 0.2, r.top + r.height * 0.55 + azar(-8, 8), 18);
    }, 90);
    vuelo.onfinish = vuelo.oncancel = () => { clearInterval(polvo); reno.remove(); renoVolando = false; };
  }
  // La primera vez a los 4 segundos y de ahí cada 15
  let relojReno = 0;
  const primerReno = setTimeout(() => { pasaElReno(); relojReno = setInterval(pasaElReno, 15000); }, 4000);
  function quitarAdornos() { clearTimeout(primerReno); clearInterval(relojReno); }

  const cifrado = fetch("cerrado/contenido.bin", { cache: "no-cache" }).then((r) => {
    if (!r.ok) throw new Error("sin contenido");
    return r.arrayBuffer();
  });
  cifrado.catch(() => { /* se avisa cuando intente entrar */ });

  const aBase64 = (u8) => btoa(String.fromCharCode(...u8));
  const deBase64 = (s) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0));

  // contenido.bin = "CAL1" + vueltas (4 bytes) + sal (16) + iv (12) + lo cifrado
  async function partes() {
    const b = new Uint8Array(await cifrado);
    if (String.fromCharCode(...b.subarray(0, 4)) !== "CAL1") throw new Error("formato");
    return {
      vueltas: new DataView(b.buffer, b.byteOffset).getUint32(4),
      sal: b.subarray(8, 24),
      iv: b.subarray(24, 36),
      datos: b.subarray(36)
    };
  }
  async function derivar(clave, p) {
    const base = await sutil.importKey("raw", new TextEncoder().encode(clave), "PBKDF2", false, ["deriveBits"]);
    const bits = await sutil.deriveBits({ name: "PBKDF2", salt: p.sal, iterations: p.vueltas, hash: "SHA-256" }, base, 256);
    return new Uint8Array(bits);
  }
  // Cambia cada ruta de foto ("fotos/x.jpeg") por la foto ya descifrada
  function cambiarRutas(v, urls) {
    if (typeof v === "string") return urls.has(v) ? urls.get(v) : v;
    if (Array.isArray(v)) return v.map((x) => cambiarRutas(x, urls));
    if (v && typeof v === "object") {
      const o = {};
      for (const k of Object.keys(v)) o[k] = cambiarRutas(v[k], urls);
      return o;
    }
    return v;
  }
  async function abrirCon(bits) {
    const p = await partes();
    const llave = await sutil.importKey("raw", bits, "AES-GCM", false, ["decrypt"]);
    // Si la llave no es la correcta, esto falla (OperationError)
    const plano = await sutil.decrypt({ name: "AES-GCM", iv: p.iv }, llave, p.datos);
    const { calendario, archivos } = JSON.parse(new TextDecoder().decode(plano));
    const urls = new Map();
    await Promise.all(Object.entries(archivos || {}).map(async ([ruta, a]) => {
      try {
        const r = await fetch(`cerrado/${a.id}.bin`);
        const b = new Uint8Array(await r.arrayBuffer());
        const foto = await sutil.decrypt({ name: "AES-GCM", iv: b.subarray(0, 12) }, llave, b.subarray(12));
        urls.set(ruta, URL.createObjectURL(new Blob([foto], { type: a.tipo || "image/jpeg" })));
      } catch (e) { /* esa foto no carga, pero lo demás sí */ }
    }));
    return cambiarRutas(calendario, urls);
  }

  // Ya abierto: arranca el calendario y la cerradura se va
  function entrar(calendario, rapido) {
    window.CALENDARIO = calendario;
    quitarAdornos();
    capa.classList.add("abierta");
    const s = document.createElement("script");
    s.src = "app.js?" + (document.querySelector('script[src^="cerradura.js"]').getAttribute("src").split("?")[1] || "");   // la misma versión de index.html
    const listo = new Promise((ok) => { s.onload = ok; s.onerror = ok; });
    document.body.append(s);
    Promise.all([listo, new Promise((ok) => setTimeout(ok, rapido ? 150 : 750))]).then(() => {
      capa.classList.add("fuera");
      setTimeout(() => capa.remove(), 700);
    });
  }

  let ocupado = false;
  function mostrar(texto) {
    aviso.textContent = texto;
  }
  function sacudir() {
    formulario.classList.remove("sacude");
    void formulario.offsetWidth;
    formulario.classList.add("sacude");
  }
  function pedirClave() {
    capa.classList.remove("revisando");
    // En computador el cursor ya queda en la casilla; en el celular no, para que no salte el teclado de una
    if (window.matchMedia && matchMedia("(pointer: fine)").matches) {
      try { campo.focus({ preventScroll: true }); } catch (e) { /* nada */ }
    }
  }

  ojo.addEventListener("click", () => {
    const ver = campo.type === "password";
    campo.type = ver ? "text" : "password";
    ojo.setAttribute("aria-pressed", String(ver));
    ojo.setAttribute("aria-label", ver ? "Ocultar contraseña" : "Mostrar contraseña");
  });

  formulario.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (ocupado) return;
    const clave = campo.value.trim();
    if (!clave) { mostrar("Escribe la contraseña"); sacudir(); return; }
    if (!sutil) { mostrar("Esta página tiene que abrirse desde su enlace https."); return; }
    ocupado = true;
    mostrar("");
    capa.classList.add("pensando");
    boton.disabled = true;
    boton.textContent = "Abriendo…";
    try {
      const bits = await derivar(clave, await partes());
      const calendario = await abrirCon(bits);
      try { localStorage.setItem(LLAVE_GUARDADA, aBase64(bits)); } catch (err) { /* navegador privado */ }
      campo.blur();
      entrar(calendario, false);
    } catch (err) {
      ocupado = false;
      capa.classList.remove("pensando");
      boton.disabled = false;
      boton.textContent = "Entrar";
      if (err && err.name === "OperationError") {
        mostrar("Esa no es la contraseña");
        sacudir();
        campo.select();
      } else {
        mostrar("No se pudo abrir. Revisa el internet e intenta otra vez.");
      }
    }
  });

  function arrancar() {
    // Si en este celular ya había entrado, abre solo
    let guardada = null;
    try { guardada = localStorage.getItem(LLAVE_GUARDADA); } catch (e) { /* navegador privado */ }
    if (guardada && sutil) {
      capa.classList.add("revisando");
      abrirCon(deBase64(guardada))
        .then((calendario) => entrar(calendario, true))
        .catch((err) => {
          // Solo se olvida si la llave ya no sirve (cambió la contraseña); si fue el internet, se deja
          if (err && err.name === "OperationError") {
            try { localStorage.removeItem(LLAVE_GUARDADA); } catch (e) { /* nada */ }
          } else {
            mostrar("No se pudo abrir. Revisa el internet y recarga la página.");
          }
          pedirClave();
        });
    } else {
      pedirClave();
    }
  }

  /* --- Cuenta regresiva: antes del 12 de diciembre a medianoche todavía no se puede entrar --- */
  // La hora está en data-abre (index.html), en hora de Colombia, igual que las cajitas.
  // Solo en localhost: ?prueba se la salta. ?cuenta=15 la muestra con 15 segundos, para ver cómo termina.

  const ZONA = "America/Bogota";
  const horaReal = Date.parse(capa.dataset.abre || "");
  const enCasa = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const segundosPrueba = enCasa ? parseInt(params.get("cuenta"), 10) : NaN;
  const abre = segundosPrueba > 0 ? Date.now() + segundosPrueba * 1000 : horaReal;

  function cuandoAbre() {
    const fecha = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
    if (fecha(horaReal - 1) === fecha(Date.now())) return "Esta noche a las 12 ✦";
    const d = new Date(horaReal);
    const semana = d.toLocaleDateString("es-CO", { weekday: "long", timeZone: ZONA });
    const mes = d.toLocaleDateString("es-CO", { month: "long", timeZone: ZONA });
    return `El ${semana} ${d.toLocaleDateString("es-CO", { day: "numeric", timeZone: ZONA })} de ${mes} a medianoche ✦`;
  }

  function contar() {
    const cuenta = $("cuenta");
    const fichas = [...cuenta.querySelectorAll(".cuenta-unidad")];   // días, horas, minutos, segundos
    const numeros = fichas.map((f) => f.querySelector("b"));
    const latido = capa.querySelector(".cerradura-latido");
    let antes = null, reloj = 0, listo = false;

    capa.classList.add("contando");
    cuenta.hidden = false;
    $("cuenta-cuando").textContent = cuandoAbre();

    function tic() {
      clearTimeout(reloj);
      if (listo) return;
      const ms = abre - Date.now();
      const falta = Math.max(0, Math.ceil(ms / 1000));
      const v = [Math.floor(falta / 86400), Math.floor(falta / 3600) % 24, Math.floor(falta / 60) % 60, falta % 60];
      fichas[0].hidden = v[0] === 0;
      fichas[0].querySelector("small").textContent = v[0] === 1 ? "día" : "días";
      const textos = v.map((n, i) => (i ? String(n).padStart(2, "0") : String(n)));
      textos.forEach((t, i) => {
        if (antes && t === antes[i]) return;
        numeros[i].textContent = t;
        // El número nuevo cae en su ficha
        if (antes && numeros[i].animate) {
          numeros[i].animate([{ transform: "translateY(-0.4em)", opacity: 0 }, { transform: "none", opacity: 1 }],
            { duration: 420, easing: "cubic-bezier(0.3, 1.4, 0.5, 1)" });
        }
      });
      if (antes && latido.animate) {
        // El corazón del candado late con cada segundo
        latido.animate([{ transform: "scale(1)" }, { transform: "scale(1.14)" }, { transform: "scale(0.97)" }, { transform: "scale(1)" }],
          { duration: 520, easing: "ease-out" });
      }
      antes = textos;
      if (falta === 0) { terminar(); return; }
      reloj = setTimeout(tic, (ms % 1000 || 1000) + 15);
    }

    function terminar() {
      listo = true;
      document.removeEventListener("visibilitychange", tic);
      capa.classList.add("hora");
      $("cuenta-texto").textContent = "¡Ya es hora!";
      fiesta(cuenta.querySelector(".cuenta-reloj"));
      setTimeout(() => {
        capa.classList.add("cambiando");
        setTimeout(() => {
          capa.classList.remove("contando", "hora", "cambiando");
          cuenta.hidden = true;
          formulario.classList.add("recien");
          setTimeout(() => formulario.classList.remove("recien"), 900);
          arrancar();
        }, 380);
      }, 1700);
    }

    // Si el celular se bloqueó o cambió de pestaña, al volver se pone al día
    document.addEventListener("visibilitychange", tic);
    tic();
  }

  // Corazones y estrellitas que salen disparados del reloj
  function fiesta(desde) {
    const n = 18;
    for (let k = 0; k < n; k++) {
      const s = document.createElement("span");
      s.className = "cuenta-chispa" + (k % 3 === 0 ? " oro" : k % 3 === 1 ? " rosa" : "");
      s.textContent = k % 3 === 0 ? "✦" : "♥";
      s.setAttribute("aria-hidden", "true");
      const ang = (k / n) * Math.PI * 2 + 0.2;
      const r = 95 + ((k * 37) % 55);
      s.style.setProperty("--x", (Math.cos(ang) * r).toFixed(1) + "px");
      s.style.setProperty("--y", (Math.sin(ang) * r * 0.85).toFixed(1) + "px");
      s.style.setProperty("--r", (((k * 47) % 80) - 40) + "deg");
      s.style.animationDelay = (k % 4) * 45 + "ms";
      desde.append(s);
      setTimeout(() => s.remove(), 1700);
    }
  }

  if (abre > Date.now() && (segundosPrueba > 0 || !(enCasa && params.has("prueba")))) contar();
  else arrancar();
})();
