const streetEvents = (() => {
  const catalogue = [
    {id:'auto', name:'Passing auto', tip:'Lob high', title:'Over the auto!', fits: stop => stop.balcony, win: paper => paper.kind === 'loft'},
    {id:'laundry', name:'Laundry day', tip:'Skim the rail', title:'Thread the line!', fits: stop => stop.balcony, win: paper => paper.kind === 'rail'},
    {id:'spray', name:'Garden hose', tip:'Aim high', title:'Bone dry!', fits: stop => !stop.balcony && !art.gateLayout(stop.number).open, win: paper => paper.high > 1.05},
    {id:'dog', name:'Dog chase', tip:'Hit green', title:'Beat the chase!', fits: () => true, win: paper => paper.perfect},
    {id:'wind', name:'Crosswind', tip:'Counter it', title:'Ride the wind!', fits: () => true, win: paper => Boolean(paper.launch)}
  ];
  const slots = [[2, 4, 5], [7, 8, 9], [11, 13, 14]];
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => clamp(value) ** 2 * (3 - 2 * clamp(value));
  const pick = items => items[Math.floor(Math.random() * items.length)];

  function schedule(previous) {
    const events = new Map();
    const used = new Set();
    let last = -1;
    for (const candidates of slots) {
      const choices = candidates.flatMap(index => {
        const stop = route.stops[index];
        if (stop.request || index - last < 3 || Math.floor(index / 3) === Math.floor(last / 3)) return [];
        return catalogue.filter(item => item.fits(stop) && !used.has(item.id)).map(item => ({...item, index, stop}));
      });
      const fresh = choices.filter(item => previous?.get(item.index)?.id !== item.id);
      const event = pick(fresh.length ? fresh : choices);
      if (event.id === 'wind') event.wind = Math.random() < .5 ? -1 : 1;
      events.set(event.index, event);
      used.add(event.id);
      last = event.index;
    }
    return events;
  }

  const prize = perfect => perfect ? 500 : 150;

  function reward(event, paper) {
    if (!event || !paper?.hit || !event.win(paper)) return 0;
    return prize(paper.perfect);
  }

  function boost(event, ahead) {
    if (event?.id !== 'dog') return 0;
    return 1.75 * ease((16 - ahead) / 3) * ease((ahead - 8) / 3);
  }

  function motion(event, travel) {
    const gap = event.stop.distance - travel;
    return {
      gap,
      dog: Math.max(2.8, gap * .47 - .17),
      auto: gap * .46 + .85,
      strength: ease((19 - gap) / 3) * ease((gap - 2) / 3)
    };
  }

  function focus(paper, time) {
    if (!paper?.cinematic) return 0;
    const age = time - paper.release;
    const progress = (age - throwing.windup) / (paper.duration - throwing.windup);
    return ease((progress - .06) / .4) * ease((paper.duration + .35 - age) / .35);
  }

  function windStreaks(ctx, width, height, time, direction, intensity) {
    ctx.save();
    ctx.globalAlpha = intensity;
    for (let index = 0; index < 29; index++) {
      const phase = time * (.49 + .04 * (index % 5)) + index * .36;
      const left = ((direction * phase % 1 + 1) % 1) * width;
      const top = (.18 + (index * .39) % .59) * height + 14 * Math.sin(9 * phase);
      if (index % 3 === 0) {
        ctx.strokeStyle = '#fffceaa6';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(left, top);
        ctx.quadraticCurveTo(left - direction * 50, top + 7, left - direction * 92, top - 4);
        ctx.stroke();
      } else {
        ctx.save();
        ctx.translate(left, top);
        ctx.rotate(phase * 8);
        art.oval(ctx, index % 2 ? '#ef9638' : '#899c34', 0, 0, 7, 2.6);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function scenery(scene) {
    const line = new THREE.Group();
    const spray = new THREE.Group();
    scene.add(line, spray);
    const cable = new THREE.Mesh(new THREE.BoxGeometry(.025,.025,5.9), new THREE.MeshLambertMaterial({color:'#392b33'}));
    cable.position.set(-4.03,6,0);
    line.add(cable);
    const cloths = ['#198878','#ffb224','#bf3047','#fbf6dc','#1776ad'].map((color, index) => {
      const shape = new THREE.PlaneGeometry(.94, 1, 5, 7);
      shape.translate(0,-.5,0);
      const cloth = new THREE.Mesh(shape, new THREE.MeshLambertMaterial({color,side:THREE.DoubleSide}));
      cloth.rotation.y = Math.PI/2;
      cloth.position.set(-4.03, 6, (index - 2) * 1.07);
      cloth.scale.y = [1.22,.74,1.12,.89,1.27][index];
      cloth.receiveShadow = true;
      line.add(cloth);
      return cloth;
    });
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(.063,.063,.75,8), new THREE.MeshLambertMaterial({color:'#21775b'}));
    tap.position.set(-4.29,.47,-1.37);
    spray.add(tap);
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(1,1,.012,16),new THREE.MeshBasicMaterial({color:'#569aa9',transparent:true,opacity:.55}));
    pool.position.set(-4.37,.169,.61);
    pool.scale.set(.49,1,1.29);
    spray.add(pool);
    const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.018),new THREE.MeshBasicMaterial({color:'#bcf5ff',transparent:true,opacity:.86}),110);
    drops.frustumCulled = false;
    spray.add(drops);
    const bead = new THREE.Object3D();
    return (travel,time,paper,response,event) => {
      line.visible = spray.visible = false;
      if (!event || !motion(event,travel).strength) return;
      if (event.id !== 'spray' && event.id !== 'laundry') return;
      const origin = route.pose(event.stop.distance);
      const group = event.id === 'spray' ? spray : line;
      group.visible = true;
      group.position.set(origin.x,0,origin.z);
      group.rotation.y = -origin.heading;
      if (group === line) {
        cloths.forEach((cloth, index) => {
          const vertices = cloth.geometry.attributes.position;
          for (let vertex=0;vertex<vertices.count;vertex++) {
            const height = -vertices.getY(vertex);
            const flutter = time * 5 - height * 3 + vertices.getX(vertex) * 6 + index;
            vertices.setZ(vertex,height * (.14 + .195 * Math.sin(flutter)));
          }
          vertices.needsUpdate = true;
          cloth.geometry.computeVertexNormals();
        });
      } else {
        for (let index=0;index<drops.count;index++) {
          const phase = (time * 1.52 + index * .618) % 1;
          bead.position.set(-4.29 + Math.sin(index * 23) * phase * .31, .84 + phase * (1.03 + Math.cos(index)*.26 - 1.79*phase), -1.37 + phase * (2.63 + Math.sin(index + time)*.36));
          bead.scale.set(.76, .82, 2.42);
          bead.rotation.x = phase * 1.58 - .59;
          bead.updateMatrix();
          drops.setMatrixAt(index,bead.matrix);
        }
        drops.instanceMatrix.needsUpdate = true;
      }
    };
  }

  return {schedule, prize, reward, boost, motion, focus, windStreaks, scenery, count: slots.length};
})();
