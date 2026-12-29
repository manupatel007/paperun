function streetCast(scene, collection, shadow) {
  const plane = new THREE.PlaneGeometry();
  const halfTurn = Math.PI / 2;
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => clamp(value) ** 2 * (3 - 2 * clamp(value));
  const actors = new THREE.Group();
  actors.name = 'StreetCast';
  scene.add(actors);

  function model(name) {
    const group = collection.getObjectByName(name).clone();
    group.traverse(part => { if (part.isMesh) part.receiveShadow = true; });
    actors.add(group);
    return group;
  }

  function shade(parent, width, length, high) {
    const contact = new THREE.Mesh(plane, shadow);
    contact.rotation.x = -halfTurn;
    contact.position.y = high;
    contact.scale.set(width, length, 1);
    parent.add(contact);
  }

  function place(group, origin, along, across, high, turn) {
    const point = route.move(origin, along, across);
    group.position.set(point.x, high, point.z);
    group.rotation.y = turn - point.heading;
  }

  const parked = model('Scooter');
  parked.rotation.set(0, Math.PI + .35, -.091);
  parked.position.set(-3.03, .018, -25.9);
  parked.traverse(part => { if (part.isMesh) part.castShadow = true; });
  const scooter = model('Scooter');
  scooter.name = 'Oncoming';
  const driver = model('Driver');
  const helmet = driver.getObjectByName('Helmet');
  scooter.add(driver);
  const front = scooter.getObjectByName('ScooterFront');
  const rear = scooter.getObjectByName('ScooterRear');
  shade(scooter, 1.27, 2.72, .033);

  const auto = model('Rickshaw');
  const wheels = ['AutoFront', 'AutoLeft', 'AutoRight'].map(name => auto.getObjectByName(name));
  shade(auto, 2.32, 3.76, .04);
  const pedestrian = model('Walker');
  shade(pedestrian, .85, .62, .01);
  const walker = joints(pedestrian, 'Walker');
  let lastPass = -1;
  const ranks = [];
  for (const district of route.districts) {
    const along = [29, 24, 0, 39, 20][district.index];
    if (!along) continue;
    for (const at of district.index === 1 ? [along, 36] : [along]) {
      const taxi = auto.clone();
      taxi.name = 'TaxiStand';
      place(taxi, district.origin, at, 2.59, .016, -.056);
      actors.add(taxi);
      ranks.push({ taxi, distance: district.start + at });
    }
  }

  function traffic(travel, time) {
    parked.visible = travel < 28;
    for (const {taxi, distance} of ranks) taxi.visible = distance - travel > -4 && distance - travel < 38;
    const district = route.districts.find(entry => travel < entry.corner);
    scooter.visible = auto.visible = pedestrian.visible = false;
    if (!district) return;
    const along = travel - district.start;
    const pass = [12.7, 19, 29, 12, 26][district.index];
    const progress = (along - pass) * 1.92;
    if (progress < -8) lastPass = -1;
    if (progress > -4 && progress < 0 && lastPass !== district.index) {
      lastPass = district.index;
      sound.passBy();
    }
    scooter.visible = progress < 2 && progress > -37 && along > -3;
    if (scooter.visible) {
      const weave = Math.sin(along * .36);
      place(scooter, district.origin, along - progress, 1.06 + weave * .24, .017, .09 * Math.cos(along * .36));
      front.rotation.x = rear.rotation.x = along * .92 / .252;
      scooter.rotation.z = -.056 * weave;
      const bump = Math.sin(along * 3.78) * .011;
      driver.position.y = bump;
      driver.rotation.x = .015 * Math.sin(time * 6);
      helmet.rotation.y = -.44 * ease((progress + 9) / 9);
      helmet.rotation.x = bump * 1.74;
    }
    const crossing = (district.corner - travel - 6.6) * 2.15;
    auto.visible = district.turn !== 0 && Math.abs(crossing) < 15;
    if (auto.visible) {
      place(auto, district.origin, route.block + .93, crossing * district.turn, .023, -district.turn * halfTurn);
      for (const wheel of wheels) wheel.rotation.x = -crossing / .291;
      auto.rotation.x = Math.sin(crossing * 2.4) * .009;
    }
    pedestrian.visible = along >= 3 && along < 48 && district.turn !== 0;
    if (pedestrian.visible) {
      const distance = Math.max(0, along - 11) * .33;
      const phase = distance * Math.PI / .68;
      const step = Math.sin(phase);
      const direction = district.turn;
      const walking = ease(distance) * ease(11.4 - distance);
      const left = Math.min(5.27, distance - 5.27) * direction;
      const sidewalk = .143 * ease((Math.abs(left) - 3.56) / .37);
      place(pedestrian, district.origin, 50.93, left, sidewalk + .038 * walking * step ** 2, direction * halfTurn);
      stride(walker, phase, walking);
      walker.body.rotation.set(.084, -.14 * step, .045 * step);
      walker.head.rotation.y = -direction * (.71 - .49 * walking) + .097 * Math.sin(time * 3);
      walker.arm.rotation.set(.55 * step, 0, .37);
      walker.palm.rotation.set(2.58, 0, -.36);
      walker.chai.rotation.x = .48 - .55 * step;
    }
  }

  function joints(person, name) {
    const part = suffix => person.getObjectByName(name + suffix);
    const legs = ['Left','Right'].map(side => ({thigh: part(side + 'Leg'), shin: part(side + 'Knee')}));
    return { legs, body: part('Body'), arm: part('Arm'), palm: part('Palm'), head: part('Head'),
      mouth: part('Mouth'), chai: part('Chai'), cup: part('Cup'), skirt: part('Skirt') };
  }

  function stride(actor, phase, amplitude) {
    actor.legs.forEach(({thigh, shin}, index) => {
      const cycle = phase + index * Math.PI;
      thigh.rotation.x = Math.sin(cycle) * amplitude * (actor.skirt ? .25 : .49);
      shin.rotation.x = Math.max(0, Math.cos(cycle)) * amplitude * .62;
    });
    if (actor.skirt) actor.skirt.rotation.x = .13 * amplitude * Math.sin(phase);
  }

  const neighbors = route.stops.map(stop => {
    const name = stop.resident;
    const person = model(name);
    person.name = 'Home' + stop.number;
    const origin = route.pose(stop.distance);
    shade(person,.89,.61,.012);
    return {person, stop, origin, ...joints(person, name)};
  });

  function resident(actor, travel, time, paper, response) {
    const {person, origin, stop, body, arm, palm, head, mouth, chai, cup} = actor;
    const ahead = stop.distance - travel;
    person.visible = ahead > -2 && ahead < 29;
    if (!person.visible) return;

    const walk = ease((17.5 - ahead) / 7.2);
    const gait = Math.sin(walk * Math.PI);
    const step = walk * (stop.balcony ? 2 : 3) * Math.PI;
    const offset = stop.balcony ? -.58 - walk * .86 : 2.94 - walk * 1.56;
    const across = stop.balcony ? -5.07 : -4.22 - walk * .32;
    const face = Math.atan2(-across, ahead + offset);
    const turn = ease((walk - .47) / .53) * Math.min(1.07,face);
    const bob = gait * .037 * Math.sin(step) ** 2;
    place(person, origin, offset, across, (stop.balcony ? 3.38 : .15) + bob, turn);
    stride(actor, step, gait);

    const age = stop.number === response?.number ? time - response.at : -1;
    const react = ease(age / .23) * ease((1.67 - age) / .51);
    const kind = response?.kind;
    const missed = kind === 'miss' || kind === 'skipped';
    const arriving = paper?.number === stop.number && paper.arrival == null;
    const watch = arriving ? ease((time - paper.release) / paper.duration) : 0;
    const stoop = (kind === 'slide' || kind === 'bank' || kind === 'skip') && age > 0
      ? Math.sin(Math.PI * clamp(age / .82)) : 0;
    const cheer = react * (missed ? 0 : 1);
    const shrug = missed ? react : 0;
    const wave = Math.sin(age * 14 + .2);
    const breath = Math.sin(time * 2.15 + stop.number);
    const sip = (stop.number % 2 === 0 ? ease((ahead - 9.5) / 1.6) * ease((15 - ahead) / 2) : 0);
    const toast = cheer * (kind === 'hook' || kind === 'loft' ? 1 : .36);
    const signal = stop.request && age < 0 && !arriving ? ease((16 - ahead) / 3) : 0;
    const reading = actor.ghostReader && age < 0 && !arriving && !response;

    body.rotation.x = .025 * breath + .34 * stoop + .084 * gait - .15 * shrug - .084 * watch + (reading ? .22 : 0);
    body.rotation.z = .058 * Math.sin(step) * gait + .081 * cheer * wave - .097 * shrug;
    body.rotation.y = -.13 * gait * Math.sin(step) - .29 * stoop + .19 * watch;
    head.rotation.y = (face - turn) * ease((21 - ahead) / 8) - .48 * stoop + .42 * wave * shrug;
    head.rotation.x = .037 * breath + (stop.balcony ? .34 : 0) + .22 * stoop - .14 * sip + .16 * cheer * Math.sin(11 * age) + (reading ? .55 : 0);
    head.rotation.z = shrug * .24 - toast * .12;
    const speaking = age >= 0 && response.recorded ? sound.voiceLevel() : null;
    mouth.scale.y = 1 + (speaking === null ? react * (1.6 + 1.48 * Math.sin(35 * age)) : speaking * 3.8);
    arm.rotation.x = .48 * gait * Math.sin(step) - .3 * watch + (reading ? -.92 : 0);
    arm.rotation.z = .16 - .94 * cheer - .75 * shrug - watch * .34 + .32 * stoop + (reading ? -.38 : 0);
    palm.rotation.set(2.64 - 2.37 * cheer - 1.26 * shrug - watch * 1.14 + (reading ? -1.35 : 0), -.22, .34 + cheer * (1.02 + wave * .59) + shrug * 1.46);
    const lift = sip * 1.12 + toast * .79 + .27 * shrug;
    chai.rotation.set(-lift, -.13 - sip * .23, .11 + shrug * .37, 'YXZ');
    cup.rotation.x = lift * .94 - .23 * sip - body.rotation.x;
    if (signal) {
      const low = stop.request.kind === 'slide';
      const reach = stop.request.kind === 'sixer' || stop.request.kind === 'catch';
      arm.rotation.z -= signal * (low ? .58 : 1.02);
      palm.rotation.x += (low ? -.18 : -2.23) * signal;
      palm.rotation.z += signal * (reach ? .79 + .41 * Math.sin(time * 9) : 1.52);
    }
    const caught = paper?.number === stop.number && (paper.kind === 'sixer' || paper.kind === 'catch');
    if (caught) {
      const leap = paper.kind === 'sixer';
      const elapsed = time - paper.release - paper.duration;
      const reach = ease((elapsed + .37) / .37);
      const tuck = ease((elapsed - .09) / .45);
      const jump = leap ? Math.max(0, 1 - (elapsed / .32) ** 2) : 0;
      person.position.y += jump * .24;
      body.rotation.z = -.21 * jump;
      body.rotation.x = .11 * tuck;
      arm.rotation.z = -.84 - reach * (leap ? .61 : .18) + tuck * 1.59;
      palm.rotation.set(.43 + tuck * .39, 0, .74 + tuck * .36);
      for (const leg of actor.legs) leg.shin.rotation.x += .76 * jump;
    }
  }

  const dog = model('Biscuit');
  const dogHead = dog.getObjectByName('BiscuitHead');
  const tail = dog.getObjectByName('BiscuitTail');
  const paws = [0,1,2,3].map(index => dog.getObjectByName(`Paw${index}`));
  shade(dog, .71, 1.36, .011);
  const passing = auto.clone();
  passing.name = 'PassingAuto';
  actors.add(passing);
  const tires = wheels.map(wheel => passing.getObjectByName(wheel.name));

  function tailLight(parent, left, high, forward) {
    const mount = new THREE.Group();
    mount.position.set(left, high, forward);
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(.16, 8, 8),
      new THREE.MeshBasicMaterial({
        color: '#ff3535',
        transparent: true,
        opacity: .55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        toneMapped: false
      })
    );
    const lens = new THREE.Mesh(
      new THREE.SphereGeometry(.055, 8, 8),
      new THREE.MeshBasicMaterial({color: '#ff1e1e', fog: false, toneMapped: false})
    );
    mount.add(glow, lens);
    parent.add(mount);
    return {mount, glow, parent};
  }
  const tailLights = [
    tailLight(auto, -.52, .92, -.92), tailLight(auto, .52, .92, -.92),
    tailLight(passing, -.52, .92, -.92), tailLight(passing, .52, .92, -.92),
    tailLight(scooter, -.14, .84, -.62), tailLight(scooter, .14, .84, -.62),
    tailLight(parked, -.14, .84, -.62), tailLight(parked, .14, .84, -.62)
  ];
  for (const {taxi} of ranks) {
    tailLights.push(tailLight(taxi, -.52, .92, -.92), tailLight(taxi, .52, .92, -.92));
  }
  for (const {mount} of tailLights) mount.visible = false;

  let nightDrive = false;
  let ghostReaders = false;

  function styleGhosts(active) {
    neighbors.forEach((actor, index) => {
      const ghost = active && index % 3 === 1;
      actor.person.traverse(part => {
        if (!part.isMesh || !part.material) return;
        if (!part.userData.paperunSaved) {
          part.userData.paperunSaved = {
            opacity: part.material.opacity,
            transparent: part.material.transparent,
            emissive: part.material.emissive ? part.material.emissive.clone() : null,
            emissiveIntensity: part.material.emissiveIntensity ?? 0
          };
        }
        const saved = part.userData.paperunSaved;
        if (!ghost) {
          part.material.transparent = saved.transparent;
          part.material.opacity = saved.opacity;
          if (part.material.emissive && saved.emissive) {
            part.material.emissive.copy(saved.emissive);
            part.material.emissiveIntensity = saved.emissiveIntensity;
          }
          return;
        }
        part.material.transparent = true;
        part.material.opacity = .74;
        if (part.material.emissive) {
          part.material.emissive.set('#8ec6ff');
          part.material.emissiveIntensity = .38;
        }
      });
      actor.ghostReader = ghost;
    });
  }

  function setTheme({night = false, ghosts = false} = {}) {
    nightDrive = night;
    ghostReaders = ghosts;
    styleGhosts(night && ghosts);
    if (!night) for (const {mount} of tailLights) mount.visible = false;
  }

  function animate(travel, time, paper, response, event) {
    const blinkOn = nightDrive && Math.sin(time * 11) > 0;
    if (nightDrive) {
      for (const tail of tailLights) {
        const vehicle = tail.parent;
        tail.mount.visible = vehicle.visible;
        if (tail.mount.visible) tail.glow.material.opacity = blinkOn ? .88 : .42;
      }
    }
    traffic(travel,time);
    for (const actor of neighbors) resident(actor, travel, time, paper, response);
    dog.visible = passing.visible = false;
    if (!event) return;
    const movement = streetEvents.motion(event, travel);
    if (!movement.strength) return;
    const origin = route.pose(event.stop.distance);
    if (event.id === 'dog') {
      const phase = time * 17;
      const stride = Math.sin(phase);
      dog.visible = true;
      const side = -3.95 + movement.strength * (2.55 + Math.sin(time * 3) * .24);
      place(dog, origin, movement.dog - movement.gap, side, .021 + .061 * stride ** 2, Math.PI - .21);
      dogHead.rotation.set(stride * .14, -.78 + Math.sin(time * 4) * .22, .06);
      tail.rotation.y = Math.cos(phase * .68) * 1.05;
      paws.forEach((paw, index) => {
        paw.rotation.x = .82 * Math.sin(phase + [0, .74, 3.44, 4.12][index]);
      });
    } else if (event.id === 'auto') {
      passing.visible = true;
      place(passing, origin, movement.auto - movement.gap, -2.46, .021, Math.PI);
      for (const wheel of tires) wheel.rotation.x = -movement.gap * .54 / .291;
    }
  }

  function speaker(index, camera, width, height) {
    const position = neighbors[index].head.getWorldPosition(new THREE.Vector3()).project(camera);
    return {left:(1 + position.x) * width / 2, top:(1 - position.y) * height / 2};
  }
  function hand(index) {
    return neighbors[index].palm.localToWorld(new THREE.Vector3(0, .321, .054));
  }
  return {animate, speaker, hand, setTheme};
}
