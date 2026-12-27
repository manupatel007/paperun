'use strict';

const get = id => document.getElementById(id);
const scene = get('scene');
const ctx = scene.getContext('2d', { alpha: false });
const dialog = document.querySelector('dialog');
const effects = get('flight').getContext('2d');
const total = 12;
const ideal = 8.65;
const landings = {
  slide: 'Under the gate!', hook: 'Handle catch!', skip: 'Through the door!',
  bank: 'Doorstep bounce!', rail: 'Rail flip!', loft: 'Over the rail!'
};
let width, height, street, engine, shot;
let mode = 'menu';
let time = 0;
let travel = 0;
let stopIndex = 0;
let hits = 0;
let perfects = 0;
let streak = 0;
let score = 0;
let speed = 3.45;
let landed = [];
let messageUntil = 0;
let finishAt = 0;
let menuPainted = false;
let audio;
let record = 0;
let muted = false;

try {
  record = Number(localStorage.getItem('paperun.routeBest')) || 0;
  muted = localStorage.getItem('paperun.muted') === 'true';
} catch {}

function saveSettings() {
  try {
    localStorage.setItem('paperun.routeBest', record);
    localStorage.setItem('paperun.muted', muted);
  } catch {}
}

function updateSound() {
  get('audio').setAttribute('aria-label', muted ? 'Enable sound' : 'Mute sound');
  get('audio').querySelector('use').setAttribute('href', muted ? '#mute' : '#sound');
}

function tone(start, end, length = .13, delay = 0) {
  if (muted || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const when = audio.currentTime + delay;
  oscillator.type = 'triangle';
  oscillator.frequency.setValueAtTime(start, when);
  oscillator.frequency.exponentialRampToValueAtTime(end, when + length);
  gain.gain.setValueAtTime(.001, when);
  gain.gain.linearRampToValueAtTime(.105, when + .008);
  gain.gain.exponentialRampToValueAtTime(.001, when + length);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(when);
  oscillator.stop(when + length);
}

function motor() {
  if (!audio) return;
  if (!engine) {
    const hum = audio.createOscillator();
    const filter = audio.createBiquadFilter();
    const volume = audio.createGain();
    hum.type = 'sawtooth';
    filter.frequency.value = 180;
    volume.gain.value = 0;
    hum.connect(filter).connect(volume).connect(audio.destination);
    hum.start();
    engine = { hum, volume };
  }
  engine.volume.gain.setTargetAtTime(mode === 'playing' && !muted ? .028 : 0, audio.currentTime, .06);
  engine.hum.frequency.setTargetAtTime(34 + speed * 6, audio.currentTime, .32);
}

function resize() {
  width = innerWidth;
  height = innerHeight;
  const scale = Math.min(2, devicePixelRatio, 2200 / width);
  for (const layer of [ctx, effects]) {
    layer.canvas.width = Math.round(width * scale);
    layer.canvas.height = Math.round(height * scale);
    layer.setTransform(scale, 0, 0, scale, 0, 0);
  }
  art.texture(get('grain'), Math.min(width, 1900), Math.min(height, 1200));
  street = art.street(ctx, width, height);
  menuPainted = false;
  draw();
}

function updateScore() {
  get('score').textContent = score + ' pts';
  get('delivered').textContent = `${hits}/${total}`;
}

function routeUI(home) {
  get('menu').hidden = get('record').hidden = get('info').hidden = get('shade').hidden = !home;
  get('stop').hidden = get('score').hidden = get('collected').hidden = get('guide').hidden = home;
  get('feedback').hidden = true;
  get('best').textContent = record;
  updateScore();
}

function showMenu() {
  dialog.close();
  mode = 'menu';
  travel = art.spacing * 3 - 7.25;
  shot = null;
  landed = [];
  stopIndex = 0;
  motor();
  routeUI(true);
  document.activeElement.blur();
}

function showPanel(state) {
  mode = state;
  motor();
  const help = state === 'help';
  const paused = state === 'paused';
  get('heading').textContent = help ? 'How to play' : paused ? 'Route paused' : 'Route complete';
  get('instructions').hidden = !help;
  get('results').hidden = help;
  get('primary').textContent = help ? 'Start Route' : paused ? 'Resume' : 'Ride Again';
  get('total').textContent = score + ' pts';
  const newBest = state === 'over' && score > record;
  if (newBest) {
    record = score;
    saveSettings();
  }
  const best = newBest ? 'New best!' : `Best: ${record}`;
  get('summary').textContent = `${hits}/${total} delivered  \u00b7  ${perfects} perfect  \u00b7  ${best}`;
  dialog.showModal();
}

function resume() {
  dialog.close();
  mode = 'playing';
  document.activeElement.blur();
  motor();
}

function startRoute() {
  travel = art.spacing * 3 - 15.4;
  speed = 3.45;
  shot = null;
  landed = [];
  hits = perfects = score = streak = stopIndex = messageUntil = finishAt = 0;
  tone(420, 680);
  tone(610, 910, .18, .12);
  resume();
  routeUI(false);
  draw();
}

function target() {
  const number = stopIndex + 3;
  const balcony = [2, 4, 5, 8, 10, 11].includes(stopIndex);
  const across = balcony ? -4.61 : -5.48;
  const high = balcony ? 4.73 : 1.16;
  const ahead = number * art.spacing - travel;
  const screen = street.project(across, high, ahead);
  const radius = Math.max(24, Math.min(screen.scale * .68, height * .078));
  const green = Math.abs(ahead - ideal) <= 1.28;
  return { ...screen, radius, green, ahead, across, high, number, balcony };
}

function contact(goal, hit, offset, rise) {
  const { number, balcony } = goal;
  const center = number * art.spacing;
  const direction = offset < 0 ? -1 : 1;
  const position = center + offset * 1.02;
  const low = rise > .18 || (Math.abs(rise) <= .18 && number % 2 === 1);
  if (!hit) return { kind: 'miss', position, across: goal.across, high: goal.high - rise * .65, rotation: .21, tilt: 1 };
  if (balcony) {
    return low
      ? { kind: 'rail', position, across: -4.54, high: art.railTop + .06, rotation: -.16, tilt: .52 }
      : { kind: 'loft', position, across: -4.57, high: 4.9 - rise * .34, rotation: .12, tilt: .84 };
  }
  const gate = art.gateLayout(number);
  if (gate.open && Math.abs(offset) < .72) {
    return { kind: 'skip', position, across: -5, high: art.threshold + .06, rotation: -.28, tilt: .45 };
  }
  if (low) {
    return { kind: 'slide', position, across: -5, high: art.threshold + .06, rotation: -.09, tilt: .34 };
  }
  if (Math.abs(Math.abs(offset) - gate.handle) < .43) {
    return { kind: 'hook', position: center + direction * gate.handle, across: -5.6, high: art.handleHeight, rotation: direction * .06, tilt: 1 };
  }
  return { kind: 'bank', position, across: -5.6, high: goal.high - rise * .65, rotation: -.12, tilt: .95 };
}

function watchingLanding() {
  return landed.length > 0 && time - landed.at(-1).arrival < .61;
}

function throwPaper(event, aim = 0) {
  if (mode !== 'playing' || shot || watchingLanding() || stopIndex >= total) return;
  const goal = target();
  const errorX = event ? (event.clientX - goal.left) / goal.radius : (ideal - goal.ahead) / 1.45;
  const errorY = event ? (event.clientY - goal.top) / goal.radius : 0;
  const accuracy = Math.hypot(errorX, errorY);
  const hit = goal.ahead <= 13.8 && accuracy <= 1.12;
  const perfect = hit && goal.green && accuracy <= .65;
  const error = goal.ahead > 13.8 || (!event && goal.ahead > ideal) ? 'Too early' : event ? 'Off target' : 'Too late';
  const offset = Math.max(-2.5, Math.min(2.5, errorX));
  const rise = event ? Math.max(-2, Math.min(2, errorY)) : aim;
  shot = {
    release: time, duration: goal.balcony ? .52 : .43, speed, hit, perfect, error,
    number: goal.number, balcony: goal.balcony, direction: offset < 0 ? -1 : 1,
    ...contact(goal, hit, offset, rise)
  };
  tone(290, 80, .15);
}

function settle(paper) {
  const hit = paper?.hit;
  let message = paper?.error ?? 'Missed stop';
  if (hit) {
    hits++;
    if (paper.perfect) perfects++;
    const reward = (paper.perfect ? 150 : 100) + Math.min(5, streak) * 10;
    score += reward;
    streak++;
    message = `${landings[paper.kind]} +${reward}`;
    if (streak > 1) message += `  \u00b7  ${streak} in a row`;
    if (paper.kind === 'hook' || paper.kind === 'rail') {
      tone(1590, 1390, .21);
      tone(2230, 2150, .16, .04);
    } else {
      tone(175, 62, .1);
      tone(paper.kind === 'slide' ? 680 : 195, 78, .16, .12);
    }
    tone(720, paper.perfect ? 1480 : 1020, .23, .26);
  } else {
    streak = 0;
    tone(205, 100, .23);
  }
  if (paper) landed.push({ ...paper, arrival: time });
  shot = null;
  stopIndex++;
  updateScore();
  get('feedback').hidden = false;
  get('feedback').textContent = message;
  get('feedback').className = hit ? 'hit' : 'miss';
  get('feedback').classList.toggle('balcony', Boolean(paper?.balcony));
  messageUntil = time + .98;
  if (stopIndex === total) finishAt = time + 1.32;
  speed = 3.45 + stopIndex * .17;
  motor();
}

function step(delta) {
  time += delta;
  if (mode !== 'playing') return;
  const recent = landed.at(-1);
  const focus = recent?.hit ? Math.max(0, 1 - (time - recent.arrival) / .72) : 0;
  travel += speed * delta * (1 - .8 * focus);
  landed = landed.filter(paper => paper.position - travel > .5);
  if (time >= messageUntil) get('feedback').hidden = true;
  if (finishAt) {
    if (time >= finishAt) showPanel('over');
  } else if (shot) {
    if (time - shot.release >= shot.duration) settle(shot);
  } else if (target().ahead < 5.9) settle(null);
}

function marker(goal, menu) {
  const { left, top, radius } = goal;
  const far = goal.ahead > 13.8;
  const color = far ? '#ffffff' : goal.green ? '#44ffab' : '#ffbd22';
  effects.save();
  effects.translate(left, top);
  effects.shadowColor = '#0b1619ae';
  effects.shadowBlur = 6;
  art.oval(effects, far ? '#192d4252' : goal.green ? '#00a57559' : '#ffa30042', 0, 0, radius);
  effects.lineWidth = Math.max(3, radius * .095);
  effects.strokeStyle = color;
  effects.stroke();
  effects.shadowBlur = 0;
  art.oval(effects, color, 0, 0, radius * .14);
  effects.lineWidth = 1.75;
  effects.strokeStyle = '#fff';
  effects.stroke();
  effects.globalAlpha = .5;
  effects.beginPath();
  effects.arc(0, 0, radius + 7 + 4 * Math.sin(time * 5), 0, 2 * Math.PI);
  effects.stroke();
  effects.restore();
  if (!menu) {
    const instruction = far ? 'Get ready' : goal.green ? 'Throw now!' : 'Tap the ring';
    const hint = `${stopIndex + 1}/${total}  \u00b7  ${goal.balcony ? 'Balcony' : 'Gate'}  \u00b7  ${instruction}`;
    if (get('guide').textContent !== hint) get('guide').textContent = hint;
  }
}

function flight(paper) {
  const progress = Math.min(1, (time - paper.release - .085) / (paper.duration - .085));
  if (progress < 0) return;
  const end = street.project(paper.across, paper.high, paper.position - travel);
  const start = { left: width * (width < height ? .43 : .305), top: height * .78 };
  const skim = paper.kind === 'slide' || paper.kind === 'skip';
  const arc = Math.min(height * (skim ? .11 : paper.balcony ? .15 : .24), width * .3);
  const point = fraction => ({
    left: start.left + (end.left - start.left) * fraction + Math.sin(fraction * Math.PI) * width * .092,
    top: start.top + (end.top - start.top) * fraction - arc * 4 * fraction * (1 - fraction)
  });
  for (let index = 1; index <= 7; index++) {
    const trail = point(Math.max(0, progress - .023 * index));
    art.oval(effects, '#fffcea9c', trail.left, trail.top, 4 - index * .48);
  }
  const position = point(progress);
  const size = Math.min(width * .26, height * .3) * (1 - progress) ** 2 + Math.max(26, end.scale * .54);
  const rotation = (2 * Math.PI + paper.rotation) * progress;
  const tilt = 1 + (paper.tilt - 1) * progress ** 3;
  const pivot = paper.kind === 'hook' ? paper.direction * .19 * progress ** 3 : 0;
  art.folded(effects, position.left, position.top, size, rotation, tilt, pivot);
}

function draw() {
  const menu = mode === 'menu' || mode === 'help';
  const recent = shot || landed.at(-1);
  if (!menu || !menuPainted) street.draw(travel, time, !menu, recent, landed);
  menuPainted = menu;
  effects.clearRect(0, 0, width, height);
  const motion = menu ? 0 : Math.sin(time * 22) * 1.4 + Math.sin(time * 5) * 2;
  get('bike').style.transform = `translateY(${motion}px)`;
  const age = recent ? time - recent.release : 2;
  const lift = age < .11 ? age / .11 : Math.max(0, 1 - (age - .11) * 6);
  const lower = age < .11 ? 0 : Math.min(1, (age - .11) * 8, Math.max(0, (1.19 - age) * 5));
  get('hand').classList.toggle('empty', age >= .085 && age < .46);
  get('hand').style.transform = `translate(${lift * 10}%,${lower * 115 - lift * 21}%) rotate(${Math.sin(time * 2) * 1.4 + lift * 17}deg)`;
  if (!menu) get('guide').hidden = Boolean(shot || finishAt || watchingLanding());
  if (shot) flight(shot);
  else if (stopIndex < total && !watchingLanding()) marker(target(), menu);
}

get('audio').onclick = () => {
  muted = !muted;
  saveSettings();
  updateSound();
  get('audio').blur();
  tone(420, 640);
  motor();
};
get('info').onclick = () => showPanel('help');
get('start').onclick = startRoute;
get('stop').onclick = () => {
  if (mode === 'playing') showPanel('paused');
};
get('primary').onclick = () => mode === 'paused' ? resume() : startRoute();
get('home').onclick = showMenu;
dialog.oncancel = event => {
  event.preventDefault();
  if (mode === 'paused') resume();
  else showMenu();
};
scene.onpointerdown = event => {
  if (event.button !== 0 || !event.isPrimary) return;
  if (mode === 'menu') startRoute();
  else throwPaper(event);
};
window.onkeydown = event => {
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.code === 'Escape' || event.code === 'KeyP') {
    if (mode === 'playing') {
      event.preventDefault();
      showPanel('paused');
    } else if (mode === 'paused' && event.code === 'KeyP') resume();
    return;
  }
  if (!['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) return;
  if (event.code === 'Space' && document.activeElement.tagName === 'BUTTON') return;
  event.preventDefault();
  if (mode === 'menu') startRoute();
  else throwPaper(null, event.code === 'ArrowUp' ? -.5 : event.code === 'ArrowDown' ? .5 : 0);
};
window.onblur = () => {
  if (mode === 'playing') showPanel('paused');
};
window.onresize = resize;
let lastFrame;
function frame(now) {
  let remaining = Math.min(.08, (now - (lastFrame ?? now)) / 1000);
  lastFrame = now;
  if (mode !== 'paused' && mode !== 'over') {
    while (remaining > 0) {
      const delta = Math.min(remaining, 1 / 120);
      step(delta);
      remaining -= delta;
    }
    draw();
  }
  requestAnimationFrame(frame);
}

updateSound();
showMenu();
resize();
requestAnimationFrame(frame);
