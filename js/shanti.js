function buildShanti(scene, software) {
  const random = art.randomSeed(923);
  const halfTurn = Math.PI / 2;
  const plane = new THREE.PlaneGeometry();
  const loader = new THREE.TextureLoader();
  const loading = [];
  const cream = '#fff0cc';
  const ink = '#263639';
  const brass = '#efb851';
  const details = new THREE.Group();
  details.name = 'ShantiNagar';
  details.position.z = -28;
  details.userData.range = 74;
  scene.add(details);

  function photo(key, columns, rows, relief, roughness = .89) {
    function load(source, color) {
      let texture;
      loading.push(new Promise((resolve, reject) => {
        texture = loader.load(source, resolve, undefined, reject);
      }));
      if (color) texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(columns, rows);
      texture.anisotropy = software ? 1 : 4;
      return texture;
    }
    const map = load(ShantiAssets[key], true);
    if (software && key !== 'asphalt') return new THREE.MeshLambertMaterial({map});
    const normalMap = load(ShantiAssets[key + 'Normal'], false);
    return new THREE.MeshStandardMaterial({map, normalMap, normalScale: new THREE.Vector2(relief, relief), roughness});
  }

  const stone = photo('pavement', 1, 19, .57);
  const asphalt = photo('asphalt', 2.1, 13, .6, .84);
  const brick = photo('brick', 1.52, 2.81, .67);
  const plaster = photo('plaster', 3.4, 2.17, .52);
  const wood = photo('wood', 1, 1.3, .42, .57);
  const glass = new THREE.MeshStandardMaterial({color: '#426576', roughness:.16, metalness:.32, envMapIntensity:1.4});
  const surfaces = new Map();

  function panel(group, material, position, width, height, tint = '#ffffff', pitch = 0) {
    const local = new THREE.Object3D();
    local.position.set(...position);
    local.scale.set(width, height, 1);
    local.rotation.x = pitch;
    local.updateMatrix();
    group.updateMatrix();
    const matrix = new THREE.Matrix4().makeTranslation(0, 0, 28).multiply(group.matrix).multiply(local.matrix);
    if (!surfaces.has(material)) surfaces.set(material, []);
    surfaces.get(material).push({matrix, tint});
  }

  function paint(width, height, draw) {
    const pen = art.surface(width, height);
    draw(pen);
    const texture = new THREE.CanvasTexture(pen.canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return new THREE.MeshLambertMaterial({map:texture, transparent:true, depthWrite:false});
  }

  const weather = paint(1024, 768, pen => {
    const base = pen.createLinearGradient(0, 0, 0, 768);
    for (const [at, amount] of [[0,.42],[.1,.02],[.49,.02],[.52,.26],[.62,0],[.82,.04],[1,.59]]) base.addColorStop(at, `rgba(63,40,27,${amount})`);
    pen.fillStyle = base;
    pen.fillRect(0, 0, 1024, 768);
    for (let index = 0; index < 720; index++) {
      const start = [0,392,765][index % 3];
      const length = 4 + random() ** 4 * 91;
      pen.fillStyle = `rgba(47,28,20,${random() * .095})`;
      pen.fillRect(random() * 1024, start, random() * 6, start === 765 ? -length : length);
    }
  });

  const rangoli = paint(512, 512, pen => {
    pen.translate(256, 256);
    for (let index = 0; index < 24; index++) {
      pen.rotate(Math.PI / 12);
      pen.fillStyle = index % 2 ? '#ffb11a' : '#c62c53';
      pen.strokeStyle = '#fffae1';
      pen.lineWidth = 5;
      pen.beginPath();
      pen.moveTo(0, -111);
      pen.quadraticCurveTo(-44, -164, 0, -212);
      pen.quadraticCurveTo(44, -164, 0, -111);
      pen.fill();
      pen.stroke();
      art.oval(pen, '#fff8da', 0, -231, 7);
    }
    for (const [radius, color] of [[119,'#fff4dc'],[111,'#159b91'],[80,'#fff9de'],[71,'#f56821'],[43,'#f5ca2b']]) art.oval(pen,color,0,0,radius);
    for (let index=0;index<16;index++) {
      pen.rotate(Math.PI/8);
      art.oval(pen, '#fff9ea', 0, -96, 8);
    }
  });

  const shadow = paint(128,128,pen => {
    const fade = pen.createRadialGradient(64,64,3,64,64,64);
    fade.addColorStop(0,'#281d20ad');
    fade.addColorStop(1,'#271c1700');
    pen.fillStyle = fade;
    pen.fillRect(0,0,128,128);
  });

  const repairs = paint(512,1024,pen => {
    function split(left, top, angle, count, thickness) {
      pen.lineWidth=thickness;
      pen.beginPath();
      pen.moveTo(left,top);
      for (let step=0;step<count;step++) {
        angle+=(random()-.5)*.82;
        left+=Math.cos(angle)*(random()*9+1);
        top+=Math.sin(angle)*(random()*10+1);
        pen.lineTo(left,top);
      }
      pen.stroke();
      if (count>9) {
        split(left,top,angle+.42,Math.floor(count*.65),thickness*.69);
        split(left,top,angle-.55,Math.floor(count*.52),thickness*.59);
      }
    }
    pen.strokeStyle='#37281b8c';
    for (let index=0;index<12;index++) split(random()*512,random()*1024,random()*6,25,1+random()*2);
  });

  const water = new THREE.MeshStandardMaterial({
    color:'#413c36', roughness:.16, metalness:.26, envMapIntensity:1.6,
    normalMap:asphalt.normalMap, normalScale:new THREE.Vector2(.075,.075),
    transparent:true, opacity:.73, depthWrite:false,
    map:paint(256,256,pen=>{
      for(let index=0;index<26;index++) {
        const angle=random()*Math.PI*2;
        const radius=random()*97;
        art.oval(pen,'#ffffff',128+Math.cos(angle)*radius,128+Math.sin(angle)*radius,random()*22+19,random()*20+16);
      }
    }).map
  });

  function lane(tools) {
    const {group, box, leaf, round} = tools;
    panel(group,asphalt,[0,.006,-28],7.3,44.6,'#ffffff',-halfTurn);
    panel(group,repairs,[-1.85,.012,-20],3.45,8.3,'#fff',-halfTurn);
    panel(group,repairs,[.91,.012,-39],4.1,9.7,'#fff',-halfTurn);
    for (const [left,depth,width,length] of [[-3.14,18.7,.88,2.43],[2.9,15.1,1.46,3.8],[-2.93,30.9,1.62,3.11],[3.21,37,.65,2.54]]) {
      panel(group,water,[left,.016,-depth],width,length,'#fff',-halfTurn);
    }
    for (const side of [-1,1]) {
      panel(group,stone,[side * 4.74,.141,-28],1.98,44.2,'#fff7e5',-halfTurn);
      for (const depth of [9, 25.5, 41]) {
        box('#403e3c',side * 3.39,.013,-depth,.28,.019,.87);
        for (let bar=0;bar<10;bar++) box('#73675b',side * 3.39,.024,-depth-.4+bar*.089,.26,.012,.027);
      }
      for (let index=0;index<185;index++) {
        const left = side * (3.49 - random() ** 3 * 1.67);
        leaf(['#a74e2d','#cd952b','#c13941','#916037'][index % 4],left,.022,-6-random()*44,.033+random()*.058,.1);
      }
      for (const along of [15.4,37.4]) panel(group,shadow,[side*3.95,.149,-along],2.2,2.1,'#fff',-halfTurn);
    }
    panel(group,shadow,[-3.03,.028,-25.9],1.47,2.87,'#fff',-halfTurn);
    for (const along of [15, 32, 46]) {
      round('#5b5351', 1.53,.008,-along,.734,.013);
      round('#373841', 1.53,.015,-along,.65,.012);
      for (let bar=-4;bar<=4;bar++) box('#5f5750',1.53+bar*.064,.023,-along,.027,.008,.56-Math.abs(bar)*.049);
    }
  }

  function windows(tools, center, base, trim, shutter) {
    const {group,box,round} = tools;
    box('#30252b',center,base+1.63,.07,2.14,1.81,.13);
    panel(group,glass,[center,base+1.63,.145],1.98,1.64);
    box(cream,center,base+.732,.26,2.32,.116,.54);
    box(trim,center,base+2.592,.31,2.43,.118,.73,.075);
    for (const edge of [-1,1]) {
      box(cream,center+edge*1.05,base+1.63,.17,.094,1.78,.16);
      if (shutter) {
        const left = center+edge*1.22;
        box(trim,left,base+1.63,.24,.45,1.73,.097);
        for (let slat=0;slat<13;slat++) box('#64372c',left,base+.933+slat*.117,.295,.337,.065,.07,.52);
      }
    }
    box(cream,center,base+1.63,.157,.067,1.66,.041);
    box(cream,center,base+1.95,.157,2,.064,.048);
    for (let bar=-4;bar<=4;bar++) round(ink,center+bar*.215,base+1.62,.227,.024,1.68);
    for (const high of [1.18,1.35,2.15]) box(ink,center,base+high,.235,2.08,.025,.037);
  }

  function frontage(tools, height, paint, address) {
    const {group, box, sign} = tools;
    panel(group,plaster,[0,height/2,.004],10.923,height,paint);
    panel(group,weather,[0,height/2,.009],10.923,height);
    if (address === 20) {
      box(ink,-3.67,1.83,.53,1.32,.84,.14);
      sign('\u0936\u093e\u0902\u0924\u093f \u0928\u0917\u0930','#145847',-3.67,1.99,.608,1.26,.398);
      sign('SHANTI NAGAR','#145847',-3.67,1.62,.609,1.26,.31);
    }
  }

  function portal(tools, plot, arch, shade) {
    const {box,round,group} = tools;
    const gate = art.gateLayout(plot.number);
    for (const side of [-1,1]) {
      const center = side * (1.68 - gate.span / 2);
      panel(group,wood,[center,1.306,.193],gate.span-.055,1.76);
      for (let panelIndex = -1; panelIndex <= 1; panelIndex++) {
        box(shade,center+panelIndex*gate.span*.31,1.313,.203,.029,1.77,.012);
      }
      for (const top of [.41,.56,2.099,2.193]) box(shade,center,top,.204,gate.span,.046,.017);
      for (const top of [.485,2.146]) {
        for (let stud=-2;stud<=2;stud++) round(brass,center+stud*gate.span*.166,top,.221,.044,.02,halfTurn);
      }
      for (let index=0;index<4;index++) {
        const middle=center+(index-1.5)*gate.span*.221;
        for (const direction of [-1,1]) box(arch ? brass : cream,middle,2.409,.221,.029,.44,.037,0,direction*.69);
      }
      for (const top of [.333,2.756]) box(cream,side*1.856,top,.232,.43,.161,.456);
    }
    if (arch) {
      for (let index=0;index<23;index++) {
        const angle=Math.PI*(index+.5)/23;
        box(index%2 ? cream : '#e8b176',1.794*Math.cos(angle),2.637+.496*Math.sin(angle),.202,.18,.284,.286,0,Math.atan2(1.794*Math.sin(angle),.496*Math.cos(angle)));
      }
    }
    panel(group,shadow,[0,.145,.97],4.36,1.87,'#fff',-halfTurn);
    panel(group,rangoli,[-.32,.152,1.451],1.35,1.35,'#fff',-halfTurn);
  }

  function home(tools, plot, gate, balcony, garden) {
    const {box,group,round,sign,leaf} = tools;
    const number = plot.number;
    const arch = number === 3;
    const veranda = number === 4;
    const [color,trim,name] = arch ? ['#ffbd76','#87372b','GULMOHAR'] : veranda ? ['#98e1d2','#10585a','NEELAM'] : ['#ffd9cd','#a64436','CHAMELI'];
    const floors = veranda ? 3 : 2;
    const roof = 3.37 + (floors-1)*3.08;
    group.name = name;
    box(color,0,roof/2,-3.35,10.97,roof,6.7);
    panel(group,plaster,[0,roof/2,.004],10.963,roof,color);
    panel(group,weather,[0,roof/2,.009],10.963,roof);
    gate(tools,plot,trim,'#502f22');
    portal(tools,plot,arch,ink);
    sign(name,trim,0,2.89,.369,1.92,.325);
    for (const side of [-1,1]) {
      const center=side*3.8;
      if (!veranda) panel(group,brick,[center,1.568,.028],3.18,2.88,arch ? '#ffe2cb' : '#ffcfbc');
      else panel(group,brick,[center,3.318,.028],3.18,6.321,'#f4e2ce');
      for (let floor=0;floor<floors;floor++) {
        const base=floor===0 ? 0 : 3.37+(floor-1)*3.08;
        windows(tools,center,base,trim,arch || number===5);
        box(cream,center,base+2.96,.14,3.35,.137,.28);
      }
      box(trim,side*5.323,roof/2,.108,.25,roof,.214);
      round('#695a4c',side*5.075,roof/2,.174,.082,roof);
      for (let band=0;band<6;band++) round('#aa8662',side*5.075,.4+band*1.18,.174,.117,.059);
      garden(tools,side*2.255,.14,.652,1.1,arch?'#f68a19':'#e82559');
      garden(tools,side*4.98,.14,.792,1.23,'#eb4f68');
      panel(group,shadow,[side*3.8,.143,.421],3.69,1.82,'#fff',-halfTurn);
    }
    for(let floor=1;floor<floors;floor++) balcony(tools,3.37+(floor-1)*3.08,trim,arch?3:0,number);
    box(cream,0,roof,.368,11,.21,1.315);
    if (veranda) {
      for(let index=-9;index<=9;index++) box(trim,index*.523,roof+.22,.321,.14,.46,.18);
      box(trim,0,roof+.48,.33,10.33,.106,.205);
      round('#273944',2.78,roof+1.03,-1.27,1.61,1.827);
      for(let line=0;line<6;line++) round('#424852',2.78,roof+.32+line*.28,-1.27,1.67,.069);
    } else {
      box(trim,0,roof+.36,-.517,11.1,.134,3.87,.254);
      for (let index=0;index<75;index++) round(index%3 ? '#bb532c' : '#984124',-5.48+index*.148,roof+.423,-.524,.161,3.91,halfTurn+.254);
    }
    for (let index=0;index<115;index++) {
      const left = -1.98 + random()*4.04;
      const height = 3.209-.093*Math.sin(left*4)+random()*.257;
      leaf(index%3 ? '#506e26' : arch?'#ef8a11':'#de1755',left,height,1.223+random()*.19,.14+random()*.145);
    }
    for (let index=0;index<12;index++) {
      const left = -2.05+index*.371;
      for(let bead=0;bead<=index%5+1;bead++) leaf(bead%2 ? '#ffb524' : '#ed7323',left,3.098-bead*.075,.64,.109);
    }
    tools.finish();
  }

  function canopyMap() {
    const sheet = paint(512,512,pen => {
      for (let branch=0;branch<15;branch++) {
        const angle = branch*2.4;
        const radius = Math.sqrt(random()) * 183;
        const left = 256+Math.cos(angle)*radius;
        const top = 256+Math.sin(angle)*radius;
        pen.lineWidth=4;
        pen.strokeStyle='#594f26';
        pen.beginPath();
        pen.moveTo(256,270);
        pen.quadraticCurveTo(left,289, left,top);
        pen.stroke();
        for(let index=0;index<90;index++) {
          const phase=index*2.4;
          const spread=Math.sqrt(random())*65;
          const x=left+Math.sin(phase)*spread;
          const y=top+Math.cos(phase)*spread;
          pen.save();
          pen.translate(x,y);
          pen.rotate(phase);
          pen.fillStyle=`hsl(${67+random()*41},${31+random()*26}%,${20+random()*24+(270-y)*.065}%)`;
          pen.beginPath();
          pen.moveTo(-17,0);
          pen.quadraticCurveTo(-3,-14,17,0);
          pen.quadraticCurveTo(3,13,-17,0);
          pen.fill();
          pen.restore();
        }
      }
    });
    sheet.transparent=false;
    sheet.depthWrite=true;
    sheet.alphaTest=.43;
    sheet.side=THREE.DoubleSide;
    return sheet;
  }

  const crowns=[];
  function tree(tools, left, front, height) {
    const {rod,group} = tools;
    const trunk = new THREE.Vector3(left,0,front);
    const fork = new THREE.Vector3(left+.17,height*.39,front-.08);
    rod('#6f4931',trunk,fork,.328);
    for(let branch=0;branch<8;branch++) {
      const phase=branch*2.4;
      const spread=height*(.294-.021*branch);
      const tip = new THREE.Vector3(left+Math.sin(phase)*spread,height*(.624+branch*.046),front+Math.cos(phase)*spread);
      const bend = fork.clone().lerp(tip,.49);
      bend.y+=random()*.411;
      rod('#71543e',fork,bend,.134);
      rod('#604a37',bend,tip,.077);
      for(let plume=0;plume<4;plume++) {
        const crown = new THREE.Object3D();
        crown.position.copy(tip);
        crown.position.z+=group.position.z+28+random()-.5;
        crown.position.x+=random()-.5;
        crown.rotation.set((random()-.5)*2,random()*Math.PI,random()*.85);
        crown.scale.setScalar(height*(.36+random()*.14));
        crown.updateMatrix();
        crowns.push(crown.matrix);
      }
    }
  }

  function bake() {
    for (const [material, panels] of surfaces) {
      const geometry = new THREE.InstancedMesh(plane,material,panels.length);
      geometry.receiveShadow=true;
      panels.forEach(({matrix,tint},index)=>{
        geometry.setMatrixAt(index,matrix);
        geometry.setColorAt(index,new THREE.Color(tint));
      });
      details.add(geometry);
    }
    surfaces.clear();
    const foliage = new THREE.InstancedMesh(plane,canopyMap(),crowns.length);
    crowns.forEach((matrix,index)=>foliage.setMatrixAt(index,matrix));
    foliage.receiveShadow=foliage.castShadow=true;
    details.add(foliage);
  }

  let cast;
  const models = new THREE.GLTFLoader().parseAsync(ShantiAssets.street.buffer, '').then(({scene: collection}) => {
    cast = streetCast(scene, collection, shadow);
  });
  loading.push(models);
  return {
    home, frontage, lane, tree, bake,
    animate: (...args) => cast?.animate(...args),
    speaker: (...args) => cast?.speaker(...args),
    hand: index => cast?.hand(index),
    setTheme: opts => cast?.setTheme(opts),
    ready: Promise.all(loading)
  };
}
