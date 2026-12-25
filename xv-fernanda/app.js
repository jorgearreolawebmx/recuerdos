const { base, capitulos, extras } = window.VIDEOS;
const todos = [...capitulos, ...extras];
const $ = id => document.getElementById(id);
const video = $('video'), caja = $('reproductor'), barra = $('barra'), aviso = $('aviso');
const tramos = $('tramos'), globo = $('globo'), lista = $('lista');
// Los capítulos forman una sola línea de tiempo: aquí empieza cada uno.
const inicios = [];
const TOTAL = capitulos.reduce((suma, c) => (inicios.push(suma), suma + c.seg), 0);
let pendiente = 0;
let actual = null, velocidad = 1, arrastrando = false, relojAviso, relojToque, ultimoToque = 0;

const reloj = s => {
  s = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
};
const avisar = texto => {
  aviso.textContent = texto;
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => (aviso.textContent = ''), 900);
};

function cargar(v, { desde = 0, reproducir = true } = {}) {
  actual = v;
  video.src = base + v.archivo + (desde ? `#t=${desde.toFixed(1)}` : '');
  video.poster = v.foto;
  video.defaultPlaybackRate = video.playbackRate = velocidad;
  $('titulo').textContent = v.n ? `${v.n} · ${v.titulo}` : v.titulo;
  pendiente = desde;
  const i = capitulos.indexOf(v);
  dibujarTramos();
  pintar();
  $('segmento').hidden = i < 0;
  $('segmento').textContent = i < 0 ? '' : `${v.n} · ${v.titulo} ▾`;
  lista.querySelectorAll('button').forEach((b, n) => b.setAttribute('aria-current', n === i));
  $('anterior').disabled = i <= 0;
  $('siguiente').disabled = i < 0 || i === capitulos.length - 1;
  document.querySelectorAll('.rejilla a').forEach(a => a.setAttribute('aria-current', a.hash === '#' + v.id));
  history.replaceState(null, '', '#' + v.id);
  if (reproducir) video.play().catch(() => {});
}

const alternar = () => (video.paused ? video.play().catch(() => {}) : video.pause());
const duracion = () => video.duration || actual.seg;

const enCapitulos = () => capitulos.indexOf(actual) >= 0;
const local = () => (video.readyState ? video.currentTime : pendiente);
const posicion = () => (enCapitulos() ? inicios[capitulos.indexOf(actual)] + local() : local());
const largo = () => (enCapitulos() ? TOTAL : duracion());
const indiceEn = t => Math.max(0, inicios.findLastIndex(ini => ini <= t));

// Ir a cualquier punto de la línea de tiempo, cambiando de archivo si hace falta.
function irA(t, seguir = !video.paused) {
  t = Math.max(0, Math.min(t, largo() - 0.5));
  if (enCapitulos()) {
    const c = capitulos[indiceEn(t)];
    t -= inicios[indiceEn(t)];
    if (c !== actual) return cargar(c, { desde: t, reproducir: seguir });
  }
  if (video.readyState) video.currentTime = t;
  else cargar(actual, { desde: t, reproducir: seguir });
  if (seguir) video.play().catch(() => {});
}

function saltar(seg) {
  avisar((seg > 0 ? '+' : '−') + (Math.abs(seg) >= 60 ? Math.abs(seg) / 60 + ' min' : Math.abs(seg) + ' s'));
  irA(posicion() + seg);
}

function dibujarTramos() {
  const partes = enCapitulos() ? capitulos : [actual];
  tramos.replaceChildren(...partes.map(p => {
    const tramo = document.createElement('span');
    tramo.style.flexGrow = p.seg;
    tramo.append(document.createElement('i'));
    return tramo;
  }));
}

function pintar(t = posicion()) {
  barra.max = largo();
  barra.value = t;
  $('ahora').textContent = reloj(t);
  $('total').textContent = reloj(largo());
  [...tramos.children].forEach((tramo, n) => {
    const ini = enCapitulos() ? inicios[n] : 0, seg = enCapitulos() ? capitulos[n].seg : largo();
    tramo.firstChild.style.width = Math.max(0, Math.min(1, (t - ini) / seg)) * 100 + '%';
  });
}

// Globo con el nombre del segmento bajo el dedo o el cursor.
function mostrarGlobo(t) {
  const c = enCapitulos() ? capitulos[indiceEn(t)] : null;
  globo.textContent = (c ? `${c.n} · ${c.titulo} · ` : '') + reloj(t);
  globo.hidden = false;
  const ancho = $('pista').clientWidth, mitad = globo.offsetWidth / 2;
  globo.style.left = Math.max(mitad, Math.min(ancho - mitad, (t / largo()) * ancho)) + 'px';
}

const abrirLista = abierta => {
  lista.hidden = !abierta;
  $('segmento').setAttribute('aria-expanded', abierta);
  if (abierta) lista.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
};
capitulos.forEach((c, n) => {
  const li = document.createElement('li'), b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = `<b>${c.n}</b><span>${c.titulo}</span><small>${reloj(inicios[n])}</small>`;
  b.onclick = () => {
    abrirLista(false);
    irA(inicios[n], true);
  };
  li.append(b);
  lista.append(li);
});

function cambiarVelocidad(v) {
  velocidad = v;
  video.defaultPlaybackRate = video.playbackRate = v;
  document.querySelectorAll('[data-vel]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.vel === v));
  avisar('x' + v);
}

const paso = d => {
  const i = capitulos.indexOf(actual) + d;
  if (actual.n && capitulos[i]) cargar(capitulos[i]);
};

function pantalla() {
  if (document.fullscreenElement) return document.exitFullscreen();
  if (caja.classList.contains('completa')) return caja.classList.remove('completa');
  if (caja.requestFullscreen) caja.requestFullscreen().catch(() => caja.classList.add('completa'));
  else caja.classList.add('completa');
}

for (const [lista, items] of [[$('capitulos'), capitulos], [$('extras'), extras]]) {
  for (const v of items) {
    const li = document.createElement('li');
    li.innerHTML = `<a href="#${v.id}"><img src="${v.foto}" alt="" loading="lazy" width="640" height="360">${v.n ? `<b>${v.n}</b>` : ''}<span>${v.titulo}</span><small>${reloj(v.seg)}</small></a>`;
    li.firstChild.addEventListener('click', e => {
      e.preventDefault();
      cargar(v);
      caja.scrollIntoView({ behavior: 'smooth' });
    });
    lista.append(li);
  }
}

$('play').onclick = $('grande').onclick = alternar;
$('anterior').onclick = () => paso(-1);
$('siguiente').onclick = () => paso(1);
$('pantalla').onclick = pantalla;
$('sonido').onclick = () => (video.muted = !video.muted);
document.querySelectorAll('[data-salto]').forEach(b => (b.onclick = () => saltar(+b.dataset.salto)));
document.querySelectorAll('[data-vel]').forEach(b => (b.onclick = () => cambiarVelocidad(+b.dataset.vel)));

// Un toque: pausa. Doble toque en un lado: 10 segundos.
video.addEventListener('click', e => {
  const ahora = Date.now(), r = video.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
  clearTimeout(relojToque);
  if (ahora - ultimoToque < 300 && (x < 0.4 || x > 0.6)) saltar(x < 0.5 ? -10 : 10);
  else relojToque = setTimeout(alternar, 300);
  ultimoToque = ahora;
});

$('segmento').onclick = () => abrirLista(lista.hidden);
document.addEventListener('click', e => {
  if (!lista.hidden && !lista.contains(e.target) && e.target !== $('segmento')) abrirLista(false);
});

barra.addEventListener('input', () => {
  arrastrando = true;
  pintar(+barra.value);
  mostrarGlobo(+barra.value);
});
barra.addEventListener('change', () => {
  arrastrando = false;
  globo.hidden = true;
  irA(+barra.value);
});
barra.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || arrastrando) return;
  const r = barra.getBoundingClientRect();
  mostrarGlobo(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * largo());
});
barra.addEventListener('pointerleave', () => (globo.hidden = true));

video.addEventListener('timeupdate', () => {
  if (!arrastrando && video.readyState) pintar();
});
video.addEventListener('loadedmetadata', () => pintar());
for (const ev of ['play', 'pause', 'emptied']) {
  video.addEventListener(ev, () => {
    const andando = !video.paused;
    caja.classList.toggle('andando', andando);
    $('ico-play').setAttribute('d', andando ? 'M6 5h4v14H6zm8 0h4v14h-4z' : 'M8 5v14l11-7z');
    $('play').setAttribute('aria-label', andando ? 'Pausar' : 'Reproducir');
  });
}
video.addEventListener('volumechange', () => {
  $('sonido').setAttribute('aria-pressed', video.muted);
  $('sonido').style.opacity = video.muted ? 0.4 : 1;
});
video.addEventListener('ended', () => paso(1));
video.addEventListener('error', () => {
  clearTimeout(relojAviso);
  aviso.textContent = 'No se pudo cargar este video';
});

document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (e.target.matches('input') && k.startsWith('arrow')) return;
  if (e.target.matches('button, a') && (k === ' ' || k === 'enter')) return;
  const vels = [1, 1.5, 2, 3], i = vels.indexOf(velocidad);
  const accion = {
    ' ': alternar, k: alternar,
    arrowleft: () => saltar(-10), arrowright: () => saltar(10),
    j: () => saltar(-60), l: () => saltar(60),
    f: pantalla, m: () => (video.muted = !video.muted),
    '<': () => cambiarVelocidad(vels[Math.max(0, i - 1)]),
    '>': () => cambiarVelocidad(vels[Math.min(vels.length - 1, i + 1)]),
    escape: () => (lista.hidden ? caja.classList.remove('completa') : abrirLista(false))
  }[k];
  if (accion) {
    e.preventDefault();
    accion();
  }
});

const delEnlace = () => todos.find(v => '#' + v.id === location.hash);
addEventListener('hashchange', () => delEnlace() && cargar(delEnlace(), { reproducir: false }));
cargar(delEnlace() || capitulos[0], { reproducir: false });
