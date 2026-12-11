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
    capa.classList.add("abierta");
    const s = document.createElement("script");
    s.src = "app.js";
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
  // ?prueba se la salta. ?cuenta=15 la muestra con 15 segundos, para ver cómo termina.

  const ZONA = "America/Bogota";
  const horaReal = Date.parse(capa.dataset.abre || "");
  const segundosPrueba = parseInt(params.get("cuenta"), 10);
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

  if (abre > Date.now() && (segundosPrueba > 0 || !params.has("prueba"))) contar();
  else arrancar();
})();
