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
      project: (...args) => fallback.project(...args)
    };
  }

  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, .07, 108);
  const sun = new THREE.DirectionalLight('#ffdfac', 2.38);
  const fill = new THREE.HemisphereLight('#fff9f0', '#ffdfcc', 1.82);
  world.fog = new THREE.Fog('#fee8c8', 17, 69);
  world.add(fill, sun, sun.target);
  sun.position.set(113, 72, -14);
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
  const animate = buildNeighborhood(world);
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

  function aimCamera(rider, time, riding, paper, next) {
    const eye = 1.66 + (riding ? Math.sin(time * 7.4) * .013 : 0);
    camera.position.set(rider.x, eye, rider.z);
    const ahead = next ? next.distance - travel : 99;
    const approach = smooth((21 - ahead) / 6);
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
    camera.rotation.set(pitch, yaw, -rider.lean * .056, 'YXZ');
    camera.updateMatrixWorld();
  }

  function newspaper(paper, time) {
    parcel.visible = false;
    if (!paper || time - paper.release < .085) return;
    const progress = clamp((time - paper.release - .085) / (paper.duration - .085));
    const pose = paper.arrival == null ? paper : art.landingPose(paper, time - paper.arrival);
    if (!pose || pose.position < travel) return;
    const finish = point(pose.across + (paper.kind === 'hook' ? .032 : 0), pose.high, pose.position);
    if (lastPaper !== paper && !paper.arrival) {
      lastPaper = paper;
      releasePoint.set((width < height ? -.07 : -.19) * width / focal, -.27 * height / focal, -1);
      releasePoint.applyMatrix4(camera.matrixWorld);
    }
    parcel.visible = true;
    parcel.position.copy(releasePoint).lerp(finish, progress);
    const skim = paper.kind === 'slide' || paper.kind === 'skip';
    parcel.position.y += 4 * progress * (1 - progress) * (skim ? .34 : paper.balcony ? .64 : .84);
    const heading = route.pose(pose.position).heading;
    const face = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2 - heading, 0));
    parcel.quaternion.copy(camera.quaternion).slerp(face, progress ** 3);
    parcel.rotateZ(-progress * (Math.PI * 2 + pose.rotation));
    if (skim) parcel.rotateX(-1.41 * progress ** 3);
    const tilt = skim ? 1 : 1 + (pose.tilt - 1) * progress ** 3;
    const size = .44 + .32 * progress;
    const hidden = pose.hidden || 0;
    parcel.scale.set(size * (1 - hidden), size * tilt, 1);
    if (paper.kind === 'hook') parcel.translateX(paper.direction * size * .19 * progress ** 3);
    if (hidden) parcel.translateX(size * hidden / 2);
  }

  function draw(distance, time, riding, paper, landed, rider, next, boost) {
    travel = distance;
    const zoom = 1 - boost * .096;
    if (camera.zoom !== zoom) {
      camera.zoom = zoom;
      focal = baseFocal * zoom;
      camera.updateProjectionMatrix();
    }
    animate(travel, time, paper);
    const ratio = riding ? pixelRatio * Math.min(quality, software ? .68 : 1) : pixelRatio;
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    aimCamera(rider, time, riding, paper, next);
    for (const section of sections) {
      const range = section.userData.range;
      section.visible = renderer.shadowMap.needsUpdate || section.position.distanceToSquared(camera.position) < range * range;
    }
    newspaper(paper, time);
    renderer.render(world, camera);
  }
  return { resize, draw, project, adapt, physicalPaper: true };
}
