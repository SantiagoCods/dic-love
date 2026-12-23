/*
  Video de la caja del 24: «Posta, compañera» con la letra animada al ritmo de la canción y las fotos.

  Lo abre app.js con VideoCancion.abrir({ ... }). Todo se dibuja en un lienzo (canvas) a partir del segundo en que
  va la canción: cada palabra sale justo cuando se canta y la cámara viaja de una frase a la otra. Como todo sale
  del reloj de la canción, la letra no se desfasa aunque el celular se trabe un momento.

  Las fotos: VideoCancion.abrir({ fotos: [20 rutas] }). La 1 sale en "blanco", la 2 en "shopping"... (lista FOTOS).
  Si una foto falta, queda su marco con el letrero "Foto N".
*/
(() => {
  "use strict";

  // [línea de la letra, texto, segundo en que se canta cada palabra]
  const LETRA = [
    [1, "Con ropa mía está vestida, quebrate, loca, pero por favor", [0.30, 0.52, 0.79, 1.06, 1.17, 1.75, 2.49, 2.82, 3.01, 3.21]],
    [2, "¡Qué linda que se ve dormida!, ¿cómo puede ser que yo tenga el honor?", [3.60, 3.91, 4.15, 4.31, 4.45, 4.61, 5.26, 5.61, 5.88, 6.12, 6.25, 6.39, 6.62, 6.76]],
    [4, "Fa, che", [9.95, 11.20]],
    [6, "Me gusta tanto que la veo de blanco, hacia mí caminando, la espero de esmoquin", [13.80, 14.10, 14.38, 14.69, 14.93, 15.04, 15.22, 15.33, 15.63, 15.77, 15.93, 16.58, 16.66, 16.83, 17.09]],
    [7, "Me diste la mano, se borra mi mambo, sentí que volaba esa tarde en el shopping", [17.35, 17.56, 17.84, 17.94, 18.27, 18.38, 18.69, 18.81, 19.09, 19.40, 19.47, 19.88, 20.06, 20.29, 20.44, 20.52]],
    [9, "Ese día hablamos de lo que pasamos, de nuestro pasado, de que fui alto logi'", [20.78, 21.09, 21.25, 21.68, 21.79, 21.90, 22.06, 22.51, 22.62, 22.83, 23.38, 23.48, 23.58, 23.74, 23.88]],
    [10, "Porque de hace tanto en vo' había algo que recién descubrí, que me deja dócil", [24.28, 24.42, 24.59, 24.76, 25.00, 25.18, 25.27, 25.46, 25.87, 26.06, 26.40, 26.82, 26.90, 27.07, 27.28]],
    [12, "El mundo se apaga si viene y me clava miradas intensas", [27.77, 27.95, 28.12, 28.28, 28.63, 28.78, 29.00, 29.13, 29.19, 29.48, 29.87]],
    [13, "Conecta su iris al mío, adivino detalles de lo que ella piensa", [31.20, 31.61, 31.75, 32.07, 32.24, 32.52, 32.95, 33.41, 33.54, 33.64, 33.79, 33.89]],
    [15, "El mundo es un lío, pero qué divino se pone con vos en la pieza", [34.47, 34.77, 35.00, 35.11, 35.23, 35.54, 35.70, 35.92, 36.37, 36.50, 36.76, 36.94, 37.13, 37.27, 37.36]],
    [16, "Yo, casi dormido, la miro embobado, qué lindo le quedan las trenzas", [38.00, 38.25, 38.41, 38.95, 39.07, 39.35, 39.83, 39.94, 40.16, 40.33, 40.67, 40.78]],
    [18, "Con ropa mía está vestida, quebrate, loca, pero por favor", [41.46, 41.62, 41.89, 42.16, 42.27, 42.85, 43.59, 43.92, 44.11, 44.31]],
    [19, "¡Qué linda que se ve dormida!, ¿cómo puede ser que yo tenga el honor?", [44.70, 45.01, 45.25, 45.41, 45.55, 45.71, 46.36, 46.71, 46.98, 47.22, 47.35, 47.49, 47.72, 47.86]],
    [20, "De que esa loca sea mía, que cambie todo con amor", [48.34, 48.47, 48.54, 48.72, 48.95, 49.23, 49.78, 50.09, 50.44, 50.60, 50.85]],
    [21, "Cambiaste hasta mis energías", [51.28, 52.02, 52.18, 52.41]],
    [22, "Posta, compañera, que sos lo mejor", [53.14, 53.66, 54.29, 54.36, 54.62, 54.74]],
    [24, "Si somos dos locos a los que se les dio, somos diferente', igual me enloqueció", [54.98, 55.14, 55.68, 55.76, 55.91, 56.05, 56.20, 56.32, 56.50, 56.64, 56.86, 57.24, 57.74, 57.88, 58.04]],
    [25, "Su forma de ser hacia el frente, y yo también voy al frente por vos", [58.54, 58.78, 59.02, 59.18, 59.36, 59.56, 59.68, 60.00, 60.24, 60.40, 60.64, 60.82, 60.94, 61.16, 61.40]],
    [27, "Loca, te pido una condición, si un día estás cansada y no sentís amor", [61.78, 62.50, 62.60, 62.96, 63.16, 63.72, 63.90, 63.98, 64.10, 64.18, 64.56, 64.70, 64.76, 65.10]],
    [28, "No guardés silencio por nada, mírame a la cara y decímelo", [65.32, 65.62, 65.94, 66.32, 66.48, 66.82, 67.56, 67.60, 67.68, 68.04, 68.18]],
    [30, "Sí, fah, posta que sí, compañera", [68.94, 69.45, 71.30, 71.80, 71.92, 72.10]],
    [31, "Izar, yeah, okay", [75.90, 76.56, 77.14]],
    [33, "Uh, ey, ah", [79.98, 80.62, 81.48]],
    [35, "Me gusta tanto que la veo de blanco, hacia mí caminando, la espero de esmoquin", [82.38, 82.68, 82.96, 83.27, 83.51, 83.62, 83.80, 83.91, 84.21, 84.35, 84.51, 85.16, 85.24, 85.41, 85.67]],
    [36, "Me diste la mano, se borra mi mambo, sentí que volaba esa tarde en el shopping", [85.93, 86.14, 86.42, 86.52, 86.85, 86.96, 87.27, 87.39, 87.67, 87.98, 88.05, 88.46, 88.64, 88.87, 89.02, 89.10]],
    [38, "Ese día hablamos de lo que pasamos, de nuestro pasado, de que fui alto logi'", [89.36, 89.67, 89.83, 90.26, 90.37, 90.48, 90.64, 91.09, 91.20, 91.41, 91.96, 92.06, 92.16, 92.32, 92.46]],
    [39, "Porque de hace tanto en vo' había algo que recién descubrí, que me deja dócil", [92.86, 93.00, 93.17, 93.34, 93.58, 93.76, 93.85, 94.04, 94.45, 94.64, 94.98, 95.40, 95.48, 95.65, 95.86]],
    [41, "El mundo se apaga si viene y me clava miradas intensas", [96.35, 96.53, 96.70, 96.86, 97.21, 97.36, 97.58, 97.71, 97.77, 98.06, 98.45]],
    [42, "Conecta su iris al mío, adivino detalles de lo que ella piensa", [99.78, 100.19, 100.33, 100.65, 100.82, 101.10, 101.53, 101.99, 102.12, 102.22, 102.37, 102.47]],
    [44, "El mundo es un lío, pero qué divino se pone con vos en la pieza", [103.05, 103.35, 103.58, 103.69, 103.81, 104.12, 104.28, 104.50, 104.95, 105.08, 105.34, 105.52, 105.71, 105.85, 105.94]],
    [45, "Yo, casi dormido, la miro embobado, qué lindo le quedan las trenzas", [106.58, 106.83, 106.99, 107.53, 107.65, 107.93, 108.41, 108.52, 108.74, 108.91, 109.25, 109.36]],
    [47, "Con ropa mía está vestida, quebrate, loca, pero por favor", [110.04, 110.20, 110.47, 110.74, 110.85, 111.43, 112.17, 112.50, 112.69, 112.89]],
    [48, "¡Qué linda que se ve dormida!, ¿cómo puede ser que yo tenga el honor?", [113.28, 113.59, 113.83, 113.99, 114.13, 114.29, 114.94, 115.29, 115.56, 115.80, 115.93, 116.07, 116.30, 116.44]],
    [49, "De que esa loca sea mía, que cambie todo con amor", [116.92, 117.05, 117.12, 117.30, 117.53, 117.81, 118.36, 118.67, 119.02, 119.18, 119.43]],
    [50, "Cambiaste hasta mis energías", [119.86, 120.60, 120.76, 120.99]],
    [51, "Posta, compañera, que sos lo mejor", [121.72, 122.24, 122.87, 122.94, 123.20, 123.32]],
  ];
  // Pulsos de la canción (136 BPM)
  const PULSOS = [0.07, 0.53, 1.00, 1.46, 1.93, 2.39, 2.86, 3.30, 3.74, 4.16, 4.57, 5.04, 5.46, 5.88, 6.29, 6.73, 7.17, 7.59, 8.01, 8.43, 8.87, 9.31, 9.73, 10.15, 10.59, 11.01, 11.45, 11.87, 12.28, 12.70, 13.17, 13.58, 14.05, 14.51, 14.86, 15.26, 15.72, 16.14, 16.60, 17.00, 17.44, 17.86, 18.30, 18.71, 19.13, 19.53, 19.99, 20.41, 20.88, 21.29, 21.73, 22.22, 22.69, 23.17, 23.66, 24.10, 24.54, 24.96, 25.40, 25.82, 26.24, 26.66, 27.10, 27.54, 28.03, 28.51, 28.98, 29.37, 29.81, 30.26, 30.72, 31.16, 31.60, 32.02, 32.44, 32.86, 33.27, 33.72, 34.16, 34.58, 34.99, 35.43, 35.88, 36.29, 36.71, 37.15, 37.57, 38.01, 38.38, 38.85, 39.27, 39.68, 40.12, 40.52, 40.94, 41.40, 41.87, 42.31, 42.73, 43.14, 43.58, 44.02, 44.44, 44.86, 45.30, 45.72, 46.09, 46.51, 46.95, 47.41, 47.83, 48.25, 48.65, 49.09, 49.55, 50.02, 50.46, 50.88, 51.36, 51.87, 52.31, 52.78, 53.24, 53.78, 54.24, 54.68, 55.15, 55.59, 56.01, 56.40, 56.84, 57.28, 57.73, 58.17, 58.58, 59.02, 59.44, 59.88, 60.30, 60.72, 61.16, 61.58, 62.02, 62.44, 62.86, 63.27, 63.72, 64.11, 64.55, 64.97, 65.41, 65.83, 66.29, 66.76, 67.15, 67.52, 67.92, 68.36, 68.80, 69.22, 69.61, 70.03, 70.45, 70.87, 71.28, 71.70, 72.17, 72.61, 73.05, 73.49, 73.93, 74.37, 74.79, 75.19, 75.67, 76.14, 76.58, 77.00, 77.44, 77.88, 78.30, 78.74, 79.16, 79.58, 79.99, 80.43, 80.88, 81.32, 81.73, 82.15, 82.57, 82.97, 83.38, 83.80, 84.27, 84.71, 85.15, 85.59, 86.01, 86.45, 86.87, 87.31, 87.72, 88.14, 88.58, 89.00, 89.44, 89.86, 90.28, 90.67, 91.09, 91.51, 92.00, 92.39, 92.83, 93.25, 93.67, 94.13, 94.58, 94.99, 95.43, 95.88, 96.29, 96.71, 97.11, 97.57, 97.99, 98.43, 98.87, 99.31, 99.73, 100.17, 100.59, 101.01, 101.45, 101.84, 102.28, 102.72, 103.17, 103.58, 104.00, 104.44, 104.86, 105.28, 105.72, 106.11, 106.53, 106.97, 107.44, 107.88, 108.30, 108.74, 109.16, 109.58, 110.02, 110.43, 110.88, 111.32, 111.73, 112.15, 112.59, 113.01, 113.45, 113.87, 114.31, 114.73, 115.17, 115.59, 116.01, 116.40, 116.82, 117.21, 117.66, 118.12, 118.58, 119.03, 119.44, 119.86, 120.28, 120.72, 121.16, 121.60, 122.02, 122.42, 122.88, 123.32, 123.74, 124.16, 124.58, 125.02, 125.43, 125.88, 126.29, 126.73, 127.15, 127.57, 128.01, 128.45, 128.87, 129.31, 129.73, 130.15, 130.59, 131.01, 131.45];

  const FIN = 135.6;        // la canción dura 132,75 s (desde 131,55 s es silencio); el corazón de fotos se queda 3 s más
  for (let p = 132.33; p < 134.4; p += 0.88) PULSOS.push(p);   // ya sin música, el corazón sigue latiendo despacito
  const ADELANTO = 0.03;    // la palabra empieza a aparecer un pelito antes, para que se vea entera al cantarse

  /* ---------- Diseño de cada frase ----------
     "/" separa filas y "|" separa bloques (cada bloque es una "pantalla").
     +palabra dorada · ~palabra a mano · -palabra chiquita (se apila al lado de la grande) · #icono
     fx: efecto de una palabra · giro: el bloque va de lado y la cámara gira con él. */
  const DISENO = {
    4: { f: "+fa | +che", estilo: "golpe", giros: [-6, 7] },
    6: { f: "me gusta / tanto / -que -la veo / -de +blanco / hacia mí / caminando / -la espero / -de +esmoquin #monio" },
    7: { f: "me diste / -la mano #anillos / -se borra / -mi ~mambo / sentí que / volaba / -esa tarde / -en -el +shopping #bolsa",
      fx: { mambo: "borra", volaba: "sube" }, giro: 90 },
    9: { f: "ese día / hablamos / -de -lo -que pasamos / -de nuestro / pasado / -de -que fui / alto ~logi'" },
    10: { f: "porque -de hace / tanto / -en ~vo' / había algo / -que recién / descubrí / -que -me deja / ~dócil", giro: -90 },
    12: { f: "-el mundo / -se apaga #luna / -si viene / -y -me clava / miradas / +intensas", fx: { apaga: "apaga", intensas: "tiembla" } },
    13: { f: "conecta / -su iris #ojo / -al +mío / adivino / detalles / -de -lo -que ella / piensa #nube", fx: { "mío": "brilla" } },
    15: { f: "-el mundo / -es -un ~lío / pero qué / +divino #chispa / -se pone / -con vos / -en -la pieza",
      fx: { "lío": "revuelto", divino: "brilla" }, giro: 90 },
    16: { f: "yo casi / dormido #zzz / -la miro / ~embobado / qué lindo / -le quedan / -las trenzas #trenza", fx: { dormido: "inclina" } },
    18: { f: "-con ropa / +mía / -está vestida / ~quebrate / ~loca / pero -por favor", fx: { quebrate: "menea", loca: "menea" } },
    19: { f: "qué linda / -que -se ve / dormida #zzz / cómo -puede ser / -que yo / -tenga -el +honor #corona",
      fx: { dormida: "inclina", honor: "brilla" }, giro: -90 },
    20: { f: "-de -que esa / ~loca / -sea +mía #corazon / -que cambie / todo / -con +amor", fx: { loca: "menea", cambie: "voltea" } },
    21: { f: "cambiaste / -hasta -mis / +energías #rayo", fx: { "energías": "brilla" }, giro: 90 },
    22: { f: "+posta / +compañera / -que sos / -lo +mejor #corazon", fx: { posta: "brilla", "compañera": "brilla", mejor: "brilla" } },
    24: { f: "si somos / dos ~locos / -a -los que / -se -les dio / somos / diferente' / igual -me / enloqueció",
      fx: { locos: "menea", diferente: "cabeza" } },
    25: { f: "su forma / -de ser / hacia -el frente #flecha / -y yo / también / voy -al frente / -por +vos", fx: { frente: "zoom" }, giro: -90 },
    27: { f: "~loca / -te pido / -una condición / -si -un día / -estás cansada / -y -no sentís / +amor #corazon",
      fx: { loca: "menea", "condición": "subraya" } },
    28: { f: "no guardés / silencio / -por nada / mírame / -a -la cara / -y ~decímelo #burbuja",
      fx: { silencio: "contorno", "decímelo": "maquina" }, giro: 90 },
    30: { f: "sí | ~fah | +posta / -que sí / +compañera", estilo: "golpe", giros: [5, -8, 0], fx: { posta: "brilla", "compañera": "brilla" } },
    31: { f: "~izar | yeah | okay", estilo: "golpe", giros: [-90, -82, -97] },
    33: { f: "uh | ey | ah", estilo: "golpe", giros: [0, 8, -6] },
  };
  // El comienzo (voz de fondo) y la segunda vuelta repiten el diseño de otras líneas
  const MISMA = { 1: 18, 2: 19, 35: 6, 36: 7, 38: 9, 39: 10, 41: 12, 42: 13, 44: 15, 45: 16, 47: 18, 48: 19, 49: 20, 50: 21, 51: 22 };

  // Las 20 fotos: en qué palabra sale cada una [línea, palabra]
  const FOTOS = [[6, "blanco"], [7, "shopping"], [9, "pasado"], [12, "intensas"], [15, "pieza"], [16, "trenzas"],
    [18, "vestida"], [19, "dormida"], [20, "mía"], [22, "compañera"], [24, "locos"], [25, "vos"], [28, "cara"],
    [35, "caminando"], [36, "mano"], [42, "iris"], [45, "embobado"], [48, "honor"], [50, "energías"], [51, "mejor"]];

  // Al recortar una foto se ve el centro a lo ancho y un poco arriba a lo alto. Aquí las que necesitan otra cosa
  // para no cortar caras: 0 = pegado a la izquierda / arriba, 1 = a la derecha / abajo.
  // Segundos que se le quitan a una foto (por su número) para que se vaya antes
  const MENOS = { 13: 1 };
  const ENFOQUE = { 5: { y: 0.8 }, 11: { x: 0.6 }, 19: { x: 0.85 } };

  /* ---------- Colores (los del calendario) ---------- */
  const PALETAS = {
    intro: { fondo: "#FDF0F4", tinta: "#C98AA0", suave: "#D6A5B6", oro: "#D4AA55", acento: "#E8577F", chispa: "#B06F08", chispas: 0.6, pulso: 0, oscuro: 0, realce: 1 },
    frambuesa: { fondo: "#B8336A", tinta: "#FFF6F9", suave: "#F6CADA", oro: "#FBE7B0", acento: "#FBE7B0", chispa: "#FBE7B0", chispas: 0.8, pulso: 0.014, oscuro: 1, realce: 0 },
    estuche: { fondo: "#F1CDD8", tinta: "#6E2A48", suave: "#94405F", oro: "#B8862F", acento: "#B8336A", chispa: "#A8650A", chispas: 0.6, pulso: 0.01, oscuro: 0, realce: 1 },
    champana: { fondo: "#F6DFA4", tinta: "#6B1F3F", suave: "#94405F", oro: "#B8336A", acento: "#B8336A", chispa: "#A35F08", chispas: 0.6, pulso: 0.01, oscuro: 0, realce: 1 },
    noche: { fondo: "#3A1328", tinta: "#F6DFA4", suave: "#E7B9C9", oro: "#FBE7B0", acento: "#E8577F", chispa: "#FBE7B0", chispas: 1, pulso: 0.012, oscuro: 1, realce: 0 },
    coro: { fondo: "#E8577F", tinta: "#FFF8FA", suave: "#FFE1EA", oro: "#FBE7B0", acento: "#6E2A48", chispa: "#FBE7B0", chispas: 0.9, pulso: 0.028, oscuro: 1, realce: 0 },
    oro: { fondo: "#E2BE6E", tinta: "#6E2A48", suave: "#8A3A5C", oro: "#B8336A", acento: "#B8336A", chispa: "#FFF6E0", chispas: 0.6, pulso: 0.014, oscuro: 0, realce: 0 },
    rubor: { fondo: "#FDF0F4", tinta: "#6B1F3F", suave: "#94405F", oro: "#B8862F", acento: "#B8336A", chispa: "#B06F08", chispas: 0.6, pulso: 0.008, oscuro: 0, realce: 1 },
    ciruela: { fondo: "#6E2A48", tinta: "#FBE7B0", suave: "#F1CDD8", oro: "#F6DFA4", acento: "#E8577F", chispa: "#FBE7B0", chispas: 1, pulso: 0.01, oscuro: 1, realce: 0 },
  };
  // [desde el segundo, paleta, segundos que tarda el cambio]
  const TRAMOS = [[-9, "intro", 0], [9.85, "frambuesa", 0.12], [13.5, "estuche", 0.25], [20.6, "champana", 0.25], [28.22, "noche", 0.1],
    [34.3, "frambuesa", 0.25], [41.3, "coro", 0.2], [54.85, "oro", 0.25], [61.6, "rubor", 0.3], [68.8, "ciruela", 0.2],
    [82.2, "estuche", 0.25], [89.15, "champana", 0.25], [96.8, "noche", 0.1], [102.85, "frambuesa", 0.25], [109.85, "coro", 0.2],
    [124.7, "ciruela", 1.2], [134.0, "rubor", 1.2]];
  // Golpes de la música: destello y sacudón
  const DESTELLOS = [9.95, 11.2, 28.97, 53.14, 53.58, 68.94, 69.45, 75.9, 79.98, 80.62, 81.48, 97.55, 121.72, 122.16];
  // «El mundo se apaga»: [desde, hasta] sale el cielo estrellado; la estrella fugaz pasa apenas empieza
  const CIELOS = [[28.28, 34.3], [96.86, 102.85]];
  // Constelaciones: estrellas (en una caja de 100) y qué estrellas se unen.
  // v y h: centro y tamaño en el celular y en el computador, en partes de la pantalla (null: ahí no sale, taparía la letra)
  const CONSTELACIONES = [
    { // Osa Mayor
      e: [[2, 22], [22, 14], [38, 28], [56, 36], [62, 60], [92, 62], [96, 34]],
      l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
      v: [0.33, 0.13, 0.46], h: [0.13, 0.14, 0.36], giro: -8 },
    { // Casiopea
      e: [[4, 30], [26, 66], [48, 38], [72, 70], [96, 26]],
      l: [[0, 1], [1, 2], [2, 3], [3, 4]],
      v: [0.82, 0.21, 0.27], h: [0.76, 0.13, 0.22], giro: 12 },
    { // Orión
      e: [[24, 8], [70, 14], [40, 48], [49, 45], [58, 42], [28, 88], [76, 84], [46, 0]],
      l: [[7, 0], [7, 1], [0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]],
      v: null, h: [0.88, 0.72, 0.4], giro: 6 },
    { // El Cisne
      e: [[50, 2], [50, 32], [50, 62], [50, 96], [16, 20], [84, 44]],
      l: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]],
      v: [0.8, 0.86, 0.32], h: null, giro: 28 },
  ];
  const LOFI = [69.85, 76.12];   // el bajón de la mitad: sin latido

  /* ---------- Íconos (dibujos de línea en una caja de 48) ---------- */
  const ICONOS = {
    corazon: { d: "M24 41C10 31 4 24 4 16C4 9.5 9 5 15 5C19 5 22.5 7.5 24 11C25.5 7.5 29 5 33 5C39 5 44 9.5 44 16C44 24 38 31 24 41Z", relleno: 1 },
    chispa: { d: "M24 3C25.6 17 31 22.4 45 24C31 25.6 25.6 31 24 45C22.4 31 17 25.6 3 24C17 22.4 22.4 17 24 3Z", relleno: 1, color: "oro" },
    rayo: { d: "M28 3L9 27H22L18 45L39 19H26Z", relleno: 1, color: "oro" },
    corona: { d: "M6 36L4 13L15 23L24 7L33 23L44 13L42 36ZM7 42H41", color: "oro" },
    ojo: { d: "M3 24C10 13 17 9 24 9S38 13 45 24C38 35 31 39 24 39S10 35 3 24ZM31 24A7 7 0 1 1 17 24A7 7 0 1 1 31 24Z" },
    luna: { d: "M31 5A19 19 0 1 0 43 33A15 15 0 1 1 31 5Z", relleno: 1, color: "oro" },
    nube: { d: "M14 33C8 33 4 29.5 4 25S7.5 17.5 12 17.5C12.5 11.5 17.5 7 24 7S34.5 11 35.5 16.5C40.5 16.5 44 20.5 44 25S40 33 35 33ZM15 40A2 2 0 1 1 11 40A2 2 0 1 1 15 40ZM9 45.5A1.5 1.5 0 1 1 6 45.5A1.5 1.5 0 1 1 9 45.5Z" },
    bolsa: { d: "M9 16H39L42 44H6ZM17 16C17 8 20 5 24 5S31 8 31 16" },
    monio: { d: "M4 12L20 20.5V27.5L4 36ZM44 12L28 20.5V27.5L44 36ZM20.5 19.5H27.5V28.5H20.5Z", relleno: 1 },
    anillos: { d: "M28 28A11 11 0 1 1 6 28A11 11 0 1 1 28 28ZM42 28A11 11 0 1 1 20 28A11 11 0 1 1 42 28ZM17 16L13.5 11.5L17 7L20.5 11.5Z", color: "oro" },
    trenza: { d: "M18 4C30 10 30 14 24 18S18 26 24 30S30 38 24 42M30 4C18 10 18 14 24 18S30 26 24 30S18 38 24 42M24 42V46" },
    burbuja: { d: "M6 8H42V32H22L12 42V32H6ZM15 20H15.1M24 20H24.1M33 20H33.1" },
    zzz: { d: "M4 30H15L4 43H15M19 17H31L19 31H31M34 4H46L34 19H46" },
    flecha: { d: "M4 24H42M29 11L43 24L29 37" },
  };
  const caminos = {};
  const camino = (n) => caminos[n] || (caminos[n] = new Path2D(ICONOS[n].d));

  /* ---------- Utilidades ---------- */
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const suave = (p) => p * p * (3 - 2 * p);
  const salida = (p) => 1 - Math.pow(1 - p, 3);
  const vaiven = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const rebote = (p) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const azar = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const tras = (x, y) => [1, 0, 0, 1, x, y];
  const giroM = (r) => { const c = Math.cos(r), s = Math.sin(r); return [c, s, -s, c, 0, 0]; };
  const escM = (sx, sy = sx) => [sx, 0, 0, sy, 0, 0];
  const RAD = Math.PI / 180;

  const limpiar = (w) => w.replace(/[¡!¿?,.;:"«»]/g, "");
  const clave = (w) => limpiar(w).toLowerCase().replace(/'/g, "");

  const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const css = (c) => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
  const COLORES = ["fondo", "tinta", "suave", "oro", "acento", "chispa"];
  const NUMEROS = ["chispas", "pulso", "oscuro", "realce"];   // realce: estrellitas más marcadas (no más grandes) sobre fondo claro
  const PAL = {};
  for (const [n, p] of Object.entries(PALETAS)) {
    PAL[n] = {};
    for (const c of COLORES) PAL[n][c] = rgb(p[c]);
    for (const c of NUMEROS) PAL[n][c] = p[c];
  }
  const FIJOS = {};   // colores de llegada: con esos se dibuja cada palabra una sola vez
  for (const n of Object.keys(PAL)) {
    FIJOS[n] = { oscuro: PAL[n].oscuro > 0.5 };
    for (const c of COLORES) FIJOS[n][c] = css(PAL[n][c]);
  }
  function paletaEn(t) {
    let i = 0;
    while (i + 1 < TRAMOS.length && TRAMOS[i + 1][0] <= t) i++;
    const [t0, nombre, dur] = TRAMOS[i];
    const destino = PAL[nombre];
    const origen = i > 0 ? PAL[TRAMOS[i - 1][1]] : destino;
    const k = dur > 0 ? suave(clamp((t - t0) / dur)) : 1;
    const p = { fijo: FIJOS[nombre] };
    for (const c of COLORES) {
      const v = [0, 1, 2].map((j) => lerp(origen[c][j], destino[c][j], k));
      p[c + "V"] = v;
      p[c] = css(v);
    }
    for (const c of NUMEROS) p[c] = lerp(origen[c], destino[c], k);
    if (t > LOFI[0] && t < LOFI[1]) p.pulso = 0;
    return p;
  }

  /* ---------- Letras y medidas ---------- */
  const FUENTE = {
    b: (px) => `700 ${px}px "Bodoni Video", "Bodoni Moda", Didot, "Bodoni 72", Georgia, serif`,
    i: (px) => `italic 500 ${px}px "Bodoni Video", "Bodoni Moda", Didot, "Bodoni 72", Georgia, serif`,
    m: (px) => `400 ${px}px "Gochi Hand", "Segoe Print", "Comic Sans MS", cursive`,
  };
  const lienzoMedidas = document.createElement("canvas").getContext("2d");
  const medidas = new Map();
  function medir(est, txt) {
    const k = est + "|" + txt;
    if (medidas.has(k)) return medidas.get(k);
    lienzoMedidas.font = FUENTE[est](100);
    const m = lienzoMedidas.measureText(txt);
    const l = m.actualBoundingBoxLeft || 0;
    const r = m.actualBoundingBoxRight || m.width;
    const res = { l, w: l + r, a: m.actualBoundingBoxAscent || 72, d: m.actualBoundingBoxDescent || 0 };
    medidas.set(k, res);
    return res;
  }
  const mostrar = (k) => (k.est === "b" ? k.texto.toLocaleUpperCase("es") : k.texto);

  // La Bodoni de la página cambia de grosor según el tamaño: en letras gigantes las líneas finas casi desaparecen
  // ("HACIA" se lee "IIACIA"). Para el video se carga la misma letra fija en un tamaño óptico más grueso.
  let bodoniVideo = null;
  function cargarBodoniVideo() {
    if (bodoniVideo) return bodoniVideo;
    bodoniVideo = fetch("https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,18,700;1,18,500&display=swap")
      .then((r) => (r.ok ? r.text() : ""))
      .then((css) => Promise.all(css.split("@font-face").slice(1)
        .filter((regla) => /U\+0000-00FF/.test(regla))   // solo el alfabeto latino (con tildes y ñ)
        .map((regla) => {
          const url = regla.match(/url\(([^)]+)\)/);
          if (!url) return null;
          const cara = new FontFace("Bodoni Video", `url(${url[1]})`, {
            style: /font-style:\s*italic/.test(regla) ? "italic" : "normal",
            weight: (regla.match(/font-weight:\s*(\d+)/) || [])[1] || "400",
            unicodeRange: (regla.match(/unicode-range:\s*([^;]+);/) || [])[1] || "U+0000-00FF",
          });
          return cara.load().then((c) => document.fonts.add(c));
        })))
      .catch(() => {});
    return bodoniVideo;
  }

  function cargarFuentes() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const todas = (typeof FontFace === "function" && window.fetch ? cargarBodoniVideo() : Promise.resolve()).then(() =>
      Promise.all([FUENTE.b(100), FUENTE.i(100), FUENTE.m(100)].map((f) => document.fonts.load(f, "AÉÍÓÚÑaá").catch(() => {}))));
    return Promise.race([todas, new Promise((ok) => setTimeout(ok, 4000))]);
  }

  /* ---------- Armado de los bloques (no depende del tamaño de la pantalla) ---------- */
  const ANCHO = 100;          // ancho de un bloque, en unidades del mundo
  const HUECO = 24;           // espacio entre palabras (por cada 100 de letra)
  const ENTRE_FILAS = 4.5;

  function armarFila(toks, fmax) {
    const capH = medir("b", "H").a;
    if (!toks.some((k) => !k.icono && !k.chica)) toks.forEach((k) => { k.chica = false; });
    const items = [];
    for (const k of toks) {
      if (k.icono) { const s = capH * 1.08; items.push({ tipo: "i", k, w: s, a: s, d: 0 }); continue; }
      if (k.chica) {
        const ult = items[items.length - 1];
        if (ult && ult.tipo === "c") ult.ps.push(k);
        else items.push({ tipo: "c", ps: [k] });
        continue;
      }
      const m = medir(k.est, mostrar(k));
      items.push({ tipo: "p", k, m, w: m.w, a: m.a, d: m.d });
    }
    // Las chiquitas se apilan en una columna del alto de las mayúsculas
    for (const it of items) {
      if (it.tipo !== "c") continue;
      const n = it.ps.length, alto = capH / n;
      it.ms = it.ps.map((k) => medir(k.est, mostrar(k)));
      const gh = Math.max(...it.ms.map((m) => m.a + m.d));
      it.esc = Math.min(n === 1 ? 0.5 : 0.62, (alto * 0.94) / gh);
      it.w = Math.max(...it.ms.map((m) => m.w)) * it.esc;
      it.lin = it.ms.map((m, j) => {
        const centro = -capH + alto * (j + 0.5);
        return { base: centro + (it.esc * (m.a - m.d)) / 2, x: it.w - m.w * it.esc };
      });
      it.a = Math.max(...it.ms.map((m, j) => it.esc * m.a - it.lin[j].base));
      it.d = Math.max(0, ...it.ms.map((m, j) => it.lin[j].base + it.esc * m.d));
    }
    const total = items.reduce((s, it) => s + it.w, 0) + HUECO * (items.length - 1);
    const f = Math.min(fmax, (100 * ANCHO) / total);
    const e = f / 100;
    let x = (ANCHO - total * e) / 2;
    const palabras = [], iconos = [];
    let a = 0, d = 0;
    const palabra = (k, m, esc, gx, base) => {
      const fs = f * esc;
      palabras.push({ texto: mostrar(k), est: k.est, rol: k.rol, fx: k.fx, t: k.t, fs,
        ox: gx + (m.l * fs) / 100, oy: base,
        x0: gx, x1: gx + (m.w * fs) / 100, y0: base - (m.a * fs) / 100, y1: base + (m.d * fs) / 100 });
    };
    items.forEach((it, j) => {
      if (it.tipo === "p") palabra(it.k, it.m, 1, x, 0);
      else if (it.tipo === "c") it.ps.forEach((k, n) => palabra(k, it.ms[n], it.esc, x + it.lin[n].x * e, it.lin[n].base * e));
      else {
        // el dibujito sale con la palabra de al lado
        const vecino = items.slice(0, j).reverse().find((o) => o.tipo !== "i") || items.slice(j + 1).find((o) => o.tipo !== "i");
        const tv = vecino ? (vecino.tipo === "p" ? vecino.k.t : vecino.ps[vecino.ps.length - 1].t) : 0;
        iconos.push({ icono: it.k.icono, t: tv + 0.12, x0: x, x1: x + it.w * e, y0: -it.a * e, y1: 0, semilla: tv });
      }
      a = Math.max(a, it.a * e);
      d = Math.max(d, it.d * e);
      x += (it.w + HUECO) * e;
    });
    return { palabras, iconos, a, d };
  }

  function maquetar(b) {
    const fmax = b.estilo === "golpe" ? (b.filasTok.length === 1 ? 92 : 64) : 60;
    let y = 0;
    b.filas = []; b.palabras = []; b.iconos = [];
    for (const toks of b.filasTok) {
      const r = armarFila(toks, fmax);
      const base = y + r.a;
      for (const p of r.palabras) { p.oy += base; p.y0 += base; p.y1 += base; b.palabras.push(p); }
      for (const ic of r.iconos) { ic.y0 += base; ic.y1 += base; b.iconos.push(ic); }
      b.filas.push({ top: y, bottom: base + r.d, t: Math.min(...r.palabras.map((p) => p.t)) });
      y = base + r.d + ENTRE_FILAS;
    }
    b.h = y - ENTRE_FILAS;
    const dx = -ANCHO / 2, dy = -b.h / 2;
    for (const p of b.palabras) { p.ox += dx; p.x0 += dx; p.x1 += dx; p.oy += dy; p.y0 += dy; p.y1 += dy; }
    for (const ic of b.iconos) { ic.x0 += dx; ic.x1 += dx; ic.y0 += dy; ic.y1 += dy; }
    for (const f of b.filas) { f.top += dy; f.bottom += dy; }
    b.t0 = Math.min(...b.palabras.map((p) => p.t));
    b.tUlt = Math.max(...b.palabras.map((p) => p.t));
  }

  // Cada bloque se pone pegado al anterior, del lado que deje todo más junto (al final se ve el mapa entero)
  function colocar(bloques) {
    const puestas = [];
    let caja = null;
    const choca = (o, c, m) => Math.abs(o.x - c.x) < (o.bw + c.bw) / 2 + m && Math.abs(o.y - c.y) < (o.bh + c.bh) / 2 + m;
    bloques.forEach((b, i) => {
      const g = b.giro * RAD, c = Math.abs(Math.cos(g)), s = Math.abs(Math.sin(g));
      b.bw = c * ANCHO + s * b.h;
      b.bh = s * ANCHO + c * b.h;
      if (!i) { b.x = 0; b.y = 0; } else {
        const prev = bloques[i - 1];
        const sep = b.estilo === "golpe" || prev.estilo === "golpe" ? 18 : 28;
        let mejor = null;
        [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([dx, dy], n) => {
          for (let extra = 0; extra <= 600; extra += 30) {
            const x = prev.x + dx * ((prev.bw + b.bw) / 2 + sep + extra) + dy * (azar(i * 7 + n) - 0.5) * 30;
            const y = prev.y + dy * ((prev.bh + b.bh) / 2 + sep + extra) + dx * (azar(i * 5 + n) - 0.5) * 30;
            const nueva = { x, y, bw: b.bw, bh: b.bh };
            if (puestas.some((o) => choca(o, nueva, 12))) continue;
            const x0 = Math.min(caja.x0, x - b.bw / 2), x1 = Math.max(caja.x1, x + b.bw / 2);
            const y0 = Math.min(caja.y0, y - b.bh / 2), y1 = Math.max(caja.y1, y + b.bh / 2);
            const puntos = Math.max(x1 - x0, (y1 - y0) * 0.8) + extra * 2 + azar(i * 13 + n) * 25;
            if (!mejor || puntos < mejor.puntos) mejor = { x, y, puntos };
            break;
          }
        });
        b.x = mejor.x; b.y = mejor.y;
      }
      puestas.push(b);
      const c0 = { x0: b.x - b.bw / 2, x1: b.x + b.bw / 2, y0: b.y - b.bh / 2, y1: b.y + b.bh / 2 };
      caja = caja ? { x0: Math.min(caja.x0, c0.x0), x1: Math.max(caja.x1, c0.x1), y0: Math.min(caja.y0, c0.y0), y1: Math.max(caja.y1, c0.y1) } : c0;
    });
    return caja;
  }

  let MUNDO = null;   // { bloques, caja, fotos }
  function construir() {
    if (MUNDO) return MUNDO;
    const bloques = [];
    for (const [num, texto, tiempos] of LETRA) {
      const dis = DISENO[MISMA[num] || num];
      const eco = num <= 2, segunda = num >= 35;
      const palabras = texto.split(/\s+/).filter(Boolean).map((w, i) => ({ texto: limpiar(w), clave: clave(w), t: tiempos[i] }));
      let i = 0;
      dis.f.split("|").forEach((parte, j) => {
        const filasTok = parte.split("/").map((fila) => fila.trim().split(/\s+/).filter(Boolean).map((tok) => {
          if (tok[0] === "#") return { icono: tok.slice(1) };
          const marcas = tok.match(/^[+~-]*/)[0];
          const p = palabras[i++];
          if (!p) return null;
          const mano = marcas.includes("~"), chica = marcas.includes("-"), dorada = marcas.includes("+");
          return { texto: p.texto, t: p.t, chica,
            est: mano ? "m" : chica ? "i" : "b",
            rol: eco ? "suave" : dorada ? "oro" : mano ? "acento" : chica ? "suave" : "tinta",
            fx: eco ? null : (dis.fx || {})[p.clave] || null };
        }).filter(Boolean)).filter((f) => f.length);
        let giro = dis.giros ? dis.giros[j] || 0 : dis.giro || 0;
        if (segunda) giro = -giro;
        if (eco) giro = num === 1 ? -4 : 5;
        bloques.push({ num, estilo: eco ? "eco" : dis.estilo || "pila", giro, filasTok });
      });
      if (i !== palabras.length) console.warn(`cancion.js: la línea ${num} tiene ${palabras.length} palabras y el diseño ${i}`);
    }
    bloques.forEach(maquetar);
    const caja = colocar(bloques);
    bloques.forEach((b, i) => {
      b.radio = Math.hypot(b.bw, b.bh) / 2;
      b.sale = i + 1 < bloques.length ? bloques[i + 1].t0 - 0.15 : FIN;
    });
    // Cuándo sale cada foto y hasta cuándo se queda
    const fotos = FOTOS.map(([num, w], n) => {
      const linea = LETRA.find((l) => l[0] === num);
      const ws = linea[1].split(/\s+/).filter(Boolean).map(clave);
      const j = ws.indexOf(clave(w));
      return { n, t: linea[2][Math.max(0, j)] };
    });
    fotos.forEach((f, i) => {
      const sig = fotos[i + 1];
      f.fin = Math.min(f.t + 2.7, sig ? sig.t - 0.25 : 124.6) - (MENOS[f.n + 1] || 0);
    });
    MUNDO = { bloques, caja, fotos };
    return MUNDO;
  }

  /* ---------- Estilos de la capa ---------- */
  function ponerEstilos() {
    if (document.getElementById("vc-estilos")) return;
    const s = document.createElement("style");
    s.id = "vc-estilos";
    s.textContent = `
.vc{position:fixed;inset:0;z-index:200000;background:#FDF0F4;opacity:0;transition:opacity .9s ease;touch-action:none;
  -webkit-user-select:none;user-select:none;overflow:hidden;color:#6B1F3F;-webkit-tap-highlight-color:transparent}
.vc.visible{opacity:1}
.vc-tapa body>:not(.vc),.vc-tapa body>:not(.vc) *{visibility:hidden!important;animation-play-state:paused!important}
.vc canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.vc-cerrar{position:absolute;top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));width:44px;height:44px;
  border:0;border-radius:50%;background:rgba(255,255,255,.18);color:inherit;display:grid;place-items:center;cursor:pointer;
  opacity:.5;transition:opacity .2s;padding:0}
.vc-cerrar:hover,.vc-cerrar:focus-visible{opacity:1;outline:none}
.vc-cerrar svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}
.vc-empezar{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:.6rem;
  padding:.95rem 1.7rem;border:0;border-radius:999px;background:#B8336A;color:#FDF0F4;cursor:pointer;
  font:600 1.1rem "Bodoni Moda",Georgia,serif;box-shadow:0 12px 34px rgba(110,42,72,.35);animation:vc-late 1.4s ease-in-out infinite}
.vc-empezar[hidden]{display:none}
.vc-empezar svg{width:1.1rem;height:1.1rem;fill:currentColor}
@keyframes vc-late{50%{transform:translate(-50%,-50%) scale(1.06)}}`;
    document.head.append(s);
  }

  /* ---------- El video ---------- */
  function abrir(op = {}) {
    ponerEstilos();
    const audio = op.audio || null;
    const desde = Math.max(0, Number(op.desde) || 0);
    const espera = op.espera == null ? 1.5 : op.espera;
    const latencia = typeof op.latencia === "function" ? op.latencia : () => 0;

    const raiz = document.createElement("div");
    raiz.className = "vc";
    raiz.setAttribute("role", "dialog");
    raiz.setAttribute("aria-label", "Video de la canción «Posta, compañera»");
    const lienzo = document.createElement("canvas");
    lienzo.setAttribute("aria-hidden", "true");
    const cerrar = document.createElement("button");
    cerrar.className = "vc-cerrar";
    cerrar.type = "button";
    cerrar.setAttribute("aria-label", "Saltar el video");
    cerrar.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    const boton = document.createElement("button");
    boton.className = "vc-empezar";
    boton.type = "button";
    boton.hidden = true;
    boton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>Toca para empezar';
    raiz.append(lienzo, cerrar, boton);
    document.body.append(raiz);
    const desbordeAntes = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    // Entra con un fundido, ya con el primer cuadro pintado (o al segundo, si las letras se demoran)
    let tapar = 0;
    function mostrar() {
      if (cerrado || tapar) return;
      // Cuando el video ya tapa todo, el calendario de atrás se esconde y descansa
      tapar = setTimeout(() => document.documentElement.classList.add("vc-tapa"), 1050);
      requestAnimationFrame(() => requestAnimationFrame(() => { if (!cerrado) raiz.classList.add("visible"); }));
    }
    setTimeout(mostrar, 1000);

    let ctx = lienzo.getContext("2d", { alpha: false });
    const conFiltro = "filter" in ctx;
    const imagenes = [].concat(op.fotos || []).slice(0, FOTOS.length).map((src) => {
      if (!src || typeof src !== "string") return null;
      const im = new Image();
      im.decoding = "async";
      const foto = { im: null, ancho: 0, alto: 0 };
      // Se achica una sola vez al cargar: así una foto grande no traba el video cuando le toca salir
      im.onload = () => {
        const k = Math.min(1, 1100 / Math.min(im.naturalWidth, im.naturalHeight));
        const w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
        const lista = (x) => { foto.ancho = w; foto.alto = h; foto.im = x; };
        const directo = () => { const c = nuevoLienzo(w, h); c.getContext("2d").drawImage(im, 0, 0, w, h); lista(c); };
        if (window.createImageBitmap) createImageBitmap(im, { resizeWidth: w, resizeHeight: h, resizeQuality: "high" }).then(lista, directo);
        else directo();
      };
      im.src = src;
      return foto;
    });

    let W = 0, H = 0, dpr = 1, apaisado = false, z0 = 1;
    let mundo = null, claves = [];
    let estado = "espera", cerrado = false, listo = false, raf = 0;
    let inicio = performance.now();
    let blurPuesto = 0, colorCerrar = "";

    /* --- lo ya dibujado se guarda ---
       Dibujar una letra grande con brillo es lento; copiar una imagen, no. Cada palabra y cada foto se dibuja
       una vez en su propio lienzo y en cada cuadro solo se copia. */
    let calidad = 1, gastado = 0, sinLimite = true, tDibujo = -99;
    let mapa = null, corazonOro = null;
    const fotosHechas = new Map();
    const LIMITE = 3;   // milisegundos por cuadro para rehacer palabras; las que falten esperan al siguiente
    function nuevoLienzo(w, h) {
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.ceil(w));
      c.height = Math.max(1, Math.ceil(h));
      return c;
    }
    const soltar = (c) => { if (c) c.width = c.height = 0; };
    function soltarPalabras(b) {
      if (!b.guardado) return;
      for (const p of b.palabras) if (p.sp) { soltar(p.sp.c); soltar(p.sp.luz); p.sp = null; }
      b.guardado = false;
    }
    function soltarTodo() {
      if (mundo) mundo.bloques.forEach(soltarPalabras);
      if (mapa) soltar(mapa.c);
      if (corazonOro) soltar(corazonOro.c);
      fotosHechas.forEach((f) => soltar(f.c));
      fotosHechas.clear();
      mapa = corazonOro = null;
    }
    // La palabra ya dibujada, para un tamaño de letra px. La vieja sirve mientras se parezca lo suficiente.
    function palabraHecha(p, b, px, color, brillo) {
      const sp = p.sp;
      const talla = sp && sp.px >= px * 0.96 && sp.px <= px * 2.4;
      if (talla && sp.color === color && sp.brillo === brillo) return sp;
      if (sp && !sinLimite && gastado > LIMITE) return sp;
      const t0 = performance.now();
      if (sp) { soltar(sp.c); soltar(sp.luz); }
      const f = px * 1.06, k = f / p.fs, eco = b.estilo === "eco";
      const orilla = f * 0.25 + (brillo ? f * 0.3 * dpr : 0);
      const x = (p.x0 - (p.x0 + p.x1) / 2) * k - orilla, y = (p.y0 - (p.y0 + p.y1) / 2) * k - orilla;
      const c = nuevoLienzo((p.x1 - p.x0) * k + 2 * orilla, (p.y1 - p.y0) * k + 2 * orilla);
      const g = c.getContext("2d");
      g.translate(-x, -y);
      g.font = FUENTE[p.est](f.toFixed(1));
      const ox = (p.ox - (p.x0 + p.x1) / 2) * k, oy = (p.oy - (p.y0 + p.y1) / 2) * k;
      g.fillStyle = g.strokeStyle = color;
      if (brillo) { g.shadowColor = "rgba(251,231,176,0.55)"; g.shadowBlur = f * 0.22 * dpr; }
      if (eco) {
        const r = f * 0.035;
        g.globalAlpha = 0.35;
        for (const [ex, ey] of [[r, 0], [-r, 0], [0, r], [0, -r]]) g.fillText(p.texto, ox + ex, oy + ey);
        g.globalAlpha = 0.6;
        if (conFiltro) g.filter = `blur(${(f * 0.03).toFixed(1)}px)`;
        g.fillText(p.texto, ox, oy);
      } else if (p.fx === "contorno") {
        g.lineWidth = Math.max(1, f * 0.035);
        g.strokeText(p.texto, ox, oy);
      } else g.fillText(p.texto, ox, oy);
      p.sp = { c, x, y, px: f, color, brillo, luz: null };
      b.guardado = true;
      gastado += performance.now() - t0;
      return p.sp;
    }
    // El reflejo que pasa por encima de las palabras que brillan
    function reflejo(sp, c) {
      if (!sp.luz) sp.luz = nuevoLienzo(sp.c.width, sp.c.height);
      const w = sp.c.width, g = sp.luz.getContext("2d");
      g.globalCompositeOperation = "copy";
      g.drawImage(sp.c, 0, 0);
      g.globalCompositeOperation = "source-in";
      const lu = g.createLinearGradient((c - 0.18) * w, 0, (c + 0.18) * w, 0);
      lu.addColorStop(0, "rgba(255,251,239,0)");
      lu.addColorStop(0.5, "rgba(255,251,239,1)");
      lu.addColorStop(1, "rgba(255,251,239,0)");
      g.fillStyle = lu;
      g.fillRect(0, 0, w, sp.c.height);
      return sp.luz;
    }
    // Toda la letra junta en una sola imagen, para cuando la cámara se aleja al final.
    // Se arma de a un bloque por cuadro desde antes; si hace falta ya, se termina de una.
    const T_MAPA = 124.7;
    function armarMapa(entero) {
      const { bloques, caja } = mundo;
      if (!mapa) {
        const zf = claves[claves.length - 1].fin.z * dpr, m = 4;
        const an = caja.x1 - caja.x0 + 2 * m, al = caja.y1 - caja.y0 + 2 * m;
        const z = Math.min(zf * 2.2, 4096 / an, 4096 / al);
        mapa = { c: nuevoLienzo(an * z, al * z), x: caja.x0 - m, y: caja.y0 - m, an, al, z, i: 0 };
      }
      if (mapa.i >= bloques.length) return;
      const pal = paletaEn(126.1), antes = ctx;
      ctx = mapa.c.getContext("2d");
      const M = mul(escM(mapa.z), tras(-mapa.x, -mapa.y));
      do {
        const b = bloques[mapa.i++], g = b.giro * RAD;
        const Mb = mul(M, [Math.cos(g), Math.sin(g), -Math.sin(g), Math.cos(g), b.x, b.y]);
        const habia = b.guardado;
        for (const p of b.palabras) {   // en chiquito y aparte, sin tocar la que está en pantalla
          const enPantalla = p.sp;
          p.sp = null;
          dibujarPalabra(p, b, Mb, T_MAPA, pal, 1, true);
          if (p.sp) soltar(p.sp.c);
          p.sp = enPantalla;
        }
        b.guardado = habia;
        for (const ic of b.iconos) dibujarIcono(ic, Mb, T_MAPA, pal, 1);
      } while (entero && mapa.i < bloques.length);
      ctx = antes;
    }

    /* --- cámara --- */
    function medidas() {
      W = raiz.clientWidth || window.innerWidth;
      H = raiz.clientHeight || window.innerHeight;
      // en pantallas enormes no hace falta dibujar todos los puntos; si el equipo no da, "calidad" baja sola
      dpr = Math.min(2, window.devicePixelRatio || 1, Math.max(1, Math.sqrt(3.4e6 / (W * H)))) * calidad;
      soltarTodo();
      lienzo.width = Math.round(W * dpr);
      lienzo.height = Math.round(H * dpr);
      // Un lienzo nuevo es negro: se pinta del color del fondo de una vez
      ctx.fillStyle = paletaEn(Math.max(desde, tDibujo)).fondo;
      ctx.fillRect(0, 0, lienzo.width, lienzo.height);
      apaisado = W > H * 1.05;
      z0 = (apaisado ? Math.min(W * 0.5, H * 0.6) : Math.min(W * 0.86, H * 0.6)) / ANCHO;
      if (listo) armarCamara();
    }

    // Con foto en pantalla la letra se corre: arriba en el celular, a la izquierda en el computador
    const FOCO_FOTO = () => (apaisado ? { dx: -0.2 * W, dy: 0, z: 0.86, alto: H } : { dx: 0, dy: -0.21 * H, z: 0.78, alto: 0.58 * H });

    function armarCamara() {
      const { bloques, caja } = mundo;
      const ff = FOCO_FOTO();
      const kf = [];
      const enMundo = (b, ly) => { const g = b.giro * RAD; return { x: b.x - Math.sin(g) * ly, y: b.y + Math.cos(g) * ly }; };
      const seguir = (b, fila, vh) => Math.max((b.filas[0].top + fila.bottom) / 2, fila.bottom - 0.36 * vh);
      bloques.forEach((b, i) => {
        const ant = bloques[i - 1];
        let z = z0;
        if (b.estilo === "golpe") z = Math.min((W * 0.78) / ANCHO, (H * 0.55) / b.h, z0 * 1.7);
        const vh = H / z, vhF = ff.alto / (z * ff.z);
        const hueco = ant ? b.t0 - ant.tUlt : 1;
        let dur = clamp(hueco * 0.75, 0.16, 0.42);
        if (b.estilo === "golpe") dur = Math.min(dur, 0.2);
        b.filas.forEach((fila, j) => {
          kf.push({
            t: j ? fila.t - 0.14 : b.t0 - dur - 0.02,
            dur: j ? 0.3 : dur,
            ease: j || b.estilo === "golpe" ? salida : vaiven,
            fin: { ...enMundo(b, seguir(b, fila, vh)), f: enMundo(b, seguir(b, fila, vhF)), rot: b.giro, z },
          });
        });
      });
      // Al final la cámara se aleja y se ve toda la letra junta
      const cx = (caja.x0 + caja.x1) / 2, cy = (caja.y0 + caja.y1) / 2;
      const zf = Math.min((W * 0.92) / (caja.x1 - caja.x0), (H * 0.86) / (caja.y1 - caja.y0));
      kf.push({ t: 124.75, dur: 2.0, ease: vaiven, fin: { x: cx, y: cy, f: { x: cx, y: cy }, rot: 0, z: zf } });
      kf.sort((a, b) => a.t - b.t);
      // giros sin dar la vuelta larga
      for (let i = 1; i < kf.length; i++) {
        const prev = kf[i - 1].fin.rot;
        let r = kf[i].fin.rot;
        while (r - prev > 180) r -= 360;
        while (r - prev < -180) r += 360;
        kf[i].fin.rot = r;
      }
      kf.forEach((k, i) => { k.desde = i ? evaluar(kf[i - 1], k.t) : k.fin; });
      claves = kf;
    }
    function mezclar(a, b, p) {
      return { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), f: { x: lerp(a.f.x, b.f.x, p), y: lerp(a.f.y, b.f.y, p) },
        rot: lerp(a.rot, b.rot, p), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), p)) };
    }
    const evaluar = (k, t) => mezclar(k.desde, k.fin, k.ease(clamp((t - k.t) / k.dur)));
    function poseEn(t) {
      let lo = 0, hi = claves.length - 1, k = -1;
      while (lo <= hi) { const m = (lo + hi) >> 1; if (claves[m].t <= t) { k = m; lo = m + 1; } else hi = m - 1; }
      return k < 0 ? claves[0].fin : evaluar(claves[k], t);
    }
    function fotoEn(t) {
      let k = 0;
      for (const f of mundo.fotos) {
        if (t < f.t - 0.1 || t > f.fin + 0.45) continue;
        k = Math.max(k, Math.min(suave(clamp((t - f.t + 0.1) / 0.35)), 1 - suave(clamp((t - f.fin) / 0.4))));
      }
      return k;
    }
    function pulsoEn(t) {
      let lo = 0, hi = PULSOS.length - 1, k = -1;
      while (lo <= hi) { const m = (lo + hi) >> 1; if (PULSOS[m] <= t) { k = m; lo = m + 1; } else hi = m - 1; }
      return k < 0 ? 0 : Math.exp(-(t - PULSOS[k]) * 9);
    }
    function golpeEn(t) {
      let g = 0, cual = 0;
      for (const d of DESTELLOS) if (t >= d && t - d < 0.6) { const v = Math.exp(-(t - d) * 7); if (v > g) { g = v; cual = d; } }
      return { g, cual };
    }
    function camaraEn(t, pal) {
      const pose = poseEn(t);
      const kF = fotoEn(t), ff = FOCO_FOTO();
      let z = pose.z * lerp(1, ff.z, kF);
      if (t < 9.9) z *= 1 + 0.05 * clamp(t / 9.5);
      z *= 1 + pal.pulso * pulsoEn(t);
      const px = lerp(pose.x, pose.f.x, kF), py = lerp(pose.y, pose.f.y, kF);
      const { g, cual } = golpeEn(t);
      const sx = g * 6 * (azar(Math.floor(t * 40) + cual) - 0.5), sy = g * 6 * (azar(Math.floor(t * 40) + cual + 3) - 0.5);
      let M = mul(escM(dpr), tras(W / 2 + ff.dx * kF + sx, H / 2 + ff.dy * kF + sy));
      M = mul(M, giroM(-pose.rot * RAD));
      M = mul(M, escM(z));
      M = mul(M, tras(-px, -py));
      return { M, x: px, y: py, z, rot: pose.rot };
    }

    /* --- dibujo --- */
    function alfaBloque(b, t) {
      let a = 1 - 0.78 * clamp((t - b.sale) / 0.5);
      if (t > 124.75) a = lerp(a, 0.8, clamp((t - 124.75) / 1.2));
      if (t > 126.2) a *= 1 - 0.6 * clamp((t - 126.2) / 1.2);
      return a;
    }

    function dibujarPalabra(p, b, Mb, t, pal, alfa, paraMapa) {
      const eco = b.estilo === "eco", golpe = b.estilo === "golpe";
      const dt = t - p.t;
      if (dt < 0) return;
      let a = alfa * Math.min(1, dt / 0.05);
      let s = 1 + (golpe ? 0.6 : 0.34) * (1 - rebote(Math.min(1, dt / 0.26)));
      let rot = 0, dx = 0, dy = 0, sx = 1, clip = 1;
      if (eco) { s = 1 + 0.12 * (1 - salida(Math.min(1, dt / 0.7))); a *= 0.55; dy = -Math.min(dt, 8) * 0.35; }
      switch (p.fx) {
        case "sube": dy = -salida(clamp((dt - 0.12) / 1.1)) * 7; break;
        case "tiembla": if (dt < 2.6) { const n = Math.floor(t * 28); dx = (azar(n) - 0.5) * 1.6; dy = (azar(n + 9) - 0.5) * 1.6; } break;
        case "voltea": sx = Math.cos(vaiven(clamp((dt - 0.05) / 0.7)) * Math.PI * 2); break;
        case "cabeza": rot = Math.PI * rebote(clamp((dt - 0.12) / 0.45)); break;
        case "inclina": rot = -0.2 * salida(clamp(dt / 1.2)); dy = 1.5 * salida(clamp(dt / 1.2)); break;
        case "menea": if (dt < 1.6) rot = Math.sin(dt * 16) * 0.12 * (1 - dt / 1.6); break;
        case "revuelto": if (dt < 1.8) { rot = Math.sin(dt * 11) * 0.22 * (1 - dt / 1.8); dx = Math.sin(dt * 7) * 1.6 * (1 - dt / 1.8); } break;
        case "zoom": s = 1 + 2.2 * (1 - salida(clamp(dt / 0.38))); a = alfa * clamp(dt / 0.12); break;
        case "maquina": clip = clamp(dt / 0.6); s = 1; break;
        case "apaga": if (dt < 0.5 && Math.floor(dt * 18) % 2) a *= 0.25; break;
        case "borra": a *= 1 - 0.45 * clamp((dt - 0.4) / 0.4); break;
      }
      if (p.rol === "oro" && pal.pulso > 0.02) s *= 1 + 0.07 * pulsoEn(t);
      const cx = (p.x0 + p.x1) / 2, cy = (p.y0 + p.y1) / 2;
      let M = mul(Mb, tras(cx + dx, cy + dy));
      if (rot) M = mul(M, giroM(rot));
      M = mul(M, escM(s * sx, s));
      const ky = Math.hypot(M[2], M[3]);
      const px = p.fs * ky;
      if (px < 0.8 || a <= 0.01) return;
      const gx0 = (p.x0 - cx) * ky, gx1 = (p.x1 - cx) * ky, gy0 = (p.y0 - cy) * ky, gy1 = (p.y1 - cy) * ky;
      const sp = palabraHecha(p, b, px / Math.abs(s), pal.fijo[p.rol], p.rol === "oro" && pal.fijo.oscuro);
      const q = px / sp.px;
      ctx.globalAlpha = a;
      ctx.setTransform((M[0] / ky) * q, (M[1] / ky) * q, (M[2] / ky) * q, (M[3] / ky) * q, M[4], M[5]);
      if (clip < 1) {
        const w = Math.max(1, Math.min(sp.c.width, (gx0 + (gx1 - gx0) * clip) / q - sp.x));
        ctx.drawImage(sp.c, 0, 0, w, sp.c.height, sp.x, sp.y, w, sp.c.height);
      } else ctx.drawImage(sp.c, sp.x, sp.y);
      if (p.fx === "brilla" && !paraMapa && t < b.sale + 0.4) {
        const c = ((t * 0.55 + p.t) % 1.6) - 0.3;
        if (c > -0.18 && c < 1.18) ctx.drawImage(reflejo(sp, c), sp.x, sp.y);
      }
      ctx.setTransform(M[0] / ky, M[1] / ky, M[2] / ky, M[3] / ky, M[4], M[5]);
      if (clip < 1) { ctx.fillStyle = pal.acento; ctx.fillRect(gx0 + (gx1 - gx0) * clip + px * 0.04, gy0, px * 0.05, gy1 - gy0); }
      if (p.fx === "subraya" || p.fx === "borra") {
        const avance = salida(clamp((dt - (p.fx === "borra" ? 0.3 : 0.15)) / 0.4));
        if (avance > 0) {
          ctx.globalAlpha = alfa;
          ctx.strokeStyle = pal.acento;
          ctx.lineCap = "round";
          ctx.lineWidth = px * (p.fx === "borra" ? 0.07 : 0.05);
          const y = p.fx === "borra" ? (gy0 + gy1) / 2 : gy1 + px * 0.08;
          ctx.beginPath();
          ctx.moveTo(gx0, y);
          ctx.lineTo(gx0 + (gx1 - gx0) * avance, y);
          ctx.stroke();
        }
      }
    }

    function dibujarIcono(ic, Mb, t, pal, alfa) {
      const dt = t - ic.t;
      if (dt < 0) return;
      const def = ICONOS[ic.icono];
      if (!def) return;
      const s = rebote(Math.min(1, dt / 0.32));
      const lado = ic.x1 - ic.x0;
      let M = mul(Mb, tras((ic.x0 + ic.x1) / 2, (ic.y0 + ic.y1) / 2));
      M = mul(M, giroM(Math.sin(t * 2.6 + ic.semilla * 6) * 0.08));
      M = mul(M, escM((s * lado) / 48));
      M = mul(M, tras(-24, -24));
      ctx.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]);
      ctx.globalAlpha = alfa * Math.min(1, dt / 0.08);
      const color = def.color === "oro" ? pal.oro : pal.acento;
      if (def.relleno) { ctx.fillStyle = color; ctx.fill(camino(ic.icono)); } else {
        ctx.strokeStyle = color;
        ctx.lineWidth = 3.6;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke(camino(ic.icono));
      }
    }

    function dibujarMundo(t, cam, pal) {
      if (t > 90 && t < 126) armarMapa(false);
      if (t > T_MAPA && cam.z * dpr < claves[claves.length - 1].fin.z * dpr * 2.9) {
        armarMapa(true);
        ctx.setTransform(...cam.M);
        ctx.globalAlpha = alfaBloque(mundo.bloques[0], t);
        ctx.drawImage(mapa.c, mapa.x, mapa.y, mapa.an, mapa.al);
        mundo.bloques.forEach(soltarPalabras);
        return;
      }
      const vista = Math.hypot(W, H) / (2 * cam.z) + 10;
      for (const b of mundo.bloques) {
        if (t < b.t0 - 0.6) continue;
        if (Math.hypot(b.x - cam.x, b.y - cam.y) > b.radio + vista) { if (t > b.t0) soltarPalabras(b); continue; }
        const alfa = alfaBloque(b, t);
        if (alfa <= 0.01) continue;
        const g = b.giro * RAD;
        const Mb = mul(cam.M, [Math.cos(g), Math.sin(g), -Math.sin(g), Math.cos(g), b.x, b.y]);
        for (const p of b.palabras) {
          if (p.t > t) {   // la que viene se va alistando antes de que se cante
            if (p.t - t < 0.5 && !p.sp && gastado < LIMITE) palabraHecha(p, b, p.fs * Math.hypot(Mb[2], Mb[3]), pal.fijo[p.rol], p.rol === "oro" && pal.fijo.oscuro);
            continue;
          }
          dibujarPalabra(p, b, Mb, t, pal, alfa, false);
        }
        for (const ic of b.iconos) dibujarIcono(ic, Mb, t, pal, alfa);
      }
    }

    function chispas(t, pal) {
      const n = 46, dens = pal.chispas;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = pal.chispa;
      const lento = t > LOFI[0] && t < LOFI[1] ? 0.4 : 1;
      for (let i = 0; i < n; i++) {
        if (azar(i * 3.3) > dens) continue;
        const x = (((azar(i) * W + Math.sin(t * 0.3 + i) * 30) % W) + W) % W;
        const y = ((((azar(i + 50) * (H + 40) - t * (10 + 24 * azar(i + 7)) * lento) % (H + 40)) + H + 40) % (H + 40)) - 20;
        const r = 0.8 + 2.2 * azar(i + 99);
        const titila = 0.5 + 0.5 * Math.sin(t * (1 + 2 * azar(i + 3)) + azar(i + 4) * 6.28);
        ctx.globalAlpha = lerp(0.25, 0.6, pal.realce) + lerp(0.5, 0.4, pal.realce) * titila;
        if (r > 2.2) {
          ctx.beginPath();
          ctx.moveTo(x, y - r * 2); ctx.lineTo(x + r * 0.5, y - r * 0.5); ctx.lineTo(x + r * 2, y); ctx.lineTo(x + r * 0.5, y + r * 0.5);
          ctx.lineTo(x, y + r * 2); ctx.lineTo(x - r * 0.5, y + r * 0.5); ctx.lineTo(x - r * 2, y); ctx.lineTo(x - r * 0.5, y - r * 0.5);
          ctx.fill();
        } else { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
      }
    }

    // El cielo de «el mundo se apaga»: muchas estrellas, constelaciones que se van dibujando y una estrella fugaz
    function cielo(t) {
      const tramo = CIELOS.find(([a, b]) => t >= a && t < b);
      if (!tramo) return;
      const dt = t - tramo[0];
      const k = suave(clamp(dt / 0.45)) * (1 - suave(clamp((t - tramo[1] + 0.35) / 0.35)));
      const lado = Math.min(W, H);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(clamp((W * H) / 2600, 130, 320));
      for (let i = 0; i < n; i++) {
        const x = azar(i * 1.7 + 400) * W, y = azar(i * 2.3 + 900) * H - dt * 1.5;
        const r = 0.5 + 1.3 * Math.pow(azar(i + 1300), 3);
        ctx.globalAlpha = k * (0.35 + 0.6 * (0.5 + 0.5 * Math.sin(t * (1.5 + 3 * azar(i + 70)) + i)));
        ctx.fillStyle = i % 5 ? "#FFF3DC" : "#F6BFD0";
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      // en el celular la letra llena la pantalla desde «intensas»: las constelaciones se van para no cruzarla
      // (en el computador solo estorba la Osa Mayor, cuando la letra se corre a la izquierda por la foto)
      CONSTELACIONES.forEach((c, ic) => {
        const seVa = apaisado ? (ic ? 99 : 3.5) : 1.45;
        const kc = k * (1 - suave(clamp((dt - seVa) / 0.4)));
        if (kc < 0.01) return;
        const lugar = apaisado ? c.h : c.v;
        if (!lugar) return;
        const [cx, cy, tam] = lugar;
        const g = (c.giro + dt * 0.5) * RAD, s = (tam * lado) / 100;
        const pts = c.e.map(([x, y]) => [
          cx * W + ((x - 50) * Math.cos(g) - (y - 45) * Math.sin(g)) * s,
          cy * H + ((x - 50) * Math.sin(g) + (y - 45) * Math.cos(g)) * s - dt * 1.5]);
        ctx.strokeStyle = "#FBE7B0";
        ctx.lineWidth = Math.max(1, lado * 0.0024);
        ctx.lineCap = "round";
        ctx.globalAlpha = kc * 0.55;
        c.l.forEach(([a, b], j) => {
          const p = suave(clamp((dt - 0.3 - ic * 0.15 - j * 0.13) / 0.3));
          if (p <= 0) return;
          ctx.beginPath();
          ctx.moveTo(pts[a][0], pts[a][1]);
          ctx.lineTo(lerp(pts[a][0], pts[b][0], p), lerp(pts[a][1], pts[b][1], p));
          ctx.stroke();
        });
        ctx.fillStyle = "#FFF6E0";
        pts.forEach(([x, y], j) => {
          const r = Math.max(1.9, lado * 0.0052) * (0.85 + 0.25 * Math.sin(t * 3 + j * 2 + ic));
          ctx.globalAlpha = kc * 0.22;
          ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = kc;
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        });
      });
      // la fugaz cruza de arriba a la derecha hacia abajo a la izquierda
      const p = (dt - 0.05) / 1.35;
      if (p <= 0 || p >= 1) return;
      const a = [W * 1.05, H * 0.04], b = apaisado ? [W * 0.05, H * 0.72] : [-W * 0.1, H * 0.6];
      const en = (q) => [lerp(a[0], b[0], q), lerp(a[1], b[1], q)];
      const q = 1 - Math.pow(1 - p, 1.6);
      const [x, y] = en(q), [x0, y0] = en(Math.max(0, q - 0.42 * Math.sin(Math.PI * Math.min(1, p + 0.15))));
      const brillo = clamp(p * 8) * clamp((1 - p) / 0.3);
      const largo = Math.hypot(x - x0, y - y0) || 1, grosor = Math.max(3, lado * 0.009);
      const nx = (-(y - y0) / largo) * grosor, ny = ((x - x0) / largo) * grosor;
      const cola = ctx.createLinearGradient(x0, y0, x, y);
      cola.addColorStop(0, "rgba(251,231,176,0)");
      cola.addColorStop(0.7, "rgba(251,231,176,0.55)");
      cola.addColorStop(1, "rgba(255,255,255,1)");
      ctx.globalAlpha = brillo;
      ctx.fillStyle = cola;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x + nx, y + ny); ctx.lineTo(x - nx, y - ny); ctx.fill();
      const halo = ctx.createRadialGradient(x, y, 0, x, y, grosor * 6);
      halo.addColorStop(0, "rgba(255,255,255,1)");
      halo.addColorStop(0.2, "rgba(255,246,224,0.85)");
      halo.addColorStop(1, "rgba(251,231,176,0)");
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(x, y, grosor * 6, 0, Math.PI * 2); ctx.fill();
    }

    // Polaroid con cinta: (cx, cy) centro en píxeles de pantalla, w ancho
    // El marco toma la forma de la foto (ancho / alto): las del celular, largas, se ven casi completas. Con topes,
    // para que una muy larga no quede flaquita. En el corazón del final todas usan CUADRADA y quedan parejas.
    const CUADRADA = 0.88 / 0.94;
    function formaDe(n) {
      const foto = imagenes[n];
      return foto && foto.im ? clamp(foto.ancho / foto.alto, 0.62, 1.4) : CUADRADA;
    }
    const altoMarco = (forma) => 0.26 + 0.88 / forma;   // alto de la polaroid si el ancho es 1

    function polaroid(n, cx, cy, w, rot, alfa, base, forma) {
      if (alfa <= 0.01) return;
      const f = fotoHecha(n, base, forma), m = f.margen * w, h = altoMarco(forma) * w;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.globalAlpha = alfa;
      ctx.drawImage(f.c, -w / 2 - m, -h / 2 - m, w + 2 * m, h + 2 * m);
    }
    const claveFoto = (n, w, forma) => `${n}:${Math.round(w)}:${forma.toFixed(3)}`;
    function fotoHecha(n, w, forma) {
      const clave = claveFoto(n, w, forma), foto = imagenes[n], lista = !!(foto && foto.im);
      let f = fotosHechas.get(clave);
      if (f && f.lista === lista) return f;
      if (f) soltar(f.c);
      const margen = 0.16;
      f = { c: nuevoLienzo(w * (1 + 2 * margen) * dpr, w * (altoMarco(forma) + 2 * margen) * dpr), margen, lista };
      const antes = ctx;
      ctx = f.c.getContext("2d");
      pintarPolaroid(n, w, margen, forma);
      ctx = antes;
      fotosHechas.set(clave, f);
      return f;
    }
    function pintarPolaroid(n, w, margen, forma) {
      const h = w * altoMarco(forma), pad = w * 0.06, abajo = w * 0.2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.translate(w * (0.5 + margen), h / 2 + w * margen);
      ctx.shadowColor = "rgba(70,15,40,0.32)";
      ctx.shadowBlur = w * 0.08 * dpr;
      ctx.shadowOffsetY = w * 0.03 * dpr;
      ctx.fillStyle = "#FFFCF7";
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      const fx = -w / 2 + pad, fy = -h / 2 + pad, fw = w - 2 * pad, fh = h - pad - abajo;
      const foto = imagenes[n];
      if (foto && foto.im) {
        const r = Math.max(fw / foto.ancho, fh / foto.alto);
        const sw = fw / r, sh = fh / r, enfoque = { x: 0.5, y: 0.3, ...ENFOQUE[n + 1] };
        ctx.imageSmoothingQuality = "high";
        // Lo que sobra a lo alto se corta más de abajo que de arriba: ahí suelen estar las caras
        ctx.drawImage(foto.im, (foto.ancho - sw) * enfoque.x, (foto.alto - sh) * enfoque.y, sw, sh, fx, fy, fw, fh);
      } else {
        const g = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
        g.addColorStop(0, "#F6D3DE");
        g.addColorStop(1, "#F8E7BF");
        ctx.fillStyle = g;
        ctx.fillRect(fx, fy, fw, fh);
        ctx.setLineDash([w * 0.035, w * 0.025]);
        ctx.strokeStyle = "#D6A5B6";
        ctx.lineWidth = Math.max(1, w * 0.008);
        ctx.strokeRect(fx + w * 0.03, fy + w * 0.03, fw - w * 0.06, fh - w * 0.06);
        ctx.setLineDash([]);
        ctx.save();
        ctx.translate(-w * 0.07, fy + fh * 0.36 - w * 0.07);
        ctx.scale(w * 0.14 / 48, w * 0.14 / 48);
        ctx.fillStyle = "#E8577F";
        ctx.fill(camino("corazon"));
        ctx.restore();
        ctx.fillStyle = "#94405F";
        ctx.textAlign = "center";
        ctx.font = FUENTE.m((w * 0.13).toFixed(1));
        ctx.fillText(`Foto ${n + 1}`, 0, fy + fh * 0.66);
        ctx.textAlign = "start";
      }
      ctx.fillStyle = "rgba(226,190,110,0.6)";
      ctx.fillRect(-w * 0.17, -h / 2 - w * 0.045, w * 0.34, w * 0.09);
    }

    function lugarFoto(n) {
      const lado = n % 2 ? 1 : -1, forma = formaDe(n), k = altoMarco(forma);
      if (apaisado) {
        const w = Math.min(H * (k > 1.25 ? 0.82 : 0.74) / k, W * 0.42);
        return { cx: W * 0.76, cy: H / 2, w, forma, rot: lado * 4.5 * RAD, lado };
      }
      const w = Math.min(W * (k < 1.15 ? 0.74 : 0.6), H * 0.4 / k), h = w * k;
      return { cx: W / 2 + lado * W * 0.03, cy: H * 0.95 - h / 2, w, forma, rot: lado * 4.5 * RAD, lado };
    }

    function fotos(t) {
      for (const f of mundo.fotos) {
        if (t < f.t - 1.2) continue;
        const l = lugarFoto(f.n);
        if (t > f.fin + 0.5) {
          const v = claveFoto(f.n, l.w, l.forma);
          if (fotosHechas.has(v)) { soltar(fotosHechas.get(v).c); fotosHechas.delete(v); }
          continue;
        }
        if (t < f.t) { fotoHecha(f.n, l.w, l.forma); continue; }   // se alista antes de salir
        const p = clamp((t - f.t) / 0.55), q = clamp((t - f.fin) / 0.4);
        const entra = rebote(p);
        const cy = l.cy + (1 - entra) * H * 0.55 - (apaisado ? 0 : 0);
        const cx = l.cx + l.lado * salida(q) * W * 0.9;
        const rot = l.rot + (1 - entra) * l.lado * 22 * RAD + q * l.lado * 18 * RAD;
        polaroid(f.n, cx, cy, l.w * lerp(0.9, 1, entra), rot, clamp(p * 4) * (1 - q), l.w, l.forma);
        // chispazo al llegar
        const dt = t - f.t - 0.2;
        if (dt > 0 && dt < 0.8) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.fillStyle = "#FBE7B0";
          for (let i = 0; i < 14; i++) {
            const ang = (i / 14) * Math.PI * 2 + azar(f.n * 20 + i);
            const r = salida(dt / 0.8) * l.w * (0.75 + 0.4 * azar(f.n * 30 + i));
            ctx.globalAlpha = 1 - dt / 0.8;
            ctx.beginPath();
            ctx.arc(l.cx + Math.cos(ang) * r, l.cy + Math.sin(ang) * r, 2.2 + 2 * azar(i), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // El cierre: las 20 fotos en forma de corazón y la frase
    let anillo = null;
    function puntosCorazon() {
      if (anillo) return anillo;
      const pts = [];
      for (let i = 0; i <= 400; i++) {
        const u = (i / 400) * Math.PI * 2;
        pts.push([16 * Math.pow(Math.sin(u), 3), -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) + 2.5]);
      }
      const acum = [0];
      for (let i = 1; i < pts.length; i++) acum.push(acum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const total = acum[acum.length - 1];
      anillo = [];
      for (let n = 0; n < FOTOS.length; n++) {
        const mitad = FOTOS.length / 2, i0 = n < mitad ? n : FOTOS.length - 1 - n;   // de a mitades, con aire arriba y en la punta
        const u = 0.065 + (0.385 * i0) / (mitad - 1), meta = (n < mitad ? u : 1 - u) * total;
        let i = 1;
        while (acum[i] < meta) i++;
        anillo.push(pts[i]);
      }
      return anillo;
    }
    function final(t, pal) {
      if (t < 112) return;
      const centro = apaisado ? { x: W * 0.3, y: H * 0.5 } : { x: W / 2, y: H * 0.4 };
      const sc = apaisado ? Math.min(W * 0.175, H * 0.31) / 16 : Math.min(W * 0.38, H * 0.21) / 16;
      const pw = Math.min(W, H) * (apaisado ? 0.13 : 0.15);
      const s0 = (sc * 0.55) / 2, lado = 48 * s0 + 80;
      const alistarCorazon = () => {
        if (!corazonOro) {
          corazonOro = { c: nuevoLienzo(lado * dpr, lado * dpr) };
          const h = corazonOro.c.getContext("2d");
          h.scale(dpr, dpr);
          h.translate(lado / 2, lado / 2);
          h.scale(s0, s0);
          h.translate(-24, -23);
          const g = h.createLinearGradient(0, 5, 48, 41);
          g.addColorStop(0, "#FBE7B0");
          g.addColorStop(0.5, "#E2BE6E");
          g.addColorStop(1, "#B8862F");
          h.fillStyle = g;
          h.shadowColor = "rgba(251,231,176,0.6)";
          h.shadowBlur = 30 * dpr;
          h.fill(camino("corazon"));
        }
      };
      if (t < 126.2) {   // las 20 fotos chiquitas y el corazón se alistan antes, de a una
        const n = Math.floor((t - 112) * 4);
        if (n < FOTOS.length) fotoHecha(n, pw, CUADRADA);
        else {   // se copia una vez, invisible, para que la tarjeta de video ya lo tenga listo
          alistarCorazon();
          ctx.globalAlpha = 0.004;
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.drawImage(corazonOro.c, 0, 0, 2, 2);
        }
        return;
      }
      // En los dos lados cada foto va encima de la de arriba: así solo le tapa el borde blanco y no las caras
      puntosCorazon().forEach((_, k, puntos) => {
        const n = k < puntos.length / 2 ? k : puntos.length * 1.5 - 1 - k, [hx, hy] = puntos[n];
        const p = clamp((t - 126.2 - n * 0.09) / 0.6);
        if (p <= 0) return;
        const e = rebote(p);
        polaroid(n, centro.x + hx * sc * e, centro.y + hy * sc * e, pw * clamp(e, 0, 1.2),
          (azar(n * 17) - 0.5) * 16 * RAD + (1 - e) * 0.6, clamp(p * 3), pw, CUADRADA);
      });
      // corazón dorado por delante de las fotos, en el hueco del medio
      const kc = salida(clamp((t - 126.6) / 0.8));
      if (kc > 0) {
        alistarCorazon();
        const s = kc * (1 + 0.05 * pulsoEn(t));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = kc;
        ctx.drawImage(corazonOro.c, centro.x - (lado * s) / 2, centro.y + sc * 4.3 - (lado * s) / 2, lado * s, lado * s);
      }
      // la frase
      const linea = (txt, fuente, maxW, tamano, y, t0, color) => {
        const k = salida(clamp((t - t0) / 0.7));
        if (k <= 0) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.font = fuente(tamano);
        const ancho = ctx.measureText(txt).width;
        const px = ancho > maxW ? (tamano * maxW) / ancho : tamano;
        ctx.font = fuente(px.toFixed(1));
        ctx.globalAlpha = k;
        ctx.fillStyle = color;
        ctx.textAlign = "center";
        ctx.fillText(txt, apaisado ? W * 0.75 : W / 2, y + (1 - k) * 18);
        ctx.textAlign = "start";
      };
      const tam = apaisado ? Math.min(W * 0.05, H * 0.1) : Math.min(W * 0.11, H * 0.06);
      const y0 = apaisado ? H * 0.47 : H * 0.8;
      linea("Posta, compañera,", FUENTE.i, apaisado ? W * 0.36 : W * 0.88, tam, y0, 127.9, pal.oro);
      linea("que sos lo mejor", FUENTE.m, apaisado ? W * 0.36 : W * 0.8, tam * 0.85, y0 + tam * 1.15, 128.6, pal.tinta);
    }

    function render(t) {
      if (!listo) return;
      const pal = paletaEn(t);
      gastado = 0;
      sinLimite = Math.abs(t - tDibujo) > 0.4;   // al saltar a otro segundo se dibuja todo de una
      tDibujo = t;
      ctx.imageSmoothingQuality = "medium";
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = pal.fondo;
      ctx.fillRect(0, 0, lienzo.width, lienzo.height);
      const vg = ctx.createRadialGradient(lienzo.width / 2, lienzo.height / 2, Math.min(lienzo.width, lienzo.height) * 0.3,
        lienzo.width / 2, lienzo.height / 2, Math.hypot(lienzo.width, lienzo.height) * 0.6);
      vg.addColorStop(0, "rgba(60,10,35,0)");
      vg.addColorStop(1, pal.oscuro > 0.5 ? "rgba(30,5,18,0.35)" : "rgba(110,42,72,0.10)");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, lienzo.width, lienzo.height);
      chispas(t, pal);
      cielo(t);
      const cam = camaraEn(t, pal);
      dibujarMundo(t, cam, pal);
      fotos(t);
      final(t, pal);
      const { g } = golpeEn(t);
      if (g > 0.01) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = g * (pal.oscuro > 0.5 ? 0.22 : 0.3);
        ctx.fillStyle = pal.oscuro > 0.5 ? "#FFD9A8" : "#FFF8EE";
        ctx.fillRect(0, 0, lienzo.width, lienzo.height);
      }
      // antes de empezar: un corazoncito que late
      if (t < 0) {
        const k = clamp((t + espera) / 0.4) * clamp(-t / 0.35);
        const s = Math.min(W, H) * 0.0024 * (1 + 0.08 * Math.sin(t * 9));
        ctx.setTransform(dpr * s, 0, 0, dpr * s, (W / 2) * dpr, (H / 2) * dpr);
        ctx.translate(-24, -23);
        ctx.globalAlpha = k * 0.9;
        ctx.fillStyle = "#E8577F";
        ctx.fill(camino("corazon"));
      }
      // al final se funde en rosado, justo antes de la cartita
      const fin = clamp((t - 134.4) / 1.1);
      if (fin > 0) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = fin;
        ctx.fillStyle = "#FDF0F4";
        ctx.fillRect(0, 0, lienzo.width, lienzo.height);
      }
      ctx.globalAlpha = 1;
      // desenfoque de movimiento cuando la cámara viaja rápido
      const antes = poseEn(t - 1 / 30), ahora = poseEn(t);
      const vel = (Math.hypot(ahora.x - antes.x, ahora.y - antes.y) * cam.z + Math.abs(ahora.rot - antes.rot) * RAD * Math.min(W, H) * 0.5
        + Math.abs(Math.log(ahora.z / antes.z)) * Math.min(W, H) * 0.5) * 30;
      const blur = Math.round(clamp((vel - 400) / 260, 0, 8) * 2) / 2;
      if (blur !== blurPuesto) { lienzo.style.filter = blur ? `blur(${blur}px)` : ""; blurPuesto = blur; }
      if (pal.tinta !== colorCerrar) { cerrar.style.color = pal.tinta; colorCerrar = pal.tinta; }
    }

    /* --- reloj: el de la canción --- */
    let ultimoCT = -1, ultimoAhora = 0, tPrevio = -Infinity;
    function reloj() {
      const ct = audio ? audio.currentTime : 0;
      const ahora = performance.now();
      if (ct !== ultimoCT) { ultimoCT = ct; ultimoAhora = ahora; }
      // cuando la canción se acaba, el reloj sigue solo hasta FIN
      const pasado = (ahora - ultimoAhora) / 1000;
      let t = ultimoCT + (!audio || audio.ended ? pasado : audio.paused ? 0 : Math.min(0.3, pasado));
      t = t - (latencia() || 0) + ADELANTO;
      if (t < tPrevio && tPrevio - t < 0.25) t = tPrevio;   // sin saltitos para atrás
      tPrevio = t;
      return t;
    }

    function arrancar() {
      estado = "arrancando";
      boton.hidden = true;
      Promise.resolve(op.empezar ? op.empezar(desde) : true).then((ok) => {
        if (cerrado) return;
        if (ok) { estado = "sonando"; tPrevio = -Infinity; ultimoCT = -1; } else { estado = "boton"; boton.hidden = false; }
      }, () => { if (!cerrado) { estado = "boton"; boton.hidden = false; } });
    }
    boton.addEventListener("click", arrancar);

    // Si el equipo no alcanza (muchos cuadros lentos seguidos), baja un poco la definición
    let cuadroAntes = 0, lentos = 0, vistos = 0;
    function vigilar() {
      const ahora = performance.now(), d = ahora - cuadroAntes;
      cuadroAntes = ahora;
      if (estado !== "sonando" || d > 400) { lentos = vistos = 0; return; }
      vistos++;
      if (d > 26) lentos++;
      if (vistos < 90) return;
      if (lentos > 40 && calidad > 0.6) { calidad *= 0.8; medidas(); }
      lentos = vistos = 0;
    }

    function cuadro() {
      if (cerrado) return;
      vigilar();
      raf = requestAnimationFrame(cuadro);
      const pasado = (performance.now() - inicio) / 1000;
      let t;
      if (estado === "espera") {
        t = desde - espera + pasado;
        if (listo && pasado >= espera) { t = desde; arrancar(); } else t = Math.min(t, desde);
      } else if (estado === "sonando") t = reloj();
      else t = desde;
      render(t);
      if (estado === "sonando" && t >= FIN) terminar("fin");
    }

    function terminar(como) {
      if (cerrado) return;
      cerrado = true;
      cancelAnimationFrame(raf);
      clearTimeout(tapar);
      document.documentElement.classList.remove("vc-tapa");
      raiz.classList.remove("visible");
      document.removeEventListener("keydown", tecla, true);
      window.removeEventListener("resize", alCambiar);
      if (op.alTerminar) op.alTerminar(como);
      setTimeout(() => { soltarTodo(); raiz.remove(); document.documentElement.style.overflow = desbordeAntes; }, 650);
    }
    cerrar.addEventListener("click", () => terminar("saltar"));
    function tecla(e) { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); terminar("saltar"); } }
    document.addEventListener("keydown", tecla, true);
    let pendiente = 0;
    function alCambiar() {
      cancelAnimationFrame(pendiente);
      pendiente = requestAnimationFrame(() => { medidas(); if (op.congelado) render(desde); });
    }
    window.addEventListener("resize", alCambiar);

    medidas();
    cargarFuentes().then(() => {
      if (cerrado) return;
      mundo = construir();
      listo = true;
      armarCamara();
      if (op.congelado) { render(desde); mostrar(); return; }
      inicio = performance.now();   // la espera cuenta desde que ya se puede ver
      render(desde - espera);
      mostrar();
    });
    if (!op.congelado) raf = requestAnimationFrame(cuadro);

    return {
      cerrar: () => terminar("saltar"),
      render: (t) => render(t),
      listo: () => listo,
    };
  }

  // Adelanta lo lento (letras y bloques) mientras se lee la carta de antes, para que el video abra de una
  const preparar = () => cargarFuentes().then(() => { construir(); });

  window.VideoCancion = { abrir, preparar, FIN, FOTOS: FOTOS.length };
})();
