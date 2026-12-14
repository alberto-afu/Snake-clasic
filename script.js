const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const levelEl = document.getElementById('level');
const messageEl = document.getElementById('message');
const startButton = document.getElementById('start');
const pauseButton = document.getElementById('pause');

const cells = 20;
const size = canvas.width / cells;
const directions = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 }
};

let snake;
let direction;
let nextDirection;
let apple;
let score;
let level;
let timer = null;
let running = false;
let paused = false;
let best = Number(localStorage.getItem('snake-clasico-record') || 0);
bestEl.textContent = best;

function placeApple() {
  do {
    apple = {
      x: Math.floor(Math.random() * cells),
      y: Math.floor(Math.random() * cells)
    };
  } while (snake.some(part => part.x === apple.x && part.y === apple.y));
}

function reset() {
  snake = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 }
  ];
  direction = directions.right;
  nextDirection = directions.right;
  score = 0;
  level = 1;
  placeApple();
  updateScoreboard();
  draw();
}

function updateScoreboard() {
  scoreEl.textContent = score;
  bestEl.textContent = best;
  levelEl.textContent = level;
}

function speed() {
  return Math.max(70, 170 - (level - 1) * 15);
}

function schedule() {
  clearInterval(timer);
  if (running && !paused) timer = setInterval(step, speed());
}

function start() {
  if (!running) reset();
  running = true;
  paused = false;
  messageEl.textContent = '¡A comer manzanas! 🍎';
  startButton.textContent = '↻ Reiniciar';
  schedule();
}

function restart() {
  running = false;
  paused = false;
  reset();
  start();
}

function togglePause() {
  if (!running) {
    start();
    return;
  }
  paused = !paused;
  messageEl.textContent = paused ? 'Pausa. Pulsa Espacio para seguir.' : '¡Seguimos!';
  pauseButton.textContent = paused ? '▶ Seguir' : '⏸ Pausa';
  schedule();
}

function gameOver() {
  running = false;
  paused = false;
  clearInterval(timer);
  if (score > best) {
    best = score;
    localStorage.setItem('snake-clasico-record', String(best));
  }
  updateScoreboard();
  messageEl.textContent = `Fin del juego. Has hecho ${score} puntos. Pulsa «Jugar otra vez».`;
  startButton.textContent = '▶ Jugar otra vez';
  pauseButton.textContent = '⏸ Pausa';
  draw(true);
}

function step() {
  direction = nextDirection;
  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y
  };

  const hitsWall = head.x < 0 || head.y < 0 || head.x >= cells || head.y >= cells;
  const willEat = head.x === apple.x && head.y === apple.y;
  const bodyToCheck = willEat ? snake : snake.slice(0, -1);
  const hitsBody = bodyToCheck.some(part => part.x === head.x && part.y === head.y);

  if (hitsWall || hitsBody) {
    gameOver();
    return;
  }

  snake.unshift(head);

  if (willEat) {
    score += 10;
    const newLevel = Math.floor(score / 50) + 1;
    if (newLevel !== level) {
      level = newLevel;
      messageEl.textContent = `¡Nivel ${level}! La serpiente acelera.`;
      schedule();
    }
    placeApple();
  } else {
    snake.pop();
  }

  updateScoreboard();
  draw();
}

function roundedCell(x, y, inset, radius) {
  const px = x * size + inset;
  const py = y * size + inset;
  const side = size - inset * 2;
  ctx.beginPath();
  ctx.roundRect(px, py, side, side, radius);
  ctx.fill();
}

function draw(dead = false) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#17102b' : '#130d24';
      ctx.fillRect(x * size, y * size, size, size);
    }
  }

  ctx.font = `${size - 2}px system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🍎', apple.x * size + size / 2, apple.y * size + size / 2 + 1);

  snake.forEach((part, index) => {
    ctx.fillStyle = dead
      ? '#8d849e'
      : index === 0 ? '#b79cff' : `hsl(${262 - index * 2}, 72%, ${58 - Math.min(index, 18)}%)`;
    roundedCell(part.x, part.y, index === 0 ? 1 : 2, 6);
  });

  const head = snake[0];
  ctx.fillStyle = '#24133f';
  const eyeOffset = 4;
  const cx = head.x * size + size / 2;
  const cy = head.y * size + size / 2;
  const perpendicular = { x: direction.y, y: direction.x };
  [-1, 1].forEach(side => {
    ctx.beginPath();
    ctx.arc(
      cx + direction.x * 3 + perpendicular.x * eyeOffset * side,
      cy + direction.y * 3 + perpendicular.y * eyeOffset * side,
      2.2,
      0,
      Math.PI * 2
    );
    ctx.fill();
  });
}

function setDirection(name) {
  const wanted = directions[name];
  if (!wanted) return;
  if (wanted.x === -direction.x && wanted.y === -direction.y) return;
  nextDirection = wanted;
  if (!running) start();
  else if (paused) togglePause();
}

const keys = {
  ArrowUp: 'up', w: 'up', W: 'up',
  ArrowDown: 'down', s: 'down', S: 'down',
  ArrowLeft: 'left', a: 'left', A: 'left',
  ArrowRight: 'right', d: 'right', D: 'right'
};

document.addEventListener('keydown', event => {
  if (event.code === 'Space') {
    event.preventDefault();
    togglePause();
  } else if (keys[event.key]) {
    event.preventDefault();
    setDirection(keys[event.key]);
  }
});

startButton.addEventListener('click', () => {
  if (running) restart();
  else start();
});
pauseButton.addEventListener('click', togglePause);
document.querySelectorAll('[data-direction]').forEach(button => {
  button.addEventListener('click', () => setDirection(button.dataset.direction));
});

let touchStart = null;
canvas.addEventListener('touchstart', event => {
  const touch = event.changedTouches[0];
  touchStart = { x: touch.clientX, y: touch.clientY };
}, { passive: true });
canvas.addEventListener('touchend', event => {
  if (!touchStart) return;
  const touch = event.changedTouches[0];
  const dx = touch.clientX - touchStart.x;
  const dy = touch.clientY - touchStart.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) {
    setDirection(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  }
  touchStart = null;
}, { passive: true });

reset();
