const pianoKeyboard = document.querySelector("#pianoKeyboard");
const whiteNotes = ["C3", "D3", "E3", "F3", "G3", "A3", "B3", "C4", "D4", "E4", "F4", "G4"];
const blackNotes = [
  { note: "C#3", left: 6 },
  { note: "D#3", left: 14 },
  { note: "F#3", left: 31 },
  { note: "G#3", left: 39 },
  { note: "A#3", left: 47 },
  { note: "C#4", left: 64 },
  { note: "D#4", left: 72 },
  { note: "F#4", left: 89 },
];

const targets = {
  C3: "profile",
  D3: "profile",
  E3: "education",
  F3: "education",
  G3: "experience",
  A3: "experience",
  B3: "experience",
  C4: "honors",
};

let audioContext;
let musicTimer;
let isPlaying = false;
const musicOscillators = new Set();
const musicFlashTimers = new Set();

function createAudio() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function midi(note) {
  const match = note.match(/^([A-G])(#?)(\d)$/);
  if (!match) return 60;
  const semitones = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  return (Number(match[3]) + 1) * 12 + semitones[match[1]] + (match[2] ? 1 : 0);
}

function playTone(note, duration = 1.2, delay = 0, isBackgroundMusic = false, volume = 0.16) {
  const ctx = createAudio();
  const now = ctx.currentTime + delay;
  const frequency = 440 * Math.pow(2, (midi(note) - 69) / 12);
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(frequency, now);
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2200, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  if (isBackgroundMusic) {
    musicOscillators.add(oscillator);
    oscillator.addEventListener("ended", () => musicOscillators.delete(oscillator), { once: true });
  }
  oscillator.start(now);
  oscillator.stop(now + duration + 0.05);
}

function flashKey(element) {
  element.classList.add("active");
  window.setTimeout(() => element.classList.remove("active"), 180);
}

const musicDoodles = [
  `<svg viewBox="0 0 40 40" aria-hidden="true">
    <path d="M24 7v16a4 4 0 1 1-3-3.8V12l10-2v11a4 4 0 1 1-3-3.8V7z" fill="#f3cf69" stroke="#30455b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="27" cy="8" r="1.5" fill="#fff8df"/><path d="M21 25q2 2 4 0" fill="none" stroke="#30455b" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M19 23h.1M26 23h.1" stroke="#30455b" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`,
  `<svg viewBox="0 0 40 40" aria-hidden="true">
    <path d="M9 12h22l-2 18q-9 6-18 0z" fill="#f4d8a4" stroke="#30455b" stroke-width="2.4" stroke-linejoin="round"/>
    <ellipse cx="20" cy="12" rx="11" ry="4" fill="#fff2cf" stroke="#30455b" stroke-width="2.4"/>
    <path d="M11 19h18M12 25h16" stroke="#bf8e55" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M16 22v.1M24 22v.1M17 26q3 3 6 0" stroke="#30455b" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="13" cy="24" r="1.5" fill="#e69a9a"/><circle cx="27" cy="24" r="1.5" fill="#e69a9a"/>
  </svg>`,
  `<svg viewBox="0 0 40 40" aria-hidden="true">
    <path d="m22 5 5 4-7 8q6 5 1 12-5 7-12 2-6-5 0-11l8-7z" fill="#e9b5a0" stroke="#30455b" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="m21 7 5 4M17 14l5 4M14 17l7 6" fill="none" stroke="#30455b" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="14" cy="24" r="1.5" fill="#30455b"/><circle cx="19" cy="25" r="1.5" fill="#30455b"/>
    <path d="M15 29q3 2 5-1" fill="none" stroke="#30455b" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="11" cy="27" r="1.5" fill="#e88f91"/>
  </svg>`,
  `<svg viewBox="0 0 40 40" aria-hidden="true">
    <path d="m20 4 4.5 10 11 1.5-8 7.5 2 11-9.5-5.5-9.5 5.5 2-11-8-7.5L15.5 14z" fill="#f4d77e" stroke="#30455b" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M16 20v.1M24 20v.1M17 24q3 3 6 0" stroke="#30455b" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="13" cy="23" r="1.6" fill="#e88f91"/><circle cx="27" cy="23" r="1.6" fill="#e88f91"/>
  </svg>`,
];

function burstMusicDoodles(key) {
  const shell = key.closest(".piano-shell");
  if (!shell) return;

  const keyBounds = key.getBoundingClientRect();
  const shellBounds = shell.getBoundingClientRect();
  const burst = document.createElement("span");
  burst.className = "music-burst";
  burst.setAttribute("aria-hidden", "true");
  burst.style.left = `${keyBounds.left + keyBounds.width / 2 - shellBounds.left}px`;
  burst.style.top = `${keyBounds.top - shellBounds.top}px`;

  [-1, 0, 1].forEach((direction, index) => {
    const doodle = document.createElement("span");
    doodle.className = "music-burst-item";
    doodle.style.setProperty("--burst-x", `${direction * (24 + Math.random() * 12)}px`);
    doodle.style.setProperty("--burst-y", `${-48 - Math.random() * 24}px`);
    doodle.style.setProperty("--burst-rotation", `${direction * (12 + Math.random() * 15)}deg`);
    doodle.style.animationDelay = `${index * 35}ms`;
    doodle.innerHTML = musicDoodles[Math.floor(Math.random() * musicDoodles.length)];
    burst.appendChild(doodle);
  });

  shell.appendChild(burst);
  window.setTimeout(() => burst.remove(), 1750);
}

whiteNotes.forEach((note) => {
  const key = document.createElement("button");
  key.type = "button";
  key.className = "white-key";
  key.dataset.note = note;
  key.setAttribute("aria-label", `演奏 ${note}`);
  key.innerHTML = `<span>${note}</span>`;
  key.addEventListener("pointerdown", () => {
    playTone(note);
    flashKey(key);
    burstMusicDoodles(key);
  });
  key.addEventListener("dblclick", () => {
    const id = targets[note];
    if (id) document.querySelector(`#${id}`)?.scrollIntoView({ behavior: "smooth" });
  });
  pianoKeyboard.appendChild(key);
});

blackNotes.forEach(({ note, left }) => {
  const key = document.createElement("button");
  key.type = "button";
  key.className = "black-key";
  key.dataset.note = note;
  key.style.left = `${left}%`;
  key.setAttribute("aria-label", `演奏 ${note}`);
  key.addEventListener("pointerdown", () => {
    playTone(note);
    flashKey(key);
    burstMusicDoodles(key);
  });
  pianoKeyboard.appendChild(key);
});

const canonProgression = [
  { bass: "D2", notes: ["D3", "F#3", "A3", "F#3"] },
  { bass: "A2", notes: ["A3", "C#4", "E4", "C#4"] },
  { bass: "B2", notes: ["B3", "D4", "F#4", "D4"] },
  { bass: "F#2", notes: ["F#3", "A3", "C#4", "A3"] },
  { bass: "G2", notes: ["G3", "B3", "D4", "B3"] },
  { bass: "D2", notes: ["D3", "F#3", "A3", "F#3"] },
  { bass: "G2", notes: ["G3", "B3", "D4", "B3"] },
  { bass: "A2", notes: ["A3", "C#4", "E4", "C#4"] },
];
const canonTheme = [
  ["F#4", "E4", "D4", "C#4", "B3", "A3", "B3", "C#4"],
  ["D4", "C#4", "B3", "A3", "G3", "F#3", "G3", "A3"],
  ["F#3", "A3", "B3", "D4", "C#4", "B3", "A3", "F#3"],
  ["A3", "C#4", "E4", "C#4", "A3", "G3", "F#3", "E3"],
  ["D4", "C#4", "B3", "A3", "B3", "C#4", "D4", "F#4"],
  ["E4", "D4", "C#4", "B3", "A3", "B3", "C#4", "D4"],
  ["B3", "A3", "G3", "F#3", "G3", "A3", "B3", "D4"],
  ["C#4", "B3", "A3", "G3", "F#3", "E3", "D3", "D4"],
];
const canonBeat = 0.58;
const canonBarDuration = canonBeat * 4;
const canonBarCount = 32;
const canonLoopDuration = canonBarCount * canonBarDuration * 1000 + 1800;
const arpeggioPattern = [0, 1, 2, 3, 2, 1, 2, 3];
const melody = Array.from({ length: canonBarCount }, (_, barIndex) => {
  const progressionIndex = barIndex % canonProgression.length;
  const isFinalBar = barIndex === canonBarCount - 1;
  const chord = isFinalBar
    ? { bass: "D2", notes: ["D3", "F#3", "A3", "F#3"] }
    : canonProgression[progressionIndex];
  const section = Math.floor(barIndex / 8);
  const barStart = barIndex * canonBarDuration;
  const events = [[chord.bass, barStart, canonBarDuration * 0.9, 0.035]];

  arpeggioPattern.forEach((noteIndex, step) => {
    events.push([
      chord.notes[noteIndex],
      barStart + step * canonBeat / 2,
      canonBeat * 0.82,
      section === 0 ? 0.055 : 0.04,
    ]);
  });

  if (section > 0) {
    const theme = isFinalBar
      ? ["A4", "F#4", "D5", "A4", "F#4", "E4", "D4", "D5"]
      : canonTheme[progressionIndex];
    theme.forEach((note, step) => {
      events.push([
        note,
        barStart + step * canonBeat / 2,
        canonBeat * 0.78,
        section === 3 ? 0.055 : 0.045,
      ]);
    });
  }

  if (barIndex >= 10) {
    const imitation = canonTheme[(barIndex - 10) % canonTheme.length];
    imitation.forEach((note, step) => {
      const octaveUp = note.replace(/\d$/, (octave) => String(Number(octave) + 1));
      events.push([
        octaveUp,
        barStart + step * canonBeat / 2,
        canonBeat * 0.72,
        section === 3 ? 0.026 : 0.022,
      ]);
    });
  }

  if (isFinalBar) events.push(["D4", barStart + canonBeat * 2, canonBeat * 1.8, 0.06]);
  return events;
}).flat();

function playMelody() {
  melody.forEach(([note, delay, duration, volume]) => {
    playTone(note, duration, delay, true, volume);
  });
  flashMelody();
}

function flashMelody() {
  melody.forEach(([note, delay]) => {
    const timer = window.setTimeout(() => {
      musicFlashTimers.delete(timer);
      const key = document.querySelector(`[data-note="${note}"]`);
      if (isPlaying && key) flashKey(key);
    }, delay * 1000);
    musicFlashTimers.add(timer);
  });
}

const soundButton = document.querySelector("#soundButton");
const soundHint = document.querySelector("#soundHint");
const luckDialog = document.querySelector("#luckDialog");
const luckTitle = document.querySelector("#luckTitle");
const luckMessage = document.querySelector("#luckMessage");
const closeLuckDialogButton = document.querySelector("#closeLuckDialog");
const tarotCards = Array.from(document.querySelectorAll(".tarot-card"));
const tarotReadings = {
  sun: {
    name: "太阳",
    message: "你正在进入发光的时刻。相信自己的努力，好消息与新的机会正在靠近。"
  },
  star: {
    name: "星星",
    message: "请继续相信心里的光。每一步积累都算数，新的希望正在悄悄生长。"
  },
  strength: {
    name: "力量",
    message: "你比想象中更有力量。坚持热爱的方向，属于你的好运会与你相逢。"
  },
  wheel: {
    name: "命运之轮",
    message: "变化正在带来新的转机。勇敢抓住机会，接下来的日子值得期待。"
  },
  world: {
    name: "世界",
    message: "一个阶段的努力即将开花结果。为自己骄傲，新的旅程也会闪闪发亮。"
  },
  priestess: {
    name: "女祭司",
    message: "静下来听听内心的答案。你的直觉很珍贵，适合你的好事正在到来。"
  }
};
let tarotDialogTimer;

closeLuckDialogButton?.addEventListener("click", () => luckDialog?.close());

tarotCards.forEach((card) => {
  card.addEventListener("click", () => {
    const reading = tarotReadings[card.dataset.tarot];
    if (!reading) throw new Error(`Missing tarot reading for "${card.dataset.tarot}"`);

    tarotCards.forEach((candidate) => {
      const selected = candidate === card;
      candidate.classList.toggle("is-drawn", selected);
      candidate.setAttribute("aria-pressed", String(selected));
    });
    if (luckTitle) luckTitle.textContent = `${reading.name}牌 · 好运已送达`;
    if (luckMessage) luckMessage.textContent = reading.message;

    window.clearTimeout(tarotDialogTimer);
    tarotDialogTimer = window.setTimeout(() => {
      if (luckDialog && !luckDialog.open) luckDialog.showModal();
      tarotDialogTimer = undefined;
    }, 520);
  });
});

const waveCanvas = document.querySelector("#waveCanvas");
const waveContext = waveCanvas?.getContext("2d");

function resizeWaveCanvas() {
  if (!waveCanvas || !waveContext) return;
  const bounds = waveCanvas.getBoundingClientRect();
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  waveCanvas.width = Math.round(bounds.width * pixelRatio);
  waveCanvas.height = Math.round(bounds.height * pixelRatio);
  waveContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function drawWave(timestamp) {
  if (!waveCanvas || !waveContext) return;
  const { width, height } = waveCanvas.getBoundingClientRect();
  const active = soundButton?.getAttribute("aria-pressed") === "true";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animationTime = reducedMotion ? 0 : timestamp;
  waveContext.clearRect(0, 0, width, height);

  [
    { color: "rgba(255,215,112,.82)", offset: 0, amplitude: active ? 12 : 4 },
    { color: "rgba(54,136,216,.78)", offset: 1.7, amplitude: active ? 8 : 3 },
  ].forEach(({ color, offset, amplitude }) => {
    waveContext.beginPath();
    for (let x = 0; x <= width; x += 3) {
      const progress = x / Math.max(width, 1);
      const y = height / 2
        + Math.sin(progress * Math.PI * 4 + animationTime / 850 + offset) * amplitude
        + Math.sin(progress * Math.PI * 8 - animationTime / 1200) * amplitude * 0.28;
      if (x === 0) waveContext.moveTo(x, y);
      else waveContext.lineTo(x, y);
    }
    waveContext.strokeStyle = color;
    waveContext.lineWidth = 1.2;
    waveContext.stroke();
  });
  if (!reducedMotion) window.requestAnimationFrame(drawWave);
}

resizeWaveCanvas();
window.addEventListener("resize", () => {
  resizeWaveCanvas();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) drawWave(0);
});
window.requestAnimationFrame(drawWave);

const particleCanvas = document.querySelector("#particleCanvas");
const particleContext = particleCanvas?.getContext("2d");
const particles = Array.from({ length: 58 }, () => ({
  x: Math.random(),
  y: Math.random(),
  radius: Math.random() * 2.2 + 1,
  speed: Math.random() * 0.035 + 0.018,
  phase: Math.random() * Math.PI * 2,
  gold: Math.random() > 0.42,
}));

function resizeParticleCanvas() {
  if (!particleCanvas || !particleContext) return;
  const bounds = particleCanvas.getBoundingClientRect();
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  particleCanvas.width = Math.round(bounds.width * pixelRatio);
  particleCanvas.height = Math.round(bounds.height * pixelRatio);
  particleContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function drawParticles(timestamp) {
  if (!particleCanvas || !particleContext) return;
  const { width, height } = particleCanvas.getBoundingClientRect();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  particleContext.clearRect(0, 0, width, height);

  particles.forEach((particle) => {
    const drift = reducedMotion ? 0 : (timestamp * particle.speed) / 1000;
    const y = ((particle.y - drift) % 1 + 1) % 1;
    const alpha = reducedMotion ? 0.65 : 0.35 + (Math.sin(timestamp / 760 + particle.phase) + 1) * 0.3;
    particleContext.beginPath();
    particleContext.arc(particle.x * width, y * height, particle.radius, 0, Math.PI * 2);
    particleContext.fillStyle = particle.gold
      ? `rgba(255,215,112,${alpha})`
      : `rgba(54,136,216,${alpha})`;
    particleContext.shadowColor = particle.gold ? "#FFD770" : "#3688D8";
    particleContext.shadowBlur = particle.radius * 5;
    particleContext.fill();
  });
  particleContext.shadowBlur = 0;
  if (!reducedMotion) window.requestAnimationFrame(drawParticles);
}

resizeParticleCanvas();
window.addEventListener("resize", () => {
  resizeParticleCanvas();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) drawParticles(0);
});
window.requestAnimationFrame(drawParticles);

function stopMusic() {
  isPlaying = false;
  window.clearInterval(musicTimer);
  musicOscillators.forEach((oscillator) => oscillator.stop());
  musicOscillators.clear();
  musicFlashTimers.forEach((timer) => window.clearTimeout(timer));
  musicFlashTimers.clear();
  soundButton.classList.remove("playing");
  soundButton.setAttribute("aria-pressed", "false");
  soundButton.setAttribute("aria-label", "点击播放音乐");
  soundHint.textContent = "点击播放音乐";
}

function startMusic() {
  isPlaying = true;
  playMelody();
  musicTimer = window.setInterval(playMelody, canonLoopDuration);
  soundButton.classList.add("playing");
  soundButton.setAttribute("aria-pressed", "true");
  soundButton.setAttribute("aria-label", "点击暂停音乐");
  soundHint.textContent = "点击暂停音乐";
}

soundButton.addEventListener("click", () => isPlaying ? stopMusic() : startMusic());

document.querySelectorAll("[data-scroll]").forEach((button) => {
  button.addEventListener("click", () => {
    const targetId = button.dataset.scroll;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    document.querySelector(`#${targetId}`)?.scrollIntoView({ behavior, block: "start" });
    setActiveDockKey(targetId);
  });
});

document.querySelector("#backTop")?.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

document.querySelector("#printButton")?.addEventListener("click", () => window.print());

const revealTargets = document.querySelectorAll(".island");
revealTargets.forEach((element) => element.classList.add("reveal"));

const revealItems = document.querySelectorAll(
  ".education-card, .timeline section, .skills p, .awards p",
);
revealItems.forEach((element) => element.classList.add("reveal-item"));

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

revealTargets.forEach((element) => observer.observe(element));

const loopCopy = document.querySelector("#loopCopy");
const loopTag = document.querySelector("#loopTag");
const loopTitle = document.querySelector("#loopTitle");
const loopDesc = document.querySelector("#loopDesc");
const projectItems = document.querySelectorAll(".project-item");
let activeProject = null;
let storyChangeTimer;

function updateLoopCopy(project) {
  if (!loopCopy || project === activeProject) return;
  activeProject = project;
  loopCopy.classList.add("is-changing");
  window.clearTimeout(storyChangeTimer);
  storyChangeTimer = window.setTimeout(() => {
    if (loopTag) loopTag.textContent = project.dataset.tag ?? "";
    if (loopTitle) loopTitle.textContent = project.dataset.title ?? "";
    if (loopDesc) loopDesc.textContent = project.dataset.desc ?? "";
    loopCopy.classList.remove("is-changing");
  }, 180);
}

const storyObserver = new IntersectionObserver((entries) => {
  const active = entries
    .filter((entry) => entry.isIntersecting)
    .sort((a, b) => Math.abs(a.boundingClientRect.top + a.boundingClientRect.height / 2 - window.innerHeight / 2)
      - Math.abs(b.boundingClientRect.top + b.boundingClientRect.height / 2 - window.innerHeight / 2))[0];
  if (active) updateLoopCopy(active.target);
}, { rootMargin: "-30% 0px -30% 0px", threshold: 0 });

projectItems.forEach((item) => storyObserver.observe(item));

const dockKeys = document.querySelectorAll(".dock-key");
function setActiveDockKey(sectionId) {
  dockKeys.forEach((key) => {
    const active = key.dataset.scroll === sectionId;
    key.classList.toggle("active", active);
    if (active) key.setAttribute("aria-current", "location");
    else key.removeAttribute("aria-current");
  });
}

const dockObserver = new IntersectionObserver((entries) => {
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
    setActiveDockKey("contact");
    return;
  }
  const current = entries
    .filter((entry) => entry.isIntersecting)
    .sort((a, b) => Math.abs(a.boundingClientRect.top - window.innerHeight * 0.35)
      - Math.abs(b.boundingClientRect.top - window.innerHeight * 0.35))[0];
  if (current) setActiveDockKey(current.target.id);
}, { rootMargin: "-30% 0px -55% 0px", threshold: 0 });

["top", "education", "experience", "honors", "contact"].forEach((sectionId) => {
  const section = document.querySelector(`#${sectionId}`);
  if (section) dockObserver.observe(section);
});

window.addEventListener("scroll", () => {
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
    setActiveDockKey("contact");
  }
}, { passive: true });

const pageProgress = document.querySelector("#pageProgress");
function updatePageProgress() {
  if (!pageProgress) return;
  const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollableHeight > 0 ? Math.min(window.scrollY / scrollableHeight, 1) : 0;
  pageProgress.style.transform = `scaleX(${progress})`;
}

window.addEventListener("scroll", updatePageProgress, { passive: true });
window.addEventListener("resize", updatePageProgress);
updatePageProgress();
