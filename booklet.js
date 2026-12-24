/* Hakoni sample booklet. Any button with data-booklet="<folder of page pictures>/" opens the reader. */
(() => {
  const PAGES = [
    'บ้านหลังแรก ตัวอย่างจากคู่มือ บ้านกล่องหลังคาแดง ประตูบานพับเปิดปิดได้ ใช้ชุด Builder หรือ Racer ระดับปานกลาง',
    'ของที่ใช้: สกรูสั้น 32 สกรูยาว 1 ตัวยึดมุม 8 บานพับ 2 เลื่อย ลูกกลิ้ง ห่วงเจาะรู ไขควง ตัดกล่อง 7 ชิ้น: ผนังหน้า ผนังหลัง ผนังข้าง 2 หลังคา 2 ประตู 1 ใช้เลื่อยและห่วงเจาะรูกับผู้ปกครองเสมอ',
    'ขั้นที่ 5 จาก 9 ต่อผนังหน้ากับข้าง: ตั้งผนังหน้ากับผนังข้างเป็นมุมฉาก ยึดด้านในด้วยตัวยึดมุม 2 ตัว',
    'ขั้นที่ 7 จาก 9 ติดประตู: ใช้ชิ้นที่ตัดจากช่องประตูเป็นบานประตู ติดบานพับ 2 ตัวด้านนอก ข้างละ 2 สกรู ขันสกรูยาว 1 ตัวเป็นลูกบิด',
    'ขั้นที่ 8 จาก 9 ปิดหลังคา: พับแถบหน้าจั่วเข้าด้านใน วางหลังคาทับ แล้วขันสกรูสั้นลงจากด้านบน แผ่นละ 4 ตัว',
    'ระบายสีให้กับบ้านในฝันได้เลย: บ้านหลังแรกที่ระบายสีเสร็จแล้ว'
  ];
  const N = PAGES.length, TURN = 520;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const icon = d => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  let ui, base, opener, at = 0, two = false, turn = null, queued = 0;

  const page = (el, i) => {
    el.hidden = i < 0 || i >= N;
    if (el.hidden) return;
    const im = el.querySelector('img');
    im.src = `${base}p${i + 1}.webp`;
    if (!el.closest('.hkb-leaf')) im.alt = PAGES[i];
  };

  function build() {
    const d = document.createElement('dialog');
    d.className = 'hkb';
    d.setAttribute('aria-labelledby', 'hkbTitle');
    d.innerHTML = `
      <div class="hkb-top"><h2 id="hkbTitle">ตัวอย่างจากคู่มือ</h2><button type="button" class="hkb-ib" data-x aria-label="ปิด">${icon('M6 6l12 12M18 6 6 18')}</button></div>
      <div class="hkb-stage"><div class="hkb-book">
        <div class="hkb-page hkb-l"><img alt="" draggable="false"></div>
        <div class="hkb-page hkb-r"><img alt="" draggable="false"></div>
        <a class="hkb-cta" href="#sets" hidden>เลือกชุดอุปกรณ์ให้ลูก</a>
        <div class="hkb-leaf" aria-hidden="true" hidden><div class="hkb-page hkb-face"><img alt="" draggable="false"><i class="hkb-shade"></i></div><div class="hkb-page hkb-back"><img alt="" draggable="false"><i class="hkb-shade"></i></div></div>
      </div></div>
      <div class="hkb-bar"><button type="button" class="hkb-ib" data-p aria-label="หน้าก่อนหน้า">${icon('M15 5l-7 7 7 7')}</button><span class="hkb-n" role="status"></span><button type="button" class="hkb-ib" data-n aria-label="หน้าถัดไป">${icon('M9 5l7 7-7 7')}</button></div>`;
    document.body.append(d);
    const $ = s => d.querySelector(s);
    ui = { d, stage: $('.hkb-stage'), book: $('.hkb-book'), L: $('.hkb-l'), R: $('.hkb-r'), leaf: $('.hkb-leaf'), face: $('.hkb-face'), back: $('.hkb-back'), cta: $('.hkb-cta'), n: $('.hkb-n'), prev: $('[data-p]'), next: $('[data-n]') };

    $('[data-x]').onclick = () => d.close();
    ui.prev.onclick = () => go(-1);
    ui.next.onclick = () => go(1);
    d.addEventListener('keydown', e => {
      const k = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
      if (k) { e.preventDefault(); go(k); }
      e.stopPropagation();
    });
    d.addEventListener('close', () => {
      drop();
      document.documentElement.classList.remove('hkb-lock');
      if (opener) opener.focus({ preventScroll: true });
    });
    ui.cta.onclick = e => {
      const sets = document.querySelector('#sets');
      if (!sets) return;
      e.preventDefault();
      d.close();
      sets.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
    };
    swipe();
    addEventListener('resize', () => d.open && layout());
  }

  function layout() {
    drop();
    const c = getComputedStyle(ui.stage);
    const w = ui.stage.clientWidth - parseFloat(c.paddingLeft) * 2, h = ui.stage.clientHeight - parseFloat(c.paddingTop) * 2;
    two = innerWidth > innerHeight && (innerWidth >= 900 || innerHeight <= 480);
    const cols = two ? 2 : 1;
    ui.book.style.setProperty('--cols', cols);
    ui.book.style.setProperty('--pw', Math.floor(Math.min(w / cols, h / 1.5, 640)) + 'px');
    ui.book.classList.toggle('hkb-two', two);
    if (two) at -= at % 2;
    show();
  }

  function show() {
    page(ui.L, two ? at : -1);
    page(ui.R, two ? at + 1 : at);
    ui.leaf.hidden = true;
    const last = at + (two ? 2 : 1) >= N;
    ui.cta.hidden = !last;
    ui.prev.setAttribute('aria-disabled', at === 0);
    ui.next.setAttribute('aria-disabled', last);
    ui.n.textContent = two ? `${at + 1}–${at + 2} / ${N}` : `${at + 1} / ${N}`;
  }

  /* One leaf turns around the spine. p runs 0 (lying on the right) to 1 (turned over);
     going back plays the same leaf from 1 to 0. */
  function begin(dir) {
    const step = two ? 2 : 1, to = at + dir * step;
    if (to < 0 || to >= N) return false;
    const lo = Math.min(at, to);
    page(ui.face, two ? lo + 1 : lo);
    page(ui.back, two ? lo + 2 : -1);
    page(ui.R, two ? lo + 3 : lo + 1);
    if (two) page(ui.L, lo);
    ui.cta.hidden = true;
    ui.leaf.hidden = false;
    turn = { dir, to, p: dir > 0 ? 0 : 1 };
    pose(turn.p);
    return true;
  }
  function pose(p) {
    turn.p = p;
    ui.leaf.style.transform = `rotateY(${-(two ? 180 : 105) * p}deg)`;
    ui.leaf.style.opacity = two ? 1 : Math.min(1, (1 - p) * 4);
    ui.leaf.querySelectorAll('.hkb-shade').forEach(s => { s.style.opacity = Math.sin(Math.PI * Math.min(1, p)) * .13; });
  }
  function finish(commit) {
    const t = turn, from = t.p, end = (t.dir > 0) === commit ? 1 : 0, t0 = performance.now(), ms = Math.max(160, TURN * Math.abs(end - from));
    t.busy = true;
    const done = () => { if (commit) at = t.to; turn = null; show(); if (queued) { const q = queued; queued = 0; go(q); } };
    const tick = now => {
      if (turn !== t) return;
      const k = Math.min(1, Math.max(0, (now - t0) / ms)), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
      pose(from + (end - from) * e);
      k < 1 ? requestAnimationFrame(tick) : done();
    };
    requestAnimationFrame(tick);
  }
  function drop() { turn = null; queued = 0; }

  function go(dir) {
    if (turn) { queued = dir; return; }
    if (calm.matches) {
      const to = at + dir * (two ? 2 : 1);
      if (to >= 0 && to < N) { at = to; show(); }
      return;
    }
    if (begin(dir)) finish(true);
  }

  function swipe() {
    let s = null;
    const st = ui.stage;
    st.addEventListener('pointerdown', e => {
      if (!e.isPrimary) { s = null; return; }
      if (e.button || e.target.closest('a')) return;
      s = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId, on: false, outside: !e.target.closest('.hkb-book') };
    });
    st.addEventListener('pointermove', e => {
      if (!s || e.pointerId !== s.id) return;
      const dx = e.clientX - s.x;
      if (!s.on) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - s.y)) return;
        s.on = true;
        try { st.setPointerCapture(e.pointerId); } catch {}
        s.drag = !turn && !calm.matches && begin(dx < 0 ? 1 : -1);
      }
      if (s.drag && turn && !turn.busy) {
        const k = Math.min(1, Math.max(0, -turn.dir * dx / (ui.book.clientWidth * .9)));
        pose(turn.dir > 0 ? k : 1 - k);
      }
    });
    const up = e => {
      if (!s || e.pointerId !== s.id) return;
      const g = s, dx = e.clientX - g.x;
      s = null;
      if (g.on) {
        const far = Math.abs(dx) > ui.book.clientWidth * .22, flick = Math.abs(dx) > 24 && e.timeStamp - g.t < 300;
        const yes = e.type === 'pointerup' && (far || flick);
        if (g.drag && turn && !turn.busy) finish(yes && Math.sign(-dx) === turn.dir);
        else if (yes && calm.matches) go(dx < 0 ? 1 : -1);
      } else if (e.type === 'pointerup' && g.outside) ui.d.close();
    };
    st.addEventListener('pointerup', up);
    st.addEventListener('pointercancel', up);
  }

  function open(btn) {
    opener = btn;
    base = btn.dataset.booklet;
    if (!ui) build();
    at = 0;
    document.documentElement.classList.add('hkb-lock');
    ui.d.showModal();
    layout();
    ui.next.focus({ preventScroll: true });
    PAGES.forEach((_, i) => { new Image().src = `${base}p${i + 1}.webp`; });
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-booklet]');
    if (b) open(b);
  });
})();
