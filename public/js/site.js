// Gomu site — header, mascot, demo and scroll bits. No dependencies.

// Header: border after scrolling + mobile menu.
(function () {
  const header = document.querySelector('header.top');
  if (!header) return;
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const btn = header.querySelector('.hamburger');
  const menu = header.querySelector('.mobile-menu');
  if (!btn || !menu) return;
  const set = open => {
    menu.classList.toggle('open', open);
    btn.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  };
  btn.addEventListener('click', () => set(!menu.classList.contains('open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
})();

// Hero: 日本語 flips to "japanese" when tapped — and once by itself, so
// people know it can be.
(function () {
  const f = document.querySelector('.flip');
  if (!f) return;
  const set = on => { f.classList.toggle('on', on); f.setAttribute('aria-pressed', on ? 'true' : 'false'); };
  let touched = false;
  f.addEventListener('click', () => { touched = true; set(!f.classList.contains('on')); });
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setTimeout(() => { if (!touched) { set(true); setTimeout(() => { if (!touched) set(false); }, 1700); } }, 2200);
  }
})();

// Scrollspy for the pill nav (home page only: links that point at #ids).
(function () {
  const links = Array.from(document.querySelectorAll('.pillnav a[href^="#"], .mobile-menu a[href^="#"]'));
  const targets = [...new Set(links.map(a => a.getAttribute('href')))]
    .map(h => ({ h, el: document.querySelector(h) }))
    .filter(t => t.el);
  if (!targets.length) return;
  function update() {
    let cur = targets[0].h;
    for (const t of targets) if (t.el.getBoundingClientRect().top - 140 <= 0) cur = t.h;
    links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === cur));
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
})();

// Gomu the mascot: tap to squish (with sparkles), drag and it springs back.
const MOOD_IMG = {
  idle: '/img/gomu-hero.webp', celebrate: '/img/gomu-celebrate.webp', love: '/img/gomu-love.webp',
  surprised: '/img/gomu-surprised.webp', thinking: '/img/gomu-thinking.webp', sleepy: '/img/gomu-sleepy.webp',
  fired: '/img/gomu-fired.webp', sad: '/img/gomu-sad.webp', cry: '/img/gomu-cry.webp', builder: '/img/gomu-builder.webp',
};

function sparkle(g, n = 8) {
  const w = g.getBoundingClientRect().width;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
    const r = w * (0.42 + Math.random() * 0.12);
    const s = document.createElement('span');
    s.className = 'g-spark';
    s.textContent = '✦';
    s.style.setProperty('--dx', Math.cos(a) * r + 'px');
    s.style.setProperty('--dy', Math.sin(a) * r + 'px');
    g.appendChild(s);
    s.addEventListener('animationend', () => s.remove());
  }
}

function squish(g) {
  g.classList.remove('squish');
  void g.offsetWidth; // restart the animation
  g.classList.add('squish');
  sparkle(g);
}

function setMood(g, mood) {
  if (!MOOD_IMG[mood] || g.dataset.mood === mood) { squish(g); return; }
  const img = g.querySelector('.g-img');
  const next = new Image();
  next.src = MOOD_IMG[mood];
  const apply = () => {
    g.classList.add('swap');
    setTimeout(() => {
      img.src = next.src;
      g.dataset.mood = mood;
      g.classList.remove('swap');
      squish(g);
    }, 160);
  };
  next.decode ? next.decode().then(apply, apply) : (next.onload = apply);
}

document.querySelectorAll('.gomu:not(.still)').forEach(g => {
  const drag = g.querySelector('.g-drag');
  let sx = 0, sy = 0, t0 = 0, active = false;
  g.addEventListener('pointerdown', e => {
    active = true; sx = e.clientX; sy = e.clientY; t0 = Date.now();
    g.classList.add('dragging');
    g.setPointerCapture(e.pointerId);
  });
  g.addEventListener('pointermove', e => {
    if (!active) return;
    const lim = g.offsetWidth * 0.4;
    const dx = Math.max(-lim, Math.min(lim, (e.clientX - sx) * 0.6));
    const dy = Math.max(-lim, Math.min(lim, (e.clientY - sy) * 0.6));
    drag.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx * 0.08}deg)`;
  });
  const end = e => {
    if (!active) return;
    active = false;
    g.classList.remove('dragging');
    drag.style.transform = '';
    const tapped = Math.abs(e.clientX - sx) < 6 && Math.abs(e.clientY - sy) < 6 && Date.now() - t0 < 350;
    if (tapped) {
      // The hero Gomu cycles through a few happy reactions on each tap.
      if (g.dataset.say === 'hero') {
        const cycle = ['celebrate', 'love', 'surprised', 'idle'];
        const i = (cycle.indexOf(g.dataset.mood) + 1) % cycle.length;
        setMood(g, cycle[i]);
      } else squish(g);
    } else squish(g);
  };
  g.addEventListener('pointerup', end);
  g.addEventListener('pointercancel', end);
});

// "Meet Gomu" mood picker.
(function () {
  const g = document.getElementById('meet-gomu');
  if (!g) return;
  const label = document.querySelector('[data-mood-label]');
  document.querySelectorAll('.mood[data-set]').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('.mood[data-set]').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      setMood(g, b.dataset.set);
      if (label) label.textContent = 'Mood: ' + b.querySelector('.mono').textContent;
    });
  });
})();

// Feed demo: tap a subtitle word to see its reading and meaning.
document.querySelectorAll('[data-demo]').forEach(row => {
  const tip = row.closest('.screen').querySelector('[data-tip]');
  row.addEventListener('click', e => {
    const t = e.target.closest('.tok');
    if (!t || !tip) return;
    row.querySelectorAll('.tok').forEach(x => x.classList.toggle('on', x === t));
    tip.querySelector('b').textContent = t.querySelector('.k').textContent;
    tip.querySelector('span').textContent = t.dataset.r;
    tip.querySelector('.m').textContent = t.dataset.m;
  });
});

// Reveal sections as they scroll in.
(function () {
  const els = document.querySelectorAll('.rv');
  if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  els.forEach(e => io.observe(e));
})();

// Hero phone: a short real screen recording. Pause it while it's off
// screen, and leave it still for visitors who prefer reduced motion.
(function () {
  const v = document.querySelector('.hero-phone video');
  if (!v) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { v.removeAttribute('autoplay'); v.pause(); return; }
  new IntersectionObserver(es => { if (es[0].isIntersecting) { const p = v.play(); if (p) p.catch(() => {}); } else v.pause(); }).observe(v);
})();

// Gomu's flight: as you scroll down from the hero, the Gomu leaning on the
// iPhone launches, swooshes down the page on a curved path (spinning, in its
// arms-up pose, with after-images and speed lines) and lands beside the
// "How it works" phone with a squishy bounce. Scroll back up and it flies
// back. Tied to scroll position, so it costs nothing while you're still.
(function () {
  const from = document.querySelector('.hgomu');
  const to = document.querySelector('.story .sgomu');
  const story = document.querySelector('.story');
  if (!from || !to || !story) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const IDLE = '/img/gomu-hero.webp', FLY = '/img/gomu-celebrate.webp';
  new Image().src = FLY;
  const fly = document.createElement('div');
  fly.className = 'gomu-flyer';
  fly.setAttribute('aria-hidden', 'true');
  fly.innerHTML = '<i class="whoosh w1"></i><i class="whoosh w2"></i><i class="whoosh w3"></i>' +
    '<img class="trail t3" alt=""><img class="trail t2" alt=""><img class="trail t1" alt="">' +
    '<img class="main" alt="">';
  document.body.appendChild(fly);
  const imgs = Array.from(fly.querySelectorAll('img'));
  const main = fly.querySelector('.main');
  const trails = [fly.querySelector('.t1'), fly.querySelector('.t2'), fly.querySelector('.t3')];
  const lines = Array.from(fly.querySelectorAll('.whoosh'));
  let src = '';
  const setSrc = u => { if (u !== src) { src = u; imgs.forEach(i => { i.src = u; }); } };
  setSrc(IDLE);

  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let state = 'from', hist = [], raf = 0, lastP = 0;

  function place(el, x, y, w, rot, sx, sy, op) {
    el.style.width = el.style.height = w + 'px';
    el.style.opacity = op;
    el.style.transform = `translate(${x - w / 2}px, ${y - w / 2}px) rotate(${rot}deg) scale(${sx}, ${sy})`;
  }

  function frame() {
    raf = 0;
    const s0 = 30;
    const s1 = story.getBoundingClientRect().top + window.scrollY;   // where the phone pins
    const p = clamp((window.scrollY - s0) / Math.max(1, s1 - s0), 0, 1);

    if (p <= 0 || p >= 1) {
      const landed = p >= 1;
      fly.classList.remove('on');
      from.style.visibility = landed ? 'hidden' : '';
      to.style.visibility = landed ? '' : 'hidden';
      if (landed && state !== 'to' && typeof squish === 'function') squish(to);
      if (!landed && state === 'flying' && typeof squish === 'function') squish(from);
      state = landed ? 'to' : 'from';
      hist = [];
      lastP = p;
      return;
    }
    state = 'flying';
    from.style.visibility = 'hidden';
    to.style.visibility = 'hidden';
    fly.classList.add('on');

    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    // aim where the landing spot will sit once the panel pins (pinned at the
    // top of the screen), so Gomu never dives off-screen on the way
    const pinShift = story.getBoundingClientRect().top;
    const ax = a.left + a.width / 2, ay = a.top + a.height * .55;
    const bx = b.left + b.width / 2, by = b.top - pinShift + b.height * .55;
    const e = ease(p);
    // a swoosh: bow out to the side, then sweep in
    const side = window.innerWidth > 860 ? -1 : 1;
    const cx = (ax + bx) / 2 + side * Math.min(360, window.innerWidth * .28);
    const cy = (ay + by) / 2 - 40;
    const u = 1 - e;
    const x = u * u * ax + 2 * u * e * cx + e * e * bx;
    const y = u * u * ay + 2 * u * e * cy + e * e * by;
    const w = a.width + (b.width - a.width) * e;

    hist.unshift({ x, y });
    hist = hist.slice(0, 18);
    const old = hist[Math.min(4, hist.length - 1)];
    const vx = x - old.x, vy = y - old.y, speed = Math.hypot(vx, vy);
    const stretch = clamp(speed / 260, 0, .22);
    const rot = clamp(vx * .35, -24, 24) + clamp(-vy * .04, -6, 6);

    setSrc(p > .1 && p < .88 ? FLY : IDLE);
    place(main, x, y, w, rot, 1 - stretch * .6, 1 + stretch, 1);
    trails.forEach((t, k) => {
      const h = hist[Math.min((k + 1) * 4, hist.length - 1)];
      place(t, h.x, h.y, w * (1 - (k + 1) * .06), rot, 1, 1, speed > 2 ? (.3 - k * .09) : 0);
    });
    // speed lines behind, pointing back along the path
    const ang = Math.atan2(vy, vx) * 180 / Math.PI;
    lines.forEach((l, k) => {
      const len = clamp(speed * (2.2 - k * .4), 0, w * 1.6);
      const off = (k - 1) * w * .22;
      const nx = -Math.sin(ang * Math.PI / 180) * off, ny = Math.cos(ang * Math.PI / 180) * off;
      l.style.width = len + 'px';
      l.style.opacity = speed > 3 ? .75 - k * .18 : 0;
      l.style.transform = `translate(${x + nx - len}px, ${y + ny}px) rotate(${ang}deg)`;
    });
    lastP = p;
    // keep the trail settling for a moment after scrolling stops
    if (speed > .5) raf = requestAnimationFrame(frame);
  }
  const queue = () => { if (!raf) raf = requestAnimationFrame(frame); };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  queue();
})();

// "How it works": a pinned panel with a working copy of the app's feed.
// Scroll picks the scene:
//   0 clip 1 · 1 clip 2 · 2 clip 3 — 助けて is tapped as it's spoken
//   3 Save is tapped · 4 the word lands in your list · 5 quiz, answered right
// The clips are the app's N3 clips, played muted from the official YouTube
// uploads. YouTube draws its own icon over the picture whenever a player
// starts, seeks or pauses, so a clip you can see is only ever *playing*:
// each clip has two players, and the hidden one does any seeking a few
// seconds early, then they swap at the loop point.
(function () {
  const story = document.querySelector('.story');
  const dataEl = document.getElementById('clipdata');
  if (!story || !dataEl) return;
  const clips = JSON.parse(dataEl.textContent);
  const screen = story.querySelector('.screen.app');
  const track = story.querySelector('.feed-track');
  const steps = Array.from(story.querySelectorAll('.sstep'));
  const rail = story.querySelector('.srail i');
  const count = story.querySelector('.scount b');
  const tap = story.querySelector('.tapfx');
  const g = story.querySelector('.sgomu');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = 6;
  const STEP = [0, 0, 1, 2, 2, 3];
  const MOOD = ['idle', 'surprised', 'love', 'fired', 'builder', 'celebrate'];
  const TAP_SEG = 1, TAP_TOKEN = '助け';           // clip 3: なんで助けてくれるの？
  const CHROME_MS = 3600;                          // how long YouTube's icon lingers
  const LEAD = 5;                                  // seconds the spare starts early
  let scene = -1, near = false, timers = [], tapped = false, everTapped = false;

  const PUNCT = /^[!?！？。、,.…\-—\s]+$/;
  const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lineHTML = (seg, cls) => !seg ? `<div class="line ${cls}"></div>` :
    `<div class="line ${cls}">` + seg.t.map(([k, f, r], j) =>
      `<span class="tk${PUNCT.test(k) ? ' p' : ''}${k === TAP_TOKEN ? ' target' : ''}" data-j="${j}"><span class="f">${esc(f)}</span><span class="k">${esc(k)}</span><span class="r">${esc(r)}</span></span>`
    ).join('') + `</div>`;

  // Which word is being said — the app's own rule: the line's duration is
  // shared out by character count, punctuation gets none.
  function activeToken(seg, t) {
    const w = seg.t.map(([k]) => PUNCT.test(k) ? 0 : Math.max(k.length, 1));
    const total = w.reduce((x, y) => x + y, 0);
    const dur = seg.e - seg.s, el = t - seg.s;
    if (!total || dur <= 0 || el <= 0) return 0;
    let acc = 0;
    for (let j = 0; j < w.length; j++) { acc += w[j]; if (el <= acc / total * dur) return j; }
    for (let j = w.length - 1; j >= 0; j--) if (w[j]) return j;
    return 0;
  }
  const tapSeg = clips[2].segs[TAP_SEG];
  const tapIdx = tapSeg.t.findIndex(([k]) => k === TAP_TOKEN);
  const tapTime = (() => { // when 助け starts being said
    for (let t = tapSeg.s; t < tapSeg.e; t += 0.02) if (activeToken(tapSeg, t) === tapIdx) return t;
    return tapSeg.s;
  })();

  // ---- the three feed slides ----
  track.innerHTML = clips.map((c, i) => `
    <div class="slide${i === 0 ? ' cur' : ''}">
      <div class="feed-top"><div><b>${esc(c.title)}</b><span class="a-cap">${esc(c.ch)} · Watch on YouTube</span></div><span class="lvl">${c.lv}</span></div>
      <div class="vid" data-i="${i}"><div class="cover"></div><div class="vbtns"><i>♪</i><i>1×</i></div><div class="vprog"></div></div>
      <div class="subs2"><div class="cur-line">${lineHTML(c.segs[0], '')}</div><div class="sub-en">${esc(c.segs[0].en)}</div>${lineHTML(c.segs[1], 'dim')}</div>
      <span class="fab"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/></svg></span>
    </div>`).join('');
  const slides = Array.from(track.children);
  // All three clips sit in the same spot, the inactive ones transparent —
  // YouTube pauses a player that's off-screen, so a waiting clip can't be
  // parked below the visible one. The swipe is only animated while switching.
  let shownSlide = 0;
  const SWIPE = 'transform .8s cubic-bezier(.65,0,.25,1)';
  function placeSlides(f) {
    if (f === shownSlide) return;
    const dir = f > shownSlide ? 1 : -1, from = slides[shownSlide], to = slides[f];
    shownSlide = f;
    slides.forEach(sl => { if (sl !== from && sl !== to) { sl.classList.remove('cur', 'out'); sl.style.transition = 'none'; sl.style.transform = ''; } });
    to.style.transition = 'none';
    to.style.transform = `translateY(${dir * 100}%)`;
    to.classList.add('cur'); to.classList.remove('out');
    void to.offsetWidth;
    to.style.transition = SWIPE;
    to.style.transform = 'translateY(0)';
    from.classList.add('out');
    from.style.transition = SWIPE;
    from.style.transform = `translateY(${-dir * 100}%)`;
    setTimeout(() => { if (from !== slides[shownSlide]) { from.classList.remove('cur', 'out'); from.style.transition = 'none'; from.style.transform = ''; } }, 850);
  }
  const shown = clips.map(() => -1);

  function showSeg(i, k, t) {
    const c = clips[i], sl = slides[i];
    if (shown[i] !== k) {
      shown[i] = k;
      sl.querySelector('.cur-line').innerHTML = lineHTML(c.segs[k], '');
      sl.querySelector('.sub-en').textContent = c.segs[k].en;
      sl.querySelector('.line.dim').outerHTML = lineHTML(c.segs[k + 1], 'dim');
    }
    // karaoke: spoken words bright, the current one purple, the rest dimmed
    const seg = c.segs[k];
    const live = t >= seg.s - 0.05 && t <= seg.e + 0.4;
    const cur = live ? activeToken(seg, t) : (t > seg.e ? seg.t.length : -1);
    sl.querySelectorAll('.cur-line .tk').forEach((el, j) => {
      el.classList.toggle('cur', live && j === cur && !el.classList.contains('p'));
      el.classList.toggle('up', j > cur);
    });
  }
  const segAt = (c, t) => { let k = 0; c.segs.forEach((sg, j) => { if (sg.s <= t + 0.05) k = j; }); return k; };

  // ---- YouTube ----
  let apiState = 0; // 0 none, 1 loading, 2 ready
  function loadAPI() {
    if (apiState) return;
    apiState = 1;
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { apiState = 2; if (prev) prev(); };
    const sc = document.createElement('script');
    sc.src = 'https://www.youtube.com/iframe_api';
    sc.async = true;
    document.head.appendChild(sc);
  }
  // pairs[i] = { act: 0|1, p: [player, player] }
  const pairs = [];
  function makePlayer(i, k) {
    const c = clips[i];
    const box = document.createElement('div');
    box.className = 'yt';
    const host = document.createElement('div');
    box.appendChild(host);
    slides[i].querySelector('.vid').prepend(box);
    const pl = { box, ready: false, played: false, cleanAt: Infinity, rolling: false, p: null };
    pl.p = new YT.Player(host, {
      host: 'https://www.youtube-nocookie.com',
      videoId: c.yt,
      playerVars: { autoplay: k === 0 ? 1 : 0, mute: 1, controls: 0, playsinline: 1, rel: 0, modestbranding: 1, iv_load_policy: 3, disablekb: 1, fs: 0, start: Math.floor(c.a) },
      events: {
        onReady: () => { pl.p.mute(); pl.ready = true; },
        onStateChange: e => { if (e.data === 1 && !pl.played) { pl.played = true; pl.cleanAt = Math.max(isFinite(pl.cleanAt) ? pl.cleanAt : 0, Date.now() + CHROME_MS - 800); } },
      },
    });
    return pl;
  }
  function ensurePair(i) {
    if (apiState !== 2 || !clips[i]) return;
    if (!pairs[i]) pairs[i] = { act: 0, p: [makePlayer(i, 0), null] };
    const pr = pairs[i];
    if (!pr.p[1] && pr.p[0].ready) pr.p[1] = makePlayer(i, 1); // spare, once the first is up
  }
  const st = pl => { try { return pl.p.getPlayerState(); } catch (e) { return -1; } };
  const tm = pl => { try { return pl.p.getCurrentTime(); } catch (e) { return 0; } };
  const act = (pl, fn) => { try { fn(pl.p); pl.cleanAt = Date.now() + CHROME_MS; } catch (e) {} };

  const feedIdx = () => Math.min(Math.max(scene, 0), 2);
  const wanted = i => near && !reduce && (scene >= 3 ? i === 2 : Math.abs(i - feedIdx()) <= 1);
  // Clip 3, while still off-screen, idles in the five seconds before 助けて
  // so it arrives just before the line and you see it said; everything else
  // plays the app's own cut — stopping short of the YouTube video's last
  // frames, where YouTube would show its end screen.
  const windowOf = (i, pl) => {
    if (i === 2 && scene < 2 && !everTapped) return [tapTime - 4.0, tapTime - 0.3];
    let d = 0; try { d = pl.p.getDuration() || 0; } catch (e) {}
    return [clips[i].a, d ? Math.min(clips[i].b, d - 0.35) : clips[i].b];
  };
  let arrivedAt = 0;

  function reconcile() {
    if (apiState === 2 && near) { const f = feedIdx(); [f, f + 1, f - 1].forEach(ensurePair); }
    const now = Date.now();
    pairs.forEach((pr, i) => {
      if (!pr) return;
      const A = pr.p[pr.act], B = pr.p[1 - pr.act];
      const vid = slides[i].querySelector('.vid');
      if (!wanted(i)) {
        pr.p.forEach(pl => { if (pl && pl.ready && (st(pl) === 1 || st(pl) === 3)) act(pl, p => p.pauseVideo()); });
        return;
      }
      if (!A.ready) return;
      const [a, b] = windowOf(i, A);
      // the window changed (clip 3 came on screen): a spare lined up for the
      // old one is no use now
      const wk = a.toFixed(2) + ':' + b.toFixed(2);
      if (pr.win !== wk) { pr.win = wk; if (B && B.rolling) { B.rolling = false; act(B, p => p.pauseVideo()); } }
      let t = tm(A);
      const s = st(A);
      if (s !== 1 && s !== 3) act(A, p => p.playVideo());
      if (t < a - 1.5 || t > b + 0.5) {
        // window moved (scrolling back past clip 3): realign with the hidden
        // spare and switch once it's clean, rather than jumping on screen
        if (B && B.ready) { if (!B.rolling) { act(B, p => { p.seekTo(a, true); p.playVideo(); }); B.rolling = true; B.force = true; } }
        else { act(A, p => p.seekTo(a, true)); t = a; }
      } else if (B && B.ready && !B.rolling && t >= b - LEAD) {
        // spare starts early, so its icon is gone before it's needed
        const start = Math.max(0, a - (b - t));
        act(B, p => { p.seekTo(start, true); p.playVideo(); });
        B.rolling = true; B.force = false;
      }
      const atEnd = t >= b - 0.12 || s === 0;
      if (B && B.rolling && (B.force ? now >= B.cleanAt : atEnd)) {
        pr.act = 1 - pr.act; B.rolling = false;
        act(A, p => p.pauseVideo());
      } else if (atEnd && !(B && B.rolling)) act(A, p => p.seekTo(a, true));
      const V = pr.p[pr.act];
      pr.p.forEach(pl => { if (pl) pl.box.classList.toggle('on', pl === V && V.played && now >= V.cleanAt); });
      vid.classList.toggle('live', !!(V.played && now >= V.cleanAt));

      // progress bar + subtitles follow the visible player
      const vt = tm(V), c = clips[i];
      vid.querySelector('.vprog').style.setProperty('--p', Math.max(0, Math.min(100, (vt - c.a) / (c.b - c.a) * 100)) + '%');
      if (i === 2 && scene >= 2 && tapped) return;       // held on the tapped line
      showSeg(i, segAt(c, vt), vt);
      // clip 3 on screen: tap 助けて the moment it's said
      // (after the first time, it just replays a second after you arrive)
      if (i === 2 && scene === 2 && !tapped && now - arrivedAt > 900 && (everTapped ? now - arrivedAt > 1000 : segAt(c, vt) === TAP_SEG && vt >= tapTime)) doTap();
    });
  }
  setInterval(reconcile, 120);

  // ---- tap ripple ----
  function tapAt(el) {
    if (!el || !tap) return;
    const sr = screen.getBoundingClientRect(), r = el.getBoundingClientRect();
    tap.style.left = (r.left - sr.left + r.width / 2) + 'px';
    tap.style.top = (r.top - sr.top + r.height / 2) + 'px';
    tap.classList.remove('go'); void tap.offsetWidth; tap.classList.add('go');
  }
  const later = (ms, fn) => timers.push(setTimeout(fn, reduce ? 0 : ms));
  function doTap() {
    if (tapped) return;
    tapped = true; everTapped = true;
    showSeg(2, TAP_SEG, tapTime + 0.01);
    const el = slides[2].querySelector('.tk.target');
    if (el) el.classList.add('hit');
    tapAt(el && el.querySelector('.k'));
    later(380, () => { if (scene >= 2) screen.classList.add('carded'); });
  }

  function go(n) {
    if (n === scene) return;
    const prev = scene;
    scene = n;
    timers.forEach(clearTimeout); timers = [];
    screen.dataset.scene = n;
    placeSlides(feedIdx());

    if (n < 2) {
      tapped = false;
      screen.classList.remove('carded');
      const el = slides[2].querySelector('.tk.target'); if (el) el.classList.remove('hit');
    }
    if (n === 2) {
      if (prev < 2) arrivedAt = Date.now();
      screen.classList.toggle('carded', prev > 2 && tapped);
      // no YouTube (blocked/offline)? still show the tap
      later(5000, () => { if (scene === 2 && !tapped) doTap(); });
    }
    if (n >= 3) { if (!tapped) { tapped = true; showSeg(2, TAP_SEG, tapTime + 0.01); } screen.classList.add('carded'); }
    screen.classList.toggle('saved', n >= 4 || (n === 3 && prev > 3));
    screen.classList.remove('answered');
    if (n === 3 && prev < 4) later(700, () => { tapAt(screen.querySelector('.wcard2 .bm')); later(300, () => screen.classList.add('saved')); });
    if (n === 4) { const c = screen.querySelector('[data-count]'); c.textContent = '128'; later(700, () => { c.textContent = '129'; }); }
    if (n === 5) later(1000, () => { tapAt(screen.querySelector('.opt[data-right]')); later(300, () => screen.classList.add('answered')); });

    const stp = STEP[n];
    steps.forEach((s, j) => { s.classList.toggle('on', j === stp); s.classList.toggle('done', j < stp); });
    if (count) count.textContent = String(stp + 1).padStart(2, '0');
    if (g && typeof setMood === 'function') setMood(g, MOOD[n]);
    story.classList.toggle('past-first', n > 0);
    reconcile();
  }

  function update() {
    const r = story.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, -r.top / (r.height - window.innerHeight)));
    if (rail) rail.style.transform = `scaleY(${p})`;
    go(Math.min(N - 1, Math.floor(p * N * 0.999)));
  }

  steps.forEach((s, j) => {
    const b = s.querySelector('.sdot');
    if (!b) return;
    b.addEventListener('click', () => {
      const n = STEP.indexOf(j);
      const top = story.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + (story.offsetHeight - window.innerHeight) * ((n + 0.5) / N), behavior: 'smooth' });
    });
  });

  // Load YouTube a little before the section arrives; pause it when it leaves.
  new IntersectionObserver(es => {
    const vis = es[0].isIntersecting;
    if (vis) loadAPI();
    near = vis;
    reconcile();
  }, { rootMargin: '700px 0px' }).observe(story);

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

/* phones: show the download bar once the hero is passed, hide it at the Get-the-app section */
(function () {
  const bar = document.querySelector('.mbar');
  const hero = document.querySelector('.hero');
  const get = document.getElementById('get');
  if (!bar || !hero || !get) return;
  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const small = bar.querySelector('small');
  if (ios) small.textContent = 'On the App Store';
  else if (/Android/i.test(ua)) small.textContent = 'On Google Play';
  const update = () => {
    const past = hero.getBoundingClientRect().bottom < 80;
    const atGet = get.getBoundingClientRect().top < innerHeight;
    bar.classList.toggle('show', past && !atGet);
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
