// Cifra el contenido del calendario (contenido.js y las fotos que usa) con la contraseña de la página.
// Lo cifrado queda en cerrado/ y es lo único que se publica; contenido.js y fotos/ se quedan en este computador.
//
//   node cifrar.mjs            pide la contraseña (tiene que ser la misma que ya tiene la página)
//   node cifrar.mjs --nueva    cambia la contraseña (la pide dos veces)
//
// Cifrado: AES-256-GCM con una llave sacada de la contraseña con PBKDF2-SHA256 (600.000 vueltas).
// La página (cerradura.js) hace lo mismo al revés con la contraseña que ella escribe.

import { createCipheriv, createDecipheriv, createHmac, pbkdf2Sync, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const RAIZ = dirname(fileURLToPath(import.meta.url));
const CARPETA = join(RAIZ, "cerrado");
const CONTENIDO = join(CARPETA, "contenido.bin");
const ITERACIONES = 600000;
const FIRMA = Buffer.from("CAL1");
const TIPOS = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif", ".avif": "image/avif" };
const ES_FOTO = /^fotos\/.+\.(jpe?g|png|webp|gif|avif)$/i;
const nueva = process.argv.includes("--nueva");

function salir(mensaje) {
  console.error("\n✗ " + mensaje);
  process.exit(1);
}

// Pide la contraseña sin mostrar lo que se escribe
function pedir(pregunta) {
  if (!process.stdin.isTTY) {
    return new Promise((ok) => {
      const rl = createInterface({ input: process.stdin });
      rl.once("line", (l) => { rl.close(); ok(l); });
    });
  }
  return new Promise((ok) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl.question(pregunta, (r) => { rl.close(); process.stdout.write("\n"); ok(r); });
    rl._writeToOutput = (s) => { if (s.includes(pregunta)) process.stdout.write(s); };
  });
}

function cifrar(llave, datos) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", llave, iv);
  return Buffer.concat([iv, c.update(datos), c.final(), c.getAuthTag()]);
}
function descifrar(llave, b) {
  const d = createDecipheriv("aes-256-gcm", llave, b.subarray(0, 12));
  d.setAuthTag(b.subarray(b.length - 16));
  return Buffer.concat([d.update(b.subarray(12, b.length - 16)), d.final()]);
}

// 1. Lee contenido.js como lo lee la página
const rutaContenido = join(RAIZ, "contenido.js");
if (!existsSync(rutaContenido)) salir("No encuentro contenido.js en esta carpeta.");
const caja = { window: {} };
try {
  vm.runInNewContext(readFileSync(rutaContenido, "utf8"), caja, { filename: "contenido.js" });
} catch (e) {
  salir("contenido.js tiene un error y no se pudo leer:\n  " + e.message);
}
const calendario = caja.window.CALENDARIO;
if (!calendario || !Array.isArray(calendario.dias)) salir("contenido.js no define window.CALENDARIO con sus días.");

// 2. La contraseña: tiene que ser la misma de siempre (si no, ella no podría entrar con la que conoce)
const anterior = existsSync(CONTENIDO) ? readFileSync(CONTENIDO) : null;
let sal = anterior && anterior.subarray(0, 4).equals(FIRMA) ? anterior.subarray(8, 24) : null;
let clave = (process.env.CLAVE || "").trim();
if (!clave) clave = (await pedir("Contraseña de la página: ")).trim();
if (!clave) salir("No escribiste la contraseña.");
if (nueva || !sal) {
  if (!process.env.CLAVE) {
    const otra = (await pedir("Escríbela otra vez: ")).trim();
    if (otra !== clave) salir("Las dos contraseñas no son iguales. No se cambió nada.");
  }
  sal = randomBytes(16);
}
const llave = pbkdf2Sync(clave, sal, ITERACIONES, 32, "sha256");
if (anterior && !nueva) {
  try {
    descifrar(llave, anterior.subarray(24));
  } catch (e) {
    salir("Esa no es la contraseña que tiene la página. Si quieres cambiarla, usa: node cifrar.mjs --nueva");
  }
}

// 3. Las fotos que usa el contenido: cada una cifrada en su archivo, con un nombre que no dice nada
mkdirSync(CARPETA, { recursive: true });
const archivos = {};
const usados = new Set(["contenido.bin"]);
let nuevas = 0;
const faltan = [];
(function recorrer(v) {
  if (typeof v === "string") {
    if (!ES_FOTO.test(v) || archivos[v]) return;
    // Si no está con esa extensión, sirve la misma foto con otra (1.jpg, 1.jpeg, 1.png...)
    const sinExt = v.slice(0, -extname(v).length);
    const real = [v, ...Object.keys(TIPOS).map((e) => sinExt + e)].find((r) => existsSync(join(RAIZ, r)));
    const ruta = real && join(RAIZ, real);
    if (!real) { faltan.push(v); return; }
    const bytes = readFileSync(ruta);
    const id = createHmac("sha256", llave).update(bytes).digest("hex").slice(0, 24);
    const destino = join(CARPETA, id + ".bin");
    if (!existsSync(destino)) { writeFileSync(destino, cifrar(llave, bytes)); nuevas++; }
    archivos[v] = { id, tipo: TIPOS[extname(real).toLowerCase()] };
    usados.add(id + ".bin");
  } else if (Array.isArray(v)) {
    v.forEach(recorrer);
  } else if (v && typeof v === "object") {
    Object.values(v).forEach(recorrer);
  } else if (typeof v === "function") {
    salir("contenido.js tiene una función: solo puede tener textos, números, listas y objetos.");
  }
})(calendario);

// 4. El contenido (mensajes, juegos, rutas) en un solo archivo: firma, vueltas, sal y lo cifrado
const cabecera = Buffer.alloc(8);
FIRMA.copy(cabecera, 0);
cabecera.writeUInt32BE(ITERACIONES, 4);
const json = Buffer.from(JSON.stringify({ calendario, archivos }), "utf8");
writeFileSync(CONTENIDO, Buffer.concat([cabecera, sal, cifrar(llave, json)]));

// 5. Se comprueba que se puede abrir, y se borran las fotos cifradas que ya no se usan
const prueba = readFileSync(CONTENIDO);
if (!descifrar(llave, prueba.subarray(24)).equals(json)) salir("El archivo cifrado no se pudo comprobar.");
let borradas = 0;
for (const f of readdirSync(CARPETA)) {
  if (f.endsWith(".bin") && !usados.has(f)) { unlinkSync(join(CARPETA, f)); borradas++; }
}

const n = Object.keys(archivos).length;
console.log(`✓ Listo: contenido cifrado (${(prueba.length / 1024).toFixed(1)} KB) y ${n} fotos (${nuevas} nuevas${borradas ? `, ${borradas} viejas borradas` : ""}) en cerrado/.`);
if (faltan.length) console.log("  Ojo, estas fotos no existen y no se cifraron: " + faltan.join(", "));
if (nueva) console.log("  La contraseña cambió: en los celulares donde ya había entrado la va a pedir otra vez.");
