// Example builds for the "one box, many toys" section, made from the same board and kit parts as the car.
// Scale: 1 unit ≈ 30 cm, so one photo of board (≈ 28 cm wide) covers about 0.95 units.
window.HProj = (function () {
  const T = THREE, PI = Math.PI, t = 0.035, PHOTO_W = 0.95, PHOTO_H = 0.34;
  let board = null;
  const waiting = [];
  const img = new Image();
  img.onload = () => {
    // same treatment as the car: flatten the flute stripes so the board does not read as wood
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.fillStyle = 'rgba(205,165,118,0.42)';
    g.fillRect(0, 0, c.width, c.height);
    board = c;
    waiting.splice(0).forEach(f => f());
  };
  img.src = 'tex-kraft.jpg';

  function face(rx, ry) {
    const m = new T.MeshStandardMaterial({ color: 0xc99a66, roughness: 0.9, side: T.DoubleSide });
    const apply = () => {
      const tx = new T.CanvasTexture(board);
      tx.wrapS = tx.wrapT = T.RepeatWrapping;
      tx.repeat.set(rx, ry);
      tx.encoding = T.sRGBEncoding;
      m.map = tx; m.color.set(0xffffff); m.needsUpdate = true;
    };
    board ? apply() : waiting.push(apply);
    return m;
  }
  const flute = (() => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 32;
    const g = c.getContext('2d');
    g.fillStyle = '#8f6a43'; g.fillRect(0, 0, 128, 32);
    g.fillStyle = '#d2ad80'; g.fillRect(0, 0, 128, 6); g.fillRect(0, 26, 128, 6);
    g.strokeStyle = '#d8b88f'; g.lineWidth = 3.5; g.beginPath();
    for (let x = 0; x <= 128; x += 2) { const y = 16 + Math.sin(x / 128 * PI * 4) * 9; x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    return c;
  })();
  function edge(len, turn) {
    const tx = new T.CanvasTexture(flute);
    tx.wrapS = tx.wrapT = T.RepeatWrapping;
    tx.repeat.set(Math.max(1, len / 0.06), 1);
    if (turn) { tx.center.set(0.5, 0.5); tx.rotation = PI / 2; }
    tx.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({ map: tx, roughness: 1 });
  }
  const dark = () => new T.MeshStandardMaterial({ color: 0x2a1c10, roughness: 0.9 });
  const shade = o => { o.traverse(x => { if (x.isMesh) { x.castShadow = x.receiveShadow = true; } }); return o; };

  // a flat board w × h × d; whichever axis is thinnest gets the flute edge on its four sides
  function slab(w, h, d) {
    const g = new T.BoxGeometry(w, h, d);
    let mats;
    const e = (len, turn) => { const m = edge(len, turn); return [m, m]; };
    if (h <= t) { const f = face(w / PHOTO_W, d / PHOTO_H); mats = [...e(d), f, f, ...e(w)]; }
    else if (d <= t) { const f = face(w / PHOTO_W, h / PHOTO_H); mats = [...e(h, true), ...e(w), f, f]; }
    else { const f = face(d / PHOTO_W, h / PHOTO_H); mats = [f, f, ...e(d, true), ...e(h, true)]; }
    return new T.Mesh(g, mats);
  }
  // an extruded flat shape (gables, ears) in board thickness, standing in the xy plane
  function shape(s) {
    const geo = new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
    geo.translate(0, 0, -t / 2);
    return new T.Mesh(geo, [face(1 / PHOTO_W, 1 / PHOTO_H), edge(1.2)]);
  }
  // a row of punched slots: the roller's fold line, drawn on a face whose normal is +z
  function slots(len, y, z) {
    const g = new T.Group(), n = Math.floor(len / 0.045);
    for (let i = 0; i < n; i++) {
      const s = new T.Mesh(new T.BoxGeometry(0.026, 0.01, 0.004), dark());
      s.position.set(-len / 2 + (i + 0.5) * len / n, y, z);
      g.add(s);
    }
    return g;
  }
  // a kit screw driven into a face: head sits on the surface, axis along the face normal
  function screwAt(m, blue, pos, normal) {
    const s = HKit.screw(T, m, blue);
    s.scale.setScalar(0.5);
    s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), normal.clone().normalize());
    s.position.copy(pos);
    return s;
  }
  // an open box: four walls standing on the floor, optional lid
  function walls(W, H, D, lid) {
    const g = new T.Group();
    const f = slab(W, H, t); f.position.set(0, H / 2, D / 2);
    const b = slab(W, H, t); b.position.set(0, H / 2, -D / 2);
    const l = slab(t, H, D - t); l.position.set(-W / 2 + t / 2, H / 2, 0);
    const r = slab(t, H, D - t); r.position.set(W / 2 - t / 2, H / 2, 0);
    g.add(f, b, l, r);
    if (lid) { const top = slab(W, t, D); top.position.y = H + t / 2; g.add(top); }
    return g;
  }
  // L bracket wrapped round an OUTSIDE corner: one leg flat on the front/back wall, one on the side wall.
  // W, D: box footprint; sx, sz: which corner (+1/-1). Mirrored so both legs run back along the walls.
  function cornerAt(m, W, D, y, sx, sz) {
    const c = HKit.corner(T, m), k = 0.45;
    c.scale.set(-sx * k, k, -sz * k);
    c.position.set(sx * (W / 2 + 0.008), y, sz * (D / 2 + t / 2 + 0.008));
    return c;
  }


  // หัวหุ่นยนต์สวมได้: one box over the head, eye holes, a scored mouth line, ears and an antenna
  function robot(_, m) {
    const g = new T.Group(), S = 1.0;
    g.add(walls(S, S, S, true));
    [-0.22, 0.22].forEach((x, i) => {
      const eye = new T.Mesh(new T.CircleGeometry(0.11, 28), dark()); eye.position.set(x, 0.62, S / 2 + t / 2 + 0.002); g.add(eye);
      const rim = new T.Mesh(new T.TorusGeometry(0.12, 0.018, 8, 28), i ? m.blue : m.yellow); rim.position.set(x, 0.62, S / 2 + t / 2 + 0.01); g.add(rim);
    });
    g.add(slots(0.5, 0.3, S / 2 + t / 2 + 0.004));
    [-1, 1].forEach((sx, i) => {
      const ear = slab(t, 0.3, 0.3); ear.position.set(sx * (S / 2 + 0.05), 0.6, 0); g.add(ear);
      g.add(screwAt(m, i === 1, new T.Vector3(sx * (S / 2 + 0.05 + t / 2), 0.6, 0), new T.Vector3(sx, 0, 0)));
    });
    const ant = slab(0.06, 0.4, t); ant.position.set(0, S + t + 0.2, 0); g.add(ant);
    g.add(screwAt(m, false, new T.Vector3(0, S + t + 0.42, 0), new T.Vector3(0, 1, 0)));
    const foot = slab(0.2, t, 0.12); foot.position.set(0, S + t * 1.5, 0); g.add(foot);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => { g.add(cornerAt(m, S, S, 0.16, sx, sz), cornerAt(m, S, S, S - 0.16, sx, sz)); });
    return shade(g);
  }

  // จรวดอวกาศ: a tall box, a four-sided nose folded from one strip, a porthole and four screwed fins
  function rocket(_, m) {
    const g = new T.Group(), S = 0.75, H = 1.5;
    g.add(walls(S, H, S, true));
    const nose = new T.Mesh(new T.ConeGeometry(S / Math.SQRT2 + 0.02, 0.6, 4, 1), face(1.5 / PHOTO_W, 0.6 / PHOTO_H));
    nose.rotation.y = PI / 4; nose.position.y = H + t + 0.3; g.add(nose);
    const win = new T.Mesh(new T.CircleGeometry(0.15, 32), dark()); win.position.set(0, 1.05, S / 2 + t / 2 + 0.002); g.add(win);
    const rim = new T.Mesh(new T.TorusGeometry(0.16, 0.022, 8, 32), m.blue); rim.position.set(0, 1.05, S / 2 + t / 2 + 0.012); g.add(rim);
    g.add(slots(S, 0.62, S / 2 + t / 2 + 0.004), slots(S, 0.56, S / 2 + t / 2 + 0.004));
    const fin = new T.Shape(); fin.moveTo(0, 0); fin.lineTo(0.38, -0.12); fin.lineTo(0.38, 0.05); fin.lineTo(0, 0.6); fin.closePath();
    [[0, 1], [PI / 2, 1], [PI, 1], [-PI / 2, 1]].forEach(([ry], i) => {
      const arm = new T.Group(); arm.rotation.y = ry;
      const f = shape(fin); f.position.set(S / 2 + t / 2, 0.12, 0); arm.add(f);
      const foot = slab(t, 0.36, 0.16); foot.position.set(S / 2 + t, 0.32, 0.08); arm.add(foot);
      arm.add(screwAt(m, i % 2 === 1, new T.Vector3(S / 2 + t * 1.5, 0.32, 0.1), new T.Vector3(1, 0, 0)));
      g.add(arm);
    });
    g.position.y = 0.12;
    return shade(g);
  }

  // ปราสาทอัศวิน: walls with cut battlements, four corner towers, a drawbridge folded down on a rolled crease
  function castle(_, m) {
    const g = new T.Group(), W = 1.4, H = 0.7, D = 1.1, TW = 0.34, TH = 1.0;
    g.add(walls(W, H, D));
    const merlons = (len, n, y, place) => { for (let i = 0; i < n; i++) { const k = -len / 2 + (i + 0.5) * len / n; place(k, y); } };
    merlons(W - TW, 4, H + 0.06, (k, y) => [-1, 1].forEach(sz => { const b = slab(0.12, 0.12, t); b.position.set(k, y, sz * D / 2); g.add(b); }));
    merlons(D - TW, 3, H + 0.06, (k, y) => [-1, 1].forEach(sx => { const b = slab(t, 0.12, 0.12); b.position.set(sx * (W / 2 - t / 2), y, k); g.add(b); }));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => {
      const tw = walls(TW, TH, TW, false); tw.position.set(sx * W / 2, 0, sz * D / 2); g.add(tw);
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => {
        const c = slab(a ? t : 0.1, 0.1, a ? 0.1 : t); c.position.set(sx * W / 2 + a * (TW / 2 - t / 2), TH + 0.05, sz * D / 2 + b * TW / 2); g.add(c);
      });
      if (sz > 0) g.add(screwAt(m, i === 3, new T.Vector3(sx * (W / 2 - TW / 2 - 0.03), 0.45, D / 2 + t / 2), new T.Vector3(0, 0, 1)));
    });
    // drawbridge: cut on three sides, the fourth is a roller crease, so it folds down with no hinge
    const gate = new T.Mesh(new T.PlaneGeometry(0.4, 0.5), dark()); gate.position.set(0, 0.25, D / 2 + t / 2 + 0.002); g.add(gate);
    const bridge = new T.Group(); bridge.position.set(0, 0.01, D / 2 + t / 2);
    const deck = slab(0.4, t, 0.5); deck.position.set(0, 0, 0.25); bridge.add(deck);
    bridge.rotation.x = 0.12; g.add(bridge);
    g.add(slots(0.4, 0.02, D / 2 + t / 2 + 0.006));
    const pole = slab(0.025, 0.4, 0.025); pole.position.set(W / 2, TH + 0.2, D / 2); g.add(pole);
    const flag = new T.Shape(); flag.moveTo(0, 0); flag.lineTo(0.26, -0.08); flag.lineTo(0, -0.16); flag.closePath();
    const fl = shape(flag); fl.position.set(W / 2 + 0.012, TH + 0.4, D / 2); g.add(fl);
    return shade(g);
  }

  return { rocket, robot, castle };
})();
