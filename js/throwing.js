const throwing = (() => {
  const gravity = 9.81;
  const drag = .48;
  const windup = .085;
  const bonus = 250;
  const skill = 50;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const carry = seconds => -Math.expm1(-drag * seconds) / drag;
  const drop = seconds => gravity * (seconds - carry(seconds)) / drag;
  const crossing = (launch, across) => -Math.log1p(-drag * (launch.across - across) / launch.outward) / drag;

  function sample(launch, seconds) {
    const distance = carry(seconds);
    return {
      across: launch.across - launch.outward * distance,
      position: launch.position + launch.forward * distance + launch.wind * (seconds - distance) / drag,
      high: launch.high + launch.lift * distance - drop(seconds)
    };
  }

  function trajectory(paper, progress) {
    const point = sample(paper.launch, progress * (paper.duration - windup));
    const blend = progress ** 6;
    for (const axis of ['position','across','high']) point[axis] += (paper[axis] - paper.impact[axis]) * blend;
    return point;
  }

  function solve(goal, input, speed, ideal) {
    const {number, request, ahead, distance, balcony} = goal;
    const {pull, steer, flick} = input;
    const pace = clamp(.78 + pull * .14 + flick * .08, .78, 1.28);
    const baseTime = balcony ? .65 : .52;
    const range = carry(baseTime);
    const targetDepth = request?.across ?? (balcony ? -4.54 : -5.6);
    const origin = distance - ahead + 1.05;
    const launch = {
      across: -.57, position: origin, high: 1.36,
      wind: (goal.event?.wind ?? 0) * 5.4,
      outward: (-.57 - targetDepth) * pace / range,
      forward: (ideal - 1.05 + (ahead - ideal) * .68 + steer * 2.65) * pace / range
        + (speed - 4.4) * .38 + (pace - 1) * 6,
      lift: ((balcony ? 4.74 : art.handleHeight) - 1.36 + drop(baseTime)) / range
        + (pull - 1) * (balcony ? 4 : 4.9) + (flick - 1) * .34
    };
    const startSpin = steer < -.08 ? -1 : 1;
    let seconds = crossing(launch, balcony ? -4.54 : -5.6);
    let end = sample(launch, seconds);
    let glideDistance = 0;
    let kind = 'miss';
    let error;
    let rotation = -.12;
    let tilt = .95;
    const gate = art.gateLayout(number);
    const toHandle = Math.abs(Math.abs(end.position - distance) - gate.handle);
    const atStep = sample(launch, crossing(launch, -5));
    const short = !balcony && atStep.high < -.07;

    if (request && ['catch','sixer','tray'].includes(request.kind)) {
      const arrival = crossing(launch, request.across);
      const point = sample(launch, arrival);
      const delta = Math.hypot(point.position - distance - request.offset, point.high - request.high);
      if (delta <= .54 && (request.kind !== 'tray' || end.high >= art.railTop)) {
        seconds = arrival;
        end = {across: request.across, position: distance + request.offset, high: request.high};
        kind = request.kind;
        tilt = kind === 'tray' ? .35 : 1;
      }
    }

    if (kind === 'miss') {
      const offset = end.position - distance;
      const throughDoor = gate.open && Math.abs(offset) < .74;
      if (short) {
        let low = 0;
        let high = seconds;
        for (let iteration = 0; iteration < 12; iteration++) {
          const middle = (low + high) / 2;
          if (sample(launch, middle).high > .14) low = middle;
          else high = middle;
        }
        seconds = high;
        end = sample(launch, seconds);
        error = 'Too short';
      } else if (Math.abs(offset) > (balcony ? 1.94 : 1.66)) {
        error = offset > 0 ? 'Too far right' : 'Too far left';
      } else if (end.high > (balcony ? 5.98 : 2.65)) {
        error = 'Too high';
      } else if (balcony) {
        if (end.high < art.railTop - .29) error = 'Too low';
        else if (end.high < art.railTop + .23) {
          kind = 'rail';
          end.high = art.railTop + .06;
          tilt = .52;
        } else kind = 'loft';
      } else if (throughDoor || end.high < .67) {
        kind = throughDoor ? 'skip' : 'slide';
        glideDistance = end.position - atStep.position;
        seconds = crossing(launch, -5);
        end = {...atStep, high: art.threshold + .06};
        tilt = .34;
      } else if (toHandle < .33 && Math.abs(end.high - art.handleHeight) <= .37) {
        kind = 'hook';
        end.position = distance + Math.sign(offset || 1) * gate.handle;
        end.high = art.handleHeight;
        rotation = .06;
      } else kind = 'bank';
    }
    const hit = kind !== 'miss';
    const special = kind === request?.kind;
    const perfect = hit && goal.green && (special || Math.abs(end.position + glideDistance - distance) < .7);
    return {
      ...end, launch, impact: sample(launch, seconds), duration: seconds + windup,
      number, balcony, kind, hit, perfect, special, error, rotation, tilt, glideDistance,
      direction: end.position < distance ? -1 : 1,
      spin: startSpin * (flick > 1.45 || kind === 'sixer' ? 2 : 1)
    };
  }

  function input(dragging, now, goal) {
    if (dragging.keyboard) {
      const cycle = ((now - dragging.start) / 1250) % 2;
      const compensation = (goal.event?.wind ?? 0) * (goal.balcony ? .31 : .19);
      const steer = (goal.request?.offset ?? 0) / 2.65 - compensation;
      return {pull: .3 + (1 - Math.abs(cycle - 1)) * 1.37, steer, flick: 1};
    }
    const pull = (dragging.top - dragging.y) / dragging.unit;
    const steer = (dragging.x - dragging.left) / dragging.unit;
    const seconds = Math.max(.09, (dragging.moved - dragging.start) / 1000);
    return {pull: clamp(pull, -.2, 1.95), steer: clamp(steer, -1.45, 1.45), flick: clamp(Math.hypot(pull, steer) / (seconds * 4), .2, 2.1)};
  }
  return {solve, input, trajectory, bonus, skill, windup};
})();
