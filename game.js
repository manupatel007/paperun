'use strict';

const get = id => document.getElementById(id);
const scene = get('scene');
const street = createStreet(scene);
const radar = createRadar(get('radar'));
const overview = createRadar(get('overview'), true);
const dialog = document.querySelector('dialog');
const effects = get('flight').getContext('2d');
const total = route.stops.length;
const results = [];
const ideal = 8.65;
const greenWindow = 1.28;
const reactionHold = 1.18;
const landings = {
  slide: 'Under the gate!', hook: 'Handle catch!', skip: 'Through the door!',
  bank: 'Doorstep bounce!', rail: 'Rail flip!', loft: 'Over the rail!'
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let width, height, shot;
let response = null;
let mode = 'menu';
let time = 0;
let travel = 0;
let stopIndex = 0;
let hits = 0;
let perfects = 0;
let streak = 0;
let chain = 0;
let longestChain = 0;
let velocity = 0;
let cueIndex = 0;
let score = 0;
let speed = 3.45;
let landed = [];
let messageUntil = 0;
let finishAt = 0;
let menuPainted = false;
let record = 0;
let muted = false;

try {
  record = Number(localStorage.getItem('paperun.rushBest')) || 0;
  muted = localStorage.getItem('paperun.muted') === 'true';
} catch {}

function saveSettings() {
  try {
    localStorage.setItem('paperun.rushBest', record);
    localStorage.setItem('paperun.muted', muted);
  } catch {}
}

function updateSound() {
  get('audio').setAttribute('aria-label', muted ? 'Enable sound' : 'Mute sound');
  get('audio').querySelector('use').setAttribute('href', muted ? '#mute' : '#sound');
}

function resize() {
  width = innerWidth;
  height = innerHeight;
  const scale = Math.min(2, devicePixelRatio, 2200 / width);
  effects.canvas.width = Math.round(width * scale);
  effects.canvas.height = Math.round(height * scale);
  effects.setTransform(scale, 0, 0, scale, 0, 0);
  street.resize(width, height, scale);
  dialogue.measure();
  art.texture(get('grain'), Math.min(width, 1900), Math.min(height, 1200));
  menuPainted = false;
  draw();
}

function updateScore() {
  get('score').textContent = score + ' pts';
  get('delivered').textContent = `${hits}/${total}`;
  get('chain').textContent = chain >= 3 ? 'Rush 2\u00d7' : 'Rush';
  get('rush').classList.toggle('active', chain >= 3);
  get('rush').setAttribute('aria-label', chain >= 3 ? 'Double points active' : `${chain} of 3 perfect throws to double points`);
  Array.from(get('cells').children).forEach((cell, index) => cell.classList.toggle('lit', chain > index));
}

function routeUI(home) {
  response = null;
  dialogue.hide();
  dialogue.silence();
  get('navigation').hidden = home;
  get('rush').hidden = home;
  get('game').classList.toggle('riding', !home);
  get('menu').hidden = get('record').hidden = get('info').hidden = get('shade').hidden = !home;
  get('stop').hidden = get('score').hidden = get('collected').hidden = get('guide').hidden = home;
  get('feedback').hidden = true;
  get('best').textContent = record;
  updateScore();
}

function showMenu() {
  dialog.close();
  mode = 'menu';
  travel = route.stops[0].distance - 7.25;
  shot = null;
  landed = [];
  stopIndex = 0;
  sound.play(false);
  routeUI(true);
  document.activeElement.blur();
}

function showPanel(state) {
  mode = state;
  dialogue.silence();
  sound.play(false);
  const help = state === 'help';
  if (help) dialogue.preview(muted);
  const paused = state === 'paused';
  const title = perfects === total ? 'Perfect route!' : hits === total ? 'All delivered!' : 'Route complete';
  get('heading').textContent = help ? 'How to play' : paused ? 'Route paused' : title;
  get('instructions').hidden = !help;
  get('results').hidden = help;
  dialog.classList.toggle('with-map', !help);
  if (!help) overview(route.pose(travel), travel, results);
  get('primary').textContent = help ? 'Start Route' : paused ? 'Resume' : 'Ride Again';
  get('total').textContent = score + ' pts';
  const newBest = state === 'over' && score > record;
  if (newBest) {
    record = score;
    saveSettings();
  }
  const best = newBest ? 'New best!' : `Best: ${record}`;
  get('summary').textContent = `${hits}/${total} delivered  \u00b7  ${perfects} perfect  \u00b7  ${best}`;
  get('highlight').textContent = longestChain >= 3 ? `Longest perfect chain: ${longestChain}` : 'Chain 3 perfect throws for double points';
  dialog.showModal();
}

function resume(restart = false) {
  dialog.close();
  mode = 'playing';
  document.activeElement.blur();
  sound.play(!muted, restart);
}

function startRoute() {
  travel = route.stops[0].distance - 15.4;
  results.length = 0;
  speed = 3.45;
  shot = null;
  landed = [];
  hits = perfects = score = streak = stopIndex = messageUntil = finishAt = 0;
  chain = longestChain = cueIndex = 0;
  velocity = speed;
  resume(true);
  routeUI(false);
  draw();
}

function target() {
  const { number, balcony, distance } = route.stops[stopIndex];
  const across = balcony ? -4.61 : -5.48;
  const high = balcony ? 4.73 : 1.16;
  const ahead = distance - travel;
  const screen = street.project(across, high, ahead);
  const radius = Math.max(24, Math.min(screen.scale * .68, height * .078));
  const green = Math.abs(ahead - ideal) <= greenWindow;
  return { ...screen, radius, green, ahead, across, high, number, balcony, distance };
}

function contact(goal, hit, offset, rise) {
  const { number, balcony } = goal;
  const center = goal.distance;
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
  return response && time - response.at < reactionHold;
}

function throwPaper(event, aim = 0) {
  if (mode !== 'playing' || shot || watchingLanding() || stopIndex >= total) return;
  const goal = target();
  if (goal.ahead > 16) return;
  response = null;
  dialogue.hide();
  dialogue.silence();
  const errorX = event ? (event.clientX - goal.left) / goal.radius : (ideal - goal.ahead) / 1.45;
  const errorY = event ? (event.clientY - goal.top) / goal.radius : 0;
  const accuracy = Math.hypot(errorX, errorY);
  const hit = goal.ahead <= 13.8 && accuracy <= 1.12;
  const perfect = hit && goal.green && (!event || accuracy <= .65);
  const error = hit ? null : goal.ahead > 13.8 || (!event && goal.ahead > ideal) ? 'Too early' : event ? 'Off target' : 'Too late';
  const offset = Math.max(-2.5, Math.min(2.5, errorX));
  const rise = event ? Math.max(-2, Math.min(2, errorY)) : aim;
  shot = {
    release: time, duration: goal.balcony ? .52 : .43, speed: velocity, hit, perfect, error,
    number: goal.number, balcony: goal.balcony, direction: offset < 0 ? -1 : 1,
    ...contact(goal, hit, offset, rise)
  };
  sound.launch();
}

function settle(paper) {
  const hit = paper?.hit;
  const previous = chain;
  chain = paper?.perfect ? chain + 1 : 0;
  longestChain = Math.max(chain, longestChain);
  let verdict = paper?.error ?? 'Missed stop';
  let detail = previous >= 3 ? 'Rush ended' : stopIndex === total - 1 ? 'End of route' : 'Next paper ready';
  if (hit) {
    hits++;
    if (paper.perfect) perfects++;
    const base = (paper.perfect ? 150 : 100) + Math.min(5, streak) * 10;
    const reward = chain >= 3 ? base * 2 : base;
    score += reward;
    streak++;
    verdict = chain === 3 ? 'Morning Rush!' : chain ? 'Perfect!' : 'Delivered!';
    const combo = chain >= 3 ? `${chain} perfect \u00b7 ` : previous >= 3 ? 'Rush ended \u00b7 ' : '';
    detail = `${combo}${landings[paper.kind]}  +${reward}`;
  } else {
    streak = 0;
  }
  sound.landing(paper, chain, stopIndex === total - 1);
  response = {
    index: stopIndex, number: route.stops[stopIndex].number, at: time,
    kind: paper?.kind ?? 'skipped', still: reducedMotion.matches
  };
  const voiceDuration = dialogue.respond(paper, stopIndex, muted);
  response.recorded = voiceDuration > 0;
  if (paper) landed.push({ ...paper, arrival: time });
  results.push(Boolean(hit));
  shot = null;
  stopIndex++;
  updateScore();
  get('feedback').hidden = false;
  get('verdict').textContent = verdict;
  get('detail').textContent = detail;
  get('feedback').className = chain ? 'perfect' : hit ? 'hit' : 'miss';
  messageUntil = time + reactionHold;
  if (stopIndex === total) finishAt = time + Math.max(2.05, voiceDuration + .2);
  speed = 3.45 + stopIndex * .135;
}

function step(delta) {
  time += delta;
  if (mode !== 'playing') return;
  const reactionAge = response ? time - response.at : Infinity;
  const focus = Math.max(0, Math.min(1, (1.12 - reactionAge) / .65));
  const untilNext = (route.stops[stopIndex]?.distance ?? travel) - travel;
  const cruise = Math.max(0, Math.min(1, (untilNext - 14) / 8));
  const rush = chain >= 3 ? 1 : 0;
  const acceleration = Math.min(1, reactionAge / 1.22);
  const throttle = speed + rush * .42 + cruise * acceleration * (2.8 + rush * 1.75);
  velocity = throttle * (1 - .74 * focus);
  travel += velocity * delta;
  if (cueIndex < route.districts.length && route.districts[cueIndex].corner - travel < 10) {
    sound.streetCue(cueIndex++);
  }
  landed = landed.filter(paper => paper.position - travel > .5);
  if (time >= messageUntil) get('feedback').hidden = true;
  if (response && (reactionAge >= 1.84 || (!watchingLanding() && untilNext <= 16 && !finishAt))) dialogue.hide();
  if (finishAt) {
    if (time >= finishAt) showPanel('over');
  } else if (shot) {
    if (time - shot.release >= shot.duration) settle(shot);
  } else if (target().ahead < 5.9) settle(null);
}

function marker(goal, menu) {
  const { left, top, radius } = goal;
  const far = goal.ahead > 13.8;
  const late = goal.ahead < ideal - greenWindow;
  const color = far ? '#ffffff' : goal.green ? '#44ffab' : late ? '#ff8751' : '#ffbd22';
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
  const closing = Math.max(0, Math.min(1, (goal.ahead - ideal - greenWindow) / (13.8 - ideal - greenWindow)));
  const countdown = Math.max(0, Math.min(1, (goal.ahead - ideal + greenWindow) / (greenWindow * 2)));
  effects.lineWidth = goal.green ? 3.5 : 2;
  effects.globalAlpha = goal.green ? 1 : .76;
  effects.beginPath();
  const outside = radius + 7 + closing * radius * .72;
  effects.arc(0, 0, outside, -Math.PI / 2, Math.PI * (2 * countdown - .5));
  effects.stroke();
  if (goal.green) {
    effects.fillStyle = color;
    for (let tick = 0; tick < 4; tick++) {
      effects.rotate(Math.PI / 2);
      effects.fillRect(radius + 11, -2, 9, 4);
    }
  }
  effects.restore();
  if (!menu) {
    get('guide').classList.toggle('now', goal.green);
    const instruction = far ? 'Get ready' : goal.green ? 'Throw now!' : late ? 'Last chance!' : 'Aim for green';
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

function navigation(rider, next) {
  radar(rider, travel, results);
  const district = route.districts[rider.index];
  if (get('district').textContent !== district.name) get('district').textContent = district.name;
  if (!next || next.distance - travel <= 16) return;
  get('guide').classList.remove('now');
  const remaining = district.corner - travel;
  const turn = district.turn > 0 ? '\u21b1 Right' : '\u21b0 Left';
  const text = rider.lean ? `Entering ${route.districts[Math.floor(stopIndex / 3)].name}`
    : district.turn && remaining < 16 ? `${turn} in ${Math.ceil(remaining)} m` : `Next delivery in ${Math.ceil(next.distance - travel)} m`;
  if (get('guide').textContent !== text) get('guide').textContent = text;
}

function impact(paper) {
  const age = time - paper.arrival;
  if (!paper.hit || age > .48) return;
  const center = street.project(paper.across, paper.high, paper.position - travel);
  const size = Math.max(24, Math.min(center.scale * .46, height * .07));
  const phase = age / .48;
  effects.save();
  effects.translate(center.left, center.top);
  effects.globalAlpha = (1 - phase) ** 2;
  effects.lineWidth = 3;
  effects.strokeStyle = paper.perfect ? '#fff6b0' : '#fff';
  effects.beginPath();
  effects.arc(0, 0, size * (.48 + 1.65 * Math.sqrt(phase)), 0, Math.PI * 2);
  effects.stroke();
  if (paper.perfect) {
    effects.globalAlpha = 1 - phase;
    effects.translate(0, size * phase ** 2 * .76);
    for (let ray = 0; ray < 16; ray++) {
      effects.rotate(Math.PI / 8);
      const distance = size * (.52 + (ray % 3 + 2) * (1 - (1 - phase) ** 3) * .57);
      effects.fillStyle = ['#ffce1e', '#fffdef', '#ff902a', '#85ffcc'][ray % 4];
      effects.fillRect(distance, -2, size * (.3 - phase * .22), 4);
    }
  }
  effects.restore();
}

function slipstream(strength) {
  if (strength <= 0) return;
  effects.save();
  effects.translate(width * .55, height * .49);
  effects.lineWidth = 2;
  effects.beginPath();
  for (let index = 0; index < 31; index++) {
    const angle = index * 2.4;
    const phase = (time * 2.3 + index * .53) % 1;
    const left = Math.cos(angle) * width;
    const top = Math.sin(angle) * height;
    const start = .47 + phase * .32;
    effects.moveTo(left * start, top * start);
    effects.lineTo(left * (start + .086), top * (start + .086));
  }
  effects.globalAlpha = .27 * strength;
  effects.strokeStyle = chain >= 3 ? '#ffe98f' : '#fff';
  effects.stroke();
  effects.restore();
}

function draw() {
  const menu = mode === 'menu' || mode === 'help';
  const recent = shot || landed.at(-1);
  const rider = route.pose(travel);
  const next = route.stops[stopIndex];
  const boost = menu || reducedMotion.matches ? 0 : Math.min(1, Math.max(0, (velocity - 5) / 4));
  if (!menu || !menuPainted) street.draw(travel, time, !menu, recent, landed, rider, next, boost, response);
  if (response && !get('quip').hidden) {
    const point = watchingLanding() ? street.speaker?.(response.index) : null;
    dialogue.position(point, width, height);
  }
  if (mode === 'playing') sound.ride(velocity, chain);
  if (!menu) navigation(rider, next);
  menuPainted = menu;
  effects.clearRect(0, 0, width, height);
  slipstream(boost);
  if (!reducedMotion.matches && recent?.arrival != null) impact(recent);
  const motion = menu || reducedMotion.matches ? 0 : Math.sin(time * 22) * 1.4 + Math.sin(travel * 1.7) * (2 + boost);
  get('bike').style.transform = `translateY(${motion + boost * 11}px) rotate(${rider.lean * 4}deg)`;
  const age = recent ? time - recent.release : 2;
  const lift = age < .11 ? age / .11 : Math.max(0, 1 - (age - .11) * 6);
  const lower = age < .11 ? 0 : Math.min(1, (age - .11) * 8, Math.max(0, (1.19 - age) * 5));
  get('hand').classList.toggle('empty', age >= .085 && age < .46);
  get('hand').style.transform = `translate(${lift * 10}%,${lower * 115 - lift * 21}%) rotate(${Math.sin(time * 2) * 1.4 + lift * 17}deg)`;
  if (!menu) get('guide').hidden = Boolean(shot || finishAt || watchingLanding());
  if (shot && !street.physicalPaper) flight(shot);
  if (!shot && next && next.distance - travel <= 16 && !watchingLanding()) marker(target(), menu);
}

get('audio').onclick = () => {
  muted = !muted;
  if (muted) dialogue.silence();
  saveSettings();
  updateSound();
  get('audio').blur();
  sound.play(mode === 'playing' && !muted);
};
get('info').onclick = () => showPanel('help');
get('start').onclick = startRoute;
get('stop').onclick = () => {
  if (mode === 'playing') showPanel('paused');
};
get('navigation').onclick = get('stop').onclick;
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
  if (['Escape', 'KeyP', 'KeyM'].includes(event.code)) {
    if (mode === 'playing') {
      event.preventDefault();
      showPanel('paused');
    } else if (mode === 'paused' && event.code !== 'Escape') resume();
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
  const milliseconds = now - (lastFrame ?? now);
  if (mode === 'playing') street.adapt?.(milliseconds);
  let remaining = Math.min(.1, milliseconds / 1000);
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
street.ready?.catch(error => console.warn('Shanti Nagar asset unavailable:', error.message)).then(() => {
  menuPainted = false;
  draw();
});
requestAnimationFrame(frame);
