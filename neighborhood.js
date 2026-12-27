function buildNeighborhood(scene) {
  const rand = art.randomSeed(3817);
  const halfTurn = Math.PI / 2;
  const material = new THREE.MeshLambertMaterial({ flatShading: true });
  const cube = new THREE.BoxGeometry();
  const column = new THREE.CylinderGeometry(.5, .5, 1, 10);
  const crown = new THREE.IcosahedronGeometry(.54, 0);
  const plane = new THREE.PlaneGeometry();
  const signs = new Map();
  const colors = new Map();
  const metal = '#333942';
  const cream = '#fff0d1';
  const glass = '#315469';
  const palettes = [
    [['#f69969','#bf4734'], ['#ffcb67','#ce5a35'], ['#74cebd','#217778'], ['#ffc0a0','#ad5047']],
    [['#f6b234','#943c25'], ['#e2d4a5','#277673'], ['#ff9057','#9a343c'], ['#8eceda','#256777']],
    [['#fff0c7','#c4875c'], ['#c6e1bd','#437d6c'], ['#ffd9a1','#945643'], ['#ffeacc','#99546b']],
    [['#f39976','#a03827'], ['#e2754f','#953725'], ['#f9bc6e','#9c472b'], ['#f6a37d','#af4636']],
    [['#fcdfbb','#287781'], ['#ebe5ce','#477292'], ['#bbd7cf','#386876'], ['#ede2cb','#ce7353']]
  ];

  function batch(origin, yaw, range = 74, moving = false) {
    const group = new THREE.Group();
    group.position.set(origin.x, 0, origin.z);
    group.rotation.y = yaw;
    if (!moving) group.userData.range = range;
    scene.add(group);
    const buffers = new Map();
    const quaternion = new THREE.Quaternion();
    const vector = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const angles = new THREE.Euler();

    function add(geometry, color, x, y, z, width, height, depth) {
      if (!buffers.has(geometry)) buffers.set(geometry, []);
      const matrix = new THREE.Matrix4().compose(vector.set(x, y, z), quaternion, scale.set(width, height, depth));
      if (!colors.has(color)) colors.set(color, new THREE.Color(color));
      buffers.get(geometry).push({ matrix, color: colors.get(color) });
    }

    function box(color, x, y, z, width, height, depth, pitch = 0, roll = 0, heading = 0) {
      quaternion.setFromEuler(angles.set(pitch, heading, roll));
      add(cube, color, x, y, z, width, height, depth);
    }

    function round(color, x, y, z, diameter, height, pitch = 0, roll = 0) {
      quaternion.setFromEuler(angles.set(pitch, 0, roll));
      add(column, color, x, y, z, diameter, height, diameter);
    }

    function leaf(color, x, y, z, size, stretch = .88) {
      quaternion.setFromEuler(angles.set(rand(), rand(), rand() * .5));
      add(crown, color, x, y, z, size, size * stretch, size);
    }

    function rod(color, start, end, diameter) {
      const delta = new THREE.Vector3().subVectors(end, start);
      const midpoint = end.clone().lerp(start, .5);
      const length = delta.length();
      quaternion.setFromUnitVectors(vector.set(0, 1, 0), delta.normalize());
      add(column, color, midpoint.x, midpoint.y, midpoint.z, diameter, length, diameter);
    }

    function sign(text, color, x, y, z, width, height) {
      const key = text + color;
      if (!signs.has(key)) {
        const pen = art.surface(512, Math.round(512 * height / width));
        const size = pen.canvas.height;
        pen.fillStyle = color;
        pen.fillRect(0, 0, 512, size);
        pen.fillStyle = '#fff5d4';
        pen.strokeStyle = pen.fillStyle;
        pen.lineWidth = 4;
        pen.strokeRect(7, 7, 498, size - 14);
        pen.font = `900 ${Math.floor(size * .61)}px Arial, sans-serif`;
        pen.textBaseline = 'middle';
        pen.textAlign = 'center';
        pen.fillText(text, 256, size * .54, 465);
        const map = new THREE.CanvasTexture(pen.canvas);
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 4;
        signs.set(key, new THREE.MeshBasicMaterial({ map }));
      }
      const label = new THREE.Mesh(plane, signs.get(key));
      label.position.set(x, y, z);
      label.scale.set(width, height, 1);
      group.add(label);
    }

    function finish() {
      for (const [geometry, instances] of buffers) {
        const mesh = new THREE.InstancedMesh(geometry, material, instances.length);
        instances.forEach(({matrix, color}, index) => {
          mesh.setMatrixAt(index, matrix);
          mesh.setColorAt(index, color);
        });
        mesh.castShadow = !moving;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
      buffers.clear();
    }
    return {box, round, leaf, rod, sign, finish, group};
  }

  function garden(tools, left, high, front, size, flower) {
    const {round, leaf} = tools;
    round('#af4931', left, high + .18 * size, front, .45 * size, .36 * size);
    round('#ef8150', left, high + .34 * size, front, .53 * size, .09 * size);
    for (let index = 0; index < 6; index++) {
      const angle = index * 2.4;
      const offset = left + Math.cos(angle) * size * .17;
      const depth = front + Math.sin(angle) * size * .17;
      const top = high + size * (.52 + rand() * .24);
      leaf(index % 2 ? '#47804a' : '#76ab42', offset, top, depth, .31 * size, 1.7);
      if (flower) leaf(flower, offset, top + .23 * size, depth, .19 * size);
    }
  }

  function tree(tools, left, front, height, bloom) {
    const {round, leaf, rod} = tools;
    const trunk = '#775342';
    round(trunk, left, height * .31, front, height * .057, height * .62);
    const greens = ['#287353', '#508b3a', '#72a93f', '#99bb44'];
    for (let branch = 0; branch < 8; branch++) {
      const angle = branch * 2.4;
      const spread = height * .29 * (1 - branch / 13);
      const x = left + Math.cos(angle) * spread;
      const z = front + Math.sin(angle) * spread;
      const y = height * (.57 + branch * .054);
      rod(trunk, new THREE.Vector3(left, height * .38, front), new THREE.Vector3(x, y, z), height * .027);
      leaf(greens[Math.floor(branch / 2)], x, y, z, height * .42, .74);
      for (let index = 0; index < 6; index++) {
        const phase = index * 1.05;
        const color = bloom && rand() > .36 ? bloom : greens[Math.floor(rand() * 4)];
        leaf(color, x + height * .15 * Math.cos(phase), y + height * (rand() - .34) * .21, z + height * .15 * Math.sin(phase), height * (.13 + rand() * .16));
      }
    }
  }

  function balcony(tools, high, accent, style, number) {
    const {box, round, leaf} = tools;
    const old = style === 3;
    const trim = old ? '#663220' : metal;
    box(accent, 0, high - .13, .57, 4.72, .29, 1.2);
    box(cream, 0, high - .04, 1.18, 4.8, .105, .08);
    box('#233239', 0, high + 1.22, .04, 2.8, 2.45, .1);
    for (const side of [-1, 1]) {
      box('#653a2f', side * 1.03, high + 1.19, .14, .7, 2.38, .09);
      box('#925041', side * 1.03, high + 1.25, .19, .55, 1.99, .04);
      round(old ? cream : accent, side * 2.17, high + 1.5, .91, old ? .29 : .16, 3);
      box(cream, side * 2.17, high + 2.64, .91, .38, .17, .37);
      box(trim, side * 2.17, high + .82, .53, .07, .074, 1.06);
    }
    box(trim, 0, high + .825, 1.06, 4.45, .1, .09);
    box(trim, 0, high + .57, 1.06, 4.45, .034, .05);
    if (old) {
      for (let arch = 0; arch < 16; arch++) {
        const angle = Math.PI * (arch + .5) / 16;
        box(cream, 2.14 * Math.cos(angle), high + 1.8 + 1.05 * Math.sin(angle), 1.05, .22, .45, .2, 0, Math.atan2(2 * Math.sin(angle), Math.cos(angle)));
      }
    }
    for (let bar = -10; bar <= 10; bar++) {
      box(trim, bar * .209, high + .42, 1.06, .037, .84, .04);
      if (old) round(cream, bar * .209, high + .36, 1.06, .095, .38);
    }
    if (high > 4) return;
    garden(tools, -1.66, high, .68, 1.12, '#ff526e');
    if (number % 3 === 1) {
      box(metal, 0, high + 2.12, .79, 4.4, .014, .014);
      ['#e83549', '#ffd833', '#00a5a4'].forEach((color, index) => {
        const left = index === 0 ? -1.69 : .29 + index * .68;
        const tall = index === 2 ? .94 : 1.25;
        box(color, left, high + 2.12 - tall / 2, .79, .56, tall, .04);
        box(cream, left, high + 2.21 - tall, .82, .56, .042, .02);
      });
    } else {
      for (let index = 0; index < 17; index++) {
        const left = 1.16 + rand() * 1.18;
        leaf(index % 3 ? '#d9286d' : '#548d32', left, high + .22 + rand() * .48, 1.18, .28 + rand() * .22);
      }
    }
  }

  function gate(tools, address, accent, timber) {
    const {box, sign, round} = tools;
    const layout = art.gateLayout(address.number);
    box(accent, 0, 1.51, .03, 4, 2.92, .1);
    box('#241f24', 0, 1.5, .098, 3.52, 2.56, .05);
    box('#dac7ae', 0, .18, .35, 4.26, .12, .78);
    box('#857968', 0, .137, .69, 4.34, .075, .45);
    if (layout.open) {
      box('#665049', 0, 1.46, .132, 1.7, 2.42, .02);
      box('#252c2f', 0, 1.36, .15, 1.1, 1.95, .02);
      box('#f5e4c6', 0, .32, .26, 1.72, .18, .32);
    }
    for (const side of [-1, 1]) {
      const panel = side * (1.68 - layout.span / 2);
      box(timber, panel, 1.54, .16, layout.span, 2.3, .05);
      for (let slat = 0; slat < 10; slat++) {
        box('#261f23', panel, .49 + slat * .18, .19, layout.span - .09, .024, .03);
      }
      for (let bar = .12; bar < layout.span; bar += .15) box('#281d1f', side * (1.68 - bar), 2.41, .19, .048, .36, .03);
      round('#f6b64a', side * layout.handle, art.handleHeight, .275, .071, .55);
      for (const end of [-1, 1]) round('#ffe197', side * layout.handle, art.handleHeight + end * .242, .24, .1, .16, halfTurn);
      box(cream, side * 1.85, 1.59, .14, .23, 2.88, .28);
      box(metal, side * 1.85, 2.25, .32, .18, .33, .15);
      box('#fff1bf', side * 1.85, 2.25, .41, .14, .23, .04);
    }
    sign(`B-${address.number + 12}`, '#193848', 2.32, 1.97, .15, .62, .29);
  }

  function shop(tools, center, name, color) {
    const {box, sign, round} = tools;
    box('#38282a', center, 1.38, .13, 3.06, 2.56, .18);
    box('#9f4b27', center, .59, .74, 2.96, .93, .79);
    box('#faba4c', center, 1.09, .75, 3.1, .09, .95);
    for (let stripe = 0; stripe < 10; stripe++) {
      const paint = stripe % 2 ? '#fff0ce' : color;
      const left = center - 1.44 + stripe * .32;
      box(paint, left, 2.43, .85, .32, .064, 1.69, .22);
      box(paint, left, 2.16, 1.67, .32, .24, .06);
      if (name === 'FRESH FRUIT') {
        for (let layer = 0; layer < 3; layer++) tools.leaf(['#f9b327','#ed5032','#a7c439'][stripe % 3], left, 1.21 + layer * .13, 1 - layer * .13, .25);
      } else {
        round(stripe % 2 ? '#d38339' : '#eee8ce', left, 1.24, .82, .18, .21);
      }
    }
    round('#9d5739', center, 1.78, .51, .39, .41);
    round('#302529', center, 1.97, .51, .44, .16);
    box('#f7b237', center, 1.43, .5, .56, .41, .38);
    for (const side of [-1, 1]) box('#151719', center + side * .09, 1.82, .7, .038, .04, .02);
    sign(name, color, center, 2.93, .22, 3.31, .58);
  }

  function house(district, plot, side) {
    const style = district.index;
    const number = plot.number;
    const origin = route.move(district.origin, plot.along, side * 5.8);
    const tools = batch(origin, -origin.heading - side * halfTurn);
    const {box, round, sign} = tools;
    const [paint, accent] = palettes[style][(number + (side > 0 ? 2 : 0)) % 4];
    const timber = ['#694032', '#473131', '#275068'][number % 3];
    const stories = style === 4 ? 4 + number % 3 : style === 3 ? 3 : 2;
    const roof = 3.37 + (stories - 1) * 3.08;
    box(paint, 0, roof / 2, -3.32, 10.94, roof, 6.64);
    box(accent, 0, .43, .015, 10.91, .78, .09);
    box(cream, 0, roof, .04, 11, .18, .33);
    box(accent, 0, roof + .32, -.13, 10.93, .56, .26);
    box(paint, 2.54, roof + .62, -1.92, 3.54, 1.24, 3);
    round('#27323c', 2.28, roof + 1.85, -1.73, 1.34, 1.24);
    for (let band = 0; band < 4; band++) round('#475158', 2.28, roof + 1.38 + band * .32, -1.73, 1.38, .052);
    gate(tools, plot, accent, timber);
    for (let floor = 0; floor < stories; floor++) {
      const base = floor === 0 ? 0 : 3.37 + (floor - 1) * 3.08;
      if (floor) balcony(tools, base, accent, style, number);
      for (const edge of [-1, 1]) {
        const left = edge * 3.83;
        if (!floor && ((style === 1 && (edge > 0 || side > 0)) || (style === 3 && edge < 0))) {
          const stalls = [['CHAI  \u00b7  \u091a\u093e\u092f', '#b52927'], ['FRESH FRUIT', '#167c59'], ['KIRANA', '#006b99'], ['KULFI', '#bf3265']];
          shop(tools, left, ...stalls[(number + edge + 1) % 4]);
          continue;
        }
        box(accent, left, base + 1.6, .05, 2.12, 1.87, .11);
        box(glass, left, base + 1.6, .12, 1.87, 1.61, .06);
        box('#6da3ad', left, base + 1.99, .16, 1.85, .78, .03);
        box(cream, left, base + 1.6, .2, .07, 1.65, .1);
        for (let row = 0; row < 5; row++) box(metal, left, base + .93 + row * .296, .205, 1.91, .028, .05);
        box(cream, left, base + 2.59, .24, 2.37, .1, .61);
        if (style === 3) {
          for (const shutter of [-1, 1]) box('#116568', left + shutter * 1.03, base + 1.6, .26, .48, 1.67, .09, 0, 0, shutter * -.63);
        }
      }
    }
    if (style === 4) {
      for (const edge of [-1, 1]) {
        box(accent, edge * 2.59, roof / 2, .22, .34, roof, .57);
        for (let floor = 1; floor < stories; floor++) box(cream, edge * 3.9, 3.37 + (floor - 1) * 3.08, .46, 3.13, .23, 1.02);
      }
    }
    box(cream, 0, roof - .07, .58, 4.8, .21, 1.38);
    for (const edge of [-1, 1]) {
      garden(tools, edge * 2.28, .14, .85, 1.1, number % 2 ? '#ef4067' : '#ffb521');
      box(accent, edge * 5.32, roof / 2, .07, .26, roof, .15);
    }
    if (number % 3 !== 0) {
      box('#dedbc9', -3.82, 3.15, .26, 1.27, .65, .52);
      round('#494e54', -4.05, 3.15, .54, .48, .035, halfTurn);
      for (let row = 0; row < 5; row++) box('#716f6a', -3.49, 2.98 + row * .083, .53, .38, .03, .035);
    }
    if (plot === district.plots[0]) sign(district.name.toUpperCase(), '#155443', 0, 2.84, .36, 3.38, .48);
    tools.finish();
  }

  function auto(tools, left, front) {
    const {box, round} = tools;
    const yellow = '#ffb209';
    const green = '#00825f';
    box(green, left, .7, front - 1.18, 1.42, .82, 2.39);
    box(yellow, left, .94, front - 1.15, 1.49, .14, 2.41);
    box(yellow, left, 1.85, front - 1.18, 1.59, .18, 2.54);
    box('#263745', left, 1.39, front - .05, 1.33, .79, .08, -.18);
    box('#3c5965', left, 1.47, front + .004, 1.21, .51, .06, -.18);
    box(yellow, left, 1.38, front - 2.3, 1.49, .8, .15);
    box('#303533', left, 1.14, front - 1.87, 1.37, .29, .54);
    for (const side of [-1, 1]) {
      const edge = left + side * .69;
      box(yellow, edge, 1.37, front - .04, .11, .84, .12, -.18);
      box(metal, edge, 1.41, front - 1.48, .05, .87, .06);
      round('#191e23', edge, .32, front - 1.88, .59, .19, 0, halfTurn);
      round('#d6c1a2', edge + side * .12, .32, front - 1.88, .34, .06, 0, halfTurn);
      round(cream, left + side * .46, .67, front + .05, .19, .1, halfTurn);
    }
    round('#191e23', left, .32, front + .03, .61, .21, 0, halfTurn);
    box(green, left, .53, front + .14, .31, .14, .53);
    box(yellow, left, .74, front + .07, .39, .13, .05);
  }

  function wire(tools, start, end, drop, flags) {
    const steps = flags ? 21 : 10;
    const colors = ['#ff4d30', '#ffd642', '#1ead92', '#e52f66', '#fff5cd'];
    let previous = start;
    for (let index = 1; index <= steps; index++) {
      const ratio = index / steps;
      const point = start.clone().lerp(end, ratio);
      point.y -= 4 * drop * ratio * (1 - ratio);
      tools.rod('#382e30', previous, point, .023);
      if (flags) {
        const middle = point.clone().lerp(previous, .5);
        const color = colors[index % colors.length];
        tools.box(color, middle.x, middle.y - .13, middle.z, .32, .32, .024, .15, Math.PI / 4);
      }
      previous = point;
    }
  }

  function promenade(district) {
    const tools = batch(route.move(district.origin, 28, 5.8), -district.origin.heading - halfTurn);
    const {box, round, sign} = tools;
    const iron = '#1a5947';
    for (const edge of [-1, 1]) {
      box('#e9a266', edge * 12.25, .35, 0, 19.5, .6, .48);
      box(cream, edge * 12.25, .71, 0, 19.5, .12, .55);
      box(iron, edge * 12.25, 1.51, 0, 19.5, .08, .1);
      for (let bar = 0; bar < 49; bar++) box(iron, edge * (2.62 + bar * .4), 1.18, 0, .055, .91, .055);
      box('#cc6840', edge * 2.57, 1.9, 0, .64, 3.8, .78);
      box(cream, edge * 2.57, 3.8, 0, .88, .2, .98);
      for (const along of [6, 15]) {
        tree(tools, edge * along, -4, 8.8, '#f35235');
        for (let slat = 0; slat < 4; slat++) box('#a94521', edge * along, .58 + slat * .18, .6, 2.5, .13, .12);
        box('#b95028', edge * along, .55, .91, 2.5, .12, .62);
        for (const foot of [-1, 1]) round(iron, edge * along + foot, .32, .89, .097, .5);
      }
    }
    box('#daba82', 0, .081, -9, 4.5, .04, 18);
    sign('GULMOHAR GARDENS', iron, 0, 3.4, .13, 5, .82);
    tools.finish();
  }

  function avenue(district) {
    const {origin, index, plots} = district;
    const tools = batch(origin, -origin.heading, 125);
    const {box, round} = tools;
    for (const plot of plots) {
      house(district, plot, -1);
      if (index !== 2) house(district, plot, 1);
    }
    if (index === 2) promenade(district);
    for (const side of [-1, 1]) {
      box('#d8b295', side * 4.74, .061, -28, 2.18, .122, 44.5);
      for (let tile = 0; tile < 44; tile++) {
        const depth = -6.5 - tile;
        box(tile % 2 ? '#343943' : '#ffdc87', side * route.curb, .079, depth, .21, .16, 1);
        box(tile % 4 ? '#d9ae8c' : '#e4c5a1', side * 4.72, .13, depth, 1.92, .015, .981);
      }
      for (const depth of [-6.5, -28, -49.5]) {
        const across = side * 3.99;
        round('#7c7469', across, 3.82, depth, .14, 7.64);
        round('#343a3d', across, .7, depth, .19, 1.4);
        tools.rod(metal, new THREE.Vector3(across, 5.23, depth), new THREE.Vector3(side * 2.61, 5.76, depth), .065);
        box(metal, side * 2.47, 5.75, depth, .74, .11, .28);
        box(cream, side * 2.47, 5.69, depth, .6, .04, .24);
        if (depth === -49.5) continue;
        for (const high of [6.93, 7.47]) wire(tools, new THREE.Vector3(across, high, depth), new THREE.Vector3(across, high, depth - 21.5), .82, false);
      }
      for (const depth of (side < 0 ? [-15.4, -37.4] : [-17, -39])) {
        const blossom = index === 2 ? '#f65129' : index === 0 && side === 1 ? '#ff5897' : null;
        tree(tools, side * 4.33, depth, (side < 0 ? 8.3 : 6.7) + rand(), blossom);
      }
      if (index === 2 || side > 0) tree(tools, side * 4.48, -10, 7.4, index === 2 ? '#ef4728' : null);
    }
    for (const depth of [[-12, -35], [-8, -13, -26, -43], [], [-11, -21, -33, -43], [-8]][index]) {
      wire(tools, new THREE.Vector3(-5.77, 5.95, depth), new THREE.Vector3(5.77, 5.95, depth + 2.5), 1.38, true);
    }
    for (const depth of [-5.1, -50.9]) {
      for (let stripe = -3; stripe <= 3; stripe++) box('#e7dec5', stripe * .91, .014, depth, .49, .01, 1.38);
    }
    if (index !== 2) auto(tools, 2.57, [-28, -23, 0, -38, -19][index]);
    if (index === 1) auto(tools, 2.39, -35);
    tools.finish();
  }

  function flock() {
    const birds = [];
    const feathers = new THREE.MeshLambertMaterial({color:'#485265', flatShading:true});
    const wing = new THREE.MeshLambertMaterial({color:'#808b98', flatShading:true});
    for (let index = 0; index < 6; index++) {
      const pigeon = new THREE.Group();
      const body = new THREE.Mesh(crown, feathers);
      body.scale.set(.18, .21, .32);
      const head = new THREE.Mesh(crown, feathers);
      head.scale.setScalar(.14);
      head.position.set(0, .12, -.11);
      const wings = [-1, 1].map(side => {
        const pivot = new THREE.Group();
        const feather = new THREE.Mesh(crown, wing);
        feather.scale.set(.39, .044, .19);
        feather.position.x = side * .18;
        pivot.add(feather);
        return pivot;
      });
      pigeon.add(body, head, ...wings);
      scene.add(pigeon);
      birds.push({pigeon, head, wings, side:index % 2 ? -1 : 1});
    }
    return (travel, time) => {
      const district = route.districts.find(entry => entry.corner > travel - 7);
      birds.forEach(({pigeon, head, wings, side}, index) => {
        const offset = district ? district.corner - travel : Infinity;
        pigeon.visible = offset < 56;
        if (!pigeon.visible) return;
        const flight = Math.max(0, 9 - offset - index * .35);
        const place = route.move(district.origin, 51 + index * .46 + flight * .68, side * (.5 + randOffset(index) + flight * .39));
        pigeon.position.set(place.x, .14 + flight * .52, place.z);
        pigeon.rotation.y = -place.heading - side * .62;
        head.position.y = .094 + Math.sin(time * 6 + index) * .041;
        const flap = flight ? Math.sin(index + time * 19) : -1.28;
        wings[0].rotation.z = -flap;
        wings[1].rotation.z = flap;
      });
    };
  }

  function randOffset(index) {
    return Math.sin(index * 32) * .66;
  }

  function movingBatch() {
    return batch({x: 0, z: 0}, 0, 0, true);
  }

  function contactShadow(group, width, length) {
    const shadow = new THREE.Mesh(column, new THREE.MeshBasicMaterial({color: '#322530', transparent: true, opacity: .29, depthWrite: false}));
    shadow.scale.set(width, .009, length);
    shadow.position.y = .04;
    group.add(shadow);
  }

  function residents() {
    const neighbors = route.stops.map((stop, index) => {
      const tools = movingBatch();
      const {box, round, group} = tools;
      const outfit = ['#e64155', '#11928b', '#fc8c21', '#2256a0', '#9c3877'][index % 5];
      const skin = ['#985136', '#c17a49', '#9d5635'][index % 3];
      const hair = index % 4 === 1 ? '#e4d6b9' : '#2c2026';
      const scarf = index % 2 === 0;
      const place = route.move(route.pose(stop.distance), stop.balcony ? .9 : 1.43, stop.balcony ? -5.23 : -4.73);
      group.position.set(place.x, stop.balcony ? 3.38 : .14, place.z);
      group.rotation.y = .91 - place.heading;
      for (const side of [-1, 1]) {
        box('#362f40', .108 * side, .43, 0, .157, .78, .22);
        box('#412528', .108 * side, .064, .037, .172, .12, .3);
        box('#17101c', side * .073, 1.579, .154, .03, .033, .027);
      }
      if (scarf) round(outfit, 0, .51, 0, .49, .92);
      box(outfit, 0, 1.036, 0, .45, .63, .32);
      if (scarf) box('#ffbd47', 0, 1.064, .18, .126, .65, .04, 0, .51);
      round(skin, 0, 1.53, 0, .32, .405);
      round(hair, 0, 1.717, 0, .372, .136);
      if (scarf) round(hair, 0, 1.592, -.189, .213, .208);
      else box(hair, 0, 1.48, .161, .146, .038, .015);
      box('#55261b', 0, 1.438, .151, .073, .018, .022);
      box(outfit, .28, 1.21, 0, .134, .24, .21, 0, .23);
      box(skin, .26, 1.065, .178, .116, .126, .37, -.28);
      round(cream, .26, 1.159, .334, .12, .136);
      box(outfit, -.298, 1.223, 0, .199, .15, .18, 0, .43);
      tools.finish();
      contactShadow(group, .71, .5);
      const arm = movingBatch();
      arm.round(skin, 0, .18, 0, .117, .37);
      arm.box(skin, 0, .425, .026, .138, .164, .086);
      arm.round(scarf ? '#ffcc41' : metal, 0, .32, 0, .131, .05);
      arm.finish();
      group.add(arm.group);
      arm.group.position.set(-.386, 1.184, 0);
      return {group, arm: arm.group, stop};
    });
    return (travel, time, paper) => {
      for (const {group, arm, stop} of neighbors) {
        const ahead = stop.distance - travel;
        group.visible = ahead > -1 && ahead < 31;
        if (!group.visible) continue;
        const age = paper?.number === stop.number && paper.hit && paper.arrival != null ? time - paper.arrival : -1;
        const wave = age < 0 ? 0 : Math.min(1, age * 6, Math.max(0, (1.8 - age) * 3));
        arm.rotation.z = (2.85 + .067 * Math.sin(time * 3 + stop.number)) * (1 - wave) + wave * (.44 + Math.sin(age * 19) * .54);
        arm.rotation.x = -.26 + .45 * wave;
        group.rotation.z = wave * .1 + .026 * Math.sin(time * 2 + stop.number);
        group.scale.y = 1 + wave * .046 * Math.abs(Math.sin(age * 9));
      }
    };
  }

  function traffic() {
    const rickshaw = movingBatch();
    auto(rickshaw, 0, 1.18);
    rickshaw.box('#df7c24', 0, 1.185, -.47, .46, .43, .37);
    rickshaw.round('#8a4935', 0, 1.5, -.46, .288, .312);
    rickshaw.finish();
    contactShadow(rickshaw.group, 2, 3.2);

    const {box, round, group, finish} = movingBatch();
    for (const depth of [-.64, .64]) {
      round('#1e242c', 0, .298, depth, .558, .145, 0, halfTurn);
      round('#b6babe', 0, .298, depth, .351, .16, 0, halfTurn);
    }
    box('#c53323', 0, .514, -.19, .49, .291, 1.18);
    box('#222530', 0, .775, -.344, .51, .245, .85);
    box('#dd4828', 0, .736, .523, .519, .65, .21, -.26);
    box('#bf221e', 0, .57, .697, .245, .138, .455);
    round('#fffccc', 0, 1.047, .6, .209, .089, halfTurn);
    box(metal, 0, 1.02, .49, 1, .076, .08);
    box('#e7b345', 0, 1.169, -.138, .466, .628, .341, .17);
    round('#263949', 0, 1.627, -.036, .45, .414);
    box('#7294a2', 0, 1.624, .156, .352, .173, .102);
    for (const side of [-1,1]) {
      box('#33435a', side * .237, .689, .132, .149, .583, .248, .22);
      box('#e7b345', side * .3, 1.19, .164, .117, .15, .606, .5);
      round('#8d502c', side * .309, 1.07, .49, .108, .135);
      round('#d4dbe0', side * .4, .775, -.55, .302, .48);
      round('#979fa3', side * .4, 1.048, -.55, .213, .086);
    }
    finish();
    contactShadow(group, .94, 2.14);
    return travel => {
      const district = route.districts.find(entry => travel < entry.corner);
      group.visible = rickshaw.group.visible = false;
      if (!district) return;
      const along = travel - district.start;
      const approach = 42 - along * .89 + (district.index % 3) * 5;
      if (approach >= along - 2 && along > -2) {
        group.visible = true;
        const bike = route.move(district.origin, approach, 1.061 + Math.sin(along * .22) * .244);
        group.position.set(bike.x, .01, bike.z);
        group.rotation.set(0, -bike.heading, Math.sin(along * .29) * .068, 'YXZ');
      }
      const crossing = (district.corner - travel - 6.6) * 2.4;
      if (district.turn && Math.abs(crossing) < 13) {
        rickshaw.group.visible = true;
        const car = route.move(district.origin, route.block + .93, crossing * district.turn);
        rickshaw.group.position.set(car.x, 0, car.z);
        rickshaw.group.rotation.y = -car.heading - district.turn * halfTurn;
      }
    };
  }

  function petals() {
    const mesh = new THREE.InstancedMesh(crown, material, 88);
    const petal = new THREE.Group();
    for (let index = 0; index < mesh.count; index++) {
      mesh.setColorAt(index, new THREE.Color(['#ff8239', '#e83931', '#ffbb44', '#ef4864'][index % 4]));
    }
    mesh.frustumCulled = false;
    scene.add(mesh);
    const district = route.districts[2];
    return (travel, time) => {
      mesh.visible = travel > district.start - 7 && travel < district.corner;
      if (!mesh.visible) return;
      for (let index = 0; index < mesh.count; index++) {
        const sway = time * 1.64 + index * 13;
        const place = route.move(district.origin, 10 + (index * 1.41) % 40, Math.sin(index * 42) * 3.24 + Math.sin(sway));
        const height = 5.8 - (time * .72 + index * 3.1) % 5.8;
        petal.position.set(place.x, height, place.z);
        petal.rotation.set(index + time, sway, 1.34 * sway);
        petal.scale.set(.115, .025, .069);
        petal.updateMatrix();
        mesh.setMatrixAt(index, petal.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
  }

  const asphalt = art.surface(512, 512);
  asphalt.fillStyle = '#787678';
  asphalt.fillRect(0, 0, 512, 512);
  for (let grain = 0; grain < 65000; grain++) {
    asphalt.fillStyle = grain % 2 ? '#2f2f383e' : '#fffad13f';
    asphalt.fillRect(rand() * 512, rand() * 512, rand() * 2.7, rand() * 2.7);
  }
  const roadMap = new THREE.CanvasTexture(asphalt.canvas);
  roadMap.colorSpace = THREE.SRGBColorSpace;
  roadMap.wrapS = roadMap.wrapT = THREE.RepeatWrapping;
  roadMap.repeat.set(66, 66);
  roadMap.anisotropy = 4;
  const ground = new THREE.Mesh(plane, new THREE.MeshLambertMaterial({map: roadMap}));
  ground.rotation.x = -halfTurn;
  ground.scale.set(440, 440, 1);
  ground.position.set(56, 0, -56);
  ground.receiveShadow = true;
  scene.add(ground);
  for (const district of route.districts) avenue(district);

  for (let column = -1; column <= 2; column++) {
    for (let row = -3; row <= 0; row++) {
      const center = {x:(column + .5) * route.block, z:(row + .5) * route.block};
      const tools = batch(center, 0, 97);
      const park = route.parks.find(area => area.x === center.x && area.z === center.z);
      tools.box(park ? '#80aa51' : '#d0b493', 0, .03, 0, 47.8, .06, 47.8);
      if (park) {
        for (let count = 0; count < 16; count++) tree(tools, rand() * 31 - 15, rand() * 31 - 15, 7 + rand() * 5, count % 4 ? null : '#ea6b51');
      } else {
        for (const left of [-9, 9]) {
          for (const front of [-9, 9]) {
            const height = 6 + rand() * 14;
            tools.box(['#efb284', '#f1d1a7', '#a3c9c2'][Math.floor(rand() * 3)], left, height / 2, front, 13.5, height, 13.5);
            for (let floor = 3; floor < height; floor += 3) tools.box('#63828a', left, floor, front, 13.6, 1.05, 13.6);
            tools.box(cream, left, height, front, 14, .38, 14);
          }
        }
      }
      for (const left of [-21, 21]) {
        for (const front of [-21, 21]) tree(tools, left, front, 8 + rand() * 3, null);
      }
      tools.finish();
    }
  }
  const actors = [flock(), residents(), traffic(), petals()];
  return (travel, time, paper) => {
    for (const animate of actors) animate(travel, time, paper);
  };
}
