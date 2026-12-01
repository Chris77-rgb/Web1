# Journey to the Underworld · Intro

Intro animada en 3D de *Journey to the Underworld*, un RPG de acción y aventuras con
estilo cartoon y cámara cenital, como Cat Quest 2. Todos los personajes, enemigos,
objetos y escenarios son **modelos 3D generados por código** con Three.js. No se usa
ninguna imagen 2D como sustituto de un modelo.

- **Vídeo:** `intro/video/journey-to-the-underworld-intro.mp4` (1280×720, 30 fps, 2:52, con música).
- **Versión interactiva:** `intro/index.html`. La misma animación se reproduce en
  tiempo real en el navegador, con los botones «Ver la historia» y «Saltar».

## La historia (escenas)

| Tiempo | Escena |
| --- | --- |
| 0:00 | Atardecer: Jack vuelve a casa de su patrulla de caballero. |
| 0:09 | Se encuentra una cesta frente a su puerta. |
| 0:16 | Dentro, solo se ven de espaldas las cabecitas de dos gatitos bebés, junto a una carta. |
| 0:22 | Jack lee la carta (texto completo). |
| 0:42 | «Ay… Amigo, claro que lo haré.» |
| 0:49 | Jack cuida a Mushu y Gajeel como a sus propios hijos y entrena a Gajeel con la espada. |
| 1:05 | Mushu es especial: Jack le enseña magia con sus libros y sus propios conocimientos. |
| 1:21 | La magia de Mushu se desborda: es extraordinaria. |
| 1:36 | Mushu y Gajeel salen sin la supervisión de Jack. |
| 1:43 | Los perros enviados por Hades aparecen (a cámara lenta) y los persiguen. |
| 1:55 | Jack se interpone y lucha, pero son demasiados… |
| 2:06 | …y acaba muriendo; su alma se eleva. |
| 2:13 | Gajeel y Mushu lloran junto a Jack. |
| 2:22 | Aparece Castiel: «Yo sé cómo recuperar el alma de Jack… Seguidme, yo os guiaré.» |
| 2:37 | Se abre el portal al inframundo: «Y así comienza la aventura.» Título final. |

La narración usa las frases de la historia tal como las escribiste.

## Personajes (modelados a partir de tus imágenes)

| Personaje | Archivo | Referencia |
| --- | --- | --- |
| Jack (labrador caballero) | `intro/js/characters/jack.js` | Jack_feliz.png |
| Mushu (gatito mago) | `intro/js/characters/cats.js` | Mushu.png y la foto de espaldas |
| Gajeel (gatito samurái) | `intro/js/characters/cats.js` | Gajeel.png |
| Castiel (padre, gran mago) | `intro/js/characters/cats.js` | Castiel.png |
| Gatitos bebé en la cesta | `intro/js/characters/cats.js` | foto de espaldas / cabeza negra |
| Soldados de Hades (capitán blanco y rasos morados) | `intro/js/characters/soldiers.js` | Soldado_ares_idle.png / Soldado_ares_raso.png |

Los modelos son reutilizables para el juego: cada personaje tiene articulaciones
(cabeza, brazos, piernas, cola, orejas), expresiones (`happy`, `sad`, `crying`,
`angry`, `surprised`…) y capas de tela animadas.

## Ver la intro en el navegador

Los módulos JavaScript necesitan un servidor (no funciona abriendo el archivo directamente):

```bash
node tools/server.mjs 8080
# abre http://127.0.0.1:8080/intro/index.html
```

Parámetros útiles: `?t=100` empieza en el segundo 100, `?autoplay` arranca sin pulsar
el botón, `?showcase=jack,mushu,gajeel` muestra los modelos sueltos.

Para encadenarla con el juego, escucha el evento que se lanza al terminar o al saltar hasta el final:

```js
window.addEventListener('intro:finished', () => { /* empezar el juego */ });
```

## Volver a generar el vídeo

```bash
python3 tools/make_soundtrack.py build/soundtrack.wav   # música y efectos (numpy)
ffmpeg -i build/soundtrack.wav -b:a 160k intro/audio/intro.mp3
node tools/render-video.mjs                             # fotogramas → MP4 (ffmpeg + Playwright)
```

`render-video.mjs` renderiza por tramos de 10 s en `build/chunks/`. Con `--only 7,8`
se repiten solo esos tramos y después se vuelve a unir el vídeo.

## Estructura

```
intro/
  index.html, css/intro.css
  js/main.js                 arranque, reproducción y modo captura
  js/engine/                 estilo toon (contornos), telas, utilidades de animación
  js/characters/             modelos 3D de todos los personajes y armas
  js/world/world.js          isla, casa de Jack, bosque, cielo, ambientes de luz
  js/fx/fx.js                partículas, magia, lluvia, portal
  js/story/intro.js          guion: escenas, cámara y textos
  js/story/overlay.js        narración, diálogos, carta y título
  fonts/, audio/, video/
tools/                       servidor local, render del vídeo y banda sonora
```

Créditos técnicos: Three.js (MIT), fuentes Fredoka, Caveat y Cinzel Decorative (SIL OFL,
licencias en `intro/fonts/`).
