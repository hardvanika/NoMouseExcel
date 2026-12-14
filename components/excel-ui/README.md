# Hoja de Excel para NO MOUSE: IB Analyst

Componente HTML/CSS/JS sin dependencias que reproduce la ventana de **Excel en español** (Windows, Microsoft 365): barra de título con barra de acceso rápido, cinta de opciones con KeyTips (Alt), cuadro de nombres, barra de fórmulas, encabezados de fila y columna, cuadrícula, borde de selección con controlador de relleno, pestañas de hoja, barra de estado (Promedio / Recuento / Suma) y zoom.

Los iconos de la cinta son los **Fluent UI System Icons** de Microsoft (licencia MIT, `@fluentui/svg-icons`), el mismo sistema de iconos que usa Office. Los de negrita, cursiva y subrayado son las letras N, K y S de Excel en español. El logotipo de la barra de título es propio: no se usa el logotipo de Excel.

## Archivos

| Archivo | Qué es |
|---|---|
| `excel-sheet.css` | Estilos, todos bajo la clase `.xl` |
| `excel-sheet.js` | Componente: expone `window.NoMouseExcel` |
| `excel-icons.js` | Iconos Fluent (MIT) en línea; cárgalo antes de `excel-sheet.js` |
| `index.html` | Demo con un modelo DCF de ejemplo (4 hojas) |

## Uso

```html
<link rel="stylesheet" href="excel-sheet.css">
<div id="app" style="height:100vh"></div>
<script src="excel-icons.js"></script>
<script src="excel-sheet.js"></script>
<script>
  const xl = NoMouseExcel.create(document.getElementById('app'), {
    fileName: 'Atlas_DCF.xlsx',
    sheets: [{ name: 'DCF', cells: { B2: 'Ingresos', C2: { v: 1250, s: { color: '#0000ff', fmt: 'number', dec: 1 } }, C3: '=C2*1,08' } }],
    select: 'C2',
  });
  xl.on('command', e => console.log(e.name, e.via));   // 'bold', 'fillDown'…
</script>
```

### Opciones de `create`

| Opción | Por defecto | Notas |
|---|---|---|
| `fileName`, `user` | `Libro1.xlsx`, `AN` | Título y avatar |
| `rows`, `cols`, `colWidth` | 100, 26, 72 | Tamaño de la cuadrícula |
| `sheets` | una hoja vacía | `{ name, cells, colWidths: { B: 200 }, color, gridlines }` |
| `activeSheet`, `select` | 0, `'A1'` | Hoja y rango inicial |
| `keyboard` | `true` | `false` = el juego gestiona todas las teclas |
| `blockMouse` | `true` | Bloquea clic, doble clic, menú contextual y rueda |
| `mouseMessages` | 5 frases | Avisos que rotan al usar el ratón |
| `shortcutSet` | `'es'` | `'es'` = Excel en español, `'en'` = Excel en inglés |
| `locale` | `'es-ES'` | Coma decimal, `;` como separador de argumentos |
| `zoom`, `ribbonTab` | 100, `'home'` | |

### Celdas

`cells` acepta texto, número, fórmula (`'=SUMA(C6:C9)'`) u objeto `{ v, f, s }`.
Estilo `s`: `b`, `i`, `u`, `x` (tachado), `color`, `fill`, `align` (`l`/`c`/`r`), `indent`, `bb`/`bt` (borde inferior/superior), `fmt` (`general`, `number`, `currency`, `percent`, `multiple`) y `dec`.
Fórmulas: `+ - * / ^ %`, referencias (también con `$`) y `SUMA`, `PROMEDIO`, `MIN`, `MAX`, `CONTAR` (y sus nombres en inglés).

### API

`on(evento, fn)`, `off`, `focus()`, `addKeyHook(fn)` (si devuelve `false`, cancela el comportamiento por defecto de esa tecla), `getCell('C6')`, `setCell('C6', valor, estilo)`, `setCells({...})`, `select('C6:H6', 'C6')`, `getSelection()`, `activateSheet(i | nombre)`, `getSheets()`, `run('bold')`, `registerCommand(nombre, fn)`, `setZoom(n)`, `toast(texto, subtítulo)`, `setRibbonTab(id)`, `setKeyTips(0|1|2)`, `getMode()`, `mouseAttempts()`, `setBlockMouse(bool)`, `setKeyboard(bool)`, `exportSheet(i)`, `destroy()`.

### Eventos

`key` (cada tecla, con `combo` tipo `'Ctrl+Shift+4'`), `selection`, `command` (`{ name, via: 'shortcut'|'keytip'|'api', implemented, range }`), `editstart`, `editinput`, `commit`, `editcancel`, `sheet`, `tab`, `keytips`, `zoom`, `mouse`, `focus`, `blur`.

Los comandos sin efecto visual en la demo (Buscar, Ir a, Formato de celdas…) muestran un aviso y emiten `command` con `implemented: false`, para que el juego los use como objetivo.

## Atajos incluidos (Excel en español)

Comprobados con la página oficial de Microsoft en español (“Métodos abreviados de teclado de Excel”, distribución de teclado de España) y con guías en español.

| Acción | Atajo |
|---|---|
| Negrita / Cursiva / Subrayado / Tachado | Ctrl+N o Ctrl+2 · Ctrl+K o Ctrl+3 · Ctrl+S o Ctrl+4 · Ctrl+5 |
| Seleccionar todo | Ctrl+E o Ctrl+Mayús+Espacio |
| Columna / fila entera | Ctrl+Espacio · Mayús+Espacio |
| Rellenar hacia abajo / derecha | Ctrl+J · Ctrl+D |
| Copiar, cortar, pegar, deshacer, rehacer | Ctrl+C, Ctrl+X, Ctrl+V, Ctrl+Z, Ctrl+Y |
| Guardar · Buscar · Reemplazar · Ir a | Ctrl+G · Ctrl+B · Ctrl+L · Ctrl+I o F5 (evento) |
| Formato Número / Moneda / Porcentaje / General | Ctrl+Mayús+! · Ctrl+Mayús+$ · Ctrl+Mayús+% · Ctrl+Mayús+~ |
| Formato de celdas | Ctrl+1 (evento) |
| Autosuma | Alt+= (inserta `=SUMA(…)`) |
| Moverse / saltar al borde de datos | Flechas · Ctrl+flecha (con Mayús, extiende) |
| Inicio de fila / A1 / última celda usada | Inicio · Ctrl+Inicio · Ctrl+Fin |
| Hoja siguiente / anterior | Ctrl+Av Pág · Ctrl+Re Pág |
| Editar celda / cancelar / confirmar | F2 · Esc · Entrar, Tab, Mayús+Entrar, Ctrl+Entrar |
| Selección extendida | F8 |
| Nueva hoja | Mayús+F11 |
| Mostrar fórmulas | Ctrl+` (acento grave) |
| Contraer cinta | Ctrl+F1 |
| Zoom | Ctrl+Alt+= · Ctrl+Alt+- |
| KeyTips | Alt o F10, y después la letra |

**Pestañas con Alt (comprobadas):** Archivo A · Inicio O · Insertar B · Disposición de página C · Fórmulas U · Datos D · Revisar R · Vista N.
**Pendiente de comprobar en un Excel en español:** Ayuda (puesto como Y) y la mayoría de letras de segundo nivel. Están comprobadas Alt, O, B (Bordes), Alt, O, S (Color de relleno), Alt, O, A, C (Centrar) y, en Vista, L (Normal), P (Diseño de página), I (Salto de página). El resto se cambia en el array `RIBBON` de `excel-sheet.js`.

## Límites del navegador

Chrome y Edge no dejan que una página capture **Ctrl+N** (nueva ventana), Ctrl+T, Ctrl+W ni Ctrl+Tab; Ctrl+Av Pág / Re Pág tampoco llega a una página dentro de un iframe. Por eso la negrita funciona también con **Ctrl+2**. En pantalla completa, la Keyboard Lock API (`navigator.keyboard.lock()`) de Chrome sí permite capturarlas: conviene que el juego ofrezca un modo de pantalla completa.
