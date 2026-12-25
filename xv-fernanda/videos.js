// De dónde salen los videos. Para publicar: cambiar "base" por la dirección de R2.
window.VIDEOS = {
  base: 'videos/',
  capitulos: [
    ['Preparativos', 87],
    ['Llegada a la iglesia', 68],
    ['Ceremonia religiosa', 940],
    ['Salida de misa', 116],
    ['Recepción', 212],
    ['Vals', 299],
    ['Convivencia con la familia', 199],
    ['Brindis', 238],
    ['Baile con chambelanes', 202],
    ['La última muñeca', 321],
    ['El pastel', 62],
    ['La fiesta', 665],
    ['Baile sorpresa', 386]
  ].map(([titulo, seg], i) => {
    const n = String(i + 1).padStart(2, '0');
    return { id: 'cap' + n, n, titulo, seg, archivo: 'cap' + n + '.mp4', foto: 'img/cap' + n + '.jpg' };
  }),
  extras: [
    { id: 'highlight', titulo: 'Highlight', seg: 166, archivo: 'highlight.mp4', foto: 'img/cap06.jpg' },
    { id: 'vertical', titulo: 'Highlight vertical para celular', seg: 166, archivo: 'vertical.mp4', foto: 'img/cap04.jpg' }
  ]
};
