function createStreet(canvas) {
  const context = window.THREE && canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) {
    const pen = canvas.getContext('2d', { alpha: false });
    let fallback;
    return {
      resize(width, height, scale) {
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        pen.setTransform(scale, 0, 0, scale, 0, 0);
        fallback = art.street(pen, width, height);
      },
      draw: (...args) => fallback.draw(...args),
      project: (...args) => fallback.project(...args),
      setTheme: opts => fallback?.setTheme?.(opts)
    };
  }

  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, .07, 108);
  const sun = new THREE.DirectionalLight('#ffda9e', 3.12);
  const fill = new THREE.HemisphereLight('#e2f1ff', '#ffe0d6', 1.58);
  world.fog = new THREE.Fog('#f6dfbf', 15, 66);
  world.add(fill, sun, sun.target);
  sun.position.set(107, 58, -117);
  sun.target.position.set(56, 0, -56);
  sun.castShadow = true;
  const debug = context.getExtension('WEBGL_debug_renderer_info');
  const software = debug && /swiftshader|llvmpipe|software/i.test(context.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  const resolution = Math.min(renderer.capabilities.maxTextureSize, innerWidth <= 640 || software ? 2048 : 4096);
  sun.shadow.mapSize.set(resolution, resolution);
  Object.assign(sun.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: .5, far: 220 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -.00018;
  sun.shadow.normalBias = .035;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = software ? THREE.BasicShadowMap : THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  canvas.addEventListener('webglcontextrestored', () => { renderer.shadowMap.needsUpdate = true; });
  const sky = art.surface(256,128);
  const rand = art.randomSeed(811);
  function paintSky(night) {
    sky.clearRect(0, 0, 256, 128);
    const gradient = sky.createLinearGradient(0, 0, 0, 128);
    if (night) {
      gradient.addColorStop(0, '#070d1c');
      gradient.addColorStop(.38, '#142240');
      gradient.addColorStop(.5, '#22304a');
      gradient.addColorStop(.56, '#19171f');
      gradient.addColorStop(1, '#0b0a0f');
      sky.fillStyle = gradient;
      sky.fillRect(0, 0, 256, 128);
      for (let index = 0; index < 48; index++) {
        sky.globalAlpha = .2 + rand() * .75;
        sky.fillStyle = '#fff8e8';
        art.oval(sky, '#fff8e8', rand() * 256, rand() * 52, .6 + rand() * 1.1);
      }
      sky.globalAlpha = 1;
      art.oval(sky, '#f2efd5', 196, 22, 11);
      art.oval(sky, '#9aa8c4', 202, 24, 9);
      for (let index = 0; index < 22; index++) {
        const height = 6 + Math.sin(49 * index) * 4;
        sky.fillStyle = index % 3 ? '#252229' : '#302c33';
        sky.fillRect(index * 11.6, 67 - height, 9, height);
      }
    } else {
      gradient.addColorStop(0, '#82afe0');
      gradient.addColorStop(.42, '#ffe4ab');
      gradient.addColorStop(.51, '#ffc783');
      gradient.addColorStop(.57, '#544e48');
      gradient.addColorStop(1, '#61534b');
      sky.fillStyle = gradient;
      sky.fillRect(0, 0, 256, 128);
      for (let index = 0; index < 31; index++) {
        const height = 7 + Math.sin(45 * index) * 5;
        sky.fillStyle = index % 3 ? '#58514b' : '#706459';
        sky.fillRect(index * 8.3, 67 - height, 8.5, height);
      }
    }
    if (reflection) reflection.needsUpdate = true;
  }
  const reflection = new THREE.CanvasTexture(sky.canvas);
  reflection.colorSpace=THREE.SRGBColorSpace;
  reflection.mapping=THREE.EquirectangularReflectionMapping;
  paintSky(false);
  world.environment=reflection;
  world.environmentIntensity=.56;
  const shanti = buildShanti(world, software);
  const animate = buildNeighborhood(world, shanti);
  let nightLights = {setActive() {}, update() {}};
  let diwaliDecor = {setActive() {}, update() {}};
  try {
    nightLights = createNightLights(world, camera);
    diwaliDecor = diwali.createDiwaliDecor(world);
  } catch (error) {
    console.warn('Night lighting unavailable:', error.message);
  }
  function setTheme({night = false, ghosts = false, diwali: diwaliOn = false} = {}) {
    paintSky(night);
    nightLights.setActive(night);
    diwaliDecor.setActive(diwaliOn);
    animate.setTheme?.({night, diwali: diwaliOn});
    world.fog.color.set(night ? '#0c1420' : '#f6dfbf');
    world.fog.near = night ? 11 : 15;
    world.fog.far = night ? 50 : 66;
    sun.color.set(night ? '#7ea8ff' : '#ffda9e');
    sun.intensity = night ? .52 : 3.12;
    fill.color.set(night ? '#1a2c44' : '#e2f1ff');
    fill.groundColor.set(night ? '#06080e' : '#ffe0d6');
    fill.intensity = night ? .42 : 1.58;
    world.environmentIntensity = night ? .24 : .56;
    renderer.toneMappingExposure = night ? 1.05 : 1;
    shanti.setTheme?.({night, ghosts});
  }
  let assembled = false;
  const ready = shanti.ready.finally(() => {
    assembled = true;
    renderer.shadowMap.needsUpdate = true;
  });
  const sections = world.children.filter(child => child.userData.range);

  const paperArt = art.surface(256, 150);
  art.folded(paperArt, 128, 75, 245, 0, 1, 0);
  const map = new THREE.CanvasTexture(paperArt.canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const parcel = new THREE.Mesh(new THREE.PlaneGeometry(1, .586), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, alphaTest: .45 }));
  world.add(parcel);
  let width, height, focal, baseFocal, travel;
  const releasePoint = new THREE.Vector3();
  let lastPaper;
  let pixelRatio = 1;
  let quality = 1;
  let slowFrames = 0;
  let fastFrames = 0;
  const clamp = value => Math.max(0, Math.min(1, value));
  const smooth = value => clamp(value) ** 2 * (3 - 2 * clamp(value));

  function resize(wide, tall, scale) {
    width = wide;
    height = tall;
    baseFocal = focal = Math.max(height * .42, Math.min(width * .86, height * .96));
    camera.fov = Math.atan(height / (2 * focal)) * 360 / Math.PI;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    pixelRatio = Math.min(scale, Math.sqrt(2100000 / (width * height)));
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
  }

  function adapt(milliseconds) {
    slowFrames = milliseconds > 34 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    fastFrames = milliseconds < 19 ? fastFrames + 1 : 0;
    if (slowFrames >= 12) {
      quality = Math.max(.5, quality - .17);
      slowFrames = 0;
    } else if (fastFrames >= 180) {
      quality = Math.min(1, quality + .1);
      fastFrames = 0;
    }
  }

  function point(across, high, distance) {
    const place = route.move(route.pose(distance), 0, across);
    return new THREE.Vector3(place.x, high, place.z);
  }

  function project(across, high, ahead) {
    const view = point(across, high, travel + ahead).applyMatrix4(camera.matrixWorldInverse);
    const scale = focal / Math.max(.05, -view.z);
    return { left: width / 2 + view.x * scale, top: height / 2 - view.y * scale, scale };
  }

  function aimCamera(rider, time, riding, paper, next, response, reaction) {
    const eye = 1.66 + (riding ? Math.sin(time * 7.4) * .013 : 0);
    camera.position.set(rider.x, eye, rider.z);
    const ahead = next ? next.distance - travel : 99;
    const approach = smooth((17.6 - ahead) / 5.7);
    const heading = rider.heading + (route.pose(travel + 4).heading - rider.heading) * .32;
    const turnToHomes = Math.max(.39, Math.atan(width * .215 / focal)) + .1 * smooth((8.5 - ahead) / 2.6);
    let yaw = -heading + .08 + (turnToHomes - .08) * approach;
    let pitch = next?.balcony ? .16 * smooth((16 - ahead) / 9) : .012;
    if (paper) {
      const age = time - paper.release - paper.duration;
      const mix = smooth((time - paper.release) / paper.duration) * smooth((.91 - age) / .35);
      const delta = Math.max(1.35, paper.position - travel + Math.min(0, age) * paper.speed);
      const drop = paper.kind === 'bank' ? Math.min(paper.high - .3, Math.max(0, age) ** 2 * 6) : 0;
      const yawAtDoor = -rider.heading + Math.atan2(-paper.across, delta) - Math.atan(width * .135 / focal);
      const pitchAtDoor = Math.atan2(paper.high - drop - eye, Math.hypot(delta, paper.across)) + Math.atan((paper.balcony ? -.16 : .065) * height / focal);
      yaw += (yawAtDoor - yaw) * mix;
      pitch += (pitchAtDoor - pitch) * mix;
    }
    if (reaction > 0) {
      const stop = route.stops[response.index];
      const high = stop.balcony ? 4.79 : 1.09;
      const across = stop.balcony ? 4.87 : 5.05;
      const remaining = Math.max(.1, stop.distance - travel + (stop.balcony ? -.68 : .73));
      const face = -rider.heading + Math.atan2(across, remaining);
      const level = Math.atan2(high - eye, Math.hypot(remaining, across));
      yaw += (face - yaw) * reaction;
      pitch += (level - pitch) * reaction;
    }
    camera.rotation.set(pitch, yaw, -rider.lean * .056, 'YXZ');
    camera.updateMatrixWorld();
  }

  function newspaper(paper, time) {
    parcel.visible = false;
    if (!paper || time - paper.release < throwing.windup) return;
    const progress = clamp((time - paper.release - throwing.windup) / (paper.duration - throwing.windup));
    const pose = paper.arrival == null ? paper : art.landingPose(paper, time - paper.arrival);
    if (!pose || pose.position < travel) return;
    const finish = point(pose.across + (paper.kind === 'hook' ? .032 : 0), pose.high, pose.position);
    if (lastPaper !== paper && !paper.arrival) {
      lastPaper = paper;
      releasePoint.set((width < height ? -.07 : -.19) * width / focal, -.27 * height / focal, -1);
      releasePoint.applyMatrix4(camera.matrixWorld);
    }
    parcel.visible = true;
    const skim = paper.kind === 'slide' || paper.kind === 'skip';
    if (paper.launch && !paper.arrival) {
      const path = throwing.trajectory(paper, progress);
      parcel.position.copy(point(path.across, path.high, path.position)).lerp(releasePoint, (1 - progress) ** 5);
    } else {
      parcel.position.copy(releasePoint).lerp(finish, progress);
      parcel.position.y += 4 * progress * (1 - progress) * (skim ? .34 : paper.balcony ? .64 : .84);
      if (paper.event?.wind && !paper.launch) {
        const bend = paper.event.wind * Math.sin(Math.PI * progress) * .52;
        const bearing = route.pose(paper.position).heading;
        parcel.position.x -= Math.sin(bearing) * bend;
        parcel.position.z += Math.cos(bearing) * bend;
      }
    }
    const caught = paper.kind === 'catch' || paper.kind === 'sixer';
    if (caught) {
      const hand = shanti.hand(paper.index);
      if (hand) parcel.position.lerp(hand, smooth((progress - .72) / .28));
    }
    const heading = route.pose(pose.position).heading;
    const face = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2 - heading, 0));
    parcel.quaternion.copy(camera.quaternion).slerp(face, progress ** 3 * (caught ? .44 : 1));
    parcel.rotateZ(-progress * (Math.PI * 2 * (paper.spin ?? 1) + pose.rotation));
    if (skim) parcel.rotateX(-1.41 * progress ** 3);
    if (paper.kind === 'tray') parcel.rotateX(-1.45 * progress ** 3);
    const tilt = skim ? 1 : 1 + (pose.tilt - 1) * progress ** 3;
    const size = .44 + (caught ? .04 : .32) * progress;
    const hidden = pose.hidden || 0;
    parcel.scale.set(size * (1 - hidden), size * tilt, 1);
    if (paper.kind === 'hook') parcel.translateX(paper.direction * size * .19 * progress ** 3);
    if (hidden) parcel.translateX(size * hidden / 2);
  }

  function trackPaper(paper, time, focus) {
    const progress = clamp((time - paper.release - throwing.windup) / (paper.duration - throwing.windup));
    const bearing = route.pose(paper.position).heading;
    const target = parcel.position;
    const offset = new THREE.Vector3(1.32 + .92 * progress, .47 - .72 * progress, 2.08 - .85 * progress);
    if (paper.balcony) offset.y = .7;
    offset.applyAxisAngle(camera.up, -bearing);
    const tracking = target.clone().add(offset);
    tracking.y = Math.max(.82, tracking.y);
    const initial = camera.quaternion.clone();
    camera.position.lerp(tracking, focus);
    camera.lookAt(target);
    camera.rotateZ(.075 * Math.sin(progress * Math.PI * 2));
    camera.quaternion.slerp(initial, 1 - focus);
    camera.updateMatrixWorld();
  }

  function draw(distance, time, riding, paper, landed, rider, next, boost, response, event, focus) {
    travel = distance;
    const age = response ? time - response.at : 2;
    const reaction = response?.still ? 0 : smooth(age / .36) * smooth((1.19 - age) / .42);
    const zoom = 1 - boost * .096 + reaction * (width < height ? .5 : .29) + focus * (width < height ? .54 : .21);
    if (camera.zoom !== zoom) {
      camera.zoom = zoom;
      focal = baseFocal * zoom;
      camera.updateProjectionMatrix();
    }
    animate(travel, time, paper, response, event);
    nightLights.update(travel, riding, time);
    diwaliDecor.update(time);
    const ratio = riding ? pixelRatio * Math.min(quality, software ? .6 : 1) : pixelRatio;
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    aimCamera(rider, time, riding, paper, next, response, reaction);
    if (!assembled) return;
    for (const section of sections) {
      const range = section.userData.range;
      section.visible = renderer.shadowMap.needsUpdate || section.position.distanceToSquared(camera.position) < range * range;
    }
    newspaper(paper, time);
    if (focus && parcel.visible) trackPaper(paper, time, focus);
    renderer.render(world, camera);
  }
  const speaker = index => shanti.speaker(index, camera, width, height);
  return { resize, draw, project, adapt, ready, speaker, physicalPaper: true, setTheme };
}
