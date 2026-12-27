import {writeFile} from 'node:fs/promises';
import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};

const street = new T.Scene();
const quarter = Math.PI / 2;
const matte = new T.MeshStandardMaterial({vertexColors: true, roughness: .82});
const enamel = new T.MeshStandardMaterial({vertexColors: true, roughness: .26, metalness: .22});
const chrome = new T.MeshStandardMaterial({vertexColors: true, roughness: .25, metalness: .76});
const silver = '#dedcce';
const tyre = '#202129';

function section(parent, name, origin = [0, 0, 0]) {
  const node = new T.Group();
  node.name = name;
  node.position.set(...origin);
  parent.add(node);
  const parts = new Map();

  function add(geometry, paint, position, rotation, material) {
    geometry.deleteAttribute('uv');
    if (!geometry.index) geometry.setIndex(Array.from({length: geometry.attributes.position.count}, (_, index) => index));
    const color = new T.Color(paint);
    const count = geometry.attributes.position.count;
    const rgb = new Uint8Array(count * 3);
    for (let index = 0; index < count; index++) {
      rgb[index * 3] = Math.round(255 * color.r);
      rgb[index * 3 + 1] = Math.round(255 * color.g);
      rgb[index * 3 + 2] = Math.round(255 * color.b);
    }
    geometry.setAttribute('color', new T.BufferAttribute(rgb, 3, true));
    if (rotation) geometry.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotation)));
    geometry.translate(...position);
    if (!parts.has(material)) parts.set(material, []);
    parts.get(material).push(geometry);
  }

  function oval(paint, center, radii, rotation, material = matte) {
    add(new T.SphereGeometry(1, 12, 8).scale(...radii), paint, center, rotation, material);
  }

  function block(paint, center, size, radius, rotation, material = matte) {
    add(new RoundedBoxGeometry(...size, 1, radius), paint, center, rotation, material);
  }

  function ring(paint, center, radius, tube, rotation, material = chrome, arc = Math.PI * 2) {
    add(new T.TorusGeometry(radius, tube, 6, 24, arc), paint, center, rotation, material);
  }

  function shape(paint, center, profile, aspect = 1, material = matte) {
    const points = profile.map(pair => new T.Vector2(...pair));
    add(new T.LatheGeometry(points, 16).scale(1, 1, aspect), paint, center, null, material);
  }

  function curve(paint, radius, points, material = matte) {
    const spine = new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point)));
    add(new T.TubeGeometry(spine, points.length * 2, radius, 7), paint, [0, 0, 0], null, material);
  }

  function finish() {
    for (const [material, geometries] of parts) node.add(new T.Mesh(mergeGeometries(geometries), material));
  }
  return {node, oval, block, ring, shape, curve, finish};
}

function wheel(parent, name, center, scale = 1) {
  const unit = section(parent, name, center);
  unit.node.scale.setScalar(scale);
  const axle = [0,0,0];
  unit.ring(tyre, axle, .194, .059, [0, quarter, 0], matte);
  unit.ring('#f4e2c6', axle, .164, .034, [0, quarter, 0], matte);
  unit.oval('#666b70', axle, [.073, .14, .14], null, chrome);
  for (const side of [-1, 1]) {
    unit.ring(silver, [side*.045,0,0], .13, .012, [0, quarter, 0]);
    unit.oval(silver, [side*.067,0,0], [.025,.067,.067], null, chrome);
    for (let angle=0;angle<Math.PI;angle+=Math.PI/4) {
      unit.block(silver,[side*.069,0,0],[.012,.226,.019],.005,[angle,0,0],chrome);
    }
  }
  unit.finish();
}

function scooter() {
  const {node, oval, block, ring, shape, curve, finish} = section(street, 'Scooter');
  const paint = '#288f85';
  const leather = '#5e3223';
  const pearl = '#fff7db';
  wheel(node,'ScooterFront',[0,.252,.61]);
  wheel(node,'ScooterRear',[0,.252,-.61]);
  block(tyre, [0, .321, .055], [.42, .062, .81], .03);
  block(paint, [0, .29, .055], [.46, .062, .84], .03, null, enamel);
  oval(paint, [0, .525, -.503], [.317, .245, .478], null, enamel);
  block(leather, [0, .786, -.421], [.453, .133, .82], .064, [-.052, 0, 0]);
  block('#301d20', [0, .72, -.42], [.451, .045, .81], .021, [-.052, 0, 0]);
  oval(paint, [0, .438, .656], [.133, .1, .292], null, enamel);
  block(paint, [0, .63, .412], [.494, .701, .103], .049, [.229, 0, 0], enamel);
  block(pearl, [0, .71, .518], [.093, .53, .05], .024, [.226, 0, 0], enamel);
  curve(silver, .047, [[-.088,.251,.61],[-.086,.364,.6],[0,.565,.543],[0,1.035,.486]], chrome);
  oval(paint, [0, 1.065, .49], [.162, .117, .122], null, enamel);
  oval('#fff6c0', [0, 1.067, .589], [.086, .088, .034], null, enamel);
  ring(silver, [0, 1.066, .589], .096, .016);
  block('#a21c16', [0, .569, -.968], [.183, .074, .052], .021, null, enamel);
  block('#f0ebd7', [0, .444, -.976], [.26, .106, .023], .009);
  for (const side of [-1,1]) {
    const edge = side * .244;
    const rim = [[edge,.314,.05],[edge,.337,.294],[edge,.62,.411],[edge,.921,.477],[side*.19,.966,.484],[0,.958,.48]];
    curve(silver, .013, rim, chrome);
    oval(paint, [edge, .5, -.501], [.104, .176, .366], null, enamel);
    curve(pearl, .01, [[edge,.47,-.9],[side*.345,.54,-.675],[side*.345,.55,-.406],[edge,.517,-.132]]);
    curve(silver, .016, [[edge,.348,-.854],[side*.33,.326,-.583],[side*.293,.314,-.188],[edge,.314,.001]], chrome);
    curve(silver, .021, [[0,1.05,.5],[side*.149,1.07,.468],[side*.351,1.077,.392]], chrome);
    curve(tyre, .032, [[side*.218,1.07,.44],[side*.29,1.077,.411],[side*.361,1.077,.391]]);
    curve(silver, .009, [[side*.204,1.07,.45],[side*.24,1.223,.43],[side*.328,1.251,.42]], chrome);
    oval(silver, [side*.337,1.254,.42], [.073,.055,.026], null, chrome);
    oval('#e89014', [side*.205,.766,.516], [.032,.091,.026], null, enamel);
    for (let row = 0; row < 4; row++) block(tyre, [side*.341,.419+row*.024,-.511], [.012,.012,.177], .005);
  }
  for (let row = 0; row < 4; row++) block(tyre, [0,.719+row*.023,.554+row*.005], [.072,.012,.013], .005);
  shape('#31242a', [0,.823,-.825], [[0,0],[.17,.01],[.177,.05],[.15,.09],[0,.09]], .98);
  finish();
}

function resident(name, skin, hair, fabric, trim, sari, walking = false) {
  const young = name === 'Arjun';
  const figure = new T.Group();
  figure.name = name;
  street.add(figure);
  const body = section(figure, name+'Body', [0,.802,0]);
  const gold = '#ffc257';
  const origin = [0, 0, 0];
  const collar = sari ? 1.388 : 1.433;
  const side = -1;
  for (const stride of [-1,1]) {
    const leg = stride * .103;
    const thigh = section(figure,name+(stride<0?'LeftLeg':'RightLeg'),[leg,.8,0]);
    const shin = section(thigh.node,name+(stride<0?'LeftKnee':'RightKnee'),[0,-.38,0]);
    shin.oval('#48302a', [0,-.37,.044], [.081,.043,.152]);
    shin.oval(skin, [0,-.338,.041], [.068,.038,.121]);
    shin.block('#543828', [0,-.313,.077], [.152,.022,.056], .01);
    shin.shape('#50444a', origin, [[.072,-.318],[.095,-.275],[.073,-.044],[.091,.052]], 1.16);
    thigh.shape('#50444a',origin,[[.096,-.41],[.091,-.24],[.112,.024]],1.16);
    thigh.finish();
    shin.finish();
  }
  if (sari) {
    const drape = section(figure,name+'Skirt');
    drape.shape(fabric, origin, [[.293,.074],[.246,.43],[.214,.716],[.222,.79],[.19,.86]], .79);
    drape.shape(trim, origin, [[.296,.076],[.29,.132]], .792);
    for (let fold = -3; fold <= 3; fold++) drape.curve(fold % 2 ? trim : fabric, .009, [[fold*.04,.089,.22],[fold*.032,.484,.184],[fold*.026,.804,.164]]);
    drape.finish();
  }
  body.shape(fabric, origin, [[.25,.68],[.236,.792],[.19,1.02],[.219,1.223],[.208,collar-.095],[.109,collar-.019],[.04,collar-.012]], .78);
  body.shape(skin, origin, [[.074,collar-.045],[.068,collar+.02],[.083,collar+.132]], .98);
  if (sari) {
    for (let fold=0;fold<5;fold++) {
      const margin=fold*.026;
      body.curve(fold===0 ? gold : trim,.022,[[.227,.74+margin,.031],[.143,.925+margin,.145],[0,1.091+margin,.17],[-.125,1.223+margin,.156],[-.185,collar-.048,.016],[-.179,1.22,-.125],[-.204,.684,-.168]]);
    }
  } else if (young) {
    body.shape(trim, origin, [[.13,collar-.064],[.105,collar-.011]], .86);
    body.shape(trim, origin, [[.223,1.176],[.224,1.217]], .79);
    body.shape('#f9efd5', origin, [[.223,1.223],[.222,1.249]], .79);
    body.block(trim,[0,1.009,.153],[.027,.294,.032],.006);
  } else {
    body.shape(trim, origin, [[.123,collar-.072],[.112,collar-.012],[.09,collar+.008]], .83);
    for (let row=0;row<4;row++) body.oval(trim,[0,1.29-row*.07,.168],[.012,.012,.012]);
  }
  body.finish();
  const chai = section(body.node,name+'Chai',[.179,collar-.117,0]);
  chai.curve(fabric,.078,[[-.032,.002,.003],[.07,-.054,0],[.105,-.216,.043]]);
  chai.curve(skin,.052,[[.103,-.193,.034],[.114,-.308,.074],[.036,-.243,.257]]);
  chai.oval(skin,[.023,-.226,.262],[.051,.071,.062]);
  chai.finish();
  if (walking) {
    const bag = section(body.node, name+'Bag', [0,0,0]);
    bag.block('#673d28',[0,1.167,-.244],[.416,.479,.241],.091);
    bag.block('#a86036',[0,1.072,-.365],[.352,.235,.083],.034);
    for (const edge of [-1,1]) {
      bag.curve('#603820',.028,[[edge*.142,1.29,-.28],[edge*.156,1.412,-.018],[edge*.154,1.256,.142],[edge*.176,.997,.093]]);
    }
    bag.finish();
  } else {
    const cup = section(chai.node,name+'Cup',[.023,-.226,.262]);
    cup.shape('#ffefd5',[-.059,-.024,.005],[[.047,0],[.067,.131],[.059,.131],[.047,.09]],1,enamel);
    cup.ring('#fff1ca',[.002,.041,.002],.032,.009,null,enamel);
    cup.oval('#764226',[-.059,.097,.005],[.058,.004,.058]);
    cup.finish();
  }

  const head = section(body.node, name+'Head', [0,collar+.068,0]);
  head.shape(skin, [0,0,.012], [[0,-.035],[.067,-.019],[.098,.033],[.124,.121],[.123,.196],[.101,.246],[.06,.277],[0,.289]], 1.1);
  head.oval(hair,[0,.209,-.012],[.141,.115,.154]);
  head.oval(hair,[0,.137,-.062],[.133,.132,.111]);
  head.oval(hair,[-.023,.244,.084],[.122,.056,.064],[0,0,.24]);
  if (sari) {
    head.oval(hair,[0,.19,-.164],[.095,.092,.093]);
    head.oval('#a41f30',[0,.17,.151],[.011,.012,.007]);
  } else if (young) {
    head.oval(hair,[.039,.271,.051],[.115,.07,.109],[0,0,.31]);
    head.oval(hair,[-.094,.252,.048],[.062,.064,.106],[0,0,-.32]);
  } else {
    head.oval('#594640',[0,.056,.145],[.06,.015,.017]);
    head.curve(tyre,.005,[[-.02,.115,.164],[0,.121,.172],[.02,.115,.164]]);
  }
  for (const edge of [-1,1]) {
    head.oval(skin,[.121*edge,.095,.008],[.025,.042,.022]);
    head.oval('#f5e6d7',[.052*edge,.118,.139],[.026,.013,.008]);
    head.oval('#291d20',[.051*edge,.118,.147],[.012,.013,.006]);
    head.curve(hair,.0055,[[.025*edge,.147,.147],[.056*edge,.15,.139],[.083*edge,.145,.121]]);
    if (sari) head.ring(gold,[edge*.137,.055,.026],.018,.005);
    else if (!young) head.ring('#49332b',[edge*.055,.114,.161],.039,.004);
  }
  head.oval(skin,[0,.092,.149],[.022,.034,.021]);
  const mouth = section(head.node,name+'Mouth',[0,.038,.132]);
  mouth.oval('#762727',[0,0,0],[.036,.006,.009]);
  mouth.finish();
  head.finish();

  const arm = section(body.node, name+'Arm', [side*.183,collar-.123,0]);
  arm.oval(fabric,[-.052,-.078,0],[.092,.144,.084],[0,0,-.49]);
  arm.curve(skin,.054,[[-.076,-.104,0],[-.125,-.173,0],[-.173,-.24,.015]]);
  arm.finish();
  const palm = section(arm.node, name+'Palm', [-.173,-.24,.015]);
  palm.oval(skin,[0,.115,0],[.05,.164,.055]);
  palm.oval(skin,[0,.297,0],[.058,.077,.032]);
  for (let finger = 0; finger < 4; finger++) {
    const offset = (finger-1.5)*.025;
    palm.oval(skin,[offset,.361+.011*Math.cos(finger-1.4),0],[.012,.056,.014],[0,0,-offset*7]);
  }
  palm.oval(skin,[.059,.297,0],[.02,.051,.018],[0,0,-.69]);
  palm.ring(sari ? gold : tyre,[0,.23,0],.047,.009,[quarter,0,0],sari ? chrome : matte);
  palm.finish();
  for (const child of body.node.children) child.position.y -= .802;
}

function driver() {
  const {node, shape, oval, block, curve, finish} = section(street, 'Driver');
  const shirt = '#f89929';
  const jeans = '#23395a';
  const skin = '#9c5334';
  oval(jeans,[0,.882,-.255],[.209,.135,.211]);
  shape(shirt,[0,.89,-.212],[[.218,0],[.205,.18],[.236,.439],[.22,.506],[.093,.586]],.745);
  shape(skin,[0,1.39,-.192],[[.097,0],[.081,.14]],.92);
  block('#ffecbc',[0,1.159,-.045],[.02,.414,.021],.007);
  for (const side of [-1,1]) {
    curve(jeans,.108,[[side*.121,.88,-.264],[side*.205,.854,-.083],[side*.197,.787,.163]]);
    curve(jeans,.081,[[side*.195,.809,.173],[side*.171,.629,.147],[side*.134,.448,.091]]);
    oval('#432e2b',[side*.13,.408,.143],[.079,.062,.152]);
    curve(shirt,.083,[[side*.151,1.379,-.183],[side*.253,1.323,-.101],[side*.293,1.183,.056]]);
    curve(skin,.055,[[side*.287,1.213,.038],[side*.311,1.134,.181],[side*.29,1.102,.408]]);
    oval(skin,[side*.293,1.102,.41],[.069,.051,.068]);
    curve('#e0dfc7',.014,[[side*.227,1.288,-.05],[side*.257,1.231,.024],[side*.286,1.212,.081]]);
  }
  finish();
  const helmet = section(node,'Helmet',[0,1.62,-.152]);
  helmet.oval('#1c293b',[0,.043,0],[.204,.225,.231],null,enamel);
  helmet.oval('#33495e',[0,.056,.098],[.202,.131,.172],null,enamel);
  helmet.oval(skin,[0,-.061,.122],[.132,.108,.09]);
  helmet.block('#152331',[0,-.085,.182],[.308,.095,.137],.042,null,enamel);
  helmet.curve('#eac560',.014,[[-.169,.144,.127],[0,.18,.217],[.169,.144,.127]]);
  for(const side of [-1,1]) helmet.oval(silver,[side*.197,.041,.053],[.012,.037,.037],null,chrome);
  helmet.finish();
}

function rickshaw() {
  const {node,block,oval,curve,ring,finish} = section(street,'Rickshaw');
  const gold = '#ffb20c';
  const green = '#047450';
  const rubber = '#202328';
  wheel(node,'AutoFront',[0,.291,1.065],1.14);
  wheel(node,'AutoLeft',[-.615,.291,-.777],1.14);
  wheel(node,'AutoRight',[.615,.291,-.777],1.14);
  block(rubber,[0,.394,-.296],[1.291,.166,1.85],.051);
  block(green,[0,.683,-.895],[1.423,.67,.89],.122,null,enamel);
  block(gold,[0,.993,-.9],[1.426,.114,.89],.05,null,enamel);
  block(green,[0,.813,.861],[1.26,.69,.536],.153,[-.139,0,0],enamel);
  block(gold,[0,1.141,.825],[1.31,.168,.521],.077,[-.15,0,0],enamel);
  block(gold,[0,1.871,-.246],[1.449,.243,2.273],.121,null,enamel);
  block('#ef9107',[0,1.435,-1.28],[1.417,.875,.189],.087,null,enamel);
  block('#273a42',[0,1.497,-1.387],[1.081,.381,.054],.026,null,enamel);
  block('#26323a',[0,1.482,.925],[1.17,.631,.062],.028,[-.309,0,0]);
  block('#456473',[0,1.479,.957],[1.083,.541,.03],.014,[-.309,0,0],enamel);
  block(rubber,[0,1.77,.872],[1.336,.059,.232],.029,[.089,0,0]);
  curve(tyre,.014,[[.393,1.194,1.073],[.036,1.431,.998],[-.296,1.653,.92]]);
  block('#5b3522',[0,1.065,-1.086],[1.175,.472,.164],.081);
  block('#9d5c39',[0,.912,-.784],[1.179,.136,.599],.06);
  block(rubber,[0,.86,.181],[.543,.137,.4],.065);
  block(green,[0,.548,1.19],[.329,.126,.461],.06,[-.19,0,0],enamel);
  block('#ffd120',[0,.84,1.157],[.36,.126,.041],.016);
  for(let bar=0;bar<6;bar++) block('#182a2c',[0,.669+bar*.016,1.132],[.235,.009,.023],.002);
  for(const side of [-1,1]) {
    curve(gold,.059,[[side*.585,1.097,1.021],[side*.594,1.423,.913],[side*.62,1.805,.754]],enamel);
    curve(silver,.029,[[side*.67,.481,-.361],[side*.67,1.281,-.362],[side*.67,1.807,-.367]],chrome);
    curve(silver,.023,[[side*.601,1.166,1.008],[side*.777,1.139,1.071],[side*.808,1.256,1.014]],chrome);
    oval(rubber,[side*.815,1.311,1.009],[.071,.107,.037]);
    block(rubber,[side*.674,.373,.076],[.151,.077,1.081],.034);
    block(gold,[side*.69,1.416,-1.039],[.061,.816,.56],.029);
    block(green,[side*.691,.651,-.211],[.078,.417,.65],.038,null,enamel);
    ring(silver,[side*.421,.826,1.136],.108,.016);
    oval('#fff5c2',[side*.421,.826,1.14],[.103,.103,.039],null,enamel);
    oval('#fa7c22',[side*.509,1.031,1.123],[.064,.044,.024],null,enamel);
    block('#cd2216',[side*.532,.711,-1.337],[.204,.144,.047],.022,null,enamel);
    curve('#b16d42',.066,[[side*.184,1.323,.207],[side*.255,1.125,.378],[side*.189,1.156,.679]]);
    curve('#3c3735',.107,[[side*.136,.99,.219],[side*.188,.93,.461],[side*.159,.591,.505]]);
  }
  oval('#eee3be',[0,1.174,.209],[.24,.298,.202]);
  oval('#ae6742',[0,1.55,.228],[.139,.196,.156]);
  oval('#251f22',[0,1.675,.195],[.155,.11,.174]);
  finish();
}

function streetDog() {
  const coat = '#bd6325';
  const white = '#fff1cf';
  const eyes = '#241b1c';
  const body = section(street, 'Biscuit');
  body.oval(coat, [0,.45,0], [.157,.18,.391]);
  body.oval(white, [0,.421,.219], [.131,.162,.183]);
  body.oval(coat, [0,.557,.239], [.143,.219,.141], [.35,0,0]);
  body.oval('#c53128', [0,.626,.258], [.157,.042,.155], [.28,0,0]);
  body.oval('#f9c954', [0,.561,.41], [.047,.055,.016], null, enamel);
  body.finish();
  const head = section(body.node,'BiscuitHead',[0,.743,.305]);
  head.oval(coat, [0,0,0], [.164,.162,.168]);
  head.oval(white,[0,.039,.129],[.042,.107,.041]);
  head.oval(eyes,[0,-.082,.15],[.097,.068,.114]);
  head.oval('#e67071',[0,-.128,.229],[.05,.081,.033],[.25,0,0]);
  head.oval(white,[0,-.034,.163],[.105,.072,.118]);
  head.oval(eyes,[0,.003,.256],[.056,.04,.032]);
  for (const side of [-1,1]) {
    head.oval('#8b401a',[side*.135,.116,-.027],[.063,.146,.052],[-.28,0,-side*.34]);
    head.oval('#552b22',[side*.137,.14,.004],[.039,.087,.026],[-.28,0,-side*.34]);
    head.oval(eyes,[side*.077,.039,.14],[.025,.031,.017]);
    head.oval(white,[side*.076,.05,.155],[.009,.01,.006]);
  }
  head.finish();
  const tail = section(body.node,'BiscuitTail',[0,.49,-.325]);
  tail.curve(coat,.039,[[0,0,0],[0,.074,-.168],[0,.237,-.16],[0,.283,-.082]]);
  tail.oval(white,[0,.287,-.065],[.043,.046,.074]);
  tail.finish();
  for(let index=0;index<4;index++) {
    const leg=section(body.node,`Paw${index}`,[(index%2 ? 1 : -1)*.091,.421,index<2 ? .221 : -.207]);
    leg.oval(coat,[0,-.073,0],[.067,.143,.079]);
    leg.curve(coat,.039,[[0,-.113,0],[0,-.23,-.05],[0,-.365,0]]);
    leg.oval(white,[0,-.374,.024],[.047,.049,.069]);
    leg.finish();
  }
}

streetDog();
scooter();
driver();
rickshaw();
resident('Meera','#ad6542','#291e20','#b41c54','#f69538',true);
resident('Raman','#aa6440','#b2a394','#edf1dc','#996935',false);
resident('Lata','#ae633b','#251c26','#097c70','#f4c347',true);
resident('Arjun','#b66e42','#271d22','#225aa6','#f29732',false);
resident('Walker','#a86445','#271c1a','#3f72ad','#e7bc68',false,true);
const binary = await new GLTFExporter().parseAsync(street, {binary: true});
await writeFile(new URL('street.glb', import.meta.url), new Uint8Array(binary));
