(() => {
  'use strict';

  const DATA = window.PORTFOLIO_DATA;
  if (!DATA) return;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pt = { x: innerWidth / 2, y: innerHeight / 2 };
  addEventListener('pointerdown', e => { pt = { x: e.clientX, y: e.clientY }; }, true);

  /* Background PCB trace canvas (subtle crimson cursor reactivity from v1) */
  const pcb = $('#pcbBg');
  const pctx = pcb.getContext('2d');
  let pW = 0, pH = 0, trs = [], ptr = { x: -999, y: -999 }, pClk = 0, pLast = 0;
  function sizePcb() {
    pW = pcb.width = innerWidth; pH = pcb.height = innerHeight; trs = [];
    for (let i = 0; i < Math.max(7, Math.floor(pW / 165)); i++) {
      const a = Math.random() * pW | 0, b = Math.random() * pH | 0;
      const l = 60 + Math.random() * 120, m = 30 + Math.random() * 50, d = i % 2 ? 1 : -1;
      trs.push({ p: [[a, b], [a + l * d, b], [a + (l + m) * d, b + m], [a + (l + m) * d, b + m + l]], o: Math.random() });
    }
  }
  addEventListener('resize', sizePcb);
  addEventListener('pointermove', e => { ptr = { x: e.clientX, y: e.clientY }; }, { passive: true });
  sizePcb();
  function drawPcb(ms) {
    if (!paused) pClk += Math.min(50, ms - pLast) / 1000;
    pLast = ms;
    const cs = getComputedStyle(document.body);
    const lc = cs.getPropertyValue('--line').trim(), rc = cs.getPropertyValue('--red').trim();
    pctx.clearRect(0, 0, pW, pH);
    trs.forEach(t => {
      const near = t.p.some(p => Math.hypot(p[0] - ptr.x, p[1] - ptr.y) < 150);
      pctx.lineWidth = near ? 1.5 : 1.1;
      pctx.strokeStyle = near ? rc : lc;
      pctx.globalAlpha = near ? 0.55 : 0.22;
      pctx.beginPath(); t.p.forEach((p, i) => i ? pctx.lineTo(...p) : pctx.moveTo(...p)); pctx.stroke();
      [t.p[0], t.p[3]].forEach(p => { pctx.beginPath(); pctx.arc(p[0], p[1], 3, 0, 7); pctx.stroke(); });
      const f = ((t.o + pClk * 0.12) % 1) * 3, i = f | 0, k = f - i, A = t.p[i], B = t.p[i + 1];
      pctx.globalAlpha = near ? 0.95 : 0.6; pctx.fillStyle = rc;
      pctx.beginPath(); pctx.arc(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, 2.3, 0, 7); pctx.fill();
    });
    pctx.globalAlpha = 1;
    requestAnimationFrame(drawPcb);
  }
  requestAnimationFrame(drawPcb);

  /* Magnetic buttons & avatar 3D tilt + spotlight sheen */
  function bindMagnetic(el) {
    el.addEventListener('pointermove', e => {
      if (paused || e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.28}px`;
    });
    el.addEventListener('pointerleave', () => { el.style.translate = ''; });
  }
  $$('.btn, .nav-cta').forEach(bindMagnetic);

  const av = $('#avatarWrap');
  if (av) {
    av.onpointermove = e => {
      if (paused || e.pointerType !== 'mouse') return;
      const r = av.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      av.style.setProperty('--gx', `${x}px`); av.style.setProperty('--gy', `${y}px`);
      av.style.transform = `perspective(500px) rotateX(${(0.5 - y / r.height) * 14}deg) rotateY(${(x / r.width - 0.5) * 14}deg)`;
    };
    av.onpointerleave = () => { av.style.transform = ''; av.style.setProperty('--gx', '-120px'); };
  }

  const ICO = {
    'Python': 'python', 'C++': 'cplusplus', 'C': 'c', 'Java': 'java', 'Kotlin': 'kotlin',
    'Dart': 'dart', 'JavaScript': 'javascript', 'C#': 'csharp', 'FastAPI': 'fastapi',
    'Django': 'django', 'Flask': 'flask-original', 'Flutter': 'flutter',
    'Electron': 'electron-original', 'Node.js': 'nodejs', '.NET': 'dot-net',
    'OpenCV': 'opencv', 'PostgreSQL': 'postgresql', 'MySQL': 'mysql',
    'Firebase': 'firebase', 'Supabase': 'supabase', 'Arch Linux': 'archlinux',
    'Debian/Ubuntu': 'debian'
  };
  const iconHtml = n => {
    const k = ICO[n];
    if (!k) return `<i class="sk-ico" data-m="${esc(n.slice(0, 2).toUpperCase())}" aria-hidden="true"></i>`;
    return `<i class="sk-ico devicon-${k.includes('-original') ? k : k + '-plain'} colored" aria-hidden="true"></i>`;
  };

  /* Toast & resilient clipboard */
  let tt = 0;
  function toast(m) {
    const t = $('#toast');
    t.textContent = m;
    t.classList.add('on');
    clearTimeout(tt);
    tt = setTimeout(() => t.classList.remove('on'), 2000);
  }
  function copy(text, okMsg = 'Copied') {
    const fb = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0;top:-9999px';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        toast(ok ? okMsg : 'Select and copy manually');
      } catch {
        toast('Select and copy manually');
      }
    };
    navigator.clipboard && isSecureContext ? navigator.clipboard.writeText(text).then(() => toast(okMsg), fb) : fb();
  }

  /* Theme toggle with radial reveal */
  const themeBtn = $('#themeBtn');
  function setTheme(mode) {
    const m = mode === 'light' ? 'light' : 'dark';
    document.body.dataset.theme = m;
    themeBtn.setAttribute('aria-checked', String(m === 'dark'));
    $$('.nf-theme').forEach(el => { el.textContent = m; });
    try { localStorage.setItem('tl-theme', m); } catch {}
  }
  try { setTheme(localStorage.getItem('tl-theme') || 'dark'); } catch { setTheme('dark'); }

  function toggleTheme() {
    const next = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
    if (paused || !document.startViewTransition) { setTheme(next); return; }
    const r = themeBtn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(() => setTheme(next)).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] },
        { duration: 600, easing: 'cubic-bezier(0.65, 0, 0.25, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
  }
  themeBtn.onclick = toggleTheme;

  /* Scroll progress & scroll-spy nav */
  const navLine = $('#navLine');
  const navLinks = $$('.primary-nav a');
  const dockLinks = $$('.mobile-dock a');
  const secs = ['top', 'work', 'builds', 'stack', 'terminal', 'about', 'contact'];
  let activeSec = 'top';

  function placeLine(id) {
    const a = navLinks.find(x => x.dataset.nav === id);
    if (!a) { navLine.style.opacity = '0'; return; }
    navLine.style.opacity = '1';
    navLine.style.width = `${a.offsetWidth}px`;
    navLine.style.transform = `translateX(${a.offsetLeft}px)`;
  }
  function markNav(id) {
    activeSec = id;
    navLinks.forEach(a => a.dataset.nav === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    dockLinks.forEach(a => a.dataset.nav === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    placeLine(id);
  }
  addEventListener('scroll', () => {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    $('#scrollBar').style.transform = `scaleX(${Math.min(1, Math.max(0, scrollY / max))})`;
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 40) markNav('contact');
    else if (scrollY < 100) markNav('top');
  }, { passive: true });
  addEventListener('resize', () => placeLine(activeSec));

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      const hit = entries.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (hit) markNav(hit.target.id);
    }, { rootMargin: '-20% 0px -55% 0px', threshold: [0.05, 0.25, 0.5] });
    secs.forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });
  }
  const jumpTo = id => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: paused ? 'auto' : 'smooth', block: 'start' });
  };

  /* Hero portrait & quick project rows */
  $('#heroPhoto').src = DATA.profile.photo;
  $('#heroProjectRows').innerHTML = DATA.projects.map((p, i) => `
    <button type="button" class="ch-row" data-open-lab="${esc(p.id)}">
      <div><b>${esc(p.n)}</b><small>${esc(p.k)}</small></div>
      <span>0${i + 1} Open ↗</span>
    </button>
  `).join('');

  /* =====================================================================
     SCROLL-LINKED 3D PC ASSEMBLY (THE CORE SIGNATURE)
     ===================================================================== */
  const bx = (c, x, y, w, h, d, t = '') => `<div class="rig-bx ${c}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;--d:${d}px"><b>${t}</b><i></i><i></i><i></i><i></i></div>`;
  const PARTS = [
    { key: 'Board', name: 'Mainboard', html: bx('base', 0, 0, 260, 290, 10) },
    { key: 'CPU', name: 'Processor', html: bx('chip', 78, 62, 82, 82, 22, 'TL') + bx('sink', 78, 12, 82, 34, 26) + bx('sink', 20, 62, 40, 92, 30) },
    { key: 'RAM', name: 'Memory', html: [0, 1, 2, 3].map(i => bx('sink', 180 + i * 17, 30, 8, 150, 38)).join('') },
    { key: 'GPUs', name: 'Graphics cards', html: DATA.projects.map((p, i) => bx('gpu', 24, 144 + i * 32, 212, 12, Math.max(20, 28 - i * 2), esc(p.id === 'shuni' ? 'Shuni' : p.n))).join('') },
    { key: 'Cool', name: 'Cooling', html: bx('sink', 90, 74, 58, 58, 62) },
    { key: 'Ports', name: 'Ports', html: bx('', 8, 12, 26, 42, 34) + bx('', 226, 196, 24, 84, 20) }
  ];
  const rigModel = $('#rigModel'), rigStage = $('#rigStage');
  rigModel.innerHTML = PARTS.map(p => `<div class="rig-pt">${p.html}</div>`).join('');
  const rigPts = $$('.rig-pt', rigModel);
  const chs = $$('.ch');
  const stageRail = $('#stageRail');
  stageRail.innerHTML = PARTS.map((p, i) => `<button type="button" data-rail="${i}"><i></i><span>${p.key}</span></button>`).join('');

  // Map 4 compact chapters onto 6 PC parts (Ch0 locks Mainboard + CPU right under the name!)
  const lv = PARTS.map((_, i) => (i <= 1 ? 1 : 0));
  let exploded = false, thermal = false, spin = 0, spinVel = 0, rz = -40, fit = 0, drag = null, moved = false, hoverPart = null, lastUi = -1;

  const chJumpTargets = [0, 0, 1, 2, 3, 3];
  $$('[data-rail]').forEach(b => {
    const i = +b.dataset.rail;
    b.onclick = () => chs[chJumpTargets[i]].scrollIntoView({ behavior: paused ? 'auto' : 'smooth', block: 'center' });
    b.onpointerenter = () => { hoverPart = i; };
    b.onpointerleave = () => { hoverPart = null; };
  });
  rigPts.forEach((el, i) => {
    el.onpointerenter = () => { hoverPart = i; };
    el.onpointerleave = () => { hoverPart = null; };
    el.onclick = () => {
      if (moved) return;
      if (i === 0 || i === 3) jumpTo('work');
      else if (i === 1) jumpTo('about');
      else if (i === 2) jumpTo('stack');
      else if (i === 4) jumpTo('builds');
      else jumpTo('contact');
    };
  });

  $('#explodeBtn').onclick = e => {
    exploded = !exploded;
    e.currentTarget.setAttribute('aria-pressed', String(exploded));
    e.currentTarget.textContent = exploded ? 'Reassemble' : 'Explode';
  };
  $('#thermalBtn').onclick = e => {
    thermal = !thermal;
    e.currentTarget.setAttribute('aria-pressed', String(thermal));
    rigStage.classList.toggle('thermal', thermal);
  };

  rigStage.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    drag = { x: e.clientX, s: spin, lx: e.clientX, lt: performance.now() };
    spinVel = 0; moved = false;
  });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const now = performance.now(), dt = Math.max(8, now - drag.lt);
    const dx = e.clientX - drag.lx, d = e.clientX - drag.x;
    if (Math.abs(d) > 6) moved = true;
    spin = drag.s + d * 0.36;
    spinVel = (dx * 0.36) / (dt / 16.67);
    drag.lx = e.clientX; drag.lt = now;
  }, { passive: true });
  addEventListener('pointerup', () => { drag = null; });
  addEventListener('pointercancel', () => { drag = null; });

  const offs = [[0, 0], [0, -14], [30, -18], [0, 16], [16, -6], [20, 14]];
  function frameRig() {
    requestAnimationFrame(frameRig);
    if (!paused && !drag && Math.abs(spinVel) > 0.01) { spin += spinVel; spinVel *= 0.94; }
    else if (!drag) spinVel = 0;

    const topSec = $('#top').getBoundingClientRect();
    if (topSec.bottom < -120) return;

    const H = innerHeight;
    let activeCh = 0;
    const chProg = chs.map((c, i) => {
      const r = c.getBoundingClientRect();
      if (r.top < H * 0.62) activeCh = i;
      return Math.max(0, Math.min(1, (H * 0.92 - r.top) / (H * 0.45)));
    });
    // Map scroll progress across 4 chapters (Board + CPU start assembled)
    const goals = [1, 1, chProg[1], chProg[2], Math.max(0, (chProg[2] - 0.35) / 0.65), chProg[3]];
    let all = 0;
    for (let i = 2; i < 6; i++) {
      const g = exploded || paused ? 1 : goals[i];
      lv[i] += (g - lv[i]) * (exploded || paused ? 1 : 0.1);
      all += lv[i];
    }

    chs.forEach((c, i) => c.classList.toggle('dim', !paused && i !== activeCh));

    const stageIdx = hoverPart !== null ? hoverPart
      : activeCh === 0 ? 1 : activeCh === 1 ? 2 : activeCh === 2 ? 3 : 5;
    if (stageIdx !== lastUi) {
      lastUi = stageIdx;
      $('#rigStageLabel').textContent = `0${stageIdx + 1} / 06 — ${PARTS[stageIdx].name}`;
      $('#rigAngleLabel').textContent = stageIdx === 0 && !moved ? '↓ Scroll to assemble' : 'Drag to spin';
      $('#rigActiveName').textContent = PARTS[stageIdx].name;
      $$('[data-rail]').forEach((b, j) => {
        b.classList.toggle('current', j === stageIdx);
        b.classList.toggle('done', j <= stageIdx);
      });
    }

    const W = rigStage.clientWidth, Hs = rigStage.clientHeight;
    const compact = W < 620;
    const want = Math.min(W / (compact ? 360 : 410), (Hs - (compact ? 64 : 150)) / 360, 1.38);
    fit += (want - fit) * (fit ? 0.12 : 1);

    const targetRz = (exploded ? -28 : -40) + all * 9 + spin;
    rz += (targetRz - rz) * (paused ? 1 : 0.09);
    rigModel.style.transform = `scale3d(${fit},${fit},${fit}) rotateX(${exploded ? 50 : 56 - stageIdx * 1.4}deg) rotateZ(${rz}deg)`;

    const done = lv[5] > 0.9 && !exploded;
    rigStage.classList.toggle('on', done);

    rigPts.forEach((el, i) => {
      const up = 1 - lv[i];
      const o = offs[i];
      const z = i === 0 ? 0 : exploded ? i * 26 : up * up * 220 + (i === stageIdx && !done ? 10 : 0);
      const tx = exploded ? o[0] * 0.55 : o[0] * up;
      const ty = exploded ? o[1] * 0.55 : o[1] * up;
      el.style.transform = `translate3d(${tx}px,${ty}px,${z}px)`;
      el.style.visibility = !exploded && up > 0.97 ? 'hidden' : 'visible';
      $$('.rig-bx', el).forEach(b => b.classList.toggle('lit', hoverPart !== null ? i === hoverPart : i === stageIdx && i > 0));
    });
  }
  requestAnimationFrame(frameRig);

  /* =====================================================================
     SELECTED WORK — BOLD INDEX + GRID + LIVE LABS
     ===================================================================== */
  const fanSvg = x => `<circle class="dim" cx="${x}" cy="60" r="34"/><g class="spin">${[0, 72, 144, 216, 288].map(r => `<path transform="rotate(${r} ${x} 60)" d="M${x} 60q18-6 12-26"/>`).join('')}</g><circle class="fill" cx="${x}" cy="60" r="7"/>`;
  const VIZ = {
    chinho: `<path class="dim" d="M24 60h72M224 60h72"/><path d="M126 32v-14h16M194 32v-14h-16M126 88v14h16M194 88v14h-16"/><ellipse cx="160" cy="60" rx="22" ry="30"/><path d="M150 54h4M166 54h4M152 73q8 6 16 0"/><path class="scan" d="M116 20h88"/>`,
    vendy: fanSvg(72) + fanSvg(160) + fanSvg(248),
    shuni: `<path class="dim" d="M20 60h280"/><path class="wire" d="M22 60q12-32 24 0t24 0t24 0t24 0t24 0"/><rect x="174" y="30" width="60" height="60" rx="8"/><path d="M188 46a13 13 0 0 1 24 0v14M196 60v14M204 60v14"/><path class="fill" d="M250 42l9 9-9 9-9-9z"/>`,
    airgap: `<rect x="30" y="40" width="64" height="40" rx="6"/><rect x="226" y="40" width="64" height="40" rx="6"/><path class="wire cut" d="M94 60h132"/><g class="snap"><path class="dim" d="M94 60h44M182 60h44"/><path d="M148 48l24 24M172 48l-24 24"/></g><circle class="fill" cx="46" cy="54" r="4"/><circle class="fill" cx="242" cy="54" r="4"/>`
  };
  const svgOf = id => `<svg class="p-viz" viewBox="0 0 320 120" aria-hidden="true">${VIZ[id] || ''}</svg>`;

  let pFilter = 'all', pView = 'row', previewId = DATA.projects[0].id;
  $('#projectFilters').innerHTML = [['all', 'All'], ['ai', 'AI'], ['sec', 'Security'], ['app', 'Apps'], ['hw', 'Hardware']]
    .map(([k, l], i) => `<button type="button" class="pill" data-pf="${k}" aria-pressed="${i === 0}">${l}</button>`).join('');

  function renderPreview(p) {
    if (!p) { $('#indexPreview').innerHTML = ''; return; }
    $('#indexPreview').innerHTML = `
      ${svgOf(p.id)}
      <h3>${esc(p.n)}</h3>
      <p>${esc(p.d)}</p>
      <div class="preview-tags">${esc(p.t.join(' · '))}</div>
      <div class="preview-actions">
        <button type="button" class="btn btn-red btn-sm" data-open-lab="${esc(p.id)}">Open lab ↗</button>
        <button type="button" class="btn btn-line btn-sm" data-open-lab="${esc(p.id)}" data-lab-tab="arch">Architecture</button>
        ${(p.links || []).map(([l, u]) => `<a class="ext-link" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(l.replace('Visit live ', '').replace('Download latest ', '').replace(' on GitHub', ''))} ↗</a>`).join('')}
      </div>
    `;
  }

  function renderWork() {
    const items = pFilter === 'all' ? DATA.projects : DATA.projects.filter(p => p.c.split(' ').includes(pFilter));
    if (!items.some(p => p.id === previewId) && items[0]) previewId = items[0].id;

    $('#indexRows').innerHTML = items.map(p => `
      <button type="button" class="idx-row ${p.id === previewId ? 'active' : ''}" data-idx="${esc(p.id)}">
        <span class="idx-num">0${DATA.projects.indexOf(p) + 1}</span>
        <span>
          <span class="idx-title">${esc(p.n)}</span>
          <span class="idx-meta">${esc(p.k)} · ${esc(p.w)}</span>
        </span>
        <span class="idx-circle" aria-hidden="true">↗</span>
      </button>
    `).join('');

    $$('.idx-row').forEach(row => {
      const id = row.dataset.idx;
      const activate = () => {
        previewId = id;
        $$('.idx-row').forEach(r => r.classList.toggle('active', r.dataset.idx === id));
        renderPreview(DATA.projects.find(p => p.id === id));
      };
      row.onpointerenter = activate;
      row.onfocus = activate;
      row.onclick = () => openLab(id, 'lab');
    });

    renderPreview(DATA.projects.find(p => p.id === previewId) || items[0]);

    $('#workGrid').innerHTML = items.map(p => `
      <article class="p-card">
        ${svgOf(p.id)}
        <div class="p-card-top"><b>0${DATA.projects.indexOf(p) + 1}</b><span>${esc(p.w)}</span></div>
        <h3>${esc(p.n)}</h3>
        <p>${esc(p.d)}</p>
        <div class="p-card-foot">
          <button type="button" class="btn btn-red btn-sm" data-open-lab="${esc(p.id)}">Open lab ↗</button>
          <button type="button" class="btn btn-line btn-sm" data-open-lab="${esc(p.id)}" data-lab-tab="arch">Architecture</button>
          ${(p.links || []).map(([l, u]) => `<a class="ext-link" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(l.replace('Visit live ', '').replace('Download latest ', '').replace(' on GitHub', ''))} ↗</a>`).join('')}
        </div>
      </article>
    `).join('');

    $('#workIndex').hidden = pView !== 'row';
    $('#workGrid').hidden = pView !== 'grid';

    // Mouse-reactive 3D tilt + spotlight on grid project cards
    $$('#workGrid .p-card').forEach(c => {
      c.onpointermove = e => {
        const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        c.style.setProperty('--mx', `${x}px`); c.style.setProperty('--my', `${y}px`);
        if (!paused && e.pointerType === 'mouse') {
          c.style.transform = `perspective(800px) rotateX(${(0.5 - y / r.height) * 5.5}deg) rotateY(${(x / r.width - 0.5) * 5.5}deg)`;
        }
      };
      c.onpointerleave = () => { c.style.transform = ''; c.style.setProperty('--mx', '-300px'); };
    });
    $$('#workGrid .btn, #indexPreview .btn').forEach(bindMagnetic);
  }

  $$('[data-pf]').forEach(b => b.onclick = () => {
    pFilter = b.dataset.pf;
    $$('[data-pf]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    renderWork();
  });
  $$('[data-view]').forEach(b => b.onclick = () => {
    pView = b.dataset.view;
    $$('[data-view]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    renderWork();
  });
  renderWork();

  /* Interactive Lab Modal (<dialog>) */
  const DEMO = {
    chinho(el) {
      el.innerHTML = `<h4>Face codes</h4><small>Logistic chaotic map method with sample numbers and a demo key.</small><input type="range" id="diffS" min="0" max="90" value="20" aria-label="Angle difference"><div class="grids"><div><div class="bits" id="b0"></div>Stored</div><div><div class="bits" id="b1"></div>New scan</div></div><p id="cRes" style="font:600 13px var(--font-mono);margin-bottom:10px"></p><button type="button" class="btn btn-red btn-sm" id="rekeyB" aria-pressed="false">Replace key</button>`;
      const matrix = x => {
        const r = 3.99999, next = () => (x = r * x * (1 - x));
        for (let i = 0; i < 1000; i++) next();
        const Q = [];
        for (let j = 0; j < 128; j++) {
          const c = Array.from({ length: 256 }, () => next() - 0.5);
          for (const q of Q) { let d = 0; for (let i = 0; i < 256; i++) d += c[i] * q[i]; for (let i = 0; i < 256; i++) c[i] -= d * q[i]; }
          const n = Math.hypot(...c); Q.push(c.map(v => v / n));
        }
        return Q;
      };
      let z = 0.123;
      const rnd = () => { z = 3.99 * z * (1 - z); return z - 0.5; };
      const unit = v => { const n = Math.hypot(...v); return v.map(a => a / n); };
      const face = unit(Array.from({ length: 128 }, rnd));
      let o = Array.from({ length: 128 }, rnd);
      const d = o.reduce((s, v, i) => s + v * face[i], 0);
      o = unit(o.map((v, i) => v - d * face[i]));
      const code = (Q, v) => Array.from({ length: 256 }, (_, i) => Q.reduce((s, c, j) => s + c[i] * v[j], 0) >= 0);
      const K = [matrix(0.27182818), matrix(0.57721566)], stored = code(K[0], face);
      let k = 0;
      const up = () => {
        const a = (+$('#diffS', el).value * Math.PI) / 180;
        const B = code(K[k], face.map((v, i) => v * Math.cos(a) + o[i] * Math.sin(a)));
        const sim = 1 - B.filter((v, i) => v !== stored[i]).length / 256;
        $('#b0', el).innerHTML = stored.map((v, i) => `<i class="${v ? 'one' : ''}"></i>`).join('');
        $('#b1', el).innerHTML = B.map((v, i) => `<i class="${v ? 'one' : ''} ${v !== stored[i] ? 'diff' : ''}"></i>`).join('');
        $('#cRes', el).textContent = `${(sim * 100).toFixed(1)}% similar — ${sim >= 0.7 ? 'accepted' : 'rejected'}${k ? ' (key replaced)' : ''}.`;
      };
      $('#diffS', el).oninput = up;
      $('#rekeyB', el).onclick = e => { k = 1 - k; e.currentTarget.textContent = k ? 'Restore key' : 'Replace key'; up(); };
      up();
    },
    airgap(el) {
      el.innerHTML = `<h4>Fake attack</h4><small>Simulation only. Nothing on your device is touched.</small><div class="net-diagram"><span>VM</span><i></i><span>Network</span></div><div class="threat-bar"><b></b></div><div class="sim-log">Waiting. VM is connected.</div><button type="button" class="btn btn-red btn-sm" id="atkB">Run fake attack</button>`;
      const net = $('.net-diagram', el), log = $('.sim-log', el), bar = $('.threat-bar b', el), btn = $('#atkB', el);
      btn.onclick = () => {
        btn.disabled = true; net.className = 'net-diagram'; log.textContent = ''; bar.style.width = '5%';
        [['Sysmon: unknown process started', 20], ['Sysmon: rapid file writes', 48], ['Sysmon: extensions changing', 74], ['ONNX: ransomware likely (94%)', 94, 'bad'], ['VBoxManage: network cut', 94, 'bad cutoff'], ['Dashboard: VM isolated', 94, 'bad cutoff']]
          .forEach(([t, v, c], i, all) => setTimeout(() => { log.textContent += (i ? '\n' : '') + t; bar.style.width = `${v}%`; if (c) net.className = `net-diagram ${c}`; if (i === all.length - 1) { btn.disabled = false; btn.textContent = 'Run again'; } }, 400 + i * 680));
      };
    },
    vendy(el) {
      el.innerHTML = `<h4>Fan curve</h4><small>Drag the dots, then slide temperature.</small><svg class="curve-svg" viewBox="0 0 320 160"></svg><input type="range" id="tmpS" min="30" max="90" value="55"><div class="fan-row"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" style="opacity:0.3"/><g id="fBl">${[0, 72, 144, 216, 288].map(r => `<path transform="rotate(${r} 50 50)" d="M50 50q26-9 17-37"/>`).join('')}</g></svg><p id="fOut" style="font:600 13.5px var(--font-mono)"></p></div>`;
      const svg = $('.curve-svg', el), T = [30, 50, 70, 90], S = [20, 38, 68, 100], X = t => 20 + (t - 30) * 280 / 60, Y = v => 144 - v * 1.28;
      let held = -1, rpm = 0, ang = 0, last = 0;
      svg.innerHTML = `<path id="ln" fill="none" stroke="var(--red)" stroke-width="3"/><path id="nw" stroke="var(--mut)" stroke-dasharray="4 5"/>${T.map((t, i) => `<circle class="pt_" data-i="${i}" r="10" cx="${X(t)}" tabindex="0"/>`).join('')}`;
      const up = () => {
        const t = +$('#tmpS', el).value, i = Math.min(2, Math.floor((t - 30) / 20));
        rpm = S[i] + (S[i + 1] - S[i]) * (t - T[i]) / 20;
        $('#ln', svg).setAttribute('d', 'M' + T.map((v, k) => `${X(v)} ${Y(S[k])}`).join('L'));
        $('#nw', svg).setAttribute('d', `M${X(t)} 10V148`);
        $$('.pt_', svg).forEach((c, k) => c.setAttribute('cy', Y(S[k])));
        $('#fOut', el).textContent = `${t}°C: ${Math.round(rpm)}%`;
      };
      $$('.pt_', svg).forEach(c => {
        const i = +c.dataset.i;
        c.onpointerdown = e => { held = i; c.setPointerCapture(e.pointerId); };
        c.onpointermove = e => { if (held !== i) return; const r = svg.getBoundingClientRect(); S[i] = Math.max(0, Math.min(100, (144 - (e.clientY - r.top) * 160 / r.height) / 1.28)); up(); };
        c.onpointerup = c.onpointercancel = () => { held = -1; };
      });
      $('#tmpS', el).oninput = up; up();
      const bl = $('#fBl', el);
      const sp = ms => { if (!el.isConnected || !el.closest('dialog')?.open) return; if (!paused) ang += Math.min(50, ms - last) * rpm * 0.006; last = ms; bl.setAttribute('transform', `rotate(${ang} 50 50)`); requestAnimationFrame(sp); };
      requestAnimationFrame(sp);
    },
    shuni(el) {
      el.innerHTML = `<div class="sh-tabs"><button type="button" data-st="pipe" aria-pressed="true">Call pipeline</button><button type="button" data-st="pin" aria-pressed="false">Invisible PIN</button></div><div data-sp="pipe"><div class="sh-call"><div class="sh-call-top"><span data-shs>READY</span><b data-shc>00:00</b></div><canvas class="sh-wave" width="520" height="90"></canvas><div class="sh-call-actions"><button type="button" class="btn btn-red btn-sm" data-shn>Incoming call</button><button type="button" class="btn btn-dark-line btn-sm" data-she disabled>End &amp; save</button></div></div><div class="sh-pipe">${['Telecom', 'Shizuku', 'VOICE_CALL', 'Opus', 'SQLite', 'Archive'].map((x, i) => `<div class="sh-node" data-n="${i}"><small>0${i + 1}</small>${x}</div>`).join('')}</div><div class="sh-controls"><div><label>Bitrate <b data-rl>32 kbps</b></label><input type="range" id="sr" min="8" max="32" step="8" value="32"><label>Minutes <b data-ml>10 min</b></label><input type="range" id="sm" min="2" max="60" step="2" value="10"><p data-sz style="font:12px var(--font-mono)"></p></div><div class="sh-log" data-sl>Idle.</div></div><div class="sh-record" data-rec hidden></div></div><div data-sp="pin" hidden><div class="pin-lab"><div><h4>Invisible PIN</h4><small>Demo PIN: <b>2468</b>. Draws zero characters.</small><div class="pin-void">[ 0 GLYPHS DRAWN ]</div><div class="pin-status" data-ps>Enter demo PIN.</div></div><div class="pin-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-d="${n}">${n}</button>`).join('')}<button type="button" data-pc>C</button><button type="button" data-d="0">0</button><button type="button" data-pb>⌫</button><button type="button" class="pin-go" data-pu>Unlock</button></div></div></div>`;
      const q = s => el.querySelector(s), qa = s => [...el.querySelectorAll(s)];
      qa('[data-st]').forEach(b => b.onclick = () => { const pin = b.dataset.st === 'pin'; qa('[data-st]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); q('[data-sp="pipe"]').hidden = pin; q('[data-sp="pin"]').hidden = !pin; });
      let state = 'idle', t0 = 0, logs = ['Idle.'];
      const add = t => { logs.push(t); logs = logs.slice(-5); q('[data-sl]').textContent = logs.join('\n'); };
      const node = i => qa('.sh-node').forEach((n, j) => { n.classList.toggle('active', j <= i); n.classList.toggle('current', j === i); });
      const calc = () => { const r = +q('#sr').value, m = +q('#sm').value, mh = r * 0.45; q('[data-rl]').textContent = `${r} kbps`; q('[data-ml]').textContent = `${m} min`; q('[data-sz]').textContent = `≈ ${(mh * m / 60).toFixed(2)} MB`; };
      q('#sr').oninput = calc; q('#sm').oninput = calc; calc();
      q('[data-shn]').onclick = () => {
        if (state === 'idle') { state = 'ring'; q('[data-shs]').textContent = 'RINGING'; q('[data-shn]').textContent = 'Answer'; node(0); add('Telecom: Ringing'); }
        else if (state === 'ring') { state = 'rec'; t0 = performance.now(); q('[data-shs]').textContent = 'RECORDING'; q('[data-shn]').disabled = true; q('[data-she]').disabled = false; node(2); add('Shizuku: recording Opus'); }
        else { state = 'idle'; q('[data-shs]').textContent = 'READY'; q('[data-shn]').textContent = 'Incoming call'; q('[data-rec]').hidden = true; q('[data-shc]').textContent = '00:00'; node(-1); }
      };
      q('[data-she]').onclick = () => {
        if (state !== 'rec') return; state = 'done'; node(5);
        q('[data-shs]').textContent = 'SAVED'; q('[data-shn]').disabled = false; q('[data-shn]').textContent = 'Again'; q('[data-she]').disabled = true;
        q('[data-rec]').hidden = false; q('[data-rec]').innerHTML = `<b>call_records #1042</b><span>opus ${q('#sr').value} kbps · ${q('#sm').value} min · sample</span>`;
        add('SQLite: archived');
      };
      const cv = q('.sh-wave'), cx = cv.getContext('2d'); let ph = 0;
      const wv = ms => {
        if (!el.isConnected || !el.closest('dialog')?.open) return;
        requestAnimationFrame(wv); if (q('[data-sp="pipe"]').hidden) return;
        cx.clearRect(0, 0, cv.width, cv.height); if (state === 'rec' && !paused) ph += 0.09;
        cx.beginPath(); for (let x = 0; x < cv.width; x += 4) { const env = state === 'rec' ? 0.35 + 0.6 * Math.abs(Math.sin(x * 0.02 + ph * 0.4)) : state === 'ring' ? 0.18 : 0.04; const y = 45 + Math.sin(x * 0.09 + ph * 2) * 90 * env; x ? cx.lineTo(x, y) : cx.moveTo(x, y); }
        cx.strokeStyle = state === 'rec' ? '#e01e2b' : '#777'; cx.lineWidth = 2.2; cx.stroke();
        if (state === 'rec' && ms % 100 < 20) { const s = Math.floor((performance.now() - t0) / 1000); q('[data-shc]').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
      };
      requestAnimationFrame(wv);
      let pin = ''; const ps = q('[data-ps]');
      qa('[data-d]').forEach(b => b.onclick = () => { if (pin.length < 8) { pin += b.dataset.d; ps.textContent = 'Accepted — blank display.'; ps.className = 'pin-status'; } });
      q('[data-pc]').onclick = () => { pin = ''; ps.textContent = 'Cleared.'; };
      q('[data-pb]').onclick = () => { pin = pin.slice(0, -1); ps.textContent = 'Removed last digit.'; };
      q('[data-pu]').onclick = () => { const ok = pin === '2468'; ps.textContent = ok ? 'UNLOCKED (demo)' : 'Incorrect PIN (try 2468)'; ps.className = `pin-status ${ok ? 'ok' : 'err'}`; if (ok) pin = ''; };
    }
  };

  const labDialog = $('#labDialog');
  function openLab(id, tab = 'lab') {
    const p = DATA.projects.find(x => x.id === id);
    if (!p) return;
    const i = DATA.projects.indexOf(p), next = DATA.projects[(i + 1) % DATA.projects.length];
    labDialog.innerHTML = `
      <div class="dlg-head"><span>0${i + 1} · ${esc(p.w)}</span><button type="button" class="dlg-x" id="dx" aria-label="Close">×</button></div>
      <h3 id="dlgTitle">${esc(p.n)}</h3>
      <p class="dlg-desc">${esc(p.d)}</p>
      <div class="dlg-tabs" role="tablist">
        <button type="button" role="tab" data-dt="lab" aria-selected="${tab === 'lab'}">Interactive demo</button>
        <button type="button" role="tab" data-dt="arch" aria-selected="${tab === 'arch'}">Architecture</button>
      </div>
      <div id="dlP" ${tab === 'arch' ? 'hidden' : ''}><div class="demo-box" id="dHost"></div><p style="font:12px var(--font-mono);color:var(--mut)">${esc(p.t.join(' · '))}</p></div>
      <div id="daP" ${tab !== 'arch' ? 'hidden' : ''}><div class="arch-flow ${p.f.length === 4 ? 'four' : ''}">${p.f.map((s, j) => `<button type="button" class="arch-node" data-step="${j}" aria-pressed="${j === 0}"><small>0${j + 1}</small>${esc(s[0])}</button>`).join('')}</div><div class="arch-detail" id="aDet"><b>01 — ${esc(p.f[0][0])}</b><p>${esc(p.f[0][1])}</p></div></div>
      ${p.links ? `<div class="dlg-ext-row">${p.links.map(([l, u]) => `<a class="btn btn-line btn-sm" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(l)} ↗</a>`).join('')}</div>` : ''}
      <div class="dlg-foot"><button type="button" class="btn btn-red btn-sm" id="dnx">Next: ${esc(next.n)} →</button><button type="button" class="btn btn-line btn-sm" id="dcl">Close</button></div>
    `;
    $('#dx', labDialog).onclick = $('#dcl', labDialog).onclick = () => labDialog.close();
    $('#dnx', labDialog).onclick = () => openLab(next.id, 'lab');
    $$('[data-dt]', labDialog).forEach(t => t.onclick = () => {
      const a = t.dataset.dt === 'arch';
      $$('[data-dt]', labDialog).forEach(x => x.setAttribute('aria-selected', String(x === t)));
      $('#dlP', labDialog).hidden = a; $('#daP', labDialog).hidden = !a;
    });
    $$('.arch-node', labDialog).forEach(n => n.onclick = () => {
      $$('.arch-node', labDialog).forEach(x => x.setAttribute('aria-pressed', String(x === n)));
      const j = +n.dataset.step; $('#aDet', labDialog).innerHTML = `<b>0${j + 1} — ${esc(p.f[j][0])}</b><p>${esc(p.f[j][1])}</p>`;
    });
    if (!labDialog.open) {
      labDialog.style.animation = 'none';
      labDialog.showModal();
      const r = labDialog.getBoundingClientRect();
      labDialog.style.transformOrigin = `${pt.x - r.left}px ${pt.y - r.top}px`;
      labDialog.offsetWidth;
      labDialog.style.animation = '';
    }
    DEMO[p.id]($('#dHost', labDialog));
  }
  labDialog.onclick = e => { if (e.target === labDialog) labDialog.close(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-open-lab]');
    if (b) openLab(b.dataset.openLab, b.dataset.labTab || 'lab');
  });

  /* =====================================================================
     PC BUILDS & VIDEO THEATER
     ===================================================================== */
  const featured = DATA.videos.filter(v => v.featured);
  const archive = DATA.videos.filter(v => !v.featured);
  let curVid = featured[0], playing = false, vFilter = 'all';
  const yUrl = id => `https://youtu.be/${encodeURIComponent(id)}`;
  const thUrl = id => `https://img.youtube.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;

  function drawTheater() {
    $('#theaterStage').innerHTML = playing
      ? `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(curVid.id)}?autoplay=1&rel=0" title="${esc(curVid.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`
      : `<button type="button" class="poster-btn" id="tPlay"><img src="${thUrl(curVid.id)}" alt="" loading="lazy"><span class="play-circle">▶ Play</span></button>`;
    if (!playing) $('#tPlay').onclick = () => { playing = true; drawTheater(); };

    $('#theaterMeta').innerHTML = `
      <span class="vid-tag">${esc(curVid.label || 'Build video')}</span>
      <h3>${esc(curVid.title)}</h3>
      <p class="theater-credit">${esc(curVid.credit || 'Built · edited · managed')}</p>
      <div class="theater-btns">
        <button type="button" class="btn btn-red btn-sm" id="mPlay">${playing ? 'Replay' : 'Play here ▶'}</button>
        <a class="btn btn-dark-line btn-sm" href="${yUrl(curVid.id)}" target="_blank" rel="noopener noreferrer">YouTube ↗</a>
      </div>
      <div class="theater-pager">
        <button type="button" id="vPrev">← Prev</button>
        <button type="button" id="vNext">Next →</button>
      </div>
    `;
    $('#mPlay').onclick = () => { playing = true; drawTheater(); };
    $('#vPrev').onclick = () => { const i = DATA.videos.indexOf(curVid); curVid = DATA.videos[(i - 1 + DATA.videos.length) % DATA.videos.length]; playing = false; drawTheater(); drawFeatured(); };
    $('#vNext').onclick = () => { const i = DATA.videos.indexOf(curVid); curVid = DATA.videos[(i + 1) % DATA.videos.length]; playing = false; drawTheater(); drawFeatured(); };
  }
  function drawFeatured() {
    $('#featuredStrip').innerHTML = featured.map(v => `
      <button type="button" class="feat-tile" data-fv="${esc(v.id)}" aria-pressed="${curVid.id === v.id}">
        <div class="feat-thumb"><img src="${thUrl(v.id)}" alt="" loading="lazy"></div>
        <b>${esc(v.title)}</b>
      </button>
    `).join('');
    $$('[data-fv]').forEach(b => b.onclick = () => { curVid = DATA.videos.find(v => v.id === b.dataset.fv); playing = true; drawTheater(); drawFeatured(); });
  }
  $('#videoFilters').innerHTML = [['all', 'All'], ['themed', 'Themed'], ['sponsored', 'Sponsored'], ['hosted', 'Hosted'], ['high-end', 'High-End'], ['guides', 'Guides']]
    .map(([k, l], i) => `<button type="button" class="pill" data-vf="${k}" aria-pressed="${i === 0}">${l}</button>`).join('');
  function drawArchive() {
    const q = $('#videoSearch').value.trim().toLowerCase();
    const list = archive.filter(v => (vFilter === 'all' || (v.tags || []).includes(vFilter)) && (!q || `${v.title} ${v.label || ''}`.toLowerCase().includes(q)));
    $('#archiveCount').textContent = `${list.length} of ${archive.length}`;
    $('#archiveEmpty').hidden = list.length > 0;
    $('#archiveGrid').innerHTML = list.map(v => `
      <article class="v-card">
        <button type="button" class="v-poster" data-lv="${esc(v.id)}" aria-label="Load ${esc(v.title)}"><img src="${thUrl(v.id)}" alt="" loading="lazy"></button>
        <small>${esc(v.label || 'Build video')}</small>
        <h4>${esc(v.title)}</h4>
        <a href="${yUrl(v.id)}" target="_blank" rel="noopener noreferrer">Watch on YouTube ↗</a>
      </article>
    `).join('');
    $$('[data-lv]').forEach(b => b.onclick = () => { curVid = DATA.videos.find(v => v.id === b.dataset.lv); playing = true; drawTheater(); drawFeatured(); $('#theaterStage').scrollIntoView({ behavior: paused ? 'auto' : 'smooth', block: 'center' }); });
  }
  $$('[data-vf]').forEach(b => b.onclick = () => { vFilter = b.dataset.vf; $$('[data-vf]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); drawArchive(); });
  $('#videoSearch').oninput = drawArchive;
  drawTheater(); drawFeatured(); drawArchive();

  /* =====================================================================
     STACK + DEPENDENCY TRACE
     ===================================================================== */
  $('#stackCols').innerHTML = Object.entries(DATA.skills).map(([g, list]) => `
    <div class="stack-col">
      <h3>${esc(g)}</h3>
      <div class="sk-list">${list.map(s => `<button type="button" class="sk-btn" data-sk="${esc(s)}" aria-pressed="false">${iconHtml(s)}${esc(s)}</button>`).join('')}</div>
    </div>
  `).join('');
  function pickSkill(s) {
    $$('[data-sk]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sk === s)));
    const m = DATA.projects.filter(p => p.t.includes(s));
    const bar = $('#traceBar');
    bar.innerHTML = m.length
      ? `<div><strong>${esc(s)}</strong> — used in ${m.length} ${m.length === 1 ? 'project' : 'projects'}</div><div class="trace-links">${m.map(p => `<button type="button" data-open-lab="${esc(p.id)}">${esc(p.n)} ↗</button>`).join('')}<button type="button" class="trace-clear" id="clSk">Clear</button></div>`
      : `<div><strong>${esc(s)}</strong> — used outside these 4 featured labs.</div><button type="button" class="trace-clear" id="clSk">Clear</button>`;
    $('#clSk').onclick = () => { $$('[data-sk]').forEach(b => b.setAttribute('aria-pressed', 'false')); bar.innerHTML = `<span>Select a tool.</span>`; };
  }
  $$('[data-sk]').forEach(b => b.onclick = () => pickSkill(b.dataset.sk));

  /* =====================================================================
     ABOUT: INTRO VIDEO & NEXT GOALS
     ===================================================================== */
  let introOn = false;
  function drawIntro() {
    $('#introFrame').innerHTML = introOn
      ? `<iframe src="https://www.youtube-nocookie.com/embed/${DATA.profile.introVideoId}?autoplay=1&rel=0" title="Tansir Labib intro" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`
      : `<button type="button" class="poster-btn" id="iPlay"><img src="${thUrl(DATA.profile.introVideoId)}" alt="" loading="lazy"><span class="play-circle" style="padding:10px 18px;font-size:13px">▶ Play</span></button>`;
    if (!introOn) $('#iPlay').onclick = () => { introOn = true; drawIntro(); };
  }
  drawIntro();
  $('#nextList').innerHTML = DATA.goals.map(g => `<div class="next-item"><em>${esc(g.code)}</em><div><b>${esc(g.title)}</b><p>${esc(g.desc)}</p></div></div>`).join('');

  /* =====================================================================
     TERMINAL (LabibOS)
     ===================================================================== */
  const tOut = $('#termOut'), tIn = $('#termInput'), hist = []; let hIdx = 0;
  $('#termChips').innerHTML = ['neofetch', 'whoami', 'projects', 'skills', 'open chinho', 'clear'].map(c => `<button type="button" data-tc="${esc(c)}">${esc(c)}</button>`).join('');
  const neo = () => `<div class="t-neo"><pre>        /\\\n       /  \\\n      /\\   \\\n     /  ,,  \\\n    /  |  |  \\\n   /_-''  ''-_\\</pre><div><b>tansir@labib-os</b>\nOS: LabibOS\nHost: Dhaka, BD\nTheme: <span class="nf-theme">${document.body.dataset.theme}</span>\nProjects: ${DATA.projects.length}\nVideos: ${DATA.videos.length}</div></div>`;
  const log = (c, h, ok = false) => { const d = document.createElement('div'); d.className = 't-entry'; d.innerHTML = `<div class="t-cmd"><span>$</span>${esc(c)}</div><div class="t-res ${ok ? 'ok' : ''}">${h}</div>`; tOut.appendChild(d); tOut.scrollTop = tOut.scrollHeight; };
  function runCmd(raw) {
    const c = raw.trim(); if (!c) return; hist.push(c); hIdx = hist.length;
    const l = c.toLowerCase();
    if (l === 'clear') { tOut.innerHTML = ''; return; }
    if (l === 'neofetch') return log(c, neo());
    if (l === 'help') return log(c, 'neofetch, whoami, projects, skills, open <id>, theme <dark|light>, clear');
    if (l === 'whoami') return log(c, 'Tansir Labib — BSc CSE graduate (DIU), former build team lead at PC Builder Bangladesh.', true);
    if (l === 'projects') return log(c, DATA.projects.map(p => `${p.id.padEnd(8)} — ${p.n}`).join('\n'));
    if (l === 'skills') return log(c, Object.values(DATA.skills).flat().join(', '));
    if (l === 'theme light' || l === 'theme dark') { setTheme(l.split(' ')[1]); return log(c, `Theme set to ${l.split(' ')[1]}.`, true); }
    if (l.startsWith('open ')) {
      const p = DATA.projects.find(x => x.id === l.slice(5).trim());
      if (p) { openLab(p.id); return log(c, `Opening ${p.n}…`, true); }
    }
    log(c, 'Unknown command. Type help.');
  }
  log('neofetch', neo());
  $$('[data-tc]').forEach(b => b.onclick = () => runCmd(b.dataset.tc));
  $('#termForm').onsubmit = e => { e.preventDefault(); runCmd(tIn.value); tIn.value = ''; };
  const pool = ['help', 'neofetch', 'whoami', 'projects', 'skills', 'clear', 'theme dark', 'theme light', ...DATA.projects.map(p => `open ${p.id}`)];
  tIn.onkeydown = e => {
    if (e.key === 'ArrowUp' && hist.length) { e.preventDefault(); hIdx = Math.max(0, hIdx - 1); tIn.value = hist[hIdx] || ''; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); hIdx = Math.min(hist.length, hIdx + 1); tIn.value = hist[hIdx] || ''; }
    else if (e.key === 'Tab') { const hit = pool.find(x => x.startsWith(tIn.value.toLowerCase())); if (hit && tIn.value) { e.preventDefault(); tIn.value = hit; } }
  };

  /* =====================================================================
     CONTACT FORM (Topic Prefill -> mailto / copy)
     ===================================================================== */
  $('#copyEmailBtn').onclick = () => copy(DATA.profile.email, 'Email copied');
  $('#socialLinks').innerHTML = DATA.socials.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)} ↗</a>`).join('');

  const cfN = $('#cfName'), cfE = $('#cfEmail'), cfS = $('#cfSubject'), cfM = $('#cfMessage');
  let curTopic = DATA.inquiryPresets[0].id;
  $('#topicRow').innerHTML = DATA.inquiryPresets.map((p, i) => `<button type="button" class="pill" data-tp="${esc(p.id)}" aria-pressed="${i === 0}">${esc(p.label)}</button>`).join('');
  const syncMail = () => {
    const subj = cfS.value.trim() || 'Hello Tansir';
    const body = (cfN.value.trim() || cfE.value.trim() ? `From: ${cfN.value.trim() || 'Visitor'}${cfE.value.trim() ? ` <${cfE.value.trim()}>` : ''}\n\n` : '') + cfM.value.trim();
    $('#mailtoBtn').href = `mailto:${encodeURIComponent(DATA.profile.email)}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
    return `To: ${DATA.profile.email}\nSubject: ${subj}\n\n${body}`;
  };
  const setTopic = id => {
    curTopic = id;
    const p = DATA.inquiryPresets.find(x => x.id === id);
    $$('[data-tp]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tp === id)));
    if (p) { cfS.value = p.subject; cfM.value = p.body; }
    syncMail();
  };
  $$('[data-tp]').forEach(b => b.onclick = () => setTopic(b.dataset.tp));
  [cfN, cfE, cfS, cfM].forEach(el => el.oninput = syncMail);
  $('#copyMsgBtn').onclick = () => copy(syncMail(), 'Message copied');
  setTopic(curTopic);

  /* =====================================================================
     COMMAND PALETTE — Morph-out-of-button popup + sliding pill (from v1!)
     ===================================================================== */
  const cmdD = $('#cmdDialog'), cmdI = $('#cmdInput'), cmdL = $('#cmdList');
  const EASE = 'cubic-bezier(.22,1,.36,1)';
  let hits = [], sel = 0, cmdBusy = false;

  function cmdShape() {
    const b = $('#openCmd').getBoundingClientRect();
    const p = cmdD.getBoundingClientRect();
    const dx = b.left + b.width / 2 - (p.left + p.width / 2);
    const dy = b.top - p.top;
    const x = Math.max(0, (p.width - b.width) / 2);
    const h = Math.max(0, p.height - b.height);
    return { transform: `translate(${dx}px,${dy}px)`, clipPath: `inset(0px ${x}px ${h}px ${x}px round 10px)` };
  }
  const cmdFull = { transform: 'translate(0px,0px)', clipPath: 'inset(0px 0px 0px 0px round 18px)' };

  function openCmd() {
    if (cmdD.open || labDialog.open || cmdBusy) return;
    cmdI.value = '';
    cmdD.showModal();
    listCmd(true);
    cmdI.focus({ preventScroll: true });
    if (!paused) cmdD.animate([cmdShape(), cmdFull], { duration: 540, easing: EASE });
  }

  function closeCmd(then) {
    if (!cmdD.open || cmdBusy) return;
    const done = () => { cmdD.close(); cmdD.classList.remove('out'); cmdBusy = false; if (then) then(); };
    if (paused) return done();
    cmdBusy = true;
    cmdD.classList.add('out');
    cmdD.animate([cmdFull, cmdShape()], { duration: 340, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' }).finished.then(a => { done(); a.cancel(); });
  }

  function listCmd(first = false) {
    const q = cmdI.value.trim().toLowerCase(), has = s => !q || s.toLowerCase().includes(q);
    hits = [];
    DATA.projects.filter(p => has(`${p.n} ${p.k} ${p.t.join(' ')}`)).forEach(p => hits.push({ g: 'Projects', l: p.n, s: p.k, run: () => openLab(p.id) }));
    Object.values(DATA.skills).flat().filter(has).slice(0, q ? 16 : 8).forEach(sk => hits.push({ g: 'Stack', chip: 1, l: sk, s: '', run: () => { jumpTo('stack'); pickSkill(sk); } }));
    DATA.videos.filter(v => has(v.title)).slice(0, q ? 10 : 3).forEach(v => hits.push({ g: 'Videos', l: v.title, s: 'Play', run: () => { curVid = v; playing = true; drawTheater(); drawFeatured(); jumpTo('builds'); } }));
    [
      ['Toggle dark / light', toggleTheme],
      ['Copy email', () => copy(DATA.profile.email, 'Email copied')],
      ['Copy GitHub link', () => copy('https://github.com/Tansir-Labib', 'GitHub link copied')],
      ['Pause / resume motion', () => { paused = !paused; document.body.toggleAttribute('data-still', paused); toast(paused ? 'Motion paused' : 'Motion on'); }],
      ...(q ? [['Rig', 'top'], ['Work', 'work'], ['Builds', 'builds'], ['Stack', 'stack'], ['Terminal', 'terminal'], ['About', 'about'], ['Contact', 'contact']].map(([n, id]) => [`${n} section`, () => jumpTo(id)]) : [])
    ].filter(([n]) => has(n)).forEach(([n, fn]) => hits.push({ g: 'Shortcuts', l: n, s: '', run: fn }));

    sel = 0;
    let g = '', h = '<span id="cmdHl"></span>';
    hits.forEach((it, i) => {
      if (it.g !== g) {
        if (g) h += '</div>';
        g = it.g;
        h += `<p class="cmd-group">${esc(g)}</p><div class="${it.chip ? 'cmd-chips' : ''}">`;
      }
      h += `<button type="button" class="cmd-item" role="option" data-ci="${i}"><span>${esc(it.l)}</span>${it.s ? `<small>${esc(it.s)}</small>` : ''}</button>`;
    });
    cmdL.innerHTML = hits.length ? h + '</div>' : `<p style="padding:14px;color:var(--mut);font:13px var(--font-mono)">Nothing matches. Try “Python”, “Shuni”, or “5090”.</p>`;
    $$('[data-ci]', cmdL).forEach(b => {
      const i = +b.dataset.ci;
      b.onpointermove = () => { if (sel !== i) { sel = i; syncC(false); } };
      b.onclick = () => runC(i);
    });
    if (!paused) $$('p, div', cmdL).forEach((el, i) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: (first ? 120 : 0) + i * 25, easing: EASE, fill: 'backwards' }));
    syncC(false);
  }

  function syncC(scroll) {
    const hl = $('#cmdHl');
    if (!hl) return;
    $$('[data-ci]', cmdL).forEach(b => {
      const on = +b.dataset.ci === sel;
      b.setAttribute('aria-selected', String(on));
      if (on) {
        hl.style.width = `${b.offsetWidth}px`;
        hl.style.height = `${b.offsetHeight}px`;
        hl.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`;
        if (scroll) b.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  const runC = i => { if (hits[i]) closeCmd(hits[i].run); };
  $('#openCmd').onclick = openCmd;
  $('#cmdClose').onclick = () => closeCmd();
  cmdD.addEventListener('cancel', e => { e.preventDefault(); closeCmd(); });
  cmdD.onclick = e => { if (e.target === cmdD) closeCmd(); };
  cmdI.oninput = () => listCmd(false);
  cmdI.onkeydown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) { sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; syncC(true); } }
    else if (e.key === 'Enter') { e.preventDefault(); runC(sel); }
  };
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cmdD.open ? closeCmd() : openCmd(); }
    else if (e.key === '/' && !/INPUT|TEXTAREA/.test(e.target.tagName) && !cmdD.open && !labDialog.open) { e.preventDefault(); openCmd(); }
  });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placeLine(activeSec));
})();
