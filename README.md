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

## Plan para el examen MO-230
Los 10 días están alineados con el examen **MO-230 · Microsoft Office Specialist: Excel for Business Finance Associate**
(temario oficial: preparar datos financieros, análisis financiero, préstamos e inversiones y previsiones). Desde el menú,
«Plan MO-230» muestra el calendario (una sesión por día laborable del 18 de diciembre al 5 de enero, sin sesión el 22),
qué parte del temario cubre cada día y qué conviene repasar en Excel real porque el juego no lo simula
(Power Query, validación de datos, protección, Hoja de previsión, Buscar objetivo, bonos…).

| Sesión | Día del juego | Temario MO-230 | Fórmulas nuevas |
|---|---|---|---|
| vie 18 dic | 1 · Escritorio sin ratón | Preparar datos: moverse, importar/exportar | |
| lun 21 dic | 2 · Comps al amanecer | Limpiar y rellenar datos | |
| mié 23 dic | 3 · Azul banca | Formato coherente y presentación | |
| jue 24 dic | 4 · Almuerzo en la mesa | Análisis con fórmulas | SUMAR.SI, CONTAR.SI, BUSCARX |
| lun 28 dic | 5 · El modelo operativo | Limpiar filas/columnas; análisis horizontal y vertical | |
| mar 29 dic | 6 · El balance no cuadra | Auditoría, ratios, presupuesto contra real | SI con ABS para marcar desviaciones |
| mié 30 dic | 7 · El data room | Ordenar, filtrar, texto e integridad de datos | ESPACIOS, MAYUSC, IZQUIERDA, DERECHA, CONTARA, CONTAR.BLANCO |
| jue 31 dic | 8 · La DCF de medianoche | Préstamos, inversiones y análisis Y si | PAGO, PAGOINT, PAGOPRIN, NPER, VF, VA, VNA, TIR |
| lun 4 ene | 9 · El pitch book | Proyecciones de crecimiento y gráficos | |
| mar 5 ene | 10 · Los comentarios del MD | Simulacro final | |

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
- `game/days.js`: los 10 días (escenas, lección, drills, misión, café), su fecha y temario MO-230 (`EXAMEN`, `mo230`) y los finales.
- `game/game.js`: flujo de fases, chat, pistas, puntuación, repaso ponderado, bloqueo del ratón y guardado.
- `game/personajes/`: personajes SVG.
