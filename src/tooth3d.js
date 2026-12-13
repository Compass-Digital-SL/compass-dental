// Cusp & Canal: one procedural molar, read as a cross-section scan.
// Bundled into assets/js/tooth3d.bundle.js with esbuild (see README).
// The page drives it through setState({ scanY, camY, dist, rotY, lift, shiftX, focus, show })
// and setToggle(layer, value). Nothing here fetches anything.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Vector2, Vector3, Plane, Matrix4,
  LatheGeometry, SphereGeometry, TorusGeometry, CylinderGeometry, PlaneGeometry,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, Color,
  BackSide, FrontSide, DoubleSide, AdditiveBlending, PMREMGenerator, DirectionalLight,
  HemisphereLight, ACESFilmicToneMapping, SRGBColorSpace, Raycaster, MathUtils
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const ACCENT = new Color('#2450FF');
const TAU = Math.PI * 2;
const ROOT_TOP = -0.2;
const ROOT_APEX = -1.65;

const smooth = (a, b, x) => { const t = MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Where the centre of each root sits at height y (dir = -1 or 1).
function rootCentreX(y, dir) {
  const u = MathUtils.clamp((ROOT_TOP - y) / (ROOT_TOP - ROOT_APEX), 0, 1);
  return dir * (0.2 + 0.1 * Math.sin(Math.PI * u * 0.9) - 0.03 * u);
}

function lathe(points, segments = 128) {
  let g = new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), segments);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-5);
  return g;
}

// Crown-shaped solid: squarish in plan, wider one way, cusps on top and a central fossa.
function crown(points, { cusp, fossa, top }) {
  const g = lathe(points);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r = Math.hypot(x, z), th = Math.atan2(z, x);
    const sq = 1 + 0.07 * Math.cos(4 * th - Math.PI);
    x *= 1.1 * sq; z *= 0.94 * sq;
    const t = smooth(top - 0.42, top, y);
    const k = MathUtils.clamp(r / 0.42, 0, 1);
    y += t * (cusp * Math.cos(4 * th - Math.PI) * k - fossa * (1 - k) * (1 - k) + 0.012 * Math.sin(9 * th) * k);
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

// A root (or a canal) that follows rootCentreX, flattened front to back.
function root(points, dir) {
  const g = lathe(points, 72);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    p.setXYZ(i, x * 0.78 + rootCentreX(y, dir), y, z * 1.05);
  }
  g.computeVertexNormals();
  return g;
}

function fresnelMaterial(opacity) {
  return new ShaderMaterial({
    uniforms: { uColor: { value: ACCENT.clone() }, uOpacity: { value: opacity } },
    vertexShader: `
      #include <clipping_planes_pars_vertex>
      varying vec3 vN; varying vec3 vV;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `
      #include <clipping_planes_pars_fragment>
      uniform vec3 uColor; uniform float uOpacity; varying vec3 vN; varying vec3 vV;
      void main(){
        #include <clipping_planes_fragment>
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
        gl_FragColor = vec4(uColor, (0.06 + f * 0.9) * uOpacity);
      }`,
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, clipping: true
  });
}

function scanSheetMaterial() {
  return new ShaderMaterial({
    uniforms: { uColor: { value: ACCENT.clone() }, uOpacity: { value: 1 }, uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity; uniform float uTime; varying vec2 vUv;
      void main(){
        vec2 c = vUv - 0.5; float d = length(c);
        float fall = smoothstep(0.5, 0.05, d);
        vec2 g = abs(fract(vUv * 22.0) - 0.5);
        float grid = smoothstep(0.47, 0.5, max(g.x, g.y)) * 0.55;
        float ring = smoothstep(0.012, 0.0, abs(d - 0.36)) * 0.8;
        float a = (0.05 + grid * 0.25 + ring) * fall * uOpacity;
        gl_FragColor = vec4(uColor, a);
      }`,
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide
  });
}

export function createToothScene(canvas, opts = {}) {
  const mobile = !!opts.mobile;
  const renderer = new WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const camera = new PerspectiveCamera(28, 1, 0.1, 50);
  scene.add(new HemisphereLight(0xf2f6ff, 0x9aa7bd, 0.55));
  const key = new DirectionalLight(0xffffff, 1.6); key.position.set(2.5, 4, 3.5); scene.add(key);
  const rim = new DirectionalLight(0xbfd0ff, 1.1); rim.position.set(-3, 1.5, -2.5); scene.add(rim);

  const tooth = new Group();
  scene.add(tooth);

  // Clip planes, defined in the tooth's own space and moved to world space every frame.
  const localFront = new Plane(new Vector3(0, 0, -1), 0);
  const localScan = new Plane(new Vector3(0, -1, 0), 1.4);
  const front = new Plane(), scan = new Plane();
  const keepFront = new Plane(), keepScan = new Plane();
  const cut = [front, scan];
  const ghostCut = [keepFront, keepScan];

  const layers = {};
  function addLayer(name, geos, { color, cap, rough = 0.5, clear = 0, sheen = 0, metal = 0 }) {
    const mat = new MeshPhysicalMaterial({
      color, roughness: rough, metalness: metal, clearcoat: clear, clearcoatRoughness: 0.18,
      sheen, sheenRoughness: 0.6, sheenColor: new Color('#ffffff'),
      clippingPlanes: cut, clipIntersection: true, side: FrontSide
    });
    const capMat = new MeshBasicMaterial({ color: cap, clippingPlanes: cut, clipIntersection: true, side: BackSide });
    const group = new Group();
    for (const g of geos) {
      group.add(new Mesh(g, mat));
      group.add(new Mesh(g, capMat));
    }
    tooth.add(group);
    layers[name] = { group, mat, capMat, base: new Color(cap), color: new Color(color) };
    return layers[name];
  }

  const enamelGeo = crown([
    [0, 0.0], [0.42, 0.0], [0.47, 0.12], [0.53, 0.32], [0.56, 0.5], [0.55, 0.66], [0.5, 0.8], [0.38, 0.92], [0.2, 0.99], [0, 1.0]
  ], { cusp: 0.1, fossa: 0.12, top: 1.0 });
  const dentineCrownGeo = crown([
    [0, -0.38], [0.33, -0.38], [0.38, -0.2], [0.4, 0.0], [0.45, 0.2], [0.47, 0.45], [0.44, 0.65], [0.33, 0.78], [0.15, 0.84], [0, 0.85]
  ], { cusp: 0.08, fossa: 0.08, top: 0.85 });
  const rootPts = [[0, ROOT_APEX], [0.05, -1.6], [0.1, -1.45], [0.14, -1.1], [0.17, -0.7], [0.2, -0.32], [0.21, ROOT_TOP], [0, ROOT_TOP]];
  const rootGeos = [root(rootPts, -1), root(rootPts, 1)];
  const chamberGeo = crown([[0, 0.02], [0.15, 0.04], [0.2, 0.18], [0.21, 0.36], [0.16, 0.5], [0, 0.53]], { cusp: 0.07, fossa: 0.02, top: 0.53 });
  const canalPts = [[0, -1.56], [0.022, -1.5], [0.04, -1.0], [0.055, -0.45], [0.08, 0.06], [0, 0.06]];
  const canalGeos = [root(canalPts, -1), root(canalPts, 1)];

  const enamel = addLayer('enamel', [enamelGeo], { color: '#F3F0E8', cap: '#FBFCFE', rough: 0.22, clear: 1, sheen: 0.3 });
  const dentine = addLayer('dentine', [dentineCrownGeo], { color: '#E6D2A6', cap: '#EAD9B2', rough: 0.55 });
  const roots = addLayer('root', rootGeos, { color: '#E2CDA0', cap: '#E4D1A6', rough: 0.6 });
  const pulp = addLayer('pulp', [chamberGeo, ...canalGeos], { color: '#D9485F', cap: '#E05A70', rough: 0.4, sheen: 0.4 });
  pulp.mat.emissive = new Color('#7A1022');

  // Gum: a soft ring round the neck of the tooth.
  const gumGeo = lathe([[0.43, 0.03], [0.41, -0.05], [0.4, -0.25], [0.42, -0.5], [0.84, -0.5], [0.8, -0.24], [0.66, -0.08], [0.5, 0.0], [0.43, 0.03]], 128);
  {
    const p = gumGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), th = Math.atan2(z, x);
      const sq = 1 + 0.07 * Math.cos(4 * th - Math.PI);
      p.setXYZ(i, x * 1.1 * sq, p.getY(i) + 0.05 * Math.cos(2 * th), z * 0.94 * sq);
    }
    gumGeo.computeVertexNormals();
  }
  const gum = addLayer('gum', [gumGeo], { color: '#E58C99', cap: '#D97482', rough: 0.55, sheen: 0.8 });

  // Bone is drawn as a blue outline only, so it never hides the roots.
  const boneGeo = lathe([[0, -1.85], [0.86, -1.8], [0.9, -0.9], [0.86, -0.5], [0, -0.5]], 96);
  boneGeo.computeVertexNormals();
  const bone = new Mesh(boneGeo, fresnelMaterial(0.35));
  bone.scale.set(1.1, 1, 0.94);
  tooth.add(bone);

  // Ghost: the cut-away part, kept as a faint blue scan outline.
  const ghostMat = fresnelMaterial(0.8);
  ghostMat.clippingPlanes = ghostCut; ghostMat.clipIntersection = false;
  const ghost = new Group();
  for (const g of [enamelGeo, ...rootGeos]) ghost.add(new Mesh(g, ghostMat));
  tooth.add(ghost);

  // Before/after props.
  const tartar = new Mesh(new TorusGeometry(0.47, 0.026, 12, 120), new MeshStandardMaterial({ color: '#C8B27A', roughness: 0.9, transparent: true, clippingPlanes: cut, clipIntersection: true }));
  tartar.rotation.x = Math.PI / 2; tartar.position.y = 0.06; tartar.scale.set(1.1, 0.94, 1);
  tooth.add(tartar);
  const stainMat = new MeshStandardMaterial({ color: '#8C6A3C', roughness: 0.85, transparent: true, clippingPlanes: cut, clipIntersection: true });
  const stains = new Group();
  const ray = new Raycaster();
  const enamelProbe = new Mesh(enamelGeo);
  enamelProbe.updateMatrixWorld();
  [[0.6, 0.62], [1.4, 0.48], [2.3, 0.7], [3.3, 0.55], [4.4, 0.66], [5.5, 0.42], [2.9, 0.82]].forEach(([th, y], i) => {
    const dir = new Vector3(Math.cos(th), 0, Math.sin(th));
    ray.set(new Vector3(0, y, 0).addScaledVector(dir, 2), dir.clone().negate());
    const hit = ray.intersectObject(enamelProbe)[0];
    if (!hit) return;
    const s = new Mesh(new SphereGeometry(0.045 + 0.015 * (i % 3), 16, 12), stainMat);
    s.position.copy(hit.point); s.scale.set(1, 0.7, 0.35); s.lookAt(hit.point.clone().add(dir));
    stains.add(s);
  });
  tooth.add(stains);

  const cavityGeo = new SphereGeometry(0.12, 32, 24);
  const decay = addLayer('decay', [cavityGeo], { color: '#3A2A1C', cap: '#2B1E14', rough: 0.9 });
  const filling = addLayer('filling', [cavityGeo], { color: '#EEF3F8', cap: '#DCE6F2', rough: 0.2, clear: 1 });
  for (const l of [decay, filling]) { l.group.position.set(0.1, 0.83, 0.12); l.group.scale.set(1, 1.5, 1); }
  filling.group.visible = false;

  // Implant: threaded titanium post with an abutment.
  const thread = [[0, -1.42], [0.06, -1.42]];
  for (let y = -1.36, i = 0; y < -0.3; y += 0.045, i++) thread.push([i % 2 ? 0.13 : 0.165, y]);
  thread.push([0.15, -0.28], [0.12, -0.2], [0.1, 0.02], [0, 0.02]);
  const implant = addLayer('implant', [lathe(thread, 64)], { color: '#B7C1CC', cap: '#8E99A6', rough: 0.28, metal: 1 });
  implant.mat.envMapIntensity = 1.3;
  implant.group.children.forEach((m) => m.geometry.computeVertexNormals());
  implant.group.visible = false;

  // Scan sheet: a thin blue plane that sweeps down the tooth.
  const sheet = new Mesh(new PlaneGeometry(2.6, 2.6), scanSheetMaterial());
  sheet.rotation.x = -Math.PI / 2;
  tooth.add(sheet);

  const state = { scanY: 1.4, camY: 0.2, dist: 6.2, rotY: -0.55, lift: 0, shiftX: 0, focus: 0, show: 1 };
  const toggles = { enamel: 0, dentine: 0, pulp: 0, root: 0 };
  const anim = { enamel: 0, dentine: 0, pulp: 0, root: 0 };
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let dirty = true, running = false, visible = true, size = [0, 0], t0 = performance.now();
  const focusOrder = ['enamel', 'dentine', 'pulp', 'root'];
  const tmp = new Color(), pulpRed = new Color('#D9485F'), pulpSealed = new Color('#E8A27C'), m4 = new Matrix4();

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || (w === size[0] && h === size[1])) return;
    size = [w, h];
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    dirty = true;
  }

  function apply(time) {
    const s = state;
    pointer.x += (pointer.tx - pointer.x) * 0.08; pointer.y += (pointer.ty - pointer.y) * 0.08;
    tooth.position.y = s.lift;
    tooth.rotation.set(0.05 + pointer.y * 0.08, s.rotY + pointer.x * 0.25, 0);
    tooth.updateMatrixWorld(true);
    m4.copy(tooth.matrixWorld);
    front.copy(localFront).applyMatrix4(m4);
    localScan.constant = s.scanY; scan.copy(localScan).applyMatrix4(m4);
    keepFront.copy(front).negate(); keepScan.copy(scan).negate();
    sheet.position.y = s.scanY;
    sheet.material.uniforms.uOpacity.value = smooth(1.35, 1.05, s.scanY) * smooth(-1.95, -1.7, s.scanY) * s.show;
    sheet.material.uniforms.uTime.value = time * 0.002;

    // Before/after easing.
    let moving = false;
    for (const k in anim) {
      const d = toggles[k] - anim[k];
      if (Math.abs(d) > 0.002) { anim[k] += d * 0.12; moving = true; } else anim[k] = toggles[k];
    }
    tartar.material.opacity = 1 - anim.enamel; stainMat.opacity = 1 - anim.enamel;
    tartar.visible = stains.visible = anim.enamel < 0.99;
    decay.group.visible = anim.dentine < 0.5; filling.group.visible = anim.dentine >= 0.5;
    const pop = 1 - Math.abs(anim.dentine - 0.5) * 2;
    decay.group.scale.set(1 + pop * 0.15, 1.5 + pop * 0.2, 1 + pop * 0.15); filling.group.scale.copy(decay.group.scale);
    pulp.mat.color.copy(pulpRed).lerp(pulpSealed, anim.pulp);
    pulp.capMat.color.copy(pulp.base).lerp(pulpSealed, anim.pulp);
    pulp.mat.emissiveIntensity = (1 - anim.pulp) * 0.3;
    const imp = anim.root;
    roots.group.visible = imp < 0.5;
    pulp.group.children.forEach((m, i) => { if (i > 1) m.visible = imp < 0.5; });
    implant.group.visible = imp >= 0.5;
    implant.group.position.y = (1 - imp) * -0.4;

    // Highlight the layer the reader is on: its section turns blue-white.
    focusOrder.forEach((name, i) => {
      const w = Math.max(0, 1 - Math.abs(s.focus - (i + 1)));
      const l = layers[name];
      tmp.copy(l.base); if (name === 'pulp') tmp.lerp(pulpSealed, anim.pulp);
      l.capMat.color.copy(tmp).lerp(ACCENT, w * 0.42);
    });

    const look = new Vector3(s.shiftX, s.camY, 0);
    camera.position.set(look.x, look.y + 0.35 + pointer.y * 0.1, s.dist);
    camera.lookAt(look);
    canvas.style.opacity = String(s.show);
    return moving;
  }

  function frame(now) {
    if (!running) return;
    resize();
    const moving = apply(now);
    renderer.render(scene, camera);
    const settled = Math.abs(pointer.tx - pointer.x) < 0.001 && Math.abs(pointer.ty - pointer.y) < 0.001;
    if (moving || !settled || dirty) { dirty = false; requestAnimationFrame(frame); }
    else running = false;
  }
  function kick() { dirty = true; if (!running && visible && state.show > 0.001) { running = true; requestAnimationFrame(frame); } }

  const onPointer = (e) => {
    pointer.tx = (e.clientX / innerWidth - 0.5) * 2; pointer.ty = (e.clientY / innerHeight - 0.5) * 2; kick();
  };
  if (!mobile) addEventListener('pointermove', onPointer, { passive: true });
  addEventListener('resize', kick);
  const onVis = () => { visible = document.visibilityState === 'visible'; if (visible) kick(); };
  document.addEventListener('visibilitychange', onVis);
  kick();

  return {
    setState(next) { Object.assign(state, next); kick(); },
    setToggle(layer, value) { if (layer in toggles) { toggles[layer] = value ? 1 : 0; kick(); } },
    renderOnce() { resize(); apply(performance.now()); renderer.render(scene, camera); },
    dispose() {
      running = false;
      removeEventListener('pointermove', onPointer); removeEventListener('resize', kick);
      document.removeEventListener('visibilitychange', onVis);
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      envTex.dispose(); renderer.dispose();
    },
    _debug: { scene, tooth, layers, enamelGeo, rootGeos, stains }
  };
}
