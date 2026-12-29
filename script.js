// Highlights the current section in the menu, and draws the picture made of points.
// The site still works without this file; it only adds movement.
{
  const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const colors = [css('--text'), css('--sage'), css('--copper')];
  const canvas = document.getElementById('picture');
  const ctx = canvas.getContext('2d');
  const wide = matchMedia('(min-width: 941px)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const N = 4200;
  const R = Math.random;

  // ---- Shapes. Each returns [x, y, z, colour] for point i, roughly between -1 and 1. ----
  const onSphere = () => {
    const z = R() * 2 - 1, a = R() * 6.283, r = Math.sqrt(1 - z * z);
    return [r * Math.cos(a), r * Math.sin(a), z];
  };

  // Welcome: AI and business as two spheres, copper where they meet
  const GAP = .4, RAD = .62;
  const spheres = i => {
    if (i % 4 === 0) for (;;) {
      const p = [(R() - .5) * .5, (R() - .5) * 1.1, (R() - .5) * 1.1];
      const d = Math.hypot(Math.abs(p[0]) + GAP, p[1], p[2]);
      if (d < RAD) return [...p, 2];
    }
    const side = i % 4 === 1 || i % 8 === 2 ? -1 : 1, p = onSphere();
    return [p[0] * RAD + side * GAP, p[1] * RAD, p[2] * RAD, side > 0 ? 1 : 0];
  };

  // About: a small neural network. Points on the links keep moving forward.
  const nodes = [[4, .5], [7, .85], [7, .7], [3, .32]].map(([n, r], l) =>
    Array.from({length: n}, (_, k) => {
      const a = k / n * 6.283 + l * .5;
      return [-.88 + l * .587, Math.cos(a) * r * .94, Math.sin(a) * r * .94];
    }));
  const links = [];
  const network = i => {
    if (i % 5 < 2) {
      const all = nodes.flat(), k = i % all.length, p = onSphere();
      return [all[k][0] + p[0] * .065, all[k][1] + p[1] * .065, all[k][2] + p[2] * .065, k >= all.length - 3 ? 2 : 0];
    }
    const l = i % 3, pick = a => a[Math.floor(R() * a.length)];
    links.push({i, a: pick(nodes[l]), b: pick(nodes[l + 1]), u: R(), v: .05 + R() * .08});
    return [0, 0, 0, 1];
  };

  // Projects: a code symbol
  const letters = text => {
    const c = document.createElement('canvas'), g = c.getContext('2d', {willReadFrequently: true}), dots = [];
    c.width = 400; c.height = 240;
    g.font = '600 190px Geist, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 200, 124);
    const d = g.getImageData(0, 0, 400, 240).data;
    for (let y = 0; y < 240; y += 2) for (let x = 0; x < 400; x += 2) if (d[(y * 400 + x) * 4 + 3] > 128) dots.push([(x - 200) / 175, (120 - y) / 175]);
    return () => {
      const [x, y] = dots[Math.floor(R() * dots.length)];
      return [x, y, (R() - .5) * .22, Math.abs(x) < .3 ? 2 : 0];
    };
  };

  // Experience: 70 tiles, one for each ad
  const tiles = i => {
    const k = i % 70, col = k % 7, row = Math.floor(k / 7), s = .1;
    const edge = R() < .6, a = R() * 2 - 1, b = edge ? Math.sign(R() - .5) : R() * 2 - 1, flip = R() < .5;
    return [(col - 3) * .27 + (flip ? a : b) * s, (4.5 - row) * .2 + (flip ? b : a) * s * .72, 0, k * 37 % 11 === 0 ? 2 : k % 3 ? 1 : 0];
  };

  // Skills: rising bars
  const bars = i => {
    const k = Math.floor((Math.sqrt(1 + 63 * R()) - 1) / 7 * 6), h = .35 + k * .27, w = .115, f = Math.floor(R() * 5), a = R() * 2 - 1, b = R();
    const [x, y, z] = f === 4 ? [a * w, h, (b * 2 - 1) * w] : f % 2 ? [Math.sign(f - 2) * w, b * h, a * w] : [a * w, b * h, Math.sign(f - 1) * w];
    return [(k - 2.5) * .34 + x, y - .85, z, k === 5 ? 2 : k % 2];
  };

  // Resume: a page with headings and lines
  const page = i => {
    if (i % 5 === 0) {
      const t = R() * 2 - 1, flip = R() < .44, s = Math.sign(R() - .5);
      return flip ? [t * .68, s * .9, 0, 0] : [s * .68, t * .9, 0, 0];
    }
    const row = i % 14, head = row === 0 || row === 3 || row === 8;
    const len = row === 0 ? .55 : head ? .34 : [1, .82, .94, .6][row % 4];
    return [-.52 + R() * len * 1.04, .68 - row * .108 + (R() - .5) * (head ? .045 : .02), 0, head ? 2 : 1];
  };

  const order = ['home', 'about', 'projects', 'experience', 'skills', 'resume'];
  const makers = [spheres, network, letters('</>'), tiles, bars, page];
  const sway = [.6, .55, .4, .38, .55, .38];
  let shapes = makers.map(make => Array.from({length: N}, (_, i) => make(i)));
  document.fonts?.ready.then(() => { const m = letters('</>'); shapes[2] = shapes[2].map(() => m()); wake(); });

  // ---- Drawing ----
  const pts = shapes[0].map(p => ({x: p[0], y: p[1], z: p[2], k: .035 + R() * .06, s: .7 + R() * .7}));
  let now = 0, shape = 0, label = 1, w = 0, h = 0, seen = true, frame = 0, last = 0;
  const mouse = {x: -999, y: -999, tx: 0, ty: 0, ex: 0, ey: 0};

  const draw = snap => {
    const goal = shapes[shape], size = Math.min(w * .43, h * .43);
    if (shape === 1) for (const l of links) {
      l.u += l.v * .06; const back = l.u >= 1; l.u %= 1;
      const g = goal[l.i], p = pts[l.i];
      for (let n = 0; n < 3; n++) g[n] = l.a[n] + (l.b[n] - l.a[n]) * l.u;
      if (back && Math.hypot(p.x - l.b[0], p.y - l.b[1]) < .25) [p.x, p.y, p.z] = g;
    }
    mouse.ex += (mouse.tx - mouse.ex) * .06; mouse.ey += (mouse.ty - mouse.ey) * .06;
    const ay = Math.sin(now * .35) * sway[shape] + mouse.ex * .35, ax = .16 + Math.sin(now * .27) * .08 + mouse.ey * .2;
    const cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
    const project = (x, y, z) => {
      const x1 = x * cy + z * sy, z1 = z * cy - x * sy, y2 = y * cx - z1 * sx, z2 = z1 * cx + y * sx, f = 3.4 / (3.4 - z2);
      return [w / 2 + x1 * size * f, h / 2 - y2 * size * f, f, z2];
    };
    ctx.clearRect(0, 0, w, h);
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = colors[c];
      for (let i = 0; i < N; i++) {
        const g = goal[i]; if (g[3] !== c) continue;
        const p = pts[i], k = snap ? 1 : p.k;
        const wave = shape === 3 ? Math.sin(now * 1.1 + (i % 70 % 7) * .7 + Math.floor(i % 70 / 7) * .5) * .09 : 0;
        p.x += (g[0] - p.x) * k; p.y += (g[1] - p.y) * k; p.z += (g[2] + wave - p.z) * k;
        let [X, Y, f, z] = project(p.x, p.y, p.z);
        const dx = X - mouse.x, dy = Y - mouse.y, d = dx * dx + dy * dy;
        if (d < 8100) { const m = Math.sqrt(d) || 1, push = (1 - m / 90) * 26; X += dx / m * push; Y += dy / m * push; }
        ctx.globalAlpha = Math.max(.3, Math.min(1, .78 + z * .5));
        const r = p.s * f * Math.max(1.5, size / 135);
        ctx.fillRect(X - r / 2, Y - r / 2, r, r);
      }
    }
    label += ((shape === 0 ? 1 : 0) - label) * (snap ? 1 : .08);
    if (label > .02) {
      ctx.globalAlpha = label; ctx.fillStyle = colors[0]; ctx.textAlign = 'center';
      ctx.font = `500 ${Math.max(15, size * .07)}px Geist, system-ui, sans-serif`;
      for (const [t, s] of [['AI', -1], ['Business', 1]]) { const [X, Y] = project(s * GAP * 1.25, RAD + .12, 0); ctx.fillText(t, X, Y); }
    }
    ctx.globalAlpha = 1;
  };

  const tick = t => {
    frame = 0;
    if (!seen || document.hidden) return;
    now += Math.min(.05, (t - last) / 1000 || 0); last = t;
    draw(false);
    frame = requestAnimationFrame(tick);
  };
  const wake = () => { if (still.matches) draw(true); else if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };

  const resize = () => {
    const b = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    w = b.width; h = b.height; canvas.width = w * d; canvas.height = h * d;
    ctx.setTransform(d, 0, 0, d, 0, 0); wake();
  };
  const watchSize = new ResizeObserver(resize); watchSize.observe(canvas);

  // ---- Which section are we in? ----
  const menu = [...document.querySelectorAll('nav a')];
  const contact = document.getElementById('contact');
  const locate = () => {
    let at = 0;
    order.forEach((id, n) => { if (document.getElementById(id).getBoundingClientRect().top < innerHeight * .45) at = n; });
    for (const a of menu) a.hash === '#' + order[at] ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
    seen = wide.matches ? contact.getBoundingClientRect().top > 73 : canvas.getBoundingClientRect().bottom > 0;
    const next = wide.matches ? at : 0;
    if (next !== shape) { shape = next; if (still.matches) draw(true); }
    if (seen && !still.matches) wake();
  };
  addEventListener('scroll', locate, {passive: true});
  addEventListener('resize', locate);
  document.addEventListener('visibilitychange', wake);

  // ---- Pointer: points move aside, cards light up ----
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const b = canvas.getBoundingClientRect();
    mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top;
    mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1;
    const card = e.target.closest?.('.card');
    if (card) { const c = card.getBoundingClientRect(); card.style.setProperty('--x', e.clientX - c.left + 'px'); card.style.setProperty('--y', e.clientY - c.top + 'px'); }
  }, {passive: true});

  locate();
}
