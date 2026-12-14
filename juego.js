// Lógica del juego Snake clásico
const lienzo = document.getElementById('tablero');
const contexto = lienzo.getContext('2d');
const elementoPuntos = document.getElementById('puntos');
const elementoRecord = document.getElementById('record');
const elementoNivel = document.getElementById('nivel');
const elementoMensaje = document.getElementById('mensaje');
const botonJugar = document.getElementById('jugar');
const botonPausa = document.getElementById('pausa');
const botonSonido = document.getElementById('sonido');

const casillas = 20;
const tamanoCasilla = lienzo.width / casillas;
const direcciones = {
  arriba: { x: 0, y: -1 },
  abajo: { x: 0, y: 1 },
  izquierda: { x: -1, y: 0 },
  derecha: { x: 1, y: 0 }
};

let serpiente;
let direccion;
let siguienteDireccion;
let manzana;
let puntos;
let nivel;
let temporizador = null;
let enMarcha = false;
let enPausa = false;
let record = Number(localStorage.getItem('snake-clasico-record') || 0);
elementoRecord.textContent = record;

// Mejoras: manzana dorada, obstáculos, color y sonido
let manzanaDorada = null;
let finManzanaDorada = 0;
let manzanasComidas = 0;
let obstaculos = [];
const tonos = { morado: 262, verde: 140, azul: 200, rosa: 330 };
let colorElegido = localStorage.getItem('snake-clasico-color') || 'morado';
if (!tonos[colorElegido]) colorElegido = 'morado';
let sonidoActivado = localStorage.getItem('snake-clasico-sonido') !== 'no';
let contextoAudio = null;

function actualizarOpciones() {
  document.querySelectorAll('[data-color]').forEach(boton => {
    boton.classList.toggle('elegido', boton.dataset.color === colorElegido);
  });
  botonSonido.textContent = sonidoActivado ? '🔊 Sonido' : '🔇 Silencio';
  botonSonido.setAttribute('aria-pressed', String(sonidoActivado));
}

function sonar(frecuencia, duracion = 0.09) {
  if (!sonidoActivado) return;
  try {
    contextoAudio = contextoAudio || new (window.AudioContext || window.webkitAudioContext)();
    const oscilador = contextoAudio.createOscillator();
    const volumen = contextoAudio.createGain();
    oscilador.frequency.value = frecuencia;
    volumen.gain.setValueAtTime(0.08, contextoAudio.currentTime);
    volumen.gain.exponentialRampToValueAtTime(0.001, contextoAudio.currentTime + duracion);
    oscilador.connect(volumen).connect(contextoAudio.destination);
    oscilador.start();
    oscilador.stop(contextoAudio.currentTime + duracion);
  } catch (error) { /* El juego sigue aunque el navegador bloquee el sonido */ }
}

function casillaLibre(casilla) {
  return !serpiente.some(parte => parte.x === casilla.x && parte.y === casilla.y)
    && !(manzana && manzana.x === casilla.x && manzana.y === casilla.y)
    && !(manzanaDorada && manzanaDorada.x === casilla.x && manzanaDorada.y === casilla.y)
    && !obstaculos.some(parte => parte.x === casilla.x && parte.y === casilla.y);
}

function casillaLibreAlAzar() {
  let casilla;
  do {
    casilla = { x: Math.floor(Math.random() * casillas), y: Math.floor(Math.random() * casillas) };
  } while (!casillaLibre(casilla));
  return casilla;
}

// Desde el nivel 3 aparecen piedras que hay que esquivar
function colocarObstaculos() {
  obstaculos = [];
  const cantidad = Math.min(12, Math.max(0, (nivel - 2) * 3));
  for (let i = 0; i < cantidad; i++) {
    let casilla;
    do { casilla = casillaLibreAlAzar(); }
    while (Math.abs(casilla.x - serpiente[0].x) + Math.abs(casilla.y - serpiente[0].y) < 5);
    obstaculos.push(casilla);
  }
}

// Coloca la manzana en una casilla libre al azar
function colocarManzana() {
  manzana = casillaLibreAlAzar();
}

// Deja la partida como al principio
function reiniciarPartida() {
  serpiente = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 }
  ];
  direccion = direcciones.derecha;
  siguienteDireccion = direcciones.derecha;
  puntos = 0;
  nivel = 1;
  manzanasComidas = 0;
  manzanaDorada = null;
  obstaculos = [];
  colocarManzana();
  actualizarMarcador();
  dibujar();
}

function actualizarMarcador() {
  elementoPuntos.textContent = puntos;
  elementoRecord.textContent = record;
  elementoNivel.textContent = nivel;
}

// Milisegundos entre movimientos: cuanto menor, más rápido va la serpiente
function velocidad() {
  return Math.max(70, 170 - (nivel - 1) * 15);
}

function programarMovimientos() {
  clearInterval(temporizador);
  if (enMarcha && !enPausa) temporizador = setInterval(mover, velocidad());
}

function jugar() {
  if (!enMarcha) reiniciarPartida();
  enMarcha = true;
  enPausa = false;
  elementoMensaje.textContent = '¡A comer manzanas! 🍎';
  botonJugar.textContent = '↻ Reiniciar';
  programarMovimientos();
}

function empezarDeNuevo() {
  enMarcha = false;
  enPausa = false;
  reiniciarPartida();
  jugar();
}

function alternarPausa() {
  if (!enMarcha) {
    jugar();
    return;
  }
  enPausa = !enPausa;
  elementoMensaje.textContent = enPausa ? 'Pausa. Pulsa Espacio para seguir.' : '¡Seguimos!';
  botonPausa.textContent = enPausa ? '▶ Seguir' : '⏸ Pausa';
  programarMovimientos();
}

function finDelJuego() {
  sonar(140, 0.25);
  enMarcha = false;
  enPausa = false;
  clearInterval(temporizador);
  if (puntos > record) {
    record = puntos;
    localStorage.setItem('snake-clasico-record', String(record));
  }
  actualizarMarcador();
  elementoMensaje.textContent = `Fin del juego. Has hecho ${puntos} puntos. Pulsa «Jugar otra vez».`;
  botonJugar.textContent = '▶ Jugar otra vez';
  botonPausa.textContent = '⏸ Pausa';
  dibujar(true);
}

// Avanza la serpiente una casilla
function mover() {
  direccion = siguienteDireccion;
  const cabeza = {
    x: serpiente[0].x + direccion.x,
    y: serpiente[0].y + direccion.y
  };

  const chocaConLaPared = cabeza.x < 0 || cabeza.y < 0 || cabeza.x >= casillas || cabeza.y >= casillas;
  const vaAComer = cabeza.x === manzana.x && cabeza.y === manzana.y;
  const vaAComerDorada = manzanaDorada && cabeza.x === manzanaDorada.x && cabeza.y === manzanaDorada.y;
  const cuerpoAComprobar = (vaAComer || vaAComerDorada) ? serpiente : serpiente.slice(0, -1);
  const chocaConsigoMisma = cuerpoAComprobar.some(parte => parte.x === cabeza.x && parte.y === cabeza.y);
  const chocaConObstaculo = obstaculos.some(parte => parte.x === cabeza.x && parte.y === cabeza.y);

  if (manzanaDorada && Date.now() > finManzanaDorada) manzanaDorada = null;

  if (chocaConLaPared || chocaConsigoMisma || chocaConObstaculo) {
    finDelJuego();
    return;
  }

  serpiente.unshift(cabeza);

  if (vaAComer || vaAComerDorada) {
    if (vaAComerDorada) {
      puntos += 30;
      manzanaDorada = null;
      elementoMensaje.textContent = '¡Manzana dorada! +30 puntos ✨';
      sonar(880, 0.16);
    } else {
      puntos += 10;
      manzanasComidas++;
      sonar(620);
      if (manzanasComidas % 5 === 0 && !manzanaDorada) {
        manzanaDorada = casillaLibreAlAzar();
        finManzanaDorada = Date.now() + 6000;
        elementoMensaje.textContent = '¡Ha aparecido una manzana dorada! Corre, dura 6 segundos.';
      }
      colocarManzana();
    }
    const nuevoNivel = Math.floor(puntos / 50) + 1;
    if (nuevoNivel !== nivel) {
      nivel = nuevoNivel;
      colocarObstaculos();
      elementoMensaje.textContent = nivel >= 3
        ? `¡Nivel ${nivel}! Cuidado con las piedras 🪨`
        : `¡Nivel ${nivel}! La serpiente acelera.`;
      sonar(740, 0.14);
      programarMovimientos();
    }
  } else {
    serpiente.pop();
  }

  actualizarMarcador();
  dibujar();
}

function dibujarCasillaRedondeada(x, y, margen, radio) {
  const posicionX = x * tamanoCasilla + margen;
  const posicionY = y * tamanoCasilla + margen;
  const lado = tamanoCasilla - margen * 2;
  contexto.beginPath();
  contexto.roundRect(posicionX, posicionY, lado, lado, radio);
  contexto.fill();
}

// Dibuja el tablero, la manzana y la serpiente
function dibujar(haPerdido = false) {
  contexto.clearRect(0, 0, lienzo.width, lienzo.height);

  for (let y = 0; y < casillas; y++) {
    for (let x = 0; x < casillas; x++) {
      contexto.fillStyle = (x + y) % 2 ? '#17102b' : '#130d24';
      contexto.fillRect(x * tamanoCasilla, y * tamanoCasilla, tamanoCasilla, tamanoCasilla);
    }
  }

  contexto.font = `${tamanoCasilla - 2}px system-ui`;
  contexto.textAlign = 'center';
  contexto.textBaseline = 'middle';
  contexto.fillText('🍎', manzana.x * tamanoCasilla + tamanoCasilla / 2, manzana.y * tamanoCasilla + tamanoCasilla / 2 + 1);

  obstaculos.forEach(parte => {
    contexto.fillText('🪨', parte.x * tamanoCasilla + tamanoCasilla / 2, parte.y * tamanoCasilla + tamanoCasilla / 2 + 1);
  });

  if (manzanaDorada) {
    const segundosRestantes = Math.max(0, (finManzanaDorada - Date.now()) / 1000);
    if (segundosRestantes > 1.5 || Math.floor(Date.now() / 250) % 2 === 0) {
      contexto.fillText('⭐', manzanaDorada.x * tamanoCasilla + tamanoCasilla / 2, manzanaDorada.y * tamanoCasilla + tamanoCasilla / 2 + 1);
    }
  }

  serpiente.forEach((parte, indice) => {
    contexto.fillStyle = haPerdido
      ? '#8d849e'
      : `hsl(${tonos[colorElegido] - indice * 2}, 72%, ${indice === 0 ? 72 : 58 - Math.min(indice, 18)}%)`;
    dibujarCasillaRedondeada(parte.x, parte.y, indice === 0 ? 1 : 2, 6);
  });

  // Los ojos de la serpiente
  const cabeza = serpiente[0];
  contexto.fillStyle = '#24133f';
  const separacionOjos = 4;
  const centroX = cabeza.x * tamanoCasilla + tamanoCasilla / 2;
  const centroY = cabeza.y * tamanoCasilla + tamanoCasilla / 2;
  const perpendicular = { x: direccion.y, y: direccion.x };
  [-1, 1].forEach(lado => {
    contexto.beginPath();
    contexto.arc(
      centroX + direccion.x * 3 + perpendicular.x * separacionOjos * lado,
      centroY + direccion.y * 3 + perpendicular.y * separacionOjos * lado,
      2.2,
      0,
      Math.PI * 2
    );
    contexto.fill();
  });
}

function cambiarDireccion(nombre) {
  const deseada = direcciones[nombre];
  if (!deseada) return;
  // No se puede dar la vuelta de golpe
  if (deseada.x === -direccion.x && deseada.y === -direccion.y) return;
  siguienteDireccion = deseada;
  if (!enMarcha) jugar();
  else if (enPausa) alternarPausa();
}

const teclas = {
  ArrowUp: 'arriba', w: 'arriba', W: 'arriba',
  ArrowDown: 'abajo', s: 'abajo', S: 'abajo',
  ArrowLeft: 'izquierda', a: 'izquierda', A: 'izquierda',
  ArrowRight: 'derecha', d: 'derecha', D: 'derecha'
};

document.addEventListener('keydown', evento => {
  if (evento.code === 'Space') {
    evento.preventDefault();
    alternarPausa();
  } else if (teclas[evento.key]) {
    evento.preventDefault();
    cambiarDireccion(teclas[evento.key]);
  }
});

botonJugar.addEventListener('click', () => {
  if (enMarcha) empezarDeNuevo();
  else jugar();
});
botonPausa.addEventListener('click', alternarPausa);
botonSonido.addEventListener('click', () => {
  sonidoActivado = !sonidoActivado;
  localStorage.setItem('snake-clasico-sonido', sonidoActivado ? 'si' : 'no');
  actualizarOpciones();
  if (sonidoActivado) sonar(660);
});
document.querySelectorAll('[data-color]').forEach(boton => {
  boton.addEventListener('click', () => {
    colorElegido = boton.dataset.color;
    localStorage.setItem('snake-clasico-color', colorElegido);
    actualizarOpciones();
    dibujar();
  });
});
document.querySelectorAll('[data-direccion]').forEach(boton => {
  boton.addEventListener('click', () => cambiarDireccion(boton.dataset.direccion));
});

// Controles deslizando el dedo sobre el tablero
let inicioDelToque = null;
lienzo.addEventListener('touchstart', evento => {
  const toque = evento.changedTouches[0];
  inicioDelToque = { x: toque.clientX, y: toque.clientY };
}, { passive: true });
lienzo.addEventListener('touchend', evento => {
  if (!inicioDelToque) return;
  const toque = evento.changedTouches[0];
  const diferenciaX = toque.clientX - inicioDelToque.x;
  const diferenciaY = toque.clientY - inicioDelToque.y;
  if (Math.max(Math.abs(diferenciaX), Math.abs(diferenciaY)) > 24) {
    cambiarDireccion(Math.abs(diferenciaX) > Math.abs(diferenciaY)
      ? (diferenciaX > 0 ? 'derecha' : 'izquierda')
      : (diferenciaY > 0 ? 'abajo' : 'arriba'));
  }
  inicioDelToque = null;
}, { passive: true });

actualizarOpciones();
reiniciarPartida();
