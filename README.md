# NO MOUSE: IB Analyst

Videojuego narrativo para aprender atajos de teclado de **Excel para Windows en español** sin tocar el ratón.
Eres 1st Year Analyst en Bastida & Llorente Partners (M&A). Durante dos semanas trabajas en el Proyecto Porra,
la compra de Churros Ferrán S.A., y alguien te ha escondido el ratón.

## Cómo jugar
Abre `index.html` en Chrome o Edge (sin servidor: es HTML + JS estático). Haz un clic para dar foco a la
página y a partir de ahí todo es teclado. Los clics sobre la hoja se bloquean y cuentan como «intentos de ratón».

Hay **10 días** (uno por día laborable, unos 15-20 minutos cada uno). El Día 1 es lo básico y se puede saltar desde el menú. Cada día sigue el mismo ritmo:

1. **Encargo**: la escena del día.
2. **Lección**: cada atajo nuevo una vez, con las teclas a la vista.
3. **Drills de Marta**: tres rondas sobre hojas generadas al azar (guiada, sin pista y contrarreloj).
4. **Misión**: el trabajo real del deal, con pistas en tres niveles.
5. **Café de las seis**: repaso de todo lo aprendido; los atajos que más fallas salen más.
6. **Cierre**: puntuación, atajos a repasar y pista de la trama.

El Día 10 no tiene lección: es un repaso largo y la misión final contra reloj. Desde «Elegir día», la tecla
`H` abre las **horas extra** de un día terminado (contrarreloj contra Kevin). «Repaso libre» mezcla todos los
atajos desbloqueados.

- `F1` pista · `Mayús+F1` pausa (permite saltar un reto) · suelta `Alt` para ver las KeyTips.
- El progreso se guarda en el navegador (localStorage) al acabar cada fase.

## Atajos y navegador
El juego enseña los atajos del Excel en español: Ctrl+N negrita, Ctrl+K cursiva, Ctrl+E seleccionar,
Ctrl+J rellenar abajo, Ctrl+D a la derecha, Ctrl+G guardar, Ctrl+I/F5 ir a, Ctrl+B buscar, Ctrl+L reemplazar,
Ctrl+º ver fórmulas, Ctrl+[ / Ctrl+] precedentes y dependientes, Ctrl+Mayús+L filtros, Ctrl+Alt+V pegado especial,
Alt+= autosuma, Mayús+F3 insertar función, Alt+Mayús+→ agrupar, Alt+F1 gráfico, Mayús+F2 nota, Mayús+F11 hoja nueva,
F4 para referencias y para repetir. Fórmulas con `;` y coma decimal (`=SUMA(B4:B9)`).
Las combinaciones se leen por tecla física (`event.code`), así que funcionan con teclado español o inglés.

Algunos atajos los reserva el navegador y no llegan a la página en una pestaña normal:

| Excel | Qué pasa | En el juego |
|---|---|---|
| Ctrl+N (negrita) | Ventana nueva | Ctrl+2 (Excel también lo acepta). En pantalla completa con Keyboard Lock, Ctrl+N funciona |
| Ctrl+T (crear tabla) | Pestaña nueva | Alt, B → Tabla. En pantalla completa, Ctrl+T funciona |
| Ctrl+Espacio (seleccionar columna) | En Ubuntu/Linux con IBus, Chrome entrega la tecla como «Unidentified» | El juego lee la tecla física (`event.code`), así que funciona igual. Solo si IBus la usa para cambiar de idioma hay que quitar `<Control>space` en `ibus-setup` |
| Ctrl+AvPág / RePág | Cambia de pestaña | Ctrl+Alt+AvPág / RePág, o Ctrl+AvPág en pantalla completa |

### KeyTips de la cinta
Las letras de las pestañas están confirmadas (Alt, A Archivo · O Inicio · B Insertar · C Disposición de página ·
U Fórmulas · D Datos · R Revisar · N Vista), igual que Alt, O, S, O (color de relleno). Las letras de segundo y
tercer nivel no se han podido confirmar en una fuente fiable del Excel en español: la página oficial de Microsoft
mezcla letras inglesas y españolas. Por eso el juego hace lo mismo que Excel: al pulsar Alt pinta las letras sobre
cada botón, y los textos nombran la pestaña y el comando, nunca las letras de segundo nivel. Si alguna letra no
coincide con tu Excel, se corrige en `game/keytips.js` y todo el juego la usa.

## Estructura
- `game/engine.js`: motor de hoja (fórmulas en español, selección, modos, F4, diálogos, KeyTips, tablas, filtros,
  esquema, paneles inmovilizados, gráficos, tabla de datos).
- `game/keytips.js`: cinta y KeyTips.
- `game/drills.js`: biblioteca de drills (cada uno genera una hoja distinta en cada repetición).
- `game/days.js`: los 10 días (escenas, lección, drills, misión, café) y los finales.
- `game/game.js`: flujo de fases, chat, pistas, puntuación, repaso ponderado, bloqueo del ratón y guardado.
- `game/personajes/`: personajes SVG.
