const diwali = (() => {
  const stringColors = ['#ff3d5a', '#ffb020', '#39ff98', '#4ecbff', '#ff5ec8', '#fff0a8', '#ff8c42'];
  const warmHome = ['#ffe8a8', '#ffd66a', '#fff2c8', '#ffc860', '#ffdd88', '#fff6d0'];
  const rand = art.randomSeed(4409);
  const rowSpacing = 11;

  function glowMaterial(opacity = .95) {
    return new THREE.MeshBasicMaterial({
      toneMapped: false,
      transparent: true,
      opacity,
      fog: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
  }

  function addDiya(flameGeo, diyaClay, diyaFlame, sparkMat, parent, x, y, z) {
    const diya = new THREE.Group();
    diya.position.set(x, y, z);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, .055, 10), diyaClay);
    bowl.position.y = .028;
    diya.add(bowl);
    const flame = new THREE.Mesh(flameGeo, diyaFlame.clone());
    flame.position.y = .1;
    diya.add(flame);
    const spark = new THREE.Mesh(new THREE.SphereGeometry(.05, 6, 6), sparkMat.clone());
    spark.position.y = .13;
    diya.add(spark);
    parent.add(diya);
  }

  function createDiwaliDecor(world) {
    const root = new THREE.Group();
    root.name = 'DiwaliDecor';
    root.visible = false;
    world.add(root);

    const bulbGeo = new THREE.SphereGeometry(.12, 8, 8);
    const flameGeo = new THREE.ConeGeometry(.035, .08, 6);
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    const positions = [];
    const treeWraps = [];

    for (let along = 3; along < route.path.length - 5; along += 6.5) {
      const pose = route.pose(along);
      const bulbs = 16;
      for (let index = 0; index <= bulbs; index++) {
        const t = index / bulbs;
        const across = -3.28 + t * 6.56;
        const sag = Math.sin(t * Math.PI) * .52;
        const place = route.move(pose, 0, across);
        positions.push({
          x: place.x,
          y: 5.05 - sag,
          z: place.z,
          hue: stringColors[(index + Math.floor(along)) % stringColors.length]
        });
      }
    }

    for (const side of [-3.92, 3.92]) {
      for (let along = 9; along < route.path.length - 8; along += 13) {
        const pose = route.pose(along);
        const layers = 4 + Math.floor(rand() * 4);
        for (let layer = 0; layer < layers; layer++) {
          const high = 2.4 + layer * .85 + rand() * .35;
          const place = route.move(pose, rand() * .6, side + rand() * .22);
          positions.push({
            x: place.x,
            y: high,
            z: place.z,
            hue: stringColors[(layer + Math.floor(along)) % stringColors.length]
          });
        }
      }
    }

    for (let along = 6; along < route.path.length - 7; along += 7.2) {
      if (rand() < .22) continue;
      const pose = route.pose(along);
      for (const side of [-1, 1]) {
        const curb = side * (4.12 + (along % 4) * .08);
        const root = route.move(pose, 0, curb);
        const trunkH = 6.4 + (along % 5) * 1.1;
        const bulbs = 24;
        for (let index = 0; index < bulbs; index++) {
          const t = index / (bulbs - 1);
          const high = .85 + t * trunkH;
          const angle = t * Math.PI * 2 * 4.2 + along * .45 + (side > 0 ? 1.2 : 0);
          const radius = .18 + t * .62;
          const offset = route.move(pose, Math.cos(angle) * radius * .32, curb + Math.sin(angle) * radius * .22);
          treeWraps.push({
            x: offset.x,
            y: high,
            z: offset.z,
            hue: stringColors[(index + Math.floor(along)) % stringColors.length]
          });
        }
      }
    }

    for (const district of route.districts) {
      for (const plot of district.plots) {
        const pose = route.pose(plot.distance);
        for (const side of [-1, 1]) {
          if (side > 0 && district.index === 2) continue;
          const across = side * 5.62;
          for (let bulb = 0; bulb < 13; bulb++) {
            const t = bulb / 12;
            const fwd = -3.9 + t * 7.8;
            const place = route.move(pose, fwd, across);
            positions.push({
              x: place.x,
              y: 6.05 + Math.sin(t * Math.PI) * .35,
              z: place.z,
              hue: stringColors[(bulb + plot.number) % stringColors.length]
            });
          }
        }
      }
    }

    for (let along = 5; along < route.path.length - 6; along += 4.8) {
      const pose = route.pose(along);
      for (const across of [-3.4, 3.4]) {
        const place = route.move(pose, 0, across);
        positions.push({
          x: place.x,
          y: 4.35 + Math.sin(along * .4) * .25,
          z: place.z,
          hue: stringColors[Math.floor(along + Math.abs(across)) % stringColors.length]
        });
      }
    }

    const strings = new THREE.InstancedMesh(
      bulbGeo,
      glowMaterial(.92),
      positions.length
    );
    strings.renderOrder = 12;
    strings.frustumCulled = false;
    strings.userData.strings = true;
    positions.forEach((spot, index) => {
      matrix.makeTranslation(spot.x, spot.y, spot.z);
      strings.setMatrixAt(index, matrix);
      color.set(spot.hue);
      strings.setColorAt(index, color);
    });
    strings.instanceMatrix.needsUpdate = true;
    if (strings.instanceColor) strings.instanceColor.needsUpdate = true;
    root.add(strings);

    if (treeWraps.length) {
      const treeGeo = new THREE.SphereGeometry(.042, 6, 6);
      const trees = new THREE.InstancedMesh(
        treeGeo,
        glowMaterial(.9),
        treeWraps.length
      );
      trees.renderOrder = 11;
      trees.frustumCulled = false;
      trees.userData.strings = true;
      treeWraps.forEach((spot, index) => {
        matrix.makeTranslation(spot.x, spot.y, spot.z);
        trees.setMatrixAt(index, matrix);
        color.set(spot.hue);
        trees.setColorAt(index, color);
      });
      trees.instanceMatrix.needsUpdate = true;
      if (trees.instanceColor) trees.instanceColor.needsUpdate = true;
      root.add(trees);
    }

    function gatePose(stop) {
      const pose = route.pose(stop.distance);
      const place = route.move(pose, -.35, -5.38);
      return {place, heading: pose.heading};
    }

    const diyaClay = new THREE.MeshLambertMaterial({color: '#c45c28'});
    const diyaFlame = new THREE.MeshBasicMaterial({color: '#ffb347', toneMapped: false, fog: false});
    const sparkMat = glowMaterial(.95);
    sparkMat.color = new THREE.Color('#ffe8a0');

    for (const stop of route.stops) {
      const {place, heading} = gatePose(stop);
      const steps = new THREE.Group();
      steps.position.set(place.x, 0, place.z);
      steps.rotation.y = -heading;
      for (const offset of [-1.35, -.45, .45, 1.35, 0]) {
        addDiya(flameGeo, diyaClay, diyaFlame, sparkMat, steps, offset, .06, .55);
      }
      root.add(steps);
    }

    for (const district of route.districts) {
      const floors = district.index >= 3 ? 3 : 2;
      for (const plot of district.plots) {
        const pose = route.pose(plot.distance);
        const heading = pose.heading;
        for (let floor = 1; floor < floors; floor++) {
          const railY = 3.37 + (floor - 1) * 3.08 + .52;
          const rail = new THREE.Group();
          const anchor = route.move(pose, 0, -4.78);
          rail.position.set(anchor.x, 0, anchor.z);
          rail.rotation.y = -heading;
          for (const offset of [-1.55, -.5, .5, 1.55]) {
            addDiya(flameGeo, diyaClay, diyaFlame, sparkMat, rail, offset, railY, .35);
          }
          root.add(rail);
        }
        if (plot.balcony) {
          const rail2 = new THREE.Group();
          const anchor = route.move(pose, 0, -4.78);
          rail2.position.set(anchor.x, 0, anchor.z);
          rail2.rotation.y = -heading;
          const high = 3.37 + .62;
          for (const offset of [-1.2, 1.2]) {
            addDiya(flameGeo, diyaClay, diyaFlame, sparkMat, rail2, offset, high, .42);
          }
          root.add(rail2);
        }
      }
    }

    function setActive(on) {
      root.visible = on;
    }

    function update(time) {
      if (!root.visible) return;
      const twinkle = .65 + Math.sin(time * 5.2) * .35;
      root.children.forEach(child => {
        if (child.userData.strings) child.material.opacity = twinkle;
      });
    }

    return {setActive, update};
  }

  function drawCanvasTreeWrap(ctx, base, size, time, seed) {
    const cx = base.left;
    const top = base.top - size * 1.02;
    const tall = size * 1.05;
    const rings = 11;
    ctx.save();
    ctx.strokeStyle = '#1e1c2888';
    ctx.lineWidth = Math.max(.6, base.scale * .01);
    for (let ring = 0; ring < rings; ring++) {
      const y = top + (ring / (rings - 1)) * tall;
      const half = size * (.34 - ring * .024);
      ctx.beginPath();
      for (let step = 0; step <= 8; step++) {
        const t = step / 8;
        const x = cx - half + t * half * 2;
        const wobble = Math.sin(t * Math.PI * 4 + ring + seed) * half * .12;
        const py = y + wobble;
        if (step === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }
    for (let bulb = 0; bulb < 26; bulb++) {
      const ring = bulb % rings;
      const y = top + (ring / (rings - 1)) * tall;
      const half = size * (.34 - ring * .024);
      const t = (bulb / 26) * Math.PI * 2 + ring * .4;
      const flicker = .5 + Math.sin(time * 5.5 + bulb + seed) * .5;
      ctx.globalAlpha = flicker;
      ctx.fillStyle = stringColors[(bulb + Math.floor(seed)) % stringColors.length];
      ctx.beginPath();
      ctx.arc(cx + Math.cos(t) * half * .72, y + Math.sin(t) * half * .18, base.scale * .028, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawCanvasHomeLights(ctx, width, height, travel, time, projectFn) {
    const plots = route.districts.flatMap(district => district.plots);
    const visible = plots.filter(plot => plot.distance > travel - 8 && plot.distance < travel + 74);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const plot of visible) {
      const center = plot.distance - travel;
      const seed = plot.number;
      for (const side of [-1, 1]) {
        const back = side * 5.6;
        for (const offset of [-3.55, 3.55]) {
          for (const high of [1.05, 1.85, 4.05, 4.85]) {
            const win = projectFn(back, high, center + offset);
            if (win.scale < 6 || win.left < -40 || win.left > width + 40) continue;
            const pulse = .45 + Math.sin(time * 2.8 + high + seed) * .35;
            ctx.globalAlpha = pulse;
            ctx.fillStyle = warmHome[(seed + Math.floor(high * 3)) % warmHome.length];
            ctx.beginPath();
            ctx.arc(win.left, win.top, win.scale * .22, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = pulse * .55;
            ctx.fillStyle = '#fff8e0';
            ctx.beginPath();
            ctx.arc(win.left, win.top, win.scale * .38, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawCanvasDiya(ctx, point, time, seed) {
    const s = point.scale;
    const flicker = .65 + Math.sin(time * 5 + seed) * .35;
    ctx.globalAlpha = flicker;
    art.oval(ctx, '#b85a2e', point.left, point.top, s * .1, s * .048);
    art.oval(ctx, '#ffb347', point.left, point.top - s * .09, s * .042, s * .065);
    ctx.fillStyle = 'rgba(255,220,140,.45)';
    ctx.beginPath();
    ctx.arc(point.left, point.top - s * .14, s * .2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCanvasBalconyDiyas(ctx, width, height, travel, time, projectFn) {
    for (const district of route.districts) {
      const floors = district.index >= 3 ? 3 : 2;
      for (const plot of district.plots) {
        const ahead = plot.distance - travel;
        if (ahead < 1.2 || ahead > 68) continue;
        const rail = -4.54;
        for (let floor = 1; floor < floors; floor++) {
          const high = 3.37 + (floor - 1) * 3.08 + .55;
          for (const off of [-1.45, 0, 1.45]) {
            const point = projectFn(rail, high, ahead + off * .12);
            if (point.scale < 5 || point.left < -20 || point.left > width + 20) continue;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            drawCanvasDiya(ctx, point, time, plot.number + floor + off);
            ctx.restore();
          }
        }
        if (plot.balcony) {
          const point = projectFn(rail, 3.95, ahead);
          if (point.scale >= 5 && point.left >= -20 && point.left <= width + 20) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            drawCanvasDiya(ctx, point, time, plot.number);
            ctx.restore();
          }
        }
      }
    }
  }

  function drawCanvasStrings(ctx, width, height, travel, time, projectFn) {
    for (let along = 4; along < route.path.length - 4; along += 5.2) {
      const ahead = along - travel;
      if (ahead < 1.5 || ahead > 68) continue;
      const left = projectFn(-3.25, 5.15, ahead);
      const right = projectFn(3.25, 5.15, ahead);
      if (left.scale < 4) continue;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#3a354288';
      ctx.lineWidth = Math.max(.9, left.scale * .014);
      ctx.beginPath();
      ctx.moveTo(left.left, left.top);
      ctx.quadraticCurveTo((left.left + right.left) / 2, (left.top + right.top) / 2 + left.scale * .3, right.left, right.top);
      ctx.stroke();
      const bulbs = 14;
      for (let index = 0; index <= bulbs; index++) {
        const t = index / bulbs;
        const px = left.left * (1 - t) + right.left * t;
        const py = (1 - t) * left.top + t * right.top + Math.sin(t * Math.PI) * left.scale * .24;
        const flicker = .6 + Math.sin(time * 6 + index + along) * .4;
        ctx.globalAlpha = flicker;
        ctx.fillStyle = stringColors[(index + Math.floor(along)) % stringColors.length];
        ctx.beginPath();
        ctx.arc(px, py, left.scale * .042, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = flicker * .35;
        ctx.beginPath();
        ctx.arc(px, py, left.scale * .07, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    for (const district of route.districts) {
      for (const plot of district.plots) {
        const ahead = plot.distance - travel;
        if (ahead < 2 || ahead > 66) continue;
        for (const side of [-1, 1]) {
          if (side > 0 && district.index === 2) continue;
          const back = side * 5.55;
          const left = projectFn(back, 6.05, ahead - 3.8);
          const right = projectFn(back, 6.05, ahead + 3.8);
          if (left.scale < 5) continue;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = '#322e4088';
          ctx.lineWidth = Math.max(.7, left.scale * .012);
          ctx.beginPath();
          ctx.moveTo(left.left, left.top);
          ctx.lineTo(right.left, right.top);
          ctx.stroke();
          for (let index = 0; index < 10; index++) {
            const t = index / 9;
            const px = left.left * (1 - t) + right.left * t;
            const py = left.top;
            const flicker = .55 + Math.sin(time * 5.5 + index + plot.number) * .45;
            ctx.globalAlpha = flicker;
            ctx.fillStyle = stringColors[(index + plot.number) % stringColors.length];
            ctx.beginPath();
            ctx.arc(px, py, left.scale * .038, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function paintNightStreetDecor(ctx, width, height, travel, time, projectFn) {
    if (!projectFn) return;
    const horizon = height * .49;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, horizon + height * .12);
    ctx.clip();
    drawCanvasStrings(ctx, width, height, travel, time, projectFn);
    drawCanvasBalconyDiyas(ctx, width, height, travel, time, projectFn);
    ctx.restore();
  }

  return {
    createDiwaliDecor,
    drawCanvasStrings,
    drawCanvasTreeWrap,
    drawCanvasHomeLights,
    paintNightStreetDecor,
    drawCanvasBalconyDiyas
  };
})();