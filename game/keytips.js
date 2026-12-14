/* Árbol de KeyTips (secuencias Alt) de Excel para Windows en español.
   Se carga como datos para poder corregirlo sin tocar el motor.
   - Las letras de las pestañas están confirmadas (Alt, O = Inicio; Alt, A = Archivo; ...).
   - Dentro de Inicio, "verificado: false" marca las letras que no hemos podido confirmar en una
     fuente fiable del Excel en español. El juego las acepta, pero ningún objetivo depende solo
     de ellas: siempre hay una ruta confirmada (Ctrl+1, Ctrl+Mayús+…).
   - "SO" (color de relleno) sale de la página oficial de Microsoft en español (ALT+O, S, O). */
window.KEYTIPS = {
  tabs: { A: 'Archivo', O: 'Inicio', B: 'Insertar', C: 'Disposición de página', U: 'Fórmulas', D: 'Datos', R: 'Revisar', N: 'Vista' },
  O: {
    '0': { cmd: 'decInc', label: 'Aumentar decimales', verificado: false },
    '9': { cmd: 'decDec', label: 'Disminuir decimales', verificado: false },
    'FC': { cmd: 'fontColor', label: 'Color de fuente', verificado: false },
    'SO': { cmd: 'fillColor', label: 'Color de relleno', verificado: true },
    'BB': { cmd: 'borderOutside', label: 'Bordes', verificado: false },
  },
};
