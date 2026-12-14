# NO MOUSE: IB Analyst

Videojuego narrativo para aprender atajos de teclado de **Excel para Windows en español** sin tocar el ratón.
Eres 1st Year Analyst en Bastida & Llorente Partners (M&A) y tu primer día gira alrededor del Proyecto Porra:
la compra de Churros Ferrán S.A.

## Cómo jugar
Abre `index.html` en Chrome o Edge (sin servidor: es HTML + JS estático). Haz un clic para dar foco a la
página y a partir de ahí todo es teclado. Los clics sobre la hoja se bloquean y cuentan como «intentos de ratón».

- `F1` pista (3 niveles; los dos últimos restan puntos) · `Mayús+F1` pausa · suelta `Alt` para ver las KeyTips.
- El progreso se guarda en el navegador (localStorage).

## Atajos y navegador
El juego enseña los atajos del Excel en español (Ctrl+N negrita, Ctrl+J rellenar abajo, Ctrl+D a la derecha,
Ctrl+E seleccionar, Ctrl+G guardar, Ctrl+I ir a, Ctrl+L reemplazar, Alt, O = Inicio, `=SUMA(…;…)` con coma decimal).
Las combinaciones con Ctrl/Mayús se leen por tecla física (`event.code`), así que funcionan con teclado español o inglés.

Algunos atajos los reserva el navegador y no llegan a la página en una pestaña normal:

| Excel | Qué pasa | En el juego |
|---|---|---|
| Ctrl+N (negrita) | Ventana nueva | Ctrl+2 (Excel también lo acepta). En pantalla completa con Keyboard Lock, Ctrl+N funciona |
| Ctrl+AvPág / RePág | Cambia de pestaña | Ctrl+Alt+AvPág / RePág, o Ctrl+AvPág en pantalla completa |

Las KeyTips de segundo nivel de la cinta en español están en `game/keytips.js`; las marcadas
`verificado: false` hay que comprobarlas en un Excel en español real. Ningún objetivo depende solo de ellas.

## Estructura
- `game/engine.js` — motor de hoja: fórmulas en español, selección, modos Listo/Introducir/Modificar/Señalar, F4, diálogos, KeyTips.
- `game/levels.js` — prólogo, 7 capítulos y finales (datos + validación de objetivos).
- `game/game.js` — escenas, chat, pistas, puntuación, bloqueo del ratón y guardado.
- `game/personajes/` — personajes SVG.
