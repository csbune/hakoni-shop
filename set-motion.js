// Original product clips are always opt-in, including when the system reduces decorative motion.
(() => {
  const toys = {starter: ['dino', 'Starter'], builder: ['shop', 'Builder']};
  const folder = 'assets/motion/v/', mediaVersion = '?v=20261219r4';
  const icons = {
    play: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
    running: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v4l2.5 1.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    reset: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M4 11a8 8 0 1 1 2.4 6.8M4 5v6h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  document.querySelectorAll('#setCardsGrid .hk-card').forEach(card => {
    const item = toys[card.dataset.card], carousel = card.querySelector('[data-carousel]');
    const slide = carousel && carousel.querySelector('.slide-toy');
    const poster = slide && slide.querySelector('img');
    if (!item || !poster) return;
    const [toy, name] = item;
    const video = document.createElement('video');
    video.muted = video.defaultMuted = video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('aria-hidden', 'true');
    video.preload = 'none';
    video.className = 'fx-vid';
    const media = 'card-' + toy + (toy === 'dino' ? '-r9' : '-kraft-r28');
    video.src = folder + media + '.mp4' + mediaVersion;
    poster.classList.add('fx-poster');
    poster.src = folder + media + (toy === 'shop' ? '-first.png' : '-first-white.jpg') + mediaVersion;
    slide.appendChild(video);

    const control = document.createElement('button');
    control.type = 'button';
    control.className = 'fx-tap';
    carousel.appendChild(control);
    const badge = document.createElement('span');
    badge.className = 'fx-badge';
    badge.setAttribute('aria-hidden', 'true');
    control.appendChild(badge);
    const status = document.createElement('span');
    status.className = 'fx-feedback';
    status.id = 'set-film-status-' + card.dataset.card;
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.setAttribute('aria-atomic', 'true');
    carousel.appendChild(status);
    control.setAttribute('aria-describedby', status.id);
    const retryText = 'เล่นคลิปไม่ได้ กดปุ่มเล่นเพื่อลองอีกครั้ง';
    const outside = () => carousel.classList.contains('is-slide-2') || card.classList.contains('is-flipped');
    let phase = 'idle', turn = 0, watchdog = 0, lastTime = -1, reload = false;
    function showAction(kind, words) {
      const label = words + ' · ชุด ' + name;
      badge.innerHTML = icons[kind];
      control.setAttribute('aria-label', label);
      control.title = label;
      control.setAttribute('aria-disabled', String(kind === 'running'));
    }
    function settle(message = '') {
      ++turn;
      clearTimeout(watchdog);
      phase = 'idle';
      video.pause();
      slide.classList.remove('fx-playing');
      carousel.classList.remove('busy');
      showAction('play', 'ดูของเล่นขยับ');
      status.textContent = message;
    }
    function fail() {
      reload = true;
      settle(retryText);
    }
    function arm(ms, id = turn) {
      clearTimeout(watchdog);
      watchdog = setTimeout(() => {
        if (id === turn && (phase === 'loading' || phase === 'playing')) fail();
      }, ms);
    }
    function play() {
      if (outside()) return;
      const id = ++turn;
      phase = 'loading';
      lastTime = -1;
      carousel.classList.add('busy');
      showAction('running', 'กำลังโหลดคลิป');
      status.textContent = 'กำลังโหลดคลิป…';
      arm(8500, id);
      try {
        if (reload || video.error) { video.load(); reload = false; }
        if (video.readyState > 0) video.currentTime = 0;
        Promise.resolve(video.play()).catch(() => { if (id === turn && phase !== 'idle') fail(); });
      } catch (_) {
        if (id === turn) fail();
      }
    }
    video.addEventListener('playing', () => {
      if (phase !== 'loading' && phase !== 'playing') { video.pause(); return; }
      if (outside()) { settle(); return; }
      phase = 'playing';
      slide.classList.add('fx-playing');
      carousel.classList.remove('busy');
      showAction('running', 'กำลังเล่นคลิป');
      status.textContent = '';
      arm(5000);
    });
    video.addEventListener('timeupdate', () => {
      if (phase !== 'playing' || video.currentTime <= lastTime) return;
      lastTime = video.currentTime;
      arm(5000);
    });
    video.addEventListener('ended', () => {
      if (phase !== 'playing' || outside()) return;
      clearTimeout(watchdog);
      phase = 'finished';
      showAction('reset', 'กลับภาพเริ่มต้น');
      status.textContent = '';
    });
    video.addEventListener('error', () => { if (phase !== 'idle') fail(); });
    const observer = new MutationObserver(() => { if (outside() && phase !== 'idle') settle(); });
    observer.observe(carousel, {attributes: true, attributeFilter: ['class']});
    observer.observe(card, {attributes: true, attributeFilter: ['class']});
    // A tap starts the clip; a swipe across the cards must not start it.
    let origin = null, dragged = false;
    control.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      origin = [event.pointerId, event.clientX, event.clientY];
      dragged = false;
    });
    carousel.addEventListener('pointermove', event => {
      if (origin && event.pointerId === origin[0] && Math.hypot(event.clientX - origin[1], event.clientY - origin[2]) > 12) dragged = true;
    }, {passive: true});
    carousel.addEventListener('pointerup', event => {
      if (!origin || event.pointerId !== origin[0]) return;
      dragged ||= Math.hypot(event.clientX - origin[1], event.clientY - origin[2]) > 12;
      origin = null;
    });
    carousel.addEventListener('pointercancel', () => { if (origin) dragged = true; origin = null; });
    control.addEventListener('click', event => {
      event.stopPropagation();
      if (event.detail !== 0 && dragged) { dragged = false; return; }
      if (phase === 'finished') settle();
      else if (phase === 'idle') play();
    });
    showAction('play', 'ดูของเล่นขยับ');
  });
})();

// Racer uses the approved r4 motion-lab model, not its earlier flat video.
(() => {
  const card=document.querySelector('#set-racer');
  const carousel=card?.querySelector('[data-carousel]'), slide=carousel?.querySelector('.slide-toy');
  const poster=slide?.querySelector('img');
  if(!poster)return;
  const media='assets/motion/v/card-truck-opening-zoom-v1';
  const icons={
    play:'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
    running:'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v4l2.5 1.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    reset:'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M4 11a8 8 0 1 1 2.4 6.8M4 5v6h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  poster.classList.add('fx-poster');
  // The matched gallery angle and fallback are both rendered from the same new Racer mesh.
  poster.addEventListener('error',()=>{poster.src='assets/motion/v/toy-truck-first.jpg?v=20261213n';},{once:true});
  poster.src=media+'-first.jpg';
  const view=document.createElement('div');
  view.className='racer-3d-view';view.setAttribute('aria-hidden','true');
  slide.append(view);
  const control=document.createElement('button'), badge=document.createElement('span'), status=document.createElement('span');
  control.type='button';control.className='fx-tap';
  badge.className='fx-badge';badge.setAttribute('aria-hidden','true');control.append(badge);
  status.className='fx-feedback';status.id='set-film-status-racer';
  status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true');
  control.setAttribute('aria-describedby',status.id);
  carousel.append(control,status);
  const busy=()=>phase==='loading'||phase==='playing';
  const outside=()=>carousel.classList.contains('is-slide-2')||card.classList.contains('is-flipped');
  let phase='idle',mode='',watchdog=0,turn=0,modulePromise=null,model=null,video=null,videoTime=-1;
  let videoGestureNeeded=false;
  function action(kind,words) {
    badge.innerHTML=icons[kind];
    const label=words+' · ชุด Racer';
    control.setAttribute('aria-label',label);
    control.setAttribute('title',label);
    control.setAttribute('aria-disabled',String(kind==='running'));
  }
  function settle(words='',release=false) {
    ++turn;phase='idle';mode='';
    clearTimeout(watchdog);
    // Restore the poster before touching an engine that might report a failure.
    slide.classList.remove('racer-3d-on','fx-playing');
    carousel.classList.remove('busy');
    if(video)video.pause();
    if(model){if(release){const active=model;model=null;active.destroy();}else model.reset();}
    action('play',videoGestureNeeded?'เล่นคลิปสำรอง':'ดูของเล่นขยับ');
    status.textContent=words;
  }
  function arm(ms) {
    const ticket=turn;
    clearTimeout(watchdog);
    watchdog=setTimeout(()=>{
      if(turn!==ticket||!busy())return;
      if(document.hidden){arm(ms);return;}
      if(mode==='model')fallback('เปิดเดโม 3 มิติไม่ได้ กำลังเปิดคลิปสำรอง');
      else fallbackBlocked();
    },ms);
  }
  function markPlaying(kind) {
    if(mode!==kind||phase!=='loading'||outside())return;
    phase='playing';
    slide.classList.add(kind==='model'?'racer-3d-on':'fx-playing');
    carousel.classList.remove('busy');
    action('running',kind==='model'?'กำลังเล่นเดโม 3 มิติ':'กำลังเล่นคลิปสำรอง');
    status.textContent=kind==='video'?'คลิปสำรอง':'';
    arm(5500);
  }
  function markFinished(kind) {
    if(mode!==kind||phase!=='playing'||outside())return;
    clearTimeout(watchdog);phase='finished';
    action('reset','กลับภาพเริ่มต้น');status.textContent='';
  }
  function fallbackBlocked() {
    if(mode!=='video'||!busy())return;
    videoGestureNeeded=true;settle('เล่นคลิปสำรองไม่ได้ แตะปุ่มเล่นเพื่อลองอีกครั้ง');
  }
  function getVideo() {
    if(video)return video;
    video=document.createElement('video');
    video.className='fx-vid';video.setAttribute('aria-hidden','true');
    video.defaultMuted=video.muted=video.playsInline=true;
    video.setAttribute('muted','');video.setAttribute('playsinline','');
    video.preload='none';video.src=media+'.mp4';slide.append(video);
    video.addEventListener('playing',()=>{
      if(mode!=='video'||!busy()||outside()){video.pause();return;}
      markPlaying('video');
    });
    video.addEventListener('timeupdate',()=>{
      if(mode!=='video'||phase!=='playing'||video.currentTime<=videoTime)return;
      videoTime=video.currentTime;arm(5500);
    });
    video.addEventListener('ended',()=>markFinished('video'));
    video.addEventListener('error',fallbackBlocked);
    return video;
  }
  function fallback(words) {
    if(outside()){settle('',true);return;}
    const ticket=++turn;
    if(model){const active=model;model=null;active.destroy();}
    phase='loading';mode='video';videoTime=-1;videoGestureNeeded=false;
    slide.classList.remove('racer-3d-on','fx-playing');carousel.classList.add('busy');
    action('running','กำลังโหลดคลิปสำรอง');status.textContent=words;
    arm(8500);
    try {
      const item=getVideo();
      if(item.error)item.load();
      if(item.readyState>0)item.currentTime=0;
      Promise.resolve(item.play()).catch(()=>{if(turn===ticket)fallbackBlocked();});
    } catch (_) { if(turn===ticket)fallbackBlocked(); }
  }
  function begin() {
    if(outside())return;
    if(videoGestureNeeded){fallback('กำลังเปิดคลิปสำรอง…');return;}
    const ticket=++turn;
    phase='loading';mode='model';carousel.classList.add('busy');
    action('running','กำลังโหลดเดโม 3 มิติ');status.textContent='กำลังโหลดเดโม 3 มิติ…';
    arm(9500);
    if(model){model.start();return;}
    const loading=modulePromise||=import('./racer-card-scene.js?v=20261224a');
    loading.then(({mountRacer})=>{
      if(ticket!==turn||phase!=='loading'||outside())return;
      const candidate=mountRacer(view,{
        started:()=>markPlaying('model'),
        progress:()=>{if(mode==='model'&&phase==='playing')arm(5500);},
        ended:()=>markFinished('model'),
        failed:()=>{if(mode==='model'&&busy())fallback('เปิดเดโม 3 มิติไม่ได้ กำลังเปิดคลิปสำรอง');}
      });
      model=candidate;
      if(ticket!==turn){model=null;candidate.destroy();return;}
      model.start();
    }).catch(()=>{
      if(modulePromise===loading)modulePromise=null;
      if(ticket===turn&&mode==='model'&&phase==='loading')
        fallback('เปิดเดโม 3 มิติไม่ได้ กำลังเปิดคลิปสำรอง');
    });
  }
  const galleryObserver=new MutationObserver(()=>{
    if(outside()&&(phase!=='idle'||model))settle('',true);
  });
  galleryObserver.observe(carousel,{attributes:true,attributeFilter:['class']});
  galleryObserver.observe(card,{attributes:true,attributeFilter:['class']});
  // Reuse the original swipe threshold; no pointer event is captured by the scene.
  let origin=null,dragged=false;
  control.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    origin=[event.pointerId,event.clientX,event.clientY];dragged=false;
  });
  carousel.addEventListener('pointermove',event=>{
    if(origin&&event.pointerId===origin[0]&&Math.hypot(event.clientX-origin[1],event.clientY-origin[2])>12)dragged=true;
  },{passive:true});
  carousel.addEventListener('pointerup',event=>{
    if(!origin||event.pointerId!==origin[0])return;
    dragged ||= Math.hypot(event.clientX-origin[1],event.clientY-origin[2])>12;origin=null;
  });
  carousel.addEventListener('pointercancel',()=>{if(origin)dragged=true;origin=null;});
  control.addEventListener('click',event=>{
    event.stopPropagation();
    if(event.detail!==0&&dragged){dragged=false;return;}
    if(phase==='finished')settle();
    else if(phase==='idle')begin();
  });
  action('play','ดูของเล่นขยับ');
})();
