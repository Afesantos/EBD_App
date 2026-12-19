const slides = Array.from(document.querySelectorAll('.slide'));
const progressContainer = document.getElementById('progressContainer');
const slideCounter = document.getElementById('slideCounter');
const playPauseBtn = document.getElementById('playPauseBtn');
const pauseIcon = document.getElementById('pauseIcon');
const playIcon = document.getElementById('playIcon');
const homeBtn = document.getElementById('homeBtn');

const DURATION_MS = 9000; // 9 segundos por slide
let currentIndex = 0;
let elapsed = 0;
let isPaused = false;
let lastTick = performance.now();

// Build progress bars
const fills = slides.map(() => {
  const track = document.createElement('div');
  track.className = 'progress-track';
  const fill = document.createElement('div');
  fill.className = 'progress-fill';
  track.appendChild(fill);
  progressContainer.appendChild(track);
  return fill;
});

function showSlide(index) {
  currentIndex = (index + slides.length) % slides.length;
  elapsed = 0;
  slides.forEach((slide, i) => {
    slide.classList.toggle('active', i === currentIndex);
  });
  fills.forEach((fill, i) => {
    fill.style.width = i < currentIndex ? '100%' : '0%';
  });
  slideCounter.textContent = `${currentIndex + 1} / ${slides.length}`;
}

function nextSlide() {
  showSlide(currentIndex + 1);
}

function prevSlide() {
  showSlide(currentIndex - 1);
}

function togglePause() {
  isPaused = !isPaused;
  pauseIcon.style.display = isPaused ? 'none' : 'block';
  playIcon.style.display = isPaused ? 'block' : 'none';
}

function tick(now) {
  const delta = now - lastTick;
  lastTick = now;

  if (!isPaused) {
    elapsed += delta;
    const pct = Math.min((elapsed / DURATION_MS) * 100, 100);
    fills[currentIndex].style.width = `${pct}%`;

    if (elapsed >= DURATION_MS) {
      nextSlide();
    }
  }
  requestAnimationFrame(tick);
}

// Controls
document.getElementById('tapRight').addEventListener('click', nextSlide);
document.getElementById('tapLeft').addEventListener('click', prevSlide);
document.getElementById('nextBtn').addEventListener('click', nextSlide);
document.getElementById('prevBtn').addEventListener('click', prevSlide);
playPauseBtn.addEventListener('click', togglePause);

if (homeBtn) {
  homeBtn.addEventListener('click', () => {
    window.location.href = '../index.html';
  });
}

// Keyboard support
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') nextSlide();
  if (e.key === 'ArrowLeft') prevSlide();
  if (e.key === ' ') {
    e.preventDefault();
    togglePause();
  }
});

// Init
showSlide(0);
requestAnimationFrame(tick);


// Fechar página de ajuda e retornar à tela inicial do aplicativo
const closeHelpBtn = document.getElementById('closeHelpBtn');
if (closeHelpBtn) {
  closeHelpBtn.addEventListener('click', () => {
    window.location.href = '../index.html';
  });
}


// Evita retangulo de foco azul/cinza apos toque em dispositivos moveis
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('button, .tap-zone');
  if (el && typeof el.blur === 'function') {
    requestAnimationFrame(() => el.blur());
  }
}, { passive: true });
