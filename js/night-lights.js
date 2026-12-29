function createNightLights(world, camera) {
  const root = new THREE.Group();
  root.name = 'NightLights';
  root.visible = false;
  world.add(root);

  const metal = new THREE.MeshLambertMaterial({color: '#32383f'});
  const metalDark = new THREE.MeshLambertMaterial({color: '#252a30'});
  const emissiveBulb = new THREE.MeshBasicMaterial({color: '#fff6cf', toneMapped: false});
  const emissiveTube = new THREE.MeshBasicMaterial({color: '#e8fff4', toneMapped: false});
  const glowMat = () => new THREE.MeshBasicMaterial({
    color: '#fff0b8',
    transparent: true,
    opacity: .32,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });

  const emissiveMeshes = [];

  function buildGateTubelight() {
    const fixture = new THREE.Group();
    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.92, .16, .16), metalDark);
    housing.position.y = -.02;
    const bracketL = new THREE.Mesh(new THREE.BoxGeometry(.08, .22, .1), metal);
    bracketL.position.set(-.86, -.14, 0);
    const bracketR = bracketL.clone();
    bracketR.position.x = .86;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(.038, .038, 1.66, 12), emissiveTube);
    tube.rotation.z = Math.PI / 2;
    const endCap = new THREE.Mesh(new THREE.CylinderGeometry(.048, .048, .04, 10), metal);
    endCap.rotation.z = Math.PI / 2;
    const capL = endCap.clone();
    capL.position.x = -.84;
    const capR = endCap.clone();
    capR.position.x = .84;
    const spill = new THREE.Mesh(new THREE.PlaneGeometry(2.15, .85), glowMat());
    spill.position.set(0, -.42, .02);
    spill.userData.baseOpacity = .32;
    emissiveMeshes.push(spill);
    const poolMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .55), glowMat());
    poolMesh.material.color.set('#d4fff0');
    poolMesh.material.opacity = .22;
    poolMesh.rotation.x = -Math.PI / 2;
    poolMesh.position.set(0, -2.35, 1.1);
    poolMesh.userData.baseOpacity = .22;
    emissiveMeshes.push(poolMesh);
    fixture.add(housing, bracketL, bracketR, tube, capL, capR, spill, poolMesh);
    return fixture;
  }

  function buildStreetLamp() {
    const post = new THREE.Group();
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(.11, .14, .1, 8), metalDark);
    foot.position.y = .05;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.048, .062, 3.22, 8), metal);
    pole.position.y = 1.72;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.62, .055, .055), metal);
    arm.position.set(.26, 3.22, 0);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(.1, .14, .16, 10, 1, true), metalDark);
    head.position.set(.54, 3.16, 0);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.095, 10, 10), emissiveBulb);
    bulb.position.set(.54, 3.08, 0);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(.17, .2, .05, 10), metal);
    shade.position.set(.54, 3.2, 0);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(.72, 10, 10), glowMat());
    bloom.position.set(.54, 3.05, 0);
    bloom.userData.baseOpacity = .32;
    emissiveMeshes.push(bloom);
    const groundPool = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.85), glowMat());
    groundPool.material.color.set('#ffe8b8');
    groundPool.material.opacity = .16;
    groundPool.rotation.x = -Math.PI / 2;
    groundPool.position.set(.2, .02, .35);
    groundPool.userData.baseOpacity = .16;
    emissiveMeshes.push(groundPool);
    post.add(foot, pole, arm, head, shade, bulb, bloom, groundPool);
    return post;
  }

  function gatePose(stop) {
    const pose = route.pose(stop.distance);
    const place = route.move(pose, -.35, -5.38);
    const towardStreet = route.move(pose, -.35, -1.15);
    return {place, towardStreet, heading: pose.heading};
  }

  function aimFixture(group, from, toY, to) {
    group.position.set(from.x, toY, from.z);
    group.lookAt(to.x, toY - .06, to.z);
  }

  for (const stop of route.stops) {
    const {place, towardStreet} = gatePose(stop);
    const fixture = buildGateTubelight();
    aimFixture(fixture, place, 2.58, towardStreet);
    const pool = new THREE.PointLight('#e4fff0', .38, 14, 1.9);
    pool.position.set(0, -.2, .55);
    fixture.add(pool);
    fixture.userData.pool = pool;
    fixture.userData.stopDistance = stop.distance;
    root.add(fixture);
  }

  const lamps = [];
  for (let along = 8; along < route.path.length - 6; along += 10) {
    const pose = route.pose(along);
    const curb = (Math.floor(along / 10) % 2 ? 1 : -1) * 3.38;
    const place = route.move(pose, 0, curb);
    const towardCenter = route.move(pose, 0, curb * .35);
    const post = buildStreetLamp();
    post.position.set(place.x, 0, place.z);
    post.lookAt(towardCenter.x, 2.8, towardCenter.z);
    const light = new THREE.PointLight('#ffe8b0', .32, 18, 1.75);
    light.position.set(.54, 3.05, 0);
    post.add(light);
    root.add(post);
    lamps.push({light, along});
  }

  function lightFalloff(dist, radius, min, max) {
    if (dist >= radius) return min;
    const t = 1 - dist / radius;
    return min + (max - min) * t * t;
  }

  let pulseAt = 0;

  function setActive(night) {
    root.visible = night;
  }

  function update(travel, riding, time = 0) {
    if (!root.visible) return;
    pulseAt = time;
    const twinkle = .82 + Math.sin(time * 7.5) * .18;
    for (const mesh of emissiveMeshes) {
      const base = mesh.userData.baseOpacity ?? .3;
      mesh.material.opacity = base * twinkle;
    }
    for (const {light, along} of lamps) {
      light.intensity = lightFalloff(Math.abs(along - travel), 32, .3, 1.75);
    }
    for (const child of root.children) {
      if (child.userData.stopDistance == null) continue;
      child.userData.pool.intensity = lightFalloff(
        Math.abs(child.userData.stopDistance - travel), 26, .34, 1.65
      );
    }
  }

  return {setActive, update};
}