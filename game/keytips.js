/* Cinta y KeyTips (secuencias Alt) de Excel para Windows en español.
   Se cargan como datos para poder corregirlas sin tocar el motor ni las misiones.

   Qué está confirmado y qué no:
   - Letras de las pestañas (Alt, O = Inicio; Alt, A = Archivo; Alt, B = Insertar; Alt, C = Disposición de página;
     Alt, U = Fórmulas; Alt, D = Datos; Alt, R = Revisar; Alt, N = Vista): confirmadas con dos fuentes.
   - Alt, O, S, O (color de relleno): sale de la página oficial de Microsoft en español.
   - El resto de letras de segundo y tercer nivel (marcadas con v: 0) NO se han podido confirmar en una fuente
     fiable del Excel en español: la propia página de Microsoft mezcla letras inglesas y españolas.
   Por eso el juego hace lo mismo que Excel: al pulsar Alt, pinta las letras encima de cada botón, y los
   diálogos nombran la pestaña y el comando, nunca las letras de segundo nivel. Si una letra está mal,
   se corrige aquí y todo el juego la usa. */
window.KEYTIPS = {
  tabs: { A: 'Archivo', O: 'Inicio', B: 'Insertar', C: 'Disposición de página', U: 'Fórmulas', D: 'Datos', R: 'Revisar', N: 'Vista' },
  ribbon: {
    O: [
      { g: 'Portapapeles', b: [{ l: 'Pegar', k: 'V', cmd: 'paste', big: 1, v: 0 }, { l: 'Cortar', k: 'X', cmd: 'cut', v: 0 }, { l: 'Copiar', k: 'C', cmd: 'copy', v: 0 }] },
      { g: 'Fuente', b: [{ l: 'N', k: '1', cmd: 'bold', cls: 'b', v: 0 }, { l: 'K', k: '2', cmd: 'italic', cls: 'i', v: 0 }, { l: 'S', k: '3', cmd: 'underline', cls: 'u', v: 0 },
        { l: 'Bordes', k: 'BB', cmd: 'borderOutside', v: 0 }, { l: 'Relleno', k: 'SO', cmd: 'fillColor', v: 1 }, { l: 'Color de fuente', k: 'FC', cmd: 'fontColor', v: 0 }] },
      { g: 'Alineación', b: [{ l: 'Izquierda', k: 'AI', cmd: 'alignL', v: 0 }, { l: 'Centrar', k: 'AC', cmd: 'alignC', v: 0 }, { l: 'Derecha', k: 'AD', cmd: 'alignR', v: 0 }] },
      { g: 'Número', b: [{ l: '%', k: 'P', cmd: 'pct', v: 0 }, { l: '000', k: 'K', cmd: 'thousands', v: 0 }, { l: ',0→,00', k: '0', cmd: 'decInc', v: 0 }, { l: ',00→,0', k: '9', cmd: 'decDec', v: 0 }] },
      { g: 'Celdas', b: [
        { l: 'Insertar', k: 'I', v: 0, menu: [{ l: 'Insertar filas de hoja', k: 'F', cmd: 'insertRow', v: 0 }, { l: 'Insertar columnas de hoja', k: 'C', cmd: 'insertCol', v: 0 }] },
        { l: 'Eliminar', k: 'E', v: 0, menu: [{ l: 'Eliminar filas de hoja', k: 'F', cmd: 'deleteRow', v: 0 }, { l: 'Eliminar columnas de hoja', k: 'C', cmd: 'deleteCol', v: 0 }] },
        { l: 'Formato', k: 'FO', v: 0, menu: [{ l: 'Autoajustar ancho de columna', k: 'A', cmd: 'autofit', v: 0 }, { l: 'Cambiar el nombre de la hoja', k: 'H', cmd: 'renameSheet', v: 0 }, { l: 'Formato de celdas…', k: 'E', cmd: 'formatCells', v: 0 }] }] },
      { g: 'Edición', b: [{ l: 'Σ Autosuma', k: 'US', cmd: 'autosum', v: 0 }] },
    ],
    B: [
      { g: 'Tablas', b: [{ l: 'Tabla', k: 'T', cmd: 'table', v: 0 }] },
      { g: 'Gráficos', b: [{ l: 'Columnas', k: 'C', cmd: 'chart', v: 0 }] },
    ],
    C: [
      { g: 'Configurar página', b: [{ l: 'Área de impresión', k: 'AI', v: 0, menu: [{ l: 'Establecer área de impresión', k: 'E', cmd: 'printArea', v: 0 }, { l: 'Borrar área de impresión', k: 'B', cmd: 'clearPrintArea', v: 0 }] }] },
    ],
    U: [
      { g: 'Auditoría de fórmulas', b: [{ l: 'Rastrear precedentes', k: 'RP', cmd: 'tracePrec', v: 0 }, { l: 'Rastrear dependientes', k: 'RD', cmd: 'traceDep', v: 0 }, { l: 'Quitar flechas', k: 'QF', cmd: 'removeArrows', v: 0 }, { l: 'Mostrar fórmulas', k: 'MF', cmd: 'showFormulas', v: 0 }] },
    ],
    D: [
      { g: 'Ordenar y filtrar', b: [{ l: 'Ordenar A→Z', k: 'OA', cmd: 'sortAsc', v: 0 }, { l: 'Ordenar Z→A', k: 'OD', cmd: 'sortDesc', v: 0 }, { l: 'Filtro', k: 'F', cmd: 'filter', v: 0 }] },
      { g: 'Previsión', b: [{ l: 'Análisis de hipótesis', k: 'AH', v: 0, menu: [{ l: 'Tabla de datos…', k: 'T', cmd: 'dataTable', v: 0 }] }] },
      { g: 'Esquema', b: [{ l: 'Agrupar', k: 'G', cmd: 'group', v: 0 }, { l: 'Desagrupar', k: 'U', cmd: 'ungroup', v: 0 }, { l: 'Ocultar detalle', k: 'H', cmd: 'collapse', v: 0 }, { l: 'Mostrar detalle', k: 'J', cmd: 'expand', v: 0 }] },
    ],
    R: [
      { g: 'Notas', b: [{ l: 'Nueva nota', k: 'NN', cmd: 'note', v: 0 }] },
    ],
    N: [
      { g: 'Mostrar', b: [{ l: 'Líneas de cuadrícula', k: 'LC', cmd: 'gridlines', v: 0 }] },
      { g: 'Ventana', b: [{ l: 'Inmovilizar', k: 'I', v: 0, menu: [{ l: 'Inmovilizar paneles', k: 'P', cmd: 'freeze', v: 0 }, { l: 'Inmovilizar fila superior', k: 'F', cmd: 'freezeRow', v: 0 }, { l: 'Inmovilizar primera columna', k: 'C', cmd: 'freezeCol', v: 0 }] }] },
    ],
    A: [],
  },
};
