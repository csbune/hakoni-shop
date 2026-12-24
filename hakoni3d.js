// 3D race car built from primitives. Every piece starts flat on the floor, laid out like the
// user just cut it, then moves into place step by step on scroll.
// make3D(host) returns {steps:[fn(timeline, at)]} or null when WebGL/three is unavailable,
// so the page can fall back to the 2D SVG car.
// opts.build: start from the cut pieces laid out (real footage already showed scoring and sawing)
// and return 4 grouped build steps instead of the 11-step cut-and-build story.
window.make3D = function (host, opts) {
  opts = opts || {};
  if (!window.THREE || !host) return null;
  const T = THREE, PI = Math.PI;
  let r;
  try { r = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return null; }
  if (!r.getContext()) return null;
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFShadowMap;
  host.appendChild(r.domElement);
  host.parentElement.classList.add('has3d');

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(35, 1, 0.1, 100);
  scene.add(new T.HemisphereLight(0xffffff, 0x8a5f36, 0.45));
  const sun = new T.DirectionalLight(0xffffff, 0.6);
  sun.position.set(4, 10, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  scene.add(sun);
  const ground = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: 0.18 }));
  ground.rotation.x = -PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const M = (c, rough) => new T.MeshStandardMaterial({ color: c, roughness: rough || 0.9 });
  // real board photos; each slab gets its own copy so the flutes keep one scale (2.8 x 1 units per photo)
  // every board face uses the clean corrugated photo; tints separate the pieces instead of other photos
  const texJobs = { 'tex-kraft.jpg': [] };
  const texOf = (m, file) => { m.userData.tex = file; return m; };
  function useTex(m, w, d, rx, ry) {
    texJobs[m.userData.tex].push({ m, rx: rx || w / 2.8, ry: ry || d });
  }
  function loadTextures() {
    new T.ImageLoader().load('tex-kraft.jpg', img => {
      // flatten the photo's contrast: full-strength flute stripes read as wood grain at this scale
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      g.fillStyle = 'rgba(205,165,118,0.42)';
      g.fillRect(0, 0, c.width, c.height);
      const base = new T.CanvasTexture(c);
      printLid(c);
      texJobs['tex-kraft.jpg'].forEach(j => {
        const tx = base.clone();
        tx.wrapS = tx.wrapT = T.RepeatWrapping;
        tx.repeat.set(j.rx, j.ry);
        tx.anisotropy = r.capabilities.getMaxAnisotropy();
        tx.encoding = T.sRGBEncoding;
        tx.needsUpdate = true;
        j.m.map = tx;
        j.m.color.set(j.m.userData.tint || 0xffffff);
        if (j.m.userData.lin) j.m.color.convertSRGBToLinear();
        j.m.needsUpdate = true;
      });
      if (typeof render === 'function') render();
    });
  }
  // the lid top: plain board with the logo printed in one ink, the way shipping boxes are printed
  function printLid(board) {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 525;
    const g = c.getContext('2d');
    g.drawImage(board, 0, 0, 1024, 525);
    g.fillStyle = g.strokeStyle = 'rgba(74,48,26,0.72)';
    g.lineWidth = 10; g.lineJoin = 'round';
    g.save(); g.translate(512, 230);
    g.beginPath(); g.moveTo(-70, -40); g.lineTo(0, -75); g.lineTo(70, -40); g.lineTo(70, 40); g.lineTo(0, 75); g.lineTo(-70, 40); g.closePath(); g.stroke();
    g.setLineDash([16, 12]); g.beginPath(); g.moveTo(0, -5); g.lineTo(0, 75); g.moveTo(-70, -40); g.lineTo(0, -5); g.lineTo(70, -40); g.stroke();
    g.restore();
    g.font = '600 92px Mitr, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('HAKONI', 512, 390);
    g.font = '500 30px Mitr, sans-serif';
    g.fillText('ของเล่นที่ลูกสร้างเองจากกล่อง', 512, 465);
    lidTop.map = new T.CanvasTexture(c);
    lidTop.map.encoding = T.sRGBEncoding;
    lidTop.map.anisotropy = r.capabilities.getMaxAnisotropy();
    lidTop.color.set(0xffffff);
    lidTop.needsUpdate = true;
    if (typeof render === 'function') render();
  }
  // cut edge of single-wall board: two liners with the wavy flute between them
  const fluteCanvas = (() => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 32;
    const g = c.getContext('2d');
    g.fillStyle = '#8f6a43'; g.fillRect(0, 0, 128, 32);
    g.fillStyle = '#d2ad80'; g.fillRect(0, 0, 128, 6); g.fillRect(0, 26, 128, 6);
    g.strokeStyle = '#d8b88f'; g.lineWidth = 3.5;
    g.beginPath();
    for (let x = 0; x <= 128; x += 2) { const y = 16 + Math.sin(x / 128 * Math.PI * 4) * 9; x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    return c;
  })();
  function edgeMat2(len, turn) {
    const tx = new T.CanvasTexture(fluteCanvas);
    tx.wrapS = tx.wrapT = T.RepeatWrapping;
    tx.repeat.set(Math.max(1, len / 0.16), 1);
    if (turn) { tx.center.set(0.5, 0.5); tx.rotation = Math.PI / 2; }
    tx.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({ map: tx, roughness: 1 });
  }
  const tint = (m, c) => { m.userData.tint = c; return m; };
  const kraft = texOf(M(0xc99a66), 'tex-kraft.jpg'), // one box, one board colour: lid, roof and stands must read as the same sheet as the body
        kraft2 = texOf(M(0xc99a66), 'tex-kraft.jpg'), kraft3 = texOf(M(0xc99a66), 'tex-kraft.jpg'),
        lidTop = M(0xd9b07c),
        orange = M(0xf5b800, 0.45), orangeD = M(0xe0a000, 0.45), dark = M(0x2a1c10, 0.7),
        spur = M(0xff7a1a, 0.5), bladeGrey = M(0x4a4f55, 0.4);
  const edgeMat = new T.LineBasicMaterial({ color: 0x5a3d22, transparent: true, opacity: 0.16 });
  const dashMat = new T.LineDashedMaterial({ color: 0x2a1c10, dashSize: 0.09, gapSize: 0.07 });

  function slab(w, h, d, mat) {
    const g = new T.BoxGeometry(w, h, d);
    if (mat.userData.tex) { mat = mat.clone(); useTex(mat, Math.max(w, 0.05), Math.max(d, h)); }
    // thin board: faces order px, nx, py, ny, pz, nz; the four thin sides show the flute edge
    if (mat.userData.tex && Math.min(w, h, d) <= 0.06) {
      // BoxGeometry face order px, nx, py, ny, pz, nz; u/v per face: px:(z,y) py:(x,z) pz:(x,y)
      const e = (len, turn) => { const m2 = edgeMat2(len, turn); return [m2, m2]; };
      if (h <= 0.06) mat = [...e(d), mat, mat, ...e(w)];
      else if (d <= 0.06) mat = [...e(h, true), ...e(w), mat, mat];
      else mat = [mat, mat, ...e(d, true), ...e(h, true)];
    }
    const m = new T.Mesh(g, mat);
    m.castShadow = m.receiveShadow = true;
    m.add(new T.LineSegments(new T.EdgesGeometry(g), edgeMat));
    return m;
  }
  // a scored fold line: the roller's spur leaves a row of small punched slots
  const slotGeo = new T.BoxGeometry(0.075, 0.012, 0.028), slotMat = new T.MeshBasicMaterial({ color: 0x3a2614 });
  function dash(a, b) {
    const g = new T.Group(), A = new T.Vector3(...a), dv = new T.Vector3(...b).sub(A);
    const n = Math.max(1, Math.floor(dv.length() / 0.13)), ang = Math.atan2(-dv.z, dv.x);
    for (let i = 0; i < n; i++) {
      const m = new T.Mesh(slotGeo, slotMat);
      m.position.copy(A).addScaledVector(dv, (i + 0.5) / n);
      m.rotation.y = ang;
      g.add(m);
    }
    return g;
  }
  // +y axis points out of the surface; .s travels in and spins; hidden until its part is placed
  const kit = HKit.mats(T);
  let screwCount = 0;
  function screw() {
    const p = new T.Group(), s = new T.Group();
    s.add(HKit.screw(T, kit, (screwCount++) % 2 === 1));
    s.position.y = 0.7;
    s.scale.setScalar(0.001);
    p.add(s);
    p.s = s;
    return p;
  }
  // a piece remembers where it ends up; it starts at its floor pose
  const moves = [];
  function floorPose(o, pos, rot) {
    o.userData.to = { p: o.position.clone(), r: o.rotation.clone() };
    o.position.set(...pos);
    if (rot) o.rotation.set(...rot);
    return o;
  }
  function assemble(tl, o, at, dur, ease) {
    const to = o.userData.to;
    tl.to(o.position, { x: to.p.x, y: to.p.y, z: to.p.z, duration: dur, ease: ease || 'power2.inOut' }, at)
      .to(o.rotation, { x: to.r.x, y: to.r.y, z: to.r.z, duration: dur, ease: ease || 'power2.inOut' }, at);
  }
  function drive(tl, list, at, gap) {
    list.forEach((s, i) => {
      const a = at + i * gap;
      tl.to(s.scale, { x: 1, y: 1, z: 1, duration: 0.15 }, a)
        .to(s.position, { y: 0, duration: 0.45, ease: 'power1.in' }, a + 0.15)
        .to(s.rotation, { y: PI * 6, duration: 0.45, ease: 'none' }, a + 0.15);
    });
  }

  const L = 4, W = 2, H = 1, t = 0.05;
  // the axle sits 0.4 above the car origin so the hub screw lands in the side wall
  const AXLE_Y = 0.4, CAR_Y = 0.45 - AXLE_Y, BODY_Y = 0.12, FLOOR_CAR_Y = -BODY_Y + t / 2;
  const car = new T.Group();
  car.position.y = FLOOR_CAR_Y;
  scene.add(car);
  const body = new T.Group();
  body.position.y = BODY_Y;
  car.add(body);
  // body-local y of the floor surface while the car rests on it: 0 is the base's centre plane
  const FY = th => th / 2 - t / 2;

  // body net, flat
  body.add(slab(L, t, W, kraft));
  const fold = [];
  [[0, W / 2, 'x', -1, L, H, 'z'], [0, -W / 2, 'x', 1, L, H, 'z'],
   [L / 2, 0, 'z', 1, H, W, 'x'], [-L / 2, 0, 'z', -1, H, W, 'x']].forEach(([px, pz, ax, sign, a, b, off]) => {
    const pv = new T.Group();
    pv.position.set(px, 0, pz);
    const m = slab(a, t, b, kraft);
    const dir = off === 'z' ? Math.sign(pz) : Math.sign(px);
    m.position[off] = dir * (off === 'z' ? b : a) / 2;
    pv.add(m);
    body.add(pv);
    fold.push({ pv, ax, to: sign * PI / 2 });
  });
  const y0 = t / 2 + 0.003;
  body.add(dash([-L / 2, y0, -W / 2], [L / 2, y0, -W / 2]),
           dash([L / 2, y0, -W / 2], [L / 2, y0, W / 2]), dash([-L / 2, y0, -W / 2], [-L / 2, y0, W / 2]));

  // corner brackets (kit), lined up beside the net
  const brackets = [], screws = [];
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz], i) => {
    const g = new T.Group();
    g.position.set(sx * L / 2, H / 2, sz * W / 2);
    // the kit's corner piece: two rounded tabs, each with a screw hole, mirrored to fit this corner
    const side = HKit.tab(T, kit);
    side.scale.x = -sx;
    side.position.z += sz * 0.045;
    const end = new T.Group();
    end.add(HKit.tab(T, kit));
    end.rotation.y = -PI / 2;
    end.scale.x = -sz;
    end.position.x = sx * 0.045;
    g.add(side, end);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const a = screw(); a.position.set(-sx * 0.21, 0, sz * 0.06); a.rotation.x = sz * PI / 2;
    const b = screw(); b.position.set(sx * 0.06, 0, -sz * 0.21); b.rotation.z = -sx * PI / 2;
    g.add(a, b);
    body.add(floorPose(g, [4.3, FY(0.42), -3.3 + i * 0.75], [0, sx * sz > 0 ? 0 : PI / 2, 0]));
    brackets.push(g);
    screws.push(a.s, b.s);
  });

  const LL = L + 0.1, LW = W + 0.1, TAB = 0.25;
  // the top is the fifth panel of the same sheet: hinged on the far (-z) wall so it swings open away from
  // the camera while the body is built, then folds over with its flaps tucked in
  const lidHinge = new T.Group();
  lidHinge.position.set(0, 0, -H);
  fold[1].pv.add(lidHinge);
  const lid = slab(LL, t, LW, kraft2);
  lid.position.z = -LW / 2;
  lidHinge.add(lid);
  const lidTabs = [];
  // folded over, the lid is upside down, so its flaps fold towards local +y to end up pointing down
  [['x', 0, -LW / 2, 1, LL, 'z'], ['z', LL / 2, 0, 1, LW, 'x'], ['z', -LL / 2, 0, -1, LW, 'x']]
    .forEach(([ax, px, pz, sign, len, off]) => {
      const pv = new T.Group();
      pv.position.set(px, 0, pz);
      const m = off === 'z' ? slab(len, t, TAB, kraft2) : slab(TAB, t, len, kraft2);
      m.position[off] = Math.sign(off === 'z' ? pz : px) * TAB / 2;
      pv.add(m);
      lid.add(pv);
      lidTabs.push({ pv, ax, to: sign * PI / 2 });
    });
  lid.add(dash([-LL / 2, -t / 2 - 0.003, -LW / 2], [LL / 2, -t / 2 - 0.003, -LW / 2]), dash([-LL / 2, -t / 2 - 0.003, LW / 2], [LL / 2, -t / 2 - 0.003, LW / 2]),
          dash([LL / 2, -t / 2 - 0.003, -LW / 2], [LL / 2, -t / 2 - 0.003, LW / 2]), dash([-LL / 2, -t / 2 - 0.003, -LW / 2], [-LL / 2, -t / 2 - 0.003, LW / 2]));

  // cabin strip: roof + windshield + rear panel, flat until folded
  const cab = new T.Group(), ch = 0.7, seg = 0.9, alpha = Math.asin(ch / seg);
  cab.position.set(0, H + t, 0);
  const roof = slab(1.5, t, 1.8, kraft3);
  roof.position.y = ch;
  cab.add(roof);
  const ws = new T.Group(); ws.position.set(0.75, ch, 0);
  const wsm = slab(seg, t, 1.8, kraft3); wsm.position.x = seg / 2; ws.add(wsm);
  const rw = new T.Group(); rw.position.set(-0.75, ch, 0);
  const rwm = slab(seg, t, 1.8, kraft3); rwm.position.x = -seg / 2; rw.add(rwm);
  const feet = [], cabScrews = [];
  [[1, ws], [-1, rw]].forEach(([s, pv]) => {
    const fp = new T.Group();
    fp.position.x = s * seg;
    const fm = slab(TAB, t, 1.8, kraft3);
    fm.position.x = s * TAB / 2;
    [-0.55, 0.55].forEach(z => { const sc = screw(); sc.position.set(0, t / 2, z); fm.add(sc); cabScrews.push(sc.s); });
    fp.add(fm);
    pv.add(fp);
    pv.add(dash([s * seg, t / 2 + 0.003, -0.9], [s * seg, t / 2 + 0.003, 0.9]));
    feet.push({ fp, to: s * alpha });
    const glass = new T.Mesh(new T.BoxGeometry(seg * 0.7, 0.01, 1.4), dark);
    glass.position.set(s * seg / 2, t / 2 + 0.006, 0);
    pv.add(glass);
  });
  cab.add(ws, rw, dash([0.75, ch + t / 2 + 0.003, -0.9], [0.75, ch + t / 2 + 0.003, 0.9]),
          dash([-0.75, ch + t / 2 + 0.003, -0.9], [-0.75, ch + t / 2 + 0.003, 0.9]));
  body.add(floorPose(cab, [0, FY(t) - ch + 0.002, 3.5]));

  // spoiler: posts, hinge and wing lie loose, then stand up and join
  const sp = new T.Group();
  sp.position.set(-1.7, H + t, 0);
  const SPX = -5.2, postScrews = [], hingeScrews = [];
  const posts = [-0.6, 0.6].map(z => {
    const p = new T.Group();
    // fin stands along z so the H01 hinge leaf can lie flat on its face, hinge pin along z
    const fin = slab(t, 0.5, 0.36, kraft2);
    const foot = slab(0.2, t, 0.36, kraft2);
    foot.position.set(-0.1, -0.25 + t / 2, 0);
    const sc = screw();
    sc.position.set(-0.03, t / 2, 0);
    foot.add(sc);
    p.add(fin, foot, dash([-0.012, -0.25 + t + 0.003, -0.18], [-0.012, -0.25 + t + 0.003, 0.18]));
    postScrews.push(sc.s);
    p.position.set(0, 0.25, z);
    return floorPose(p, [0.9, FY(t) - (H + t) + 0.002, z], [-PI / 2, 0, 0]);
  });
  // H01 hinge (real add-on part): a rounded strip, two round holes per leaf, knuckle in the middle.
  // Lower leaf screws flat onto the fin face; upper leaf sits under the wing and turns with it.
  const leafShape = (() => {
    const w = 0.1, L = 0.36, sh = new T.Shape();
    sh.moveTo(-w, 0); sh.lineTo(w, 0); sh.lineTo(w, -L + w); sh.absarc(0, -L + w, w, 0, -PI, true); sh.lineTo(-w, 0);
    [-0.12, -0.27].forEach(y => { const h = new T.Path(); h.absarc(0, y, 0.048, 0, PI * 2, true); sh.holes.push(h); });
    return sh;
  })();
  const blueDS = kit.blue.clone(); blueDS.side = T.DoubleSide;
  function h01Leaf(mat) {
    const m = new T.Mesh(new T.ExtrudeGeometry(leafShape, { depth: 0.025, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 }), mat || kit.yellowDS);
    m.position.z = -0.0125;
    const g = new T.Group(); g.add(m); g.rotation.y = PI / 2;
    m.castShadow = true;
    return g;
  }
  const hinge = new T.Group(), wingLeaves = [], hingeShow = [];
  [-0.6, 0.6].forEach(z => {
    const leafMat = z > 0 ? blueDS : kit.yellowDS, knMat = z > 0 ? kit.blueD : kit.yellowD;
    const lf = h01Leaf(leafMat);
    lf.position.set(t / 2 + 0.02, 0.5, z);
    const knuckle = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.2, 14), knMat);
    knuckle.rotation.x = PI / 2;
    knuckle.position.set(t / 2 + 0.02, 0.52, z);
    knuckle.castShadow = true;
    const sc = screw();
    sc.rotation.z = -PI / 2;
    sc.position.set(t / 2 + 0.035, 0.5 - 0.27, z);
    hingeScrews.push(sc.s);
    hinge.add(lf, knuckle, sc);
    const up = new T.Group(); up.rotation.z = -PI / 2;
    const ul = h01Leaf(leafMat); up.add(ul);
    up.position.set(t / 2 + 0.02, -t / 2 - 0.015, z);
    wingLeaves.push(up);
  });
  floorPose(hinge, [1.7, -0.32 - (H + t), 0]);
  const wing = new T.Group();
  wing.position.y = 0.52;
  const wm = slab(0.8, t, 2.3, kraft);
  wm.position.x = -0.34;
  wing.add(wm, ...wingLeaves);
  floorPose(wing, [-0.3, FY(t) - (H + t) + 0.002, 0]);
  sp.add(...posts, hinge, wing);
  body.add(floorPose(sp, [SPX, H + t, 0]));

  // wheels (add-on set), lying flat in a row
  const wheels = [], hubs = [];
  const tyreMat = M(0x1b1b1d), hubMat = M(0x9aa0a6), hubMat2 = M(0x7d838a), bracketMat = M(0xeeeeea);
  [[1.15, 1], [1.15, -1], [-1.15, 1], [-1.15, -1]].forEach(([x, sz], i) => {
    const mount = new T.Group();
    mount.position.set(x, AXLE_Y, sz * (W / 2 + 0.16));
    const spin = new T.Group();
    // WA006 wheel: black knobby rubber tyre on a grey hub
    const tyre = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.26, 32), tyreMat);
    tyre.rotation.x = PI / 2;
    tyre.castShadow = true;
    for (let k = 0; k < 18; k++) {
      const a = k / 18 * PI * 2, knob = new T.Mesh(new T.BoxGeometry(0.09, 0.07, 0.27), tyreMat);
      knob.position.set(Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0); knob.rotation.z = a;
      spin.add(knob);
    }
    const hub = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.28, 24), hubMat);
    hub.rotation.x = PI / 2;
    const cap = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.3, 16), hubMat2);
    cap.rotation.x = PI / 2;
    spin.add(tyre, hub, cap);
    // white wheel bracket between the hub and the side wall
    const br = new T.Mesh(new T.BoxGeometry(0.34, 0.34, 0.05), bracketMat);
    br.position.z = -sz * 0.13;
    mount.add(br);
    mount.add(spin);
    const hs = screw();
    hs.rotation.x = sz * PI / 2;
    hs.position.z = sz * 0.13;
    mount.add(hs);
    car.add(floorPose(mount, [4.4, 0.13 - FLOOR_CAR_Y, 0.4 + i * 1.05], [PI / 2, 0, 0]));
    wheels.push({ mount, spin });
    hubs.push(hs.s);
  });

  // the box sheet before cutting: car turned a quarter, scrap still attached past the cut line
  car.rotation.y = -PI / 2;
  const scrapMat = texOf(M(0xc99a66), 'tex-kraft.jpg');
  useTex(scrapMat, 14, 8);
  const scrap = new T.Mesh(new T.BoxGeometry(14, t, 8), scrapMat);
  scrap.receiveShadow = true;
  scrap.position.set(0, 0, W / 2 + H + 4);
  body.add(scrap);
  const laidOut = [...brackets, cab, sp, ...wheels.map(w => w.mount)];
  laidOut.forEach(o => { o.visible = false; });
  const CUT_Z = W / 2 + H;
  const score = dash([-L / 2, y0 + 0.002, CUT_Z], [L / 2, y0 + 0.002, CUT_Z]);
  score.children.forEach(m => { m.visible = false; });
  body.add(score);
  const foldZ = dash([-L / 2, y0, W / 2], [L / 2, y0, W / 2]);
  foldZ.visible = false;
  body.add(foldZ);
  const cutLine = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0, y0 + 0.004, W / 2 + H), new T.Vector3(-8, y0 + 0.004, W / 2 + H)]),
    new T.LineBasicMaterial({ color: 0x2a1c10 }));
  cutLine.position.x = 4;
  cutLine.scale.x = 0.001;
  body.add(cutLine);
  // kit tools, modelled on the WA005 supplier video: yellow handles, orange spur wheel, grey saw blade
  const TOOL_Z = -5.45;
  const roller = HKit.roller(T, kit), rw0 = roller.userData.wheel, rh = roller.userData.arm;
  rh.rotation.z = -0.5;
  roller.position.set(-2.6, 0.17 + t / 2, CUT_Z);
  body.add(roller);

  const saw = HKit.saw(T, kit);
  saw.rotation.z = 0.3;
  saw.position.set(4.5, 0.06, W / 2 + H);
  saw.visible = false;
  body.add(saw);

  const driver = HKit.driver(T, kit);
  driver.position.set(3.0, 0.08 - BODY_Y - FLOOR_CAR_Y + t / 2, TOOL_Z);
  driver.visible = false;
  body.add(driver);
  laidOut.push(driver);

  // floor labels, gone once building starts
  const labels = [], redraw = [];
  function label(text, x, z) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    const tex = new T.CanvasTexture(c);
    const draw = () => {
    g.clearRect(0, 0, 512, 128);
    g.fillStyle = 'rgba(255,255,255,.92)';
    const rr = 56;
    g.beginPath(); g.moveTo(rr, 8); g.arcTo(504, 8, 504, 120, rr); g.arcTo(504, 120, 8, 120, rr);
    g.arcTo(8, 120, 8, 8, rr); g.arcTo(8, 8, 504, 8, rr); g.fill();
    g.fillStyle = '#2a1c10';
    g.font = '500 56px Mitr, "IBM Plex Sans Thai", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 68);
    tex.needsUpdate = true;
    };
    draw();
    redraw.push(draw);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true, opacity: 0 }));
    sp.scale.set(2.8, 0.7, 1);
    sp.position.set(x, 0.9, z);
    sp.renderOrder = 10;
    scene.add(sp);
    labels.push(sp);
  }
  label('ตัวถัง (พับ 4 ด้าน)', 0, 0);
  label('ฝาตัวรถ', 0, -3.75);
  label('ห้องคนขับ', 0, 3.5);
  label('ปีกหลัง + บานพับ', SPX - 0.2, 0);
  label('ตัวยึดมุม', 4.3, -2.2);
  label('ล้อ · ชุดเสริม', 4.4, 2.0);
  label('เครื่องมือในชุด', 1.2, TOOL_Z);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => redraw.forEach(f => f()));

  // overhead close-up on the strip between the fold line (z=1) and the cut line (z=2) of the body sheet.
  // With a=PI/2 the screen's up is world -z, so a line along world z reads vertical.
  loadTextures();
  const cam = { a: PI / 2, e: 1.53, r: 2.2, ty: 0, tx: -CUT_Z, tz: 0 };
  function size() {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    r.setSize(w, h, false);
    // opts.lift shifts scene UP; opts.drop shifts scene DOWN flush toward the bottom edge
    const lift = (opts && opts.lift) || 0;
    const drop = (opts && opts.drop) || 0;
    if (lift) {
      const d = Math.round(h * lift);
      camera.aspect = w / (h + 2 * d);
      camera.setViewOffset(w, h + 2 * d, 0, 2 * d, w, h);
    } else if (drop) {
      const d = Math.round(h * drop);
      camera.aspect = w / (h + 2 * d);
      camera.setViewOffset(w, h + 2 * d, 0, 0, w, h);
    } else {
      camera.aspect = w / h;
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(() => { size(); render(); });
  ro.observe(host);
  size();
  function render() {
    const fit = camera.aspect < 1.1 ? 1.1 / camera.aspect : 1;
    const rr = cam.r * Math.pow(fit, 0.85) * ((opts && opts.zoom) || 1);
    camera.position.set(cam.tx + rr * Math.cos(cam.e) * Math.cos(cam.a), rr * Math.sin(cam.e) + cam.ty, cam.tz + rr * Math.cos(cam.e) * Math.sin(cam.a));
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    r.render(scene, camera);
  }
  // Zero idle GPU burn: index.html drives render() strictly on scroll, resize, and texture load!
  render();

  const steps = [
    (tl, at) => {
      const go = at + 0.6;
      tl.to(cam, { e: 1.0, r: 3.4, duration: 0.6, ease: 'power1.inOut' }, at)
        .to(roller.position, { x: 2.6, duration: 1.6, ease: 'none' }, go)
        .to(rw0.rotation, { z: -5.2 / 0.16, duration: 1.6, ease: 'none' }, go)
        .to(roller.position, { x: -1.6, y: 0.17, z: TOOL_Z, duration: 0.6, ease: 'power2.inOut' }, go + 1.65)
        .to(rh.rotation, { z: 0, duration: 0.6 }, go + 1.65);
      score.children.forEach(m => tl.set(m, { visible: true }, go + 1.6 * (m.position.x + 2.6) / 5.2));
    },
    (tl, at) => {
      tl.to(car.rotation, { y: 0, duration: 1.2, ease: 'power1.inOut' }, at + 0.1)
        .to(cam, { tx: 0, tz: CUT_Z, duration: 1.2, ease: 'power1.inOut' }, at + 0.1);
    },
    (tl, at) => {
      // lower the camera so the blade reads side-on instead of as a thin edge from above
      const go = at + 0.5;
      tl.to(cam, { e: 0.7, r: 3.8, duration: 0.6, ease: 'power1.inOut' }, at)
        .set(saw, { visible: true }, at + 0.4)
        .to(saw.position, { x: -4.5, duration: 1.6, ease: 'none' }, go)
        .to(cutLine.scale, { x: 1, duration: 1.6 * (8 / 9), ease: 'none' }, go + 1.6 * (0.5 / 9))
        .to(saw.position, { x: 1.4, y: 0.1, z: TOOL_Z, duration: 0.6, ease: 'power2.inOut' }, go + 1.65)
        .to(saw.rotation, { x: PI / 2, z: 0, duration: 0.6 }, go + 1.65)
        .set(score, { visible: false }, go + 1.8)
        .to(scrap.position, { x: 16, y: -1, duration: 1, ease: 'power2.in' }, go + 1.8)
        .to(scrap.rotation, { z: -0.2, duration: 1, ease: 'power2.in' }, go + 1.8)
        .to(cutLine.material, { opacity: 0, duration: 0.2 }, go + 1.8);
      cutLine.material.transparent = true;
    },
    (tl, at) => {
      tl.set(laidOut, { visible: true }, at)
        .set(foldZ, { visible: true }, at)
        .set(scrap, { visible: false }, at)
        .to(cam, { r: 21, e: 1.53, tx: -0.8, tz: -0.4, duration: 1.4, ease: 'power2.inOut' }, at)
        .to(labels.map(l => l.material), { opacity: 1, duration: 0.3 }, at + 1.1);
    },
    (tl, at) => {
      tl.to(labels.map(l => l.material), { opacity: 0, duration: 0.3 }, at);
      if (!opts.build) tl.to(cam, { a: 1.1, e: 0.55, r: 12, ty: 0.6, tx: 0, tz: 0, duration: 1.2, ease: 'power2.inOut' }, at);
      fold.forEach((f, i) => tl.to(f.pv.rotation, { [f.ax]: f.to, duration: 0.7, ease: 'power2.inOut' }, at + 0.3 + i * 0.25));
      // the top panel swings open with its wall (stays level, like an open box flap) until step 3 closes it
      tl.to(lidHinge.rotation, { x: -PI / 2, duration: 0.7, ease: 'power2.inOut' }, at + 0.3);
    },
    (tl, at) => {
      tl.to(cam, { a: 0.35, r: 10, duration: 1.2 }, at);
      brackets.forEach((b, i) => assemble(tl, b, at + 0.15 + i * 0.15, 0.6));
      drive(tl, screws, at + 0.9, 0.08);
    },
    (tl, at) => {
      tl.to(lidHinge.rotation, { x: PI / 2, duration: 1.0, ease: 'power2.inOut' }, at + 0.1);
      lidTabs.forEach((f, i) => tl.to(f.pv.rotation, { [f.ax]: f.to, duration: 0.45, ease: 'power2.inOut' }, at + 1.2 + i * 0.12));
      tl.to(cam, { a: 0.9, e: 0.5, r: 10, duration: 1 }, at);
    },
    (tl, at) => {
      assemble(tl, cab, at + 0.1, 0.8);
      tl.to(ws.rotation, { z: -alpha, duration: 0.5, ease: 'power2.inOut' }, at + 1.0)
        .to(feet[0].fp.rotation, { z: feet[0].to, duration: 0.5, ease: 'power2.inOut' }, at + 1.0)
        .to(rw.rotation, { z: alpha, duration: 0.5, ease: 'power2.inOut' }, at + 1.15)
        .to(feet[1].fp.rotation, { z: feet[1].to, duration: 0.5, ease: 'power2.inOut' }, at + 1.15);
      drive(tl, cabScrews, at + 1.7, 0.1);
      tl
        .to(cam, { e: 0.32, duration: 1.2 }, at);
    },
    (tl, at) => {
      tl.to(cam, { a: 2.35, e: 0.4, duration: 1.2 }, at);
      posts.forEach((p, i) => assemble(tl, p, at + 0.1 + i * 0.1, 0.5));
      tl.set(hingeShow, { visible: false }, at + 0.3).set([hinge, ...wingLeaves], { visible: true }, at + 0.3);
      assemble(tl, hinge, at + 0.35, 0.5);
      assemble(tl, wing, at + 0.5, 0.5);
      assemble(tl, sp, at + 0.6, 0.7);
      drive(tl, postScrews, at + 1.35, 0.12);
      drive(tl, hingeScrews, at + 1.65, 0.12);
      tl.to(wing.rotation, { z: 0.55, duration: 0.35, ease: 'power1.inOut' }, at + 2.3)
        .to(wing.rotation, { z: 0.12, duration: 0.35, ease: 'power1.inOut' }, at + 2.65);
    },
    (tl, at) => {
      tl.to(cam, { a: 0.6, e: 0.22, r: 9.5, duration: 1.2 }, at)
        .to(car.position, { y: CAR_Y, duration: 0.6, ease: 'power2.out' }, at + 0.2);
      wheels.forEach((w, i) => assemble(tl, w.mount, at + 0.2 + i * 0.12, 0.6));
      drive(tl, hubs, at + 1.0, 0.1);
    },
    (tl, at) => {
      const d = 2.6, turn = d / 0.45;
      tl.to(cam, { a: 1.35, e: 0.3, r: 11, duration: 1.4 }, at)
        .to(car.position, { x: d, duration: 1, ease: 'power2.inOut' }, at + 0.2)
        .to(wheels.map(w => w.spin.rotation), { z: -turn, duration: 1, ease: 'power2.inOut' }, '<')
        .to(car.position, { x: 0, duration: 1, ease: 'power2.inOut' })
        .to(wheels.map(w => w.spin.rotation), { z: 0, duration: 1, ease: 'power2.inOut' }, '<');
    }
  ];
  HKit.craft(r, scene);
  const rim = new T.DirectionalLight(0xfff1dc, 0.3);
  rim.position.set(-6, 3, -5);
  scene.add(rim);
  if (!opts.build) return { steps, render };

  scrap.visible = false; score.visible = false; cutLine.visible = false; foldZ.visible = true;
  roller.visible = false; saw.visible = false;
  car.rotation.y = 0;
  laidOut.forEach(o => { o.visible = o !== driver; });
  // open on the flat box sheet: it is the hero of this section, the loose parts sit around it
  // gather the loose parts into a tidy ring close to the sheet, so the whole kit fits one calm frame
  const portrait = innerWidth < innerHeight;
  // one composition on every screen (Bune's reference, 2026-12-01): wing parts left, sheet centre, brackets over wheels on the right
  brackets.forEach(b => { b.position.x -= 0.13; });
  wheels.forEach(w => { w.mount.position.x -= 0.3; });
  sp.position.x += 0.7;
  cab.position.z -= 0.4;
  // reference: hinge leaves stand between the wing panel and the posts, a little lower
  hinge.position.x = -0.2; hinge.position.z = 1.65;
  // new_ref.png: the wing panel sits right next to its posts
  wing.position.x += 0.5;
  {
    function fullHinge(mat, knMat, bend) {
      const g = new T.Group();
      const a = h01Leaf(mat); a.rotation.set(-PI / 2, 0, 0);
      const pivot = new T.Group(); pivot.rotation.x = bend;
      const b = h01Leaf(mat); b.rotation.set(PI / 2, 0, 0); pivot.add(b);
      const kn = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.2, 14), knMat); kn.rotation.z = PI / 2; kn.position.y = 0.03;
      g.add(a, pivot, kn);
      return g;
    }
    const fy = hinge.position.y + 0.15;
    // new_ref.png: yellow (bent) and blue (flat) side by side, left of and below the wing, strips along the post row
    // new_ref_2.png: both hinges run parallel to the wing's long edges, inside its width, with a clear gap below its end
    [[kit.yellowDS, kit.yellowD, PI / 2, -0.36, 2.15], [blueDS, kit.blueD, 0, 0.1, 2.15]].forEach(([m, km, bend, x, z]) => {
      const g = fullHinge(m, km, bend);
      g.position.set(x, fy, z);
      g.rotation.y = 0; g.scale.setScalar(1.5);
      g.traverse(o => { if (o.isMesh) o.castShadow = true; });
      sp.add(g); hingeShow.push(g);
    });
    hinge.visible = false;
    wingLeaves.forEach(v => { v.visible = false; });
  }
  // the two leaves lie closer together than when mounted; they spread back while the box folds
  const hingeKids = hinge.children.map(c => [c, c.position.z]);
  hingeKids.forEach(([c, z]) => { c.position.z = z * 0.55; });
  Object.assign(cam, { a: 1.25, e: portrait ? 0.95 : 0.9, r: portrait ? 24 : 19, ty: 0, tx: portrait ? 0.3 : -0.15, tz: portrait ? 1.3 : 0.95 });
  render();
  const at2 = (fns, gap) => (tl, at) => fns.forEach((f, i) => f(tl, at + i * gap));
  return {
    render,
    steps: [
      // the camera waits for the first folds: moving it earlier slides the still-flat sheet down the screen
      (tl, at) => { steps[4](tl, at); hingeKids.forEach(([c, z]) => tl.to(c.position, { z, duration: 0.6, ease: 'power1.inOut' }, at)); tl.to(cam, { a: 1.1, e: 0.55, r: 12, tx: 0, ty: 0.55, tz: 0, duration: 1.3, ease: 'sine.inOut' }, at + 0.45); },
      steps[5],
      at2([steps[6], steps[7], steps[8]], 2.4),
      at2([steps[9], steps[10]], 2.2)
    ]
  };
};
