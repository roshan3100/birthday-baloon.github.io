const TARGET_POPS = 30;
const photoSources = [
  "photos/wife.jpg",
  "photos/me.jpg",
  "photos/1.jpg",
  "photos/2.jpg",
  "photos/3.jpg",
  "photos/4.jpg",
  "photos/5.jpg",
  "photos/6.jpg",
];

const screens = {
  start: document.getElementById("startScreen"),
  game: document.getElementById("gameScreen"),
  final: document.getElementById("finalScreen"),
};

const gameArea = document.getElementById("gameArea");
const scoreValue = document.getElementById("scoreValue");
const progressText = document.getElementById("progressText");
const progressFill = document.getElementById("progressFill");
const giftStage = document.getElementById("giftStage");
const giftBox = document.getElementById("giftBox");
const hint = document.getElementById("gameHint");
const modal = document.getElementById("surpriseModal");
const modalMedia = document.getElementById("modalMedia");
const modalTitle = document.getElementById("modalTitle");
const modalText = document.getElementById("modalText");
const musicAudio = document.getElementById("musicAudio");
const popAudio = document.getElementById("popAudio");
const celebrationAudio = document.getElementById("celebrationAudio");
const musicIcon = document.getElementById("musicIcon");
const birthdayVideo = document.getElementById("birthdayVideo");
const finalPhoto = document.getElementById("finalPhoto");
const typewriter = document.getElementById("typewriter");
const canvas = document.getElementById("fxCanvas");
const ctx = canvas.getContext("2d");

const colors = [
  ["#ff5f95", "#ff94b9", "#c92f65"],
  ["#68c8ff", "#a7e3ff", "#278cca"],
  ["#58d6b2", "#98f4d8", "#1d9a78"],
  ["#ffc857", "#ffe28d", "#cf8f12"],
  ["#a66cff", "#caa8ff", "#7031c9"],
  ["#ff7b54", "#ffae91", "#c54728"],
];

const notes = [
  "Your smile is the prettiest part of my every day.",
  "Life feels softer, brighter, and sweeter because you are in it.",
  "You are my calm place and my biggest celebration.",
  "Every ordinary day becomes special when it has you in it.",
  "I hope this year brings you the kind of happiness you give everyone else.",
  "You are loved more deeply than these little balloons can say.",
];

const memories = [
  "A tiny memory unlocked just for you.",
  "This one belongs in our forever album.",
  "A favorite moment, wrapped like a birthday wish.",
  "Proof that happiness looks a lot like you.",
  "One more reason this day deserves fireworks.",
  "A sweet pause for a beautiful memory.",
];

const balloonTypes = [
  { name: "normal", weight: 56, points: 1, symbol: "" },
  { name: "gold", weight: 10, points: 5, symbol: "★" },
  { name: "heart", weight: 14, points: 1, symbol: "♥" },
  { name: "photo", weight: 14, points: 1, symbol: "▣" },
  { name: "bomb", weight: 6, points: -2, symbol: "!" },
];

let score = 0;
let popped = 0;
let spawnTimer = null;
let running = false;
let muted = false;
let memoryIndex = 0;
let animationParticles = [];
let slideshowTimer = null;

musicAudio.addEventListener(
  "error",
  () => {
    if (!musicAudio.dataset.fallback) {
      musicAudio.dataset.fallback = "true";
      musicAudio.src = "music.mp3";
    }
  },
  { once: true }
);

function setScreen(name) {
  Object.values(screens).forEach((screen) => screen.classList.remove("is-active"));
  screens[name].classList.add("is-active");
}

function startGame() {
  resetGame();
  setScreen("game");
  running = true;
  playAudio(musicAudio, 0.45);
  spawnBalloon();
  spawnTimer = window.setInterval(spawnBalloon, 720);
}

function resetGame() {
  score = 0;
  popped = 0;
  memoryIndex = 0;
  running = false;
  giftStage.classList.remove("is-visible");
  giftStage.setAttribute("aria-hidden", "true");
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  hint.textContent = "Catch golden balloons for bonus points.";
  window.clearInterval(spawnTimer);
  window.clearInterval(slideshowTimer);
  gameArea.querySelectorAll(".balloon, .sparkle, .floating-heart").forEach((el) => el.remove());
  updateScore();
}

function updateScore() {
  const clamped = Math.max(0, score);
  scoreValue.textContent = clamped;
  progressText.textContent = `${Math.min(popped, TARGET_POPS)} / ${TARGET_POPS} balloons popped`;
  progressFill.style.width = `${Math.min(100, (popped / TARGET_POPS) * 100)}%`;
}

function chooseType() {
  const total = balloonTypes.reduce((sum, type) => sum + type.weight, 0);
  let roll = Math.random() * total;
  for (const type of balloonTypes) {
    roll -= type.weight;
    if (roll <= 0) return type;
  }
  return balloonTypes[0];
}

function spawnBalloon() {
  if (!running || popped >= TARGET_POPS) return;

  const type = chooseType();
  const palette = type.name === "gold" ? ["#ffc857", "#fff1a7", "#c98705"] : colors[Math.floor(Math.random() * colors.length)];
  const balloon = document.createElement("button");
  const size = 54 + Math.random() * 42;
  const duration = 6.5 + Math.random() * 3.8;
  const x = Math.random() * 88 + 2;

  balloon.className = `balloon ${type.name}`;
  balloon.type = "button";
  balloon.setAttribute("aria-label", `${type.name} balloon`);
  balloon.dataset.type = type.name;
  balloon.dataset.points = String(type.points);
  balloon.style.setProperty("--x", `${x}%`);
  balloon.style.setProperty("--size", `${size}px`);
  balloon.style.setProperty("--duration", `${duration}s`);
  balloon.style.setProperty("--balloon-color", palette[0]);
  balloon.style.setProperty("--balloon-light", palette[1]);
  balloon.style.setProperty("--balloon-dark", palette[2]);

  const symbol = document.createElement("span");
  symbol.className = "symbol";
  symbol.textContent = type.symbol;
  balloon.appendChild(symbol);

  balloon.addEventListener("pointerdown", () => popBalloon(balloon), { once: true });
  balloon.addEventListener("animationend", (event) => {
    if (event.animationName === "floatUp") balloon.remove();
  });

  gameArea.appendChild(balloon);
}

function popBalloon(balloon) {
  if (!running || balloon.classList.contains("pop")) return;

  const rect = balloon.getBoundingClientRect();
  const type = balloon.dataset.type;
  const points = Number(balloon.dataset.points);
  score = Math.max(0, score + points);
  popped += 1;
  updateScore();
  playAudio(popAudio, 0.7, playSyntheticPop);
  createSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2, type);
  balloon.classList.add("pop");
  window.setTimeout(() => balloon.remove(), 190);

  if (type === "bomb") {
    hint.textContent = "Oops, that surprise stole 2 points.";
    showFloatingHeart(rect.left + rect.width / 2, rect.top, "−2");
  } else if (type === "gold") {
    hint.textContent = "Golden balloon! Five points for Kajal.";
    showFloatingHeart(rect.left + rect.width / 2, rect.top, "+5");
  } else if (type === "heart") {
    openMessage();
  } else if (type === "photo") {
    openPhoto();
  }

  if (popped % 5 === 0 && type !== "photo") openPhoto();
  if (popped % 10 === 0 && type !== "heart") openMessage();
  if (popped >= TARGET_POPS) unlockGift();
}

function unlockGift() {
  running = false;
  window.clearInterval(spawnTimer);
  gameArea.querySelectorAll(".balloon").forEach((balloon) => balloon.remove());
  giftStage.classList.add("is-visible");
  giftStage.setAttribute("aria-hidden", "false");
  hint.textContent = "The final birthday gift is ready.";
  burst(canvas.width * 0.5, canvas.height * 0.42, 90);
}

function openGift() {
  giftStage.classList.remove("is-visible");
  setScreen("final");
  playAudio(celebrationAudio, 0.75, playSyntheticChime);
  startFinalMedia();
  typeBirthdayLetter();
  for (let i = 0; i < 7; i += 1) {
    window.setTimeout(() => burst(Math.random() * canvas.width, Math.random() * canvas.height * 0.55, 55), i * 360);
  }
}

function openMessage() {
  const text = notes[Math.floor(Math.random() * notes.length)];
  modalMedia.innerHTML = '<div class="photo-fallback">♥</div>';
  modalTitle.textContent = "Love Note";
  modalText.textContent = text;
  openModal();
}

function openPhoto() {
  const photoIndex = memoryIndex % photoSources.length;
  memoryIndex += 1;
  modalMedia.innerHTML = "";
  const img = document.createElement("img");
  img.src = photoSources[photoIndex];
  img.alt = `Birthday memory ${photoIndex + 1}`;
  img.onerror = () => {
    modalMedia.innerHTML = '<div class="photo-fallback">♡</div>';
  };
  modalMedia.appendChild(img);
  modalTitle.textContent = "Memory Unlocked";
  modalText.textContent = memories[photoIndex % memories.length];
  openModal();
}

function openModal() {
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
}

function closeModal() {
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
}

function playAudio(audio, volume, fallback) {
  if (!audio || muted) return;
  audio.volume = volume;
  audio.currentTime = audio.loop ? audio.currentTime : 0;
  audio.play().catch(() => {
    if (fallback) fallback();
  });
}

function getAudioContext() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  if (!window.birthdayAudioContext) window.birthdayAudioContext = new AudioContext();
  return window.birthdayAudioContext;
}

function playTone(frequency, duration, type, gainValue, delay = 0) {
  if (muted) return;
  const audioContext = getAudioContext();
  if (!audioContext) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const start = audioContext.currentTime + delay;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

function playSyntheticPop() {
  playTone(220, 0.08, "triangle", 0.16);
  playTone(90, 0.06, "sine", 0.11, 0.03);
}

function playSyntheticChime() {
  [523, 659, 784, 1046].forEach((frequency, index) => {
    playTone(frequency, 0.22, "sine", 0.08, index * 0.08);
  });
}

function toggleMute() {
  muted = !muted;
  musicAudio.muted = muted;
  popAudio.muted = muted;
  celebrationAudio.muted = muted;
  musicIcon.textContent = muted ? "×" : "♪";
}

function startFinalMedia() {
  birthdayVideo.src = "birthday.mp4";
  birthdayVideo.addEventListener(
    "loadeddata",
    () => {
      birthdayVideo.classList.add("has-video");
      birthdayVideo.play().catch(() => {});
    },
    { once: true }
  );
  birthdayVideo.addEventListener(
    "error",
    () => {
      birthdayVideo.classList.remove("has-video");
    },
    { once: true }
  );

  let photo = 1;
  finalPhoto.onload = () => {
    finalPhoto.style.opacity = "1";
  };
  finalPhoto.onerror = () => {
    finalPhoto.style.opacity = "0";
  };
  finalPhoto.src = photoSources[0];
  slideshowTimer = window.setInterval(() => {
    photo = (photo + 1) % photoSources.length;
    finalPhoto.src = photoSources[photo];
  }, 2200);
}

function typeBirthdayLetter() {
  const letter =
    "Happy Birthday Kajal. You make my life beautiful every day. Thank you for being my favorite smile, my safest feeling, and the person I want to celebrate in every lifetime.";
  typewriter.textContent = "";
  let index = 0;
  const timer = window.setInterval(() => {
    typewriter.textContent += letter[index];
    index += 1;
    if (index >= letter.length) window.clearInterval(timer);
  }, 34);
}

function createSparkles(x, y, type) {
  const spark = type === "gold" ? "#ffc857" : type === "bomb" ? "#2f2235" : "#ff5f95";
  for (let i = 0; i < 16; i += 1) {
    const particle = document.createElement("span");
    const angle = Math.random() * Math.PI * 2;
    const distance = 28 + Math.random() * 54;
    particle.className = "sparkle";
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    particle.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    particle.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
    particle.style.setProperty("--spark", spark);
    gameArea.appendChild(particle);
    window.setTimeout(() => particle.remove(), 620);
  }
}

function showFloatingHeart(x, y, text) {
  const heart = document.createElement("span");
  heart.className = "floating-heart";
  heart.textContent = text;
  heart.style.left = `${x}px`;
  heart.style.top = `${y}px`;
  gameArea.appendChild(heart);
  window.setTimeout(() => heart.remove(), 1800);
}

function resizeCanvas() {
  canvas.width = window.innerWidth * window.devicePixelRatio;
  canvas.height = window.innerHeight * window.devicePixelRatio;
  ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
}

function burst(x, y, count) {
  const scaleX = x / window.devicePixelRatio;
  const scaleY = y / window.devicePixelRatio;
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2 + Math.random() * 6;
    animationParticles.push({
      x: scaleX,
      y: scaleY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 60 + Math.random() * 40,
      size: 3 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)][0],
      rotate: Math.random() * Math.PI,
    });
  }
}

function animateFx() {
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  animationParticles = animationParticles.filter((particle) => particle.life > 0);
  animationParticles.forEach((particle) => {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += 0.06;
    particle.life -= 1;
    particle.rotate += 0.08;
    ctx.save();
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.rotate);
    ctx.globalAlpha = Math.max(0, particle.life / 80);
    ctx.fillStyle = particle.color;
    ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * 1.6);
    ctx.restore();
  });
  requestAnimationFrame(animateFx);
}

document.getElementById("startBtn").addEventListener("click", startGame);
document.getElementById("restartBtn").addEventListener("click", startGame);
document.getElementById("playAgainBtn").addEventListener("click", () => {
  musicAudio.pause();
  celebrationAudio.pause();
  setScreen("start");
  resetGame();
});
document.getElementById("memoriesBtn").addEventListener("click", () => {
  burst(canvas.width * 0.5, canvas.height * 0.5, 120);
  startFinalMedia();
});
document.getElementById("muteBtn").addEventListener("click", toggleMute);
document.getElementById("closeModalBtn").addEventListener("click", closeModal);
giftBox.addEventListener("click", openGift);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeModal();
});

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
updateScore();
animateFx();
