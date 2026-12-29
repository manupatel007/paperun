const art = (() => {
  const circle = Math.PI * 2;

  function randomSeed(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function surface(width, height, scale = 1) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(canvas.width / width, canvas.height / height);
    return ctx;
  }

  function shape(ctx, color, ...points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let index = 2; index < points.length; index += 2) ctx.lineTo(points[index], points[index + 1]);
    ctx.closePath();
    ctx.fill();
  }

  function oval(ctx, color, left, top, radius, height = radius) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(left, top, radius, height, 0, 0, circle);
    ctx.fill();
  }

  function gradient(ctx, top, bottom, from, to) {
    const fill = ctx.createLinearGradient(0, top, 0, bottom);
    fill.addColorStop(0, from);
    fill.addColorStop(1, to);
    return fill;
  }

  function texture(canvas, width, height) {
    const rand = randomSeed(511);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    for (const size of [1, 3, 8, 24, 96]) {
      const noise = surface(width / size, height / size);
      const pixels = noise.createImageData(noise.canvas.width, noise.canvas.height);
      for (let index = 0; index < pixels.data.length; index += 4) {
        const value = rand() * 255;
        pixels.data[index] = pixels.data[index + 1] = pixels.data[index + 2] = value;
        pixels.data[index + 3] = 255;
      }
      noise.putImageData(pixels, 0, 0);
      ctx.globalAlpha = size === 1 ? 1 : .145;
      ctx.drawImage(noise.canvas, 0, 0, width, height);
    }
    ctx.globalAlpha = .38;
    for (let count = 0; count < width * height / 78; count++) {
      const left = rand() * width;
      const top = rand() * height;
      ctx.strokeStyle = rand() < .56 ? 'white' : '#171206';
      ctx.lineWidth = rand() * 1.25;
      ctx.beginPath();
      ctx.moveTo(left, top);
      ctx.quadraticCurveTo(left + 2, top + rand() * 3, left + rand() * 12 - 5, top + rand() * 9 - 4);
      ctx.stroke();
    }
  }

  const spacing = 11;
  const threshold = .24;
  const railTop = 4.245;
  const handleHeight = 1.27;

  function gateLayout(number) {
    const open = number % 6 === 0;
    return { open, span: open ? .82 : 1.63, handle: open ? 1 : .19 };
  }

  function folded(ctx, left, top, size, rotation, tilt, pivot, hidden = 0) {
    ctx.save();
    ctx.translate(left, top);
    ctx.rotate(rotation);
    ctx.scale(size, size * tilt);
    ctx.translate(pivot, 0);
    if (hidden > 0) {
      ctx.beginPath();
      ctx.rect(hidden - .51, -.32, 1.02 - hidden, .64);
      ctx.clip();
    }
    ctx.shadowColor = '#15121985';
    ctx.shadowBlur = 5;
    ctx.fillStyle = '#b7b3a9';
    ctx.fillRect(-.51, -.25, 1.02, .56);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fffdf5';
    ctx.fillRect(-.5, -.29, 1, .5);
    ctx.fillStyle = '#31333a';
    ctx.fillRect(-.4, -.23, .8, .095);
    ctx.fillRect(-.4, -.073, .3, .22);
    for (let row = 0; row < 4; row++) ctx.fillRect(-.05, -.073 + row * .063, .45, .025);
    ctx.fillStyle = '#cc4126';
    ctx.fillRect(.17, -.29, .043, .57);
    ctx.restore();
  }
  const paints = [
    ['#efc396', '#a35136', '#61372a'], ['#b7ddd3', '#387f80', '#183f46'],
    ['#faf1d9', '#b67e46', '#443335'], ['#d6cddb', '#81617a', '#403142'],
    ['#ffe29d', '#c16c32', '#4f3127'], ['#bdcfdd', '#56728c', '#344450']
  ];

  function foliage(seed) {
    const tree = surface(520, 600);
    const rand = randomSeed(seed);
    shape(tree, '#4e3e33', 225, 600, 245, 375, 143, 190, 260, 350, 400, 146, 276, 395, 286, 600);
    shape(tree, '#80634a', 270, 600, 258, 363, 400, 146, 276, 395, 286, 600);
    for (let cluster = 0; cluster < 58; cluster++) {
      const angle = rand() * circle;
      const radius = Math.sqrt(rand());
      const left = 260 + 193 * radius * Math.sin(angle);
      const top = 211 + 149 * radius * Math.cos(angle);
      for (let index = 0; index < 125; index++) {
        const phase = rand() * circle;
        const offset = Math.sqrt(rand()) * 56;
        const local = Math.cos(phase) * offset;
        const value = 18 + rand() * 12 + (280 - top) * .047 - local * .25;
        oval(tree, `hsl(${70 + rand() * 47},${25 + rand() * 21}%,${value}%)`, left + Math.sin(phase) * offset, top + local, 3 + rand() * 10, 3 + rand() * 7);
      }
    }
    return tree.canvas;
  }

  function street(ctx, width, height) {
    const focal = Math.max(width * .5, Math.min(width * .81, height * 1.04));
    const angle = Math.atan(width * .235 / focal);
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    let horizon = height * .49;
    let pan = 0;
    let zoom = 1;
    let canvasNight = false;
    let canvasDiwali = false;
    const sky = gradient(ctx, 0, horizon, '#69acdf', '#fff5d7');
    const paving = gradient(ctx, horizon, height, '#b7a690', '#635c5a');
    const trees = [foliage(43), foliage(555)];
    let travel = 0;
    let eye = 1.66;
    let sceneTime = 0;
    function project(across, high, ahead) {
      const depth = Math.max(.4, ahead * cosine - across * sine);
      const scale = focal * zoom / depth;
      return { left: width / 2 + pan + (ahead * sine + across * cosine) * scale, top: horizon + (eye - high) * scale, scale };
    }

    function quad(color, first, second, third, last) {
      shape(ctx, color, first.left, first.top, second.left, second.top, third.left, third.top, last.left, last.top);
    }

    function wall(across, start, bottom, span, rise, color) {
      const left = project(across, bottom, start);
      const right = project(across, bottom, start + span);
      if (Math.max(left.left, right.left) < -2 || Math.min(left.left, right.left) > width + 2) return;
      quad(color, left, right, {left:right.left, top:right.top - rise * right.scale}, {left:left.left, top:left.top - rise * left.scale});
    }

    function flat(across, start, high, breadth, span, color) {
      quad(color, project(across, high, start), project(across, high, start + span), project(across + breadth, high, start + span), project(across + breadth, high, start));
    }

    function line(first, second, color, thickness) {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(.6, thickness);
      ctx.beginPath();
      ctx.moveTo(first.left, first.top);
      ctx.lineTo(second.left, second.top);
      ctx.stroke();
    }

    function ledge(side, start, high, span, depth, rise, color) {
      const back = side * 5.6;
      const front = back - side * depth;
      const underside = high > eye;
      const plane = underside ? high : high + rise;
      flat(back, start, plane, front - back, span, underside ? '#736155' : '#e1d5bf');
      quad('#897365', project(back, high, start), project(front, high, start), project(front, high + rise, start), project(back, high + rise, start));
      wall(front, start, high, span, rise, color);
      wall(front, start, high + rise - .035, span, .036, '#fff7df');
    }

    function windowPane(across, center, high, span, trim) {
      wall(across, center - span / 2 - .09, high - .1, span + .18, 1.77, trim);
      wall(across, center - span / 2, high, span, 1.55, '#23353e');
      wall(across, center - span / 2 + .08, high + .07, span - .16, 1.38, '#4c6670');
      wall(across, center - span / 2 + .08, high + .66, span - .16, .77, '#78949b');
      wall(across, center - .04, high, .08, 1.53, '#322d2b');
      for (let row = 1; row <= 6; row++) wall(across, center - span / 2, high + row * .22, span, .023, '#222124');
      wall(across, center - span / 2 - .19, high + 1.67, span + .38, .11, '#ffefd5');
      wall(across, center - span / 2 - .09, high + 1.25, span + .3, .42, '#2819163b');
      if (canvasNight) {
        const lit = project(across, high + .82, center);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = .5 + Math.sin(sceneTime * 2.4 + center + high) * .22;
        ctx.fillStyle = '#ffd878';
        oval(ctx, '#ffd878', lit.left, lit.top, lit.scale * .46, lit.scale * .4);
        ctx.globalAlpha *= .45;
        oval(ctx, '#fff6d8', lit.left, lit.top, lit.scale * .72, lit.scale * .58);
        ctx.restore();
      }
    }

    function planter(across, center, high, size, index) {
      const base = project(across, high, center);
      const scale = size * base.scale;
      if (base.left < -scale || base.left > width + scale) return;
      ctx.drawImage(trees[index % 2], base.left - scale / 2, base.top - scale * 1.1, scale, scale);
      oval(ctx, '#29171255', base.left, base.top, scale * .26, scale * .062);
      shape(ctx, '#b04f2a', base.left - scale * .28, base.top - scale * .34, base.left + scale * .28, base.top - scale * .34, base.left + scale * .2, base.top, base.left - scale * .2, base.top);
      ctx.fillStyle = '#e9854f';
      ctx.fillRect(base.left - scale * .3, base.top - scale * .36, scale * .6, scale * .08);
    }

    function gate(across, center, accent, timber, layout, detail) {
      const { open, span } = layout;
      wall(across, center - 1.98, .2, 3.96, 2.74, accent);
      wall(across, center - 1.75, .2, 3.5, 2.57, '#201e20');
      if (open) {
        wall(across, center - .83, .2, 1.66, 2.4, '#57443c');
        wall(across, center - .53, .47, 1.06, 1.86, '#222427');
        wall(across, center - 1, .2, 2, .27, '#d1c7b1');
      }
      for (const edge of [-1, 1]) {
        const start = center + (edge < 0 ? -1.68 : 1.68 - span);
        wall(across, start, threshold, span, .15, '#151619');
        wall(across, start, threshold + .15, span, 2.32, timber);
        if (detail) {
          for (let plank = 1; plank < 10; plank++) {
            const bottom = .37 + plank * .182;
            wall(across, start + .06, bottom, span - .12, .031, '#181519');
            wall(across, start + .06, bottom + .031, span - .12, .015, '#ffe8c359');
          }
          for (let bar = 0; bar < span - .09; bar += .16) wall(across, start + .06 + bar, 2.21, .05, .43, '#171820');
        }
      }
      wall(across, center - 2, 2.45, 4.12, .46, '#29161755');
    }

    function plaque(across, center, high, text, color, span, size) {
      const point = project(across, high, center);
      const acrossScale = Math.min(1, Math.abs(across) * point.scale / focal);
      ctx.save();
      ctx.translate(point.left, point.top);
      ctx.transform(point.scale * acrossScale / 100, point.scale * (high - eye) * cosine * point.scale / focal / 100, 0, point.scale / 100, 0, 0);
      ctx.fillStyle = color;
      ctx.fillRect(-span / 2, -size * .8, span, size * 1.6);
      ctx.fillStyle = '#fff2ce';
      ctx.font = `bold ${size}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(text, 0, size * .36, span * .92);
      ctx.restore();
    }

    function clothes(rail, center) {
      const first = project(rail, 5.53, center - 2.2);
      const last = project(rail, 5.53, center + 2.2);
      line(first, last, '#463944', 1.5);
      for (const [offset, color, length] of [[-1.98, '#df5746', 1.38], [-1.16, '#e2b149', .85], [1.19, '#287d8b', 1.19]]) {
        wall(rail, center + offset, 5.53 - length, .7, length, color);
        wall(rail, center + offset + .17, 5.53 - length, .15, length, '#ffffff21');
        wall(rail, center + offset + .5, 5.53 - length, .07, length, '#00000020');
        wall(rail, center + offset, 5.62 - length, .7, .06, '#fff9dd');
      }
    }

    function landing(paper, age) {
      const pose = landingPose(paper, age);
      if (!pose) return;
      const { kind, direction } = paper;
      const { across, high, position, rotation, tilt, hidden, progress } = pose;
      const ahead = position - travel;
      const point = project(across, high, ahead);
      const size = Math.max(26, point.scale * .54);
      if (point.left < -size || point.left > width + size) return;
      ctx.save();
      if (kind === 'skip') ctx.globalAlpha = Math.min(1, (1 - progress) / .48);
      if (kind === 'slide' || kind === 'skip' || kind === 'bank') {
        const shadow = project(across, threshold, ahead);
        oval(ctx, '#33200e44', shadow.left + hidden * size / 2, shadow.top, size * .54 * (1 - hidden), size * .066);
      }
      folded(ctx, point.left, point.top, size, rotation, tilt, kind === 'hook' ? direction * .19 : 0, hidden);
      ctx.restore();
    }

    function building(side, center, number, paper, time, request) {
      const index = Math.abs(number + (side > 0 ? 3 : 0));
      const [paint, accent, timber] = paints[index % paints.length];
      const start = center - spacing / 2;
      const back = side * 5.6;
      const detail = center < 26;
      if (center + spacing / 2 < 1) return;
      const roof = 6.64 + (index % 3) * .24;
      wall(back, start, 0, spacing + .02, roof, paint);
      if (index % 2 === 0) {
        wall(back, start, 0, spacing, 2.92, '#ece4cf');
        if (detail) {
          for (let row = 0; row < 11; row++) {
            wall(back, start, .27 * row, spacing, .02, '#9a6c524d');
            wall(back, center - 2.69, .27 * row, 5.38, .2, accent);
          }
        }
      }
      wall(back, start, .12, spacing, .52, accent);
      wall(back, start + .08, 0, .32, roof, accent);
      wall(back, start + .4, 0, .12, roof, '#59383766');
      wall(back, start, 2.7, spacing, .42, '#4c30212e');
      wall(back, start, 3.08, spacing, .25, accent);
      wall(back, start, 6, spacing, .5, '#3529272e');
      wall(back, start, 6.41, spacing, .19, '#fff4da');
      wall(back, start, roof - .17, spacing, .17, accent);
      wall(back, start + 1, roof, 2.85, .83, paint);
      if (index % 3 !== 1) {
        wall(back, start + 1.41, roof + .82, 1.43, 1.13, '#303238');
        for (let band = 0; band < 5; band++) wall(back, start + 1.41, roof + .89 + band * .23, 1.43, .04, '#515257');
        wall(back, start + 1.6, roof + 1.95, .98, .13, '#21242a');
      }
      const layout = gateLayout(index);
      gate(back, center, accent, timber, layout, detail);
      if (canvasNight && side < 0) {
        const tube = project(back + .25, 2.38, center);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(170,255,228,.75)';
        ctx.fillRect(tube.left - tube.scale * .72, tube.top - tube.scale * .05, tube.scale * 1.44, tube.scale * .1);
        ctx.fillStyle = 'rgba(255,242,190,.28)';
        ctx.beginPath();
        ctx.ellipse(tube.left, tube.top + tube.scale * .24, tube.scale * 1.15, tube.scale * .4, 0, 0, circle);
        ctx.fill();
        ctx.restore();
      }
      if (canvasDiwali && side < 0) {
        for (const offset of [-1.1, -.35, .35, 1.1, 0]) {
          const diya = project(back + .3, .12, center + offset);
          oval(ctx, '#b85a2e', diya.left, diya.top - diya.scale * .02, diya.scale * .11, diya.scale * .05);
          oval(ctx, '#ffb347', diya.left, diya.top - diya.scale * .1, diya.scale * .04, diya.scale * .06);
          ctx.fillStyle = 'rgba(255,220,140,.35)';
          ctx.beginPath();
          ctx.arc(diya.left, diya.top - diya.scale * .14, diya.scale * .18, 0, circle);
          ctx.fill();
        }
      }
      for (const offset of [-3.55, 3.55]) {
        windowPane(back, center + offset, .88, 1.96, accent);
        windowPane(back, center + offset, 4, 1.84, timber);
      }
      if (index % 4 === 0) {
        wall(back, center + 2.52, .17, 2.67, 2.41, '#302623');
        for (let row = 0; row < 7; row++) wall(back, center + 2.54, row * .225 + .14, 2.61, .215, '#6f8886');
        plaque(back, center + 3.83, 2.65, '\u091a\u093e\u092f   CHAI', '#a22c20', 290, 47);
      }
      wall(back, center - 1.41, 3.36, 2.82, 2.51, timber);
      wall(back, center - 1.26, 3.37, 2.52, 2.36, '#263034');
      wall(back, center + .26, 3.37, .96, 2.36, '#76665c');
      wall(back, center + .4, 3.61, .7, 1.92, '#533d31');
      if (side > 0) wall(back, start, 0, spacing, roof, '#26314e55');
      ledge(side, center - 2.14, .12, 4.28, .64, threshold - .12, '#a39b93');
      if (request?.kind === 'catch' || request?.kind === 'sixer') {
        const hand = project(request.across, request.high, center + request.offset);
        const feet = project(-4.48, .15, center + 1.43);
        const size = feet.scale;
        const shoulder = {left: feet.left, top: feet.top - 1.24 * size};
        line(feet, shoulder, '#303648', size * .31);
        line({left: feet.left, top: feet.top - .65 * size}, shoulder, request.kind === 'sixer' ? '#2463a5' : '#c03255', size * .46);
        oval(ctx, '#4c2f2a', feet.left, shoulder.top - size * .28, size * .161);
        oval(ctx, '#bc7855', feet.left, shoulder.top - size * .237, size * .132);
        line(shoulder, hand, '#b8754f', size * .1);
        oval(ctx, '#c98b62', hand.left, hand.top, size * .084);
      }
      if (paper && !paper.balcony) landing(paper, time - paper.arrival);
      if (detail) {
        for (const edge of [-1, 1]) {
          const handle = center + edge * layout.handle;
          wall(back, handle - .055, handleHeight - .27, .11, .54, '#20171288');
          wall(back, handle - .036, handleHeight - .25, .072, .5, '#c88e49');
          wall(back, handle - .025, handleHeight - .25, .025, .5, '#fff0bc');
          for (const cap of [-.25, .25]) wall(back, handle - .061, handleHeight + cap - .037, .122, .074, '#f2bc6a');
        }
      }
      ledge(side, center - 2.44, 6.11, 4.88, 1.16, .2, paint);
      const rail = side * 4.54;
      if (index % 3 === 1) clothes(rail, center);
      if (request?.kind === 'tray') {
        wall(request.across, center + request.offset - .57, request.high - .1, 1.16, .1, '#ffbc36');
        wall(request.across, center + request.offset + .37, request.high, .17, .2, '#fff4ce');
      }
      if (paper?.balcony) landing(paper, time - paper.arrival);
      ledge(side, center - 2.3, 3.07, 4.6, 1.06, .3, accent);
      wall(rail, center - 2.3, 3.37, 4.6, .2, paint);
      wall(rail, center - 2.3, railTop - .085, 4.6, .085, timber);
      wall(rail, center - 2.3, 3.97, 4.6, .032, timber);
      for (let post = -2.3; post < 2.32; post += detail ? .23 : .575) wall(rail, center + post, 3.53, .042, .67, timber);
      for (const offset of [-2.3, 2.08]) wall(rail, center + offset, 3.36, .22, 2.8, paint);
      if (detail) {
        for (const edge of [-1, 1]) {
          planter(side * 4.78, center + edge * 1.72, 3.56, .72, index);
          planter(side * 4.8, center + edge * 2.32, .15, 1.02, index + 1);
        }
        plaque(back, center + 2.24, 2, `B-${index + 12}`, '#193d52', 62, 19);
      }
    }

    function roadside(side, center, index) {
      const ahead = center + 4.51;
      if (ahead < 1 || ahead > 44) return;
      const base = project(side * 3.86, .14, ahead);
      if (index % 2 === 0) {
        const size = base.scale * 5.86;
        ctx.drawImage(trees[Math.abs(index / 2) % 2], base.left - size * .5, base.top - size * 1.16, size, size * 1.16);
        if (canvasDiwali) diwali.drawCanvasTreeWrap(ctx, base, size, time, index + center);
      } else {
        const across = side * 3.91;
        const tip = project(across, 8.13, ahead);
        line(base, tip, '#545054', base.scale * .19);
        line({left:base.left + base.scale * .04, top:base.top}, {left:tip.left + tip.scale * .04, top:tip.top}, '#a09181', base.scale * .095);
        for (let row = 0; row < 3; row++) {
          const high = 7.86 - row * .39;
          const anchor = project(across, high, ahead);
          const far = project(across, high, ahead + 2 * spacing);
          const middle = project(across, high - 2.38, ahead + 8);
          ctx.strokeStyle = '#262436b5';
          ctx.lineWidth = Math.max(.75, base.scale * .014);
          ctx.beginPath();
          ctx.moveTo(anchor.left, anchor.top);
          ctx.quadraticCurveTo(middle.left, middle.top, far.left, far.top);
          ctx.stroke();
        }
        line(project(across, 6.31, ahead), project(side * 2.4, 6.74, ahead), '#484545', base.scale * .085);
        const lamp = project(side * 2.4, 6.74, ahead);
        if (canvasNight) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = 'rgba(255,230,150,.32)';
          ctx.beginPath();
          ctx.arc(lamp.left, lamp.top - lamp.scale * .14, lamp.scale * 1.25, 0, circle);
          ctx.fill();
          oval(ctx, '#fff8d8', lamp.left, lamp.top, lamp.scale * .26, lamp.scale * .09);
          ctx.restore();
        }
        oval(ctx, canvasNight ? '#52525a' : '#414044', lamp.left, lamp.top, lamp.scale * .32, lamp.scale * .09);
        if (canvasDiwali && index % 2 === 0) {
          const colors = ['#ff3d5a', '#ffb020', '#39ff98', '#4ecbff', '#fff0a8'];
          for (let berry = 0; berry < 8; berry++) {
            const high = 5.2 + berry * .55;
            const twinkle = .5 + Math.sin(time * 5 + index + berry) * .5;
            const blink = project(across, high, ahead);
            ctx.globalAlpha = twinkle;
            oval(ctx, colors[(berry + index) % colors.length], blink.left, blink.top, blink.scale * .045);
          }
          ctx.globalAlpha = 1;
        }
      }
    }

    function rickshaw(ahead, across = 2.38) {
      const base = project(across, 0, ahead);
      if (ahead < 2 || base.left > width + 2 * base.scale) return;
      ctx.save();
      ctx.translate(base.left, base.top);
      ctx.scale(base.scale / 100, base.scale / 100);
      oval(ctx, '#241e2277', 0, -4, 116, 13);
      for (const left of [-58, 0, 58]) oval(ctx, '#1d1c1e', left, -27, 12, 27);
      shape(ctx, '#1f6950', -80, -32, -80, -129, 80, -129, 80, -32, 38, -24, -38, -24);
      shape(ctx, '#fcaa16', -80, -90, -82, -167, -68, -195, 65, -195, 82, -167, 80, -90);
      shape(ctx, '#212833', -73, -105, -67, -170, 67, -170, 73, -105);
      shape(ctx, '#5c747c', -65, -111, -61, -163, 59, -163, 64, -111);
      shape(ctx, '#36434a', -65, -111, 59, -163, 64, -111);
      for (const left of [-50, 50]) oval(ctx, '#fff8db', left, -62, 10);
      ctx.fillStyle = '#ffc729';
      ctx.fillRect(-22, -69, 44, 15);
      if (canvasNight) {
        ctx.globalCompositeOperation = 'lighter';
        for (const left of [-46, 46]) {
          oval(ctx, '#ff3333', left, -118, 11, 8);
          ctx.fillStyle = 'rgba(255,80,80,.35)';
          ctx.beginPath();
          ctx.arc(left, -118, 22, 0, circle);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    function road(first) {
      ctx.fillStyle = paving;
      ctx.fillRect(0, horizon, width, height - horizon);
      for (const side of [-1, 1]) {
        flat(3.4 * side, .1, .14, side * 2.35, 96, '#c2aa90');
        wall(side * 3.4, .1, 0, 97, .14, '#8b8074');
      }
      const start = Math.floor(travel / .67);
      for (let row = start + 42; row >= start; row--) {
        const ahead = row * .67 - travel;
        if (ahead < .2) continue;
        const fade = Math.max(.055, .23 - ahead * .009);
        line(project(-3.4, 0, ahead), project(3.4, 0, ahead), `rgba(61,46,42,${fade})`, .75);
        for (let column = -3; column < 4; column++) {
          const across = column + (row % 2 ? .37 : -.03);
          line(project(across, 0, ahead), project(across, 0, ahead + .67), `rgba(50,34,31,${fade})`, .76);
          if ((row + column * 2) % 7 === 0) flat(across, ahead, 0, 1, .67, '#fff2c70a');
        }
        for (const side of [-1, 1]) {
          flat(3.4 * side, ahead, .14, side * 2.2, .64, row % 2 ? '#bb947a' : '#dbb898');
          wall(side * 3.4, ahead, 0, .67, .14, row % 2 ? '#f0dbad' : '#504b48');
        }
      }
      for (let index = first; index < first + 5; index++) {
        const ahead = index * spacing - travel;
        flat(-5.6, ahead + 3.9, .15, 2.13, 1.1, '#48333928');
        if (index % 2 === 0) {
          for (let patch = 0; patch < 35; patch++) {
            const spot = project(-2.55 + Math.cos(patch * 2.43) * 1.74, .04, ahead + 3.1 + Math.sin(23 * patch) * 1.61);
            if (spot.scale < focal * .68) oval(ctx, '#25213710', spot.left, spot.top, spot.scale * .91, spot.scale * .29);
          }
        }
      }
    }

    function drawEvent(event, time) {
      const {gap, strength, auto, dog} = streetEvents.motion(event, travel);
      if (!strength) return;
      if (event.id === 'auto') rickshaw(auto, -2.46);
      if (event.id === 'laundry') {
        line(project(-4.03,6,gap-3),project(-4.03,6,gap+3),'#503d33',2);
        ['#198878','#ffb224','#bf3047','#fbf6dc','#1776ad'].forEach((color,index) => {
          const left = gap - 2.56 + index * 1.07;
          const flutter = Math.sin(index+time*5) * .16;
          const low = 4.91 + index%2*.26;
          quad(color,project(-4.03,6,left),project(-4.03,6,left+.94),project(-3.85+flutter,low,left+.94),project(-3.85-flutter,low,left));
        });
      }
      if (event.id === 'spray') {
        const tap = project(-4.29,.84,gap+1.37);
        line(project(-4.29,.14,gap+1.37),tap,'#318778',tap.scale*.12);
        for (let index=0;index<75;index++) {
          const phase = (time * 1.52 + index * .618) % 1;
          const point = project(-4.29 + Math.sin(index)*phase*.31,.84+phase*(1.03+Math.cos(index)*.26-1.79*phase),gap+1.37-phase*2.63);
          oval(ctx,'#cbf5ff',point.left,point.top,Math.max(.8,point.scale*.023));
        }
      }
      if (event.id === 'dog') {
        const base = project(-3.95+strength*2.55,0,dog);
        const stride = Math.sin(time*17);
        ctx.save();
        ctx.translate(base.left,base.top);
        ctx.scale(base.scale,base.scale);
        oval(ctx,'#261f2766',0,0,.48,.075);
        ctx.translate(0,-.08*stride**2);
        for (const side of [-1,1]) {
          for (const phase of [-1,1]) {
            const paw = side*.19+phase*stride*.17;
            shape(ctx,'#9b5029',side*.19-.05,-.43,side*.19+.05,-.43,paw+.04,-.07,paw-.04,-.07);
            oval(ctx,'#fff4ce',paw,-.07,.075,.047);
          }
        }
        shape(ctx,'#ac5e29',-.2,-.43,-.49,-.73+stride*.1,-.32,-.43);
        oval(ctx,'#c66a2e',0,-.47,.347,.19);
        oval(ctx,'#fff4ce',.19,-.45,.128,.168);
        oval(ctx,'#cf3d27',.2,-.607,.14,.044);
        shape(ctx,'#733a1d',.02,-.765,.04,-1,.18,-.833,.33,-1,.36,-.76);
        oval(ctx,'#d88443',.2,-.748,.179,.16);
        oval(ctx,'#fff4ce',.28,-.71,.11,.075);
        oval(ctx,'#251b1a',.31,-.732,.052,.031);
        for (const eye of [.15,.29]) oval(ctx,'#201b17',eye,-.797,.019);
        ctx.restore();
      }
    }

    function draw(distance, time, riding, follow, landed, rider, next, boost, response, event, film) {
      travel = distance;
      sceneTime = time;
      eye = 1.66 + (riding ? Math.sin(time * 8) * .013 : 0);
      horizon = height * .49;
      pan = 0;
      zoom = 1 + film * .48;
      if (follow) {
        const progress = (time - follow.release) / follow.duration;
        const age = time - follow.release - follow.duration;
        const focus = Math.max(0, Math.min(1, progress, (.91 - age) / .35));
        const ahead = follow.position - travel - Math.max(0, 1 - progress) * follow.duration * follow.speed;
        const fall = follow.kind === 'bank' ? Math.max(0, follow.high - threshold - .06) : 0;
        const high = follow.high - Math.min(fall, 6 * Math.max(0, age) ** 2);
        const landing = project(follow.across, high, Math.max(1.6, ahead));
        const ease = focus * focus * (3 - 2 * focus);
        pan = ease * Math.min(width * .83, Math.max(0, width * .34 - landing.left));
        const lift = follow.balcony ? height * .3 - landing.top : Math.min(0, height * .59 - landing.top);
        horizon += ease * Math.min(height * .5, Math.max(-height * .36, lift));
        if (film) {
          const fraction = Math.max(0, Math.min(1,(time-follow.release-throwing.windup)/(follow.duration-throwing.windup)));
          const pose = follow.arrival ? landingPose(follow,time-follow.arrival) : follow.launch ? throwing.trajectory(follow,fraction) : follow;
          if (pose) {
            const subject = project(pose.across,pose.high,pose.position-travel);
            pan += (width*.5-subject.left)*film;
            horizon += (height*.5-subject.top)*film;
          }
        }
      }
      const first = Math.floor(travel / spacing);
      if (canvasNight) {
        const nightSky = gradient(ctx, 0, horizon, '#0a1428', '#1a2838');
        ctx.fillStyle = nightSky;
        ctx.fillRect(0, 0, width, horizon + 1);
        for (let star = 0; star < 36; star++) {
          oval(ctx, '#fff9e6cc', (star * 97 + pan * .1) % width, (star * 41) % horizon, 1 + star % 2);
        }
        const moon = ctx.createRadialGradient(width * .72 + pan, horizon * .28, 0, width * .72 + pan, horizon * .28, height * .12);
        moon.addColorStop(0, '#f2efd8');
        moon.addColorStop(1, '#f2efd800');
        ctx.fillStyle = moon;
        ctx.fillRect(0, 0, width, horizon);
      } else {
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, width, horizon + 1);
        const sun = ctx.createRadialGradient(width * .747 + pan, horizon - height * .17, 0, width * .747 + pan, horizon - height * .17, height * .28);
        sun.addColorStop(0, '#fff8c9');
        sun.addColorStop(1, '#fff6c200');
        ctx.fillStyle = sun;
        ctx.fillRect(0, 0, width, horizon);
      }
      road(first);
      if (canvasDiwali) diwali.drawCanvasStrings(ctx, width, height, travel, time, project);
      for (let index = -6; index <= 6; index++) {
        const size = focal * (.05 + .037 * Math.cos(index * 4));
        const left = width * .735 + pan + index * focal * .027 - size / 2;
        const top = horizon - size + focal * .018;
        ctx.drawImage(trees[Math.abs(index % 2)], left, top, size, size);
        if (canvasDiwali) {
          diwali.drawCanvasTreeWrap(ctx, {left: left + size * .5, top: top + size, scale: focal * .01}, size, time, index + 90);
        }
      }
      const visible = route.districts.flatMap(district => district.plots).filter(plot => plot.distance > travel - 7 && plot.distance < travel + 76);
      for (const plot of visible.reverse()) {
        const center = plot.distance - travel;
        building(-1, center, plot.number, landed.find(paper => paper.number === plot.number), time, plot.request);
        building(1, center, plot.number);
        if (center > 20) {
          ctx.fillStyle = '#ffebc934';
          ctx.fillRect(0, 0, width, height);
        }
      }
      for (const plot of visible) {
        const index = plot.number;
        const center = plot.distance - travel;
        roadside(1, center, index + 1);
        roadside(-1, center, index);
        if (index % 3 === 1) rickshaw(center);
      }
      if (event) drawEvent(event,time);
    }
    function setTheme({night = false, diwali = false} = {}) {
      canvasNight = night;
      canvasDiwali = diwali;
    }
    return { draw, project, setTheme };
  }

  function landingPose(paper, age) {
    const { kind, direction } = paper;
    let { across, high, rotation, tilt } = paper;
    let position = paper.position;
    let hidden = 0;
    const progress = Math.min(1, age / .55);
    const glide = 1 - (1 - progress) ** 2;
    const hop = (duration, peak) => {
      const phase = Math.min(1, age / duration);
      return 4 * peak * phase * (1 - phase);
    };

    if (kind === 'hook') {
      rotation += direction * (.91 - Math.exp(-age * 6) * (.91 * Math.cos(19 * age) - .42 * Math.sin(19 * age)));
      high -= .11 * glide;
    } else if (kind === 'slide') {
      across -= .6 * glide;
      position += (paper.glideDistance ?? direction * .12) * glide;
      high += hop(.14, .035);
      hidden = Math.max(0, (glide - .36) / .64);
      if (hidden >= 1) return;
    } else if (kind === 'skip') {
      across -= .98 * glide;
      position += (paper.glideDistance ?? 0) * glide;
      high += hop(.45, .29) + .2 * glide;
      rotation += .48 * glide;
      if (progress === 1) return;
    } else if (kind === 'catch' || kind === 'sixer') {
      high -= (kind === 'sixer' ? .53 : .18) * glide;
      rotation += .5 * glide;
    } else if (kind === 'tray') {
      high += hop(.2, .085);
      rotation *= 1 - glide;
    } else if (kind === 'rail' || kind === 'loft') {
      const flip = kind === 'rail';
      const drop = Math.min(1, age / (flip ? .52 : .43));
      across -= .61 * glide;
      high += (3.49 - high) * drop ** 2 + (flip ? hop(.52, .39) : 0);
      rotation += (flip ? Math.PI : .95) * glide;
      tilt += (.32 - tilt) * glide;
    } else {
      const floor = kind === 'bank' ? threshold + .06 : .2;
      const fall = Math.sqrt(Math.max(0, high - floor) / 6);
      const bounce = Math.max(0, age - fall);
      high = Math.max(floor, high - 6 * age ** 2) + Math.max(0, bounce * (1.8 - 10 * bounce));
      across += (kind === 'bank' ? .41 : .98) * glide;
      position += .27 * glide;
      rotation += direction * Math.PI * glide;
      tilt += (.31 - tilt) * Math.min(1, age / Math.max(.1, fall));
    }
    return { across, high, position, rotation, tilt, hidden, progress };
  }

  return { texture, street, surface, randomSeed, landingPose, oval, folded, gateLayout, handleHeight, railTop, threshold };
})();
