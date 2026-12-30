// Nav border on scroll, reveal-on-scroll, screenshot carousel arrows and a zoomable lightbox.
(() => {
  const nav = document.querySelector('.nav');
  const onScroll = () => nav && nav.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Reveal
  const els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -10% 0px' });
    els.forEach((el) => io.observe(el));
  } else els.forEach((el) => el.classList.add('in'));

  // Home hero: each phone walks through its app. Before a screen changes, a "tap" shows where
  // you'd touch in the real app (data-tap="x%,y%" on the screen being left).
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.demo').forEach((demo, n) => {
    const shots = [...demo.querySelectorAll('.screens img')];
    const tap = demo.querySelector('.tap');
    const label = demo.querySelector('.demo-label');
    let i = 0;
    shots[0].classList.add('on');
    if (still || shots.length < 2) return;
    const step = () => {
      const cur = shots[i], next = shots[(i + 1) % shots.length], wrap = i === shots.length - 1;
      const go = () => {
        shots.forEach((s) => s.classList.remove('off', 'fade'));
        cur.classList.remove('on');
        cur.classList.add(wrap ? 'fade' : 'off');
        next.classList.add('on');
        label.textContent = next.dataset.label;
        i = (i + 1) % shots.length;
      };
      if (cur.dataset.tap) {
        const [x, y] = cur.dataset.tap.split(',');
        tap.style.left = `${x}%`; tap.style.top = `${y}%`;
        tap.classList.remove('show'); void tap.offsetWidth; tap.classList.add('show');
        setTimeout(go, 380);
      } else go();
    };
    setTimeout(() => setInterval(step, 2800), 1200 + n * 1400);
  });

  // Carousel arrows
  document.querySelectorAll('[data-carousel]').forEach((nav) => {
    const track = document.getElementById(nav.dataset.carousel);
    nav.querySelectorAll('button').forEach((b) =>
      b.addEventListener('click', () => track.scrollBy({ left: Number(b.dataset.dir) * 320, behavior: 'smooth' })));
  });

  // Lightbox
  const items = [...document.querySelectorAll('[data-zoom]')];
  if (!items.length) return;
  const lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.innerHTML = `
    <button class="lb-btn lb-close" aria-label="Close">✕</button>
    <button class="lb-btn lb-prev" aria-label="Previous">←</button>
    <figure><img alt=""><figcaption></figcaption></figure>
    <button class="lb-btn lb-next" aria-label="Next">→</button>`;
  document.body.append(lb);
  const fig = lb.querySelector('figure');
  const img = lb.querySelector('img');
  const cap = lb.querySelector('figcaption');
  let i = 0, last = null;

  const show = (n) => {
    i = (n + items.length) % items.length;
    fig.classList.remove('zoomed');
    img.src = items[i].dataset.zoom;
    img.alt = items[i].querySelector('img')?.alt || '';
    cap.textContent = items[i].dataset.caption || '';
  };
  const open = (n) => { last = document.activeElement; show(n); lb.classList.add('open'); document.body.style.overflow = 'hidden'; lb.querySelector('.lb-close').focus(); };
  const close = () => { lb.classList.remove('open'); document.body.style.overflow = ''; last && last.focus(); };

  items.forEach((el, n) => el.addEventListener('click', () => open(n)));
  lb.querySelector('.lb-close').addEventListener('click', close);
  lb.querySelector('.lb-prev').addEventListener('click', () => show(i - 1));
  lb.querySelector('.lb-next').addEventListener('click', () => show(i + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  img.addEventListener('click', (e) => {
    const r = img.getBoundingClientRect();
    fig.style.setProperty('--ox', `${((e.clientX - r.left) / r.width) * 100}%`);
    fig.style.setProperty('--oy', `${((e.clientY - r.top) / r.height) * 100}%`);
    fig.classList.toggle('zoomed');
  });
  addEventListener('keydown', (e) => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(i - 1);
    if (e.key === 'ArrowRight') show(i + 1);
  });
  let x0 = null;
  lb.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (x0 === null || fig.classList.contains('zoomed')) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1));
    x0 = null;
  });
})();

// Promo videos: load when in view, and play only the most visible one.
(() => {
  const players = [...document.querySelectorAll('.player')];
  if (!players.length) return;
  const auto = 'IntersectionObserver' in window
    && !matchMedia('(prefers-reduced-motion: reduce)').matches
    && !navigator.connection?.saveData;
  const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const PLAY = '<path d="M8 5.5v13l11-6.5z"/>';
  const PAUSE = '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>';
  const SPEAKER = '<path d="M4 9v6h4l5 4V5L8 9z"/>';
  const MUTED = SPEAKER + '<path class="line" d="m16 9.5 5 5m0-5-5 5"/>';
  const LOUD = SPEAKER + '<path class="line" d="M16 9a4.5 4.5 0 0 1 0 6m2.5-9a8.5 8.5 0 0 1 0 12"/>';
  const ratio = new Map();
  let chosen = null; // the player the visitor pressed play on

  const load = (v) => { if (!v.src) v.src = v.dataset.src; };
  const play = (v) => { load(v); v.play().catch(() => {}); };

  const pick = () => {
    if (chosen && ratio.get(chosen) === 0) chosen = null;
    let best = chosen;
    if (!best && auto) {
      let top = 0.5;
      players.forEach((p) => { if (!p.userPaused && ratio.get(p) > top) { best = p; top = ratio.get(p); } });
    }
    players.forEach((p) => {
      const v = p.querySelector('video');
      if (p === best) { if (v.paused) play(v); } else if (!v.paused) v.pause();
    });
  };

  players.forEach((p) => {
    const v = p.querySelector('video');
    const playBtn = p.querySelector('.p-play');
    const soundBtn = p.querySelector('.p-sound');
    const sync = () => {
      playBtn.innerHTML = icon(v.paused ? PLAY : PAUSE);
      playBtn.setAttribute('aria-label', v.paused ? 'Play video' : 'Pause video');
      soundBtn.innerHTML = icon(v.muted ? MUTED : LOUD);
      soundBtn.setAttribute('aria-label', 'Sound');
      soundBtn.setAttribute('aria-pressed', String(!v.muted));
    };
    ['play', 'pause', 'volumechange'].forEach((e) => v.addEventListener(e, sync));
    playBtn.addEventListener('click', () => {
      p.userPaused = !v.paused;
      chosen = v.paused ? p : null;
      if (chosen) players.forEach((o) => { if (o !== p) o.querySelector('video').pause(); });
      if (v.paused) play(v); else v.pause();
    });
    soundBtn.addEventListener('click', () => {
      v.muted = !v.muted;
      if (!v.muted) {
        chosen = p; p.userPaused = false;
        players.forEach((o) => { if (o !== p) { const w = o.querySelector('video'); w.pause(); w.muted = true; } });
        play(v);
      }
    });
    sync();
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => ratio.set(e.target.closest('.player'), e.isIntersecting ? e.intersectionRatio : 0));
      pick();
    }, { threshold: [0, 0.25, 0.5, 0.6, 0.75, 0.9, 1] });
    players.forEach((p) => io.observe(p.querySelector('video')));
  }
})();
