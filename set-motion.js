// Set cards: tap the toy picture to play its motion once (spec: hakoni/web/shop-motion/SPEC.md)
(() => {
  const TOY = { starter: ['dino', 'starter'], builder: ['shop', 'builder'], racer: ['truck', 'racer'] };
  const V = 'assets/motion/v/', Q = '?v=20261213n', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICON = {
    play: '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
    box: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/></svg>' };
  const LABEL = { play: 'ดูของเล่นขยับ', box: 'ดูกล่องและเครื่องมือ', back: 'กลับไปดูของเล่น' };
  const firstVisit = !localStorage.getItem('hk-tap-hint');

  document.querySelectorAll('#setCardsGrid .hk-card').forEach(card => {
    const [toy, set] = TOY[card.dataset.card] || [];
    if (!toy) return;
    const car = card.querySelector('[data-carousel]'), slide = car.querySelector('.slide-toy');
    const v = document.createElement('video'); Object.assign(v, { muted: true, playsInline: true, preload: 'none', poster: V + `toy-${toy}-first.jpg` + Q });
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.src = V + `toy-${toy}.mp4` + Q; v.className = 'fx-vid';
    slide.querySelector('img').replaceWith(v);
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'fx-tap'; btn.innerHTML = ICON.play; btn.setAttribute('aria-label', LABEL.play + ' ชุด ' + set); car.appendChild(btn);
    let busy = false;
    const play = () => { if (busy) return; busy = true; car.classList.add('busy'); localStorage.setItem('hk-tap-hint', '1'); btn.classList.remove('hint');
      const done = () => { busy = false; car.classList.remove('busy'); };
      if (still) { done(); return; }
      v.currentTime = 0; v.onended = done; v.play().catch(done); };
    // on the toy picture a tap plays the motion; the box picture, dots and arrows keep switching as before
    car.addEventListener('click', e => { if (car.classList.contains('is-slide-2') || e.target.closest('[data-slide-to]')) return; e.stopImmediatePropagation(); play(); }, true);
    car.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !car.classList.contains('is-slide-2')) { e.preventDefault(); e.stopImmediatePropagation(); play(); } }, true);
    if (firstVisit) btn.classList.add('hint');
  });
})();
