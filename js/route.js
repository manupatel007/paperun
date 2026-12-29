const route = (() => {
  const block = 56;
  const radius = 5.5;
  const quarter = Math.PI / 2;
  const streets = [
    ['Shanti Nagar', 0, 0, 0],
    ['Chai Chowk', 0, -1, 1],
    ['Gulmohar Lane', 1, -1, 0],
    ['Purani Gali', 1, -2, 1],
    ['Sunrise Heights', 2, -2, 2]
  ];
  const stops = [];
  const residents = ['Meera', 'Raman', 'Lata', 'Arjun'];
  const requests = new Map([
    [1, { kind: 'hook', title: 'Hook the handle', across: -5.6, high: 1.27, offset: .19 }],
    [3, { kind: 'sixer', title: 'High catch', across: -4.86, high: 1.99, offset: 1.06 }],
    [6, { kind: 'slide', title: 'Under the gate', across: -5, high: .3, offset: 0 }],
    [10, { kind: 'tray', title: 'Beside the chai', across: -4.91, high: 4.42, offset: -.54 }],
    [12, { kind: 'catch', title: 'Hand delivery', across: -4.76, high: 1.42, offset: 1.08 }]
  ]);
  const segments = [];
  const curb = 3.65;
  let distance = 0;

  function move(origin, forward, across = 0) {
    const { x, z, heading } = origin;
    return {
      x: x + Math.sin(heading) * forward + Math.cos(heading) * across,
      z: z - Math.cos(heading) * forward + Math.sin(heading) * across,
      heading
    };
  }

  const districts = streets.map(([name, column, row, bearing], index) => {
    const origin = {x: column * block, z: row * block, heading: bearing * quarter};
    const inset = index ? radius : 0;
    const turn = index < streets.length - 1 ? streets[index + 1][3] - bearing : 0;
    const start = distance - inset;
    const corner = start + block - (turn ? radius : 0);
    segments.push({from: distance, origin: move(origin, inset), index, turn: 0});
    distance = corner;
    if (turn) {
      segments.push({from: corner, origin: move(origin, block - radius), index, turn});
      distance += radius * quarter;
    }
    const plots = [11.5, 22.5, 33.5, 44.5].map((along, lot) => {
      const number = lot ? index * 3 + lot + 2 : 20 + index;
      const address = { number, distance: start + along, balcony: [5, 7, 8, 11, 13, 14, 16].includes(number) };
      if (lot) {
        address.resident = residents[stops.length % residents.length];
        address.request = requests.get(stops.length);
        stops.push(address);
      }
      return { ...address, along };
    });
    return { name, origin, plots, start, corner, turn, index };
  });

  function pose(at) {
    const segment = segments.findLast(entry => at >= entry.from) || segments[0];
    const offset = at - segment.from;
    const {origin, index, turn} = segment;
    if (!turn) return { ...move(origin, offset), index, lean: 0 };
    const angle = offset / radius;
    const point = move(origin, radius * Math.sin(angle), turn * radius * (1 - Math.cos(angle)));
    point.heading += turn * angle;
    return { ...point, index: angle < quarter / 2 ? index : index + 1, lean: turn * Math.sin(angle * 2) };
  }

  const lanes = [];
  for (let axis = -3; axis <= 3; axis++) {
    lanes.push({x: axis * block, z: -block, heading: 0});
    if (axis <= 1) lanes.push({x: block, z: axis * block, heading: quarter});
  }
  const parks = [{x: 84, z: -84, size: 45}, {x: 28, z: -28, size: 45}];
  const path = Array.from({length: Math.floor(distance) + 1}, (_, at) => pose(at));
  return { block, curb, lanes, parks, districts, stops, move, pose, path, requestCount: requests.size };
})();

function createRadar(canvas, overview = false) {
  const pen = canvas.getContext('2d');
  canvas.width = overview ? 720 : 360;
  canvas.height = overview ? 540 : 360;
  const scale = overview ? 3.38 : 4;
  const homes = route.stops.map(stop => route.move(route.pose(stop.distance), 0, -6.5));
  const labels = [[-24, -28], [28, -38], [28, -84], [84, -129], [141, -84]];

  function circle(left, top, radius, color) {
    pen.beginPath();
    pen.arc(left, top, radius, 0, Math.PI * 2);
    pen.fillStyle = color;
    pen.fill();
  }

  function line(points, color, thickness) {
    pen.beginPath();
    for (const point of points) pen.lineTo(point.x, point.z);
    pen.strokeStyle = color;
    pen.lineWidth = thickness;
    pen.stroke();
  }

  return (rider, travel, results) => {
    pen.save();
    pen.fillStyle = '#20333c';
    pen.fillRect(0, 0, canvas.width, canvas.height);
    if (overview) pen.translate(360 - route.block * scale, 270 + route.block * scale);
    else pen.translate(180, 209);
    pen.save();
    if (!overview) pen.rotate(-rider.heading);
    pen.scale(scale, scale);
    if (!overview) pen.translate(-rider.x, -rider.z);
    pen.fillStyle = '#2c584e';
    for (const park of route.parks) pen.fillRect(park.x - park.size/2, park.z - park.size/2, park.size, park.size);
    for (const lane of route.lanes) line([route.move(lane, -200), route.move(lane, 200)], '#68818b', route.curb * 2);
    for (const district of route.districts) {
      for (const plot of district.plots) {
        for (const side of [-1, 1]) {
          if (side > 0 && district.index === 2) continue;
          const front = route.move(district.origin, plot.along, side * 9);
          line([route.move(front, -4), route.move(front, 4)], '#3c505a', 6);
        }
      }
    }
    pen.lineJoin = 'round';
    const split = Math.max(0, Math.floor(travel));
    line(route.path.slice(0, split + 1), '#69e5c5', 2.2);
    line(route.path.slice(split), '#ffb530', 3.2);
    homes.forEach((home, index) => {
      const current = index === results.length;
      const result = results[index];
      const color = current ? '#ffc43b' : !result ? '#f4f4e9' : result.hit ? '#55efac' : '#ff7063';
      if (route.stops[index].request) {
        pen.save();
        pen.translate(home.x, home.z);
        pen.rotate(Math.PI / 4);
        const half = current ? 4.4 : 3.27;
        pen.fillStyle = !result || result.special ? '#ffcf50' : color;
        pen.fillRect(-half, -half, 2 * half, 2 * half);
        pen.strokeStyle = '#142d38';
        pen.lineWidth = 1.27;
        pen.strokeRect(-half, -half, 2 * half, 2 * half);
        if (result?.special || current) circle(0, 0, 1.54, result ? '#086c4b' : '#68421e');
        pen.restore();
        return;
      }
      if (result?.event) circle(home.x, home.z, 4.33, '#ffd353');
      circle(home.x, home.z, current ? 4.7 : 3.24, '#192d38');
      circle(home.x, home.z, current ? 3.7 : 2.35, color);
      if (current) circle(home.x, home.z, 1.39, '#68421e');
    });
    pen.restore();
    if (overview) {
      pen.font = 'bold 23px Arial';
      pen.textAlign = 'center';
      pen.fillStyle = '#fffbe7';
      pen.shadowBlur = 4;
      pen.shadowColor = '#122433';
      labels.forEach(([left, top], index) => pen.fillText(route.districts[index].name, left * scale, top * scale, 134));
      pen.translate(rider.x * scale, rider.z * scale);
      pen.rotate(rider.heading);
      pen.scale(.74, .74);
    }
    pen.fillStyle = '#f9fffc';
    pen.strokeStyle = '#112634';
    pen.lineWidth = 5;
    const arrow = new Path2D('M0 -25L18 16L0 9L-18 16Z');
    pen.stroke(arrow);
    pen.fill(arrow);
    if (overview) {
      pen.restore();
      return;
    }
    pen.translate(0, -29);
    const north = -rider.heading;
    const left = Math.sin(north) * 150;
    const top = -Math.cos(north) * 150;
    circle(left, top, 21, '#10232c');
    pen.fillStyle = 'white';
    pen.textAlign = 'center';
    pen.font = '900 24px Arial';
    pen.fillText('N', left, top + 9);
    pen.restore();
  };
}
