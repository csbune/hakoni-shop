// 3D models of the real kit (WA005 from the supplier video, all-yellow plastic), shared by the
// story scene and the tool viewers so every part looks the same everywhere.
window.HKit = (function () {
  function mats(T) {
    const M = (c, r, ds) => new T.MeshStandardMaterial({ color: c, roughness: r, side: ds ? T.DoubleSide : T.FrontSide });
    return {
      yellow: M(0xf2c443, 0.5), yellowD: M(0xd9aa32, 0.5), yellowDS: M(0xf2c443, 0.5, true),
      spur: M(0xec7f4a, 0.55), blade: M(0x1f2226, 0.35), dark: M(0x2a1c10, 0.7),
      blue: M(0x72c6d4, 0.5), blueD: M(0x4ea4b5, 0.5),
      steel: new T.MeshStandardMaterial({ color: 0xc4c8cc, roughness: 0.3, metalness: 0.85 })
    };
  }
  const shade = g => { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };

  // flat handle, as on the real saw and roller: a rounded bar with a through-slot near the end
  function grip(T, m, cx, len) {
    const g = new T.Group(), hh = 0.17, s = new T.Shape(), r = 0.05;
    const x0 = cx - len / 2, x1 = cx + len / 2;
    s.moveTo(x0, -hh); s.lineTo(x1 - r, -hh); s.quadraticCurveTo(x1, -hh, x1, -hh + r);
    s.lineTo(x1, hh - r); s.quadraticCurveTo(x1, hh, x1 - r, hh); s.lineTo(x0, hh); s.lineTo(x0, -hh);
    const slot = new T.Path(), sx = x1 - 0.2;
    slot.moveTo(sx - 0.09, -0.06); slot.lineTo(sx + 0.09, -0.06); slot.lineTo(sx + 0.09, 0.06); slot.lineTo(sx - 0.09, 0.06); slot.lineTo(sx - 0.09, -0.06);
    s.holes.push(slot);
    const bar = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }), m.yellow);
    bar.position.z = -0.045;
    g.add(bar);
    return g;
  }
  const PI2 = Math.PI / 2;

  // saw: straight black blade with a serrated lower edge, blade towards -x (real part 187 mm)
  function saw(T, m) {
    const g = new T.Group();
    const s = new T.Shape();
    s.moveTo(0, 0.1); s.lineTo(-1.0, 0.1); s.quadraticCurveTo(-1.12, 0.08, -1.13, 0);
    let x = -1.1;
    while (x < -0.02) { s.lineTo(x, -0.1); s.lineTo(x + 0.03, -0.075); x += 0.06; }
    s.lineTo(0, -0.1); s.lineTo(0, 0.1);
    const bl = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), m.blade);
    bl.position.z = -0.01;
    g.add(bl, grip(T, m, 0.55, 1.1));
    return shade(g);
  }

  // scoring roller: grey toothed gear at the origin (axis z) in an orange angled head, yellow flat grip along -x
  function roller(T, m) {
    const g = new T.Group(), wheel = new T.Group(), arm = new T.Group();
    const gs = new T.Shape(), n = 12;
    for (let k = 0; k < n * 2; k++) {
      const a = k / (n * 2) * Math.PI * 2, rr = k % 2 ? 0.1 : 0.16;
      k ? gs.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : gs.moveTo(rr, 0);
    }
    const gear = new T.Mesh(new T.ExtrudeGeometry(gs, { depth: 0.03, bevelEnabled: false }), m.steel);
    gear.position.z = -0.015;
    wheel.add(gear);
    const head = new T.Mesh(new T.BoxGeometry(0.34, 0.2, 0.13), m.spur);
    head.position.set(-0.17, 0.03, 0); head.rotation.z = 0.35;
    const neck = new T.Mesh(new T.BoxGeometry(0.2, 0.3, 0.14), m.spur);
    neck.position.set(-0.36, 0.0, 0);
    arm.add(head, neck, grip(T, m, -0.96, 1.1));
    g.add(wheel, arm);
    g.userData = { wheel, arm };
    return shade(g);
  }

  // screwdriver: one long flat yellow oval loop with a pointed tip at +x (real part 137 x 25 mm); lies in the xz plane
  function driver(T, m) {
    const g = new T.Group(), L = 1.5, R = 0.15, w = 0.045;
    const stadium = (r, half) => { const s = new T.Shape(); s.moveTo(-half, -r); s.lineTo(half, -r); s.absarc(half, 0, r, -PI2, PI2, false); s.lineTo(-half, r); s.absarc(-half, 0, r, PI2, PI2 * 3, false); return s; };
    const outer = stadium(R, L / 2 - R), hole = stadium(R - w * 1.6, L / 2 - R - 0.02);
    outer.holes.push(new T.Path(hole.getPoints()));
    const loop = new T.Mesh(new T.ExtrudeGeometry(outer, { depth: 0.07, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), m.yellow);
    loop.rotation.x = PI2; loop.position.y = 0.035;
    const tip = new T.Mesh(new T.ConeGeometry(0.05, 0.22, 14), m.yellow);
    tip.rotation.z = -PI2; tip.position.x = L / 2 + 0.1;
    const nub = new T.Mesh(new T.SphereGeometry(0.045, 12, 8), m.yellow);
    nub.position.x = -L / 2 - 0.02;
    g.add(loop, tip, nub);
    return shade(g);
  }

  // screw along +y, head on top: wide auger thread like the kit's plastic screws.
  // Real kit: yellow = long screw (26 mm), light blue = short screw (20 mm); round head with a centre socket.
  function screw(T, m, blue) {
    const c = blue ? m.blue : m.yellow, cD = blue ? m.blueD : m.yellowD, len = blue ? 0.15 : 0.22;
    const g = new T.Group();
    const head = new T.Mesh(new T.CylinderGeometry(0.1, 0.105, 0.05, 24), c);
    head.position.y = 0.025;
    const rim = new T.Mesh(new T.TorusGeometry(0.055, 0.012, 8, 24), cD);
    rim.rotation.x = PI2; rim.position.y = 0.051;
    const socket = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.012, 16), cD);
    socket.position.y = 0.047;
    const core = new T.Mesh(new T.CylinderGeometry(0.035, 0.018, len + 0.02, 10), cD);
    core.position.y = -len / 2 - 0.01;
    class Helix extends T.Curve {
      getPoint(t) { const a = t * Math.PI * 2 * (blue ? 2.5 : 3.5), r = 0.07 * (1 - t * 0.5); return new T.Vector3(Math.cos(a) * r, -0.02 - t * len, Math.sin(a) * r); }
    }
    const thread = new T.Mesh(new T.TubeGeometry(new Helix(), 60, 0.016, 6, false), c);
    g.add(head, rim, socket, core, thread);
    return shade(g);
  }

  // hole punch: orange ring with a pointed spike, pokes the pilot hole before a screw goes in (real part 40 x 30 mm)
  function awl(T, m) {
    const g = new T.Group();
    const ring = new T.Mesh(new T.TorusGeometry(0.13, 0.045, 12, 32), m.spur);
    ring.rotation.x = PI2;
    const stem = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.1, 12), m.spur);
    stem.rotation.z = PI2; stem.position.x = -0.21;
    const spike = new T.Mesh(new T.ConeGeometry(0.035, 0.12, 12), m.spur);
    spike.rotation.z = PI2; spike.position.x = -0.32;
    g.add(ring, stem, spike);
    return shade(g);
  }

  // physically sensible colour pipeline: sRGB output, filmic tone curve, material colours authored in sRGB
  function craft(r, scene) {
    r.outputEncoding = THREE.sRGBEncoding;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.15;
    scene.traverse(o => {
      [].concat(o.material || []).forEach(mt => {
        if (mt.color && !mt.userData.lin) { mt.color.convertSRGBToLinear(); mt.userData.lin = 1; }
      });
    });
  }

  // one rounded tab with a screw hole, flat in the xy plane, reaching +x from the bend at x = 0
  function tab(T, m) {
    const s = new T.Shape();
    s.moveTo(0, -0.2); s.lineTo(0.21, -0.2); s.absarc(0.21, 0, 0.2, -PI2, PI2, false); s.lineTo(0, 0.2); s.lineTo(0, -0.2);
    const h = new T.Path(); h.absarc(0.21, 0, 0.065, 0, Math.PI * 2, true); s.holes.push(h);
    const mesh = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }), m.yellowDS);
    mesh.position.z = -0.0175;
    return mesh;
  }
  // corner piece: two tabs bent at 90 degrees, one along +x (face normal +z), one along +z (face normal +x)
  function corner(T, m) {
    const g = new T.Group();
    const a = tab(T, m);
    const b = tab(T, m); b.rotation.y = -PI2;
    const bend = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.4, 10), m.yellow);
    g.add(a, b, bend);
    return shade(g);
  }

  // a small turntable for one part: drag to spin, idles slowly, renders only while on screen
  function viewer(host, build) {
    const T = THREE;
    let r;
    try { r = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return null; }
    if (!r.getContext()) return null;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    host.appendChild(r.domElement);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.05, 50);
    scene.add(new T.HemisphereLight(0xffffff, 0x8a5f36, 0.55));
    const sun = new T.DirectionalLight(0xffffff, 0.7); sun.position.set(2, 4, 3); scene.add(sun);
    const obj = build(T, mats(T)), spin = new T.Group();
    scene.add(new T.DirectionalLight(0xfff1dc, 0.35).translateX(-3).translateY(1).translateZ(-2));
    const box = new T.Box3().setFromObject(obj), c = box.getCenter(new T.Vector3()), sz = box.getSize(new T.Vector3()).length();
    obj.position.sub(c); spin.add(obj); scene.add(spin);
    craft(r, scene);
    spin.rotation.x = 0.35;
    const fit = () => {
      const w = host.clientWidth || 1, h = host.clientHeight || 1;
      r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      // long tools fill the frame; small parts get extra room because their spin sweeps wider
      const d = sz / (2 * Math.tan(cam.fov * Math.PI / 360)) / Math.min(1, cam.aspect) * (sz < 1 ? 1.4 : 1.0);
      cam.position.set(0, d * 0.25, d); cam.lookAt(0, 0, 0);
    };
    const ro = new ResizeObserver(fit); ro.observe(host); fit();
    let on = false, drag = null, base = 0.5, t0 = performance.now(), rafId = 0, lastFrame = 0;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const renderOne = () => { r.render(scene, cam); };
    const stopLoop = () => { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } };
    const tick = now => {
      rafId = 0;
      if (!on || document.hidden) return;
      if (drag !== null || now - lastFrame >= 32) {
        lastFrame = now;
        if (drag === null && !reduce) spin.rotation.y = base + Math.sin((now - t0) / 1400) * 0.55;
        r.render(scene, cam);
      }
      if (!reduce || drag !== null) rafId = requestAnimationFrame(tick);
    };
    const startLoop = () => {
      if (!on || document.hidden) return;
      renderOne();
      if (!rafId && (!reduce || drag !== null)) rafId = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on) startLoop(); else stopLoop();
    }, { rootMargin: '80px 0px' });
    io.observe(host);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopLoop(); else if (on) startLoop();
    });
    host.addEventListener('pointerdown', e => { drag = e.clientX; host.setPointerCapture(e.pointerId); startLoop(); });
    host.addEventListener('pointermove', e => { if (drag === null) return; spin.rotation.y += (e.clientX - drag) * 0.01; drag = e.clientX; renderOne(); });
    host.addEventListener('pointerup', () => { drag = null; base = spin.rotation.y; t0 = performance.now(); });
    renderOne();
    return true;
  }

  // pre-rendered frames of a screw backing out of a board, so many small icons cost no live WebGL context
  const spriteCache = {};
  function screwSprites(n, px) {
    if (spriteCache[n + ':' + px]) return spriteCache[n + ':' + px];
    const T = THREE;
    let r;
    try { r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return null; }
    if (!r.getContext()) return null;
    r.setSize(px, px, false);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.05, 20), m = mats(T);
    scene.add(new T.HemisphereLight(0xffffff, 0x8a5f36, 0.6));
    const sun = new T.DirectionalLight(0xffffff, 0.8); sun.position.set(1.5, 4, 2); scene.add(sun);
    const plate = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 0.03, 40), new T.MeshStandardMaterial({ color: 0xc99a66, roughness: 0.95 }));
    plate.position.y = -0.016;
    const hole = new T.Mesh(new T.CircleGeometry(0.04, 20), m.dark); hole.rotation.x = -PI2; hole.position.y = 0.0005;
    const tilt = new T.Group(), s = screw(T, m, true);
    tilt.add(s); scene.add(plate, hole, tilt);
    craft(r, scene);
    cam.position.set(0, 0.78, 0.62); cam.lookAt(0, 0.1, 0);
    const out = [];
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1), ss = x => x * x * (3 - 2 * x), e = ss(f);
      s.position.y = e * 0.2;
      s.rotation.y = -e * PI2 * 4;
      tilt.rotation.z = -e * 0.4; tilt.rotation.x = -e * 0.35;
      r.render(scene, cam);
      out.push(r.domElement.toDataURL('image/png'));
    }
    r.dispose();
    spriteCache[n + ':' + px] = out;
    return out;
  }

  return { mats, saw, roller, driver, screw, awl, corner, tab, viewer, craft, screwSprites };
})();
