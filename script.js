/* ────────────────────────────────────────────
   B·Tr · Fluid Mask (liquid curtain transition)
   - 波打つ液体（SVG path 1 本）が下から満ちて枠を覆い、覆い切った裏でパネルを差し替えて引く
   - 覆い色 = 次パネルの色（--c）
   - 横に払うと、触れた所が盛り上がって液体がついてくる。離すと満ち切るか、元に戻る
   - 押す / 前後のボタン / 札 / ← → でも遷移。動いている途中の操作も、その場から受け継ぐ
   - 描くのは液体が動いている間だけ。prefers-reduced-motion なら液体を出さずに差し替える
   ──────────────────────────────────────────── */

(() => {
  const COVER = 640, REVEAL = 640;   // 満ちる / 引く 時間(ms)
  const AMP = 46;                    // 波の高さ(px)。枠の幅の 8% までに抑える
  const WOBBLE = 0.18;               // 縁の揺らぎ（大きいほどゆっくり）
  const PEEK = 0.34;                 // 初めて見えたとき 1 回だけ寄せる波の高さ（0〜1。0 なら寄せない）

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const quad = (x) => (x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) ** 2);
  const cubic = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - 4 * (1 - x) ** 3);
  const out = (x) => 1 - (1 - x) ** 3;
  const chase = (now, to, dt, ms) => now + (to - now) * (1 - Math.exp(-dt / ms));   // とろみのある追いかけ
  const all = [];

  const init = (root) => {
    const $ = (s) => root.querySelector(s);
    const stage = $('[data-fm-stage]'), veil = $('[data-fm-veil]'), path = $('[data-fm-path]');
    const panels = [...root.querySelectorAll('.fm-panel')];
    const thumbsWrap = $('[data-fm-thumbs]'), countEl = $('[data-fm-count]');
    if (!stage || !veil || !path || !panels.length) return;

    const total = panels.length;
    const wrap = (i) => (i + total) % total;
    const pad = (n) => String(n).padStart(2, '0');
    const colorOf = (p) => getComputedStyle(p).getPropertyValue('--c').trim() || '#0a0a0a';

    let index = 0, target = 0;            // 見えているパネル / 満ちたら出すパネル
    let W = stage.clientWidth, H = stage.clientHeight;
    let level = 0, time = 0;              // 水位（0 = 枠の下、1 = 全面）/ 揺らぎの進み
    let crest = 0, crestX = 0, aim = 0;   // 盛り上がりの強さ / 位置(px) / 行き先(px)
    let pour = null, drag = null;         // 満ち引きの 1 回ぶん / 触れている指
    let raf = 0, last = 0, met = false;
    let seen = false, front = false;      // 画面に入っている / 主役として見えている
    const arts = [];                      // 絵の動き。seen・index が変わるたびに呼ぶ

    // ── 液体の縁：2 つの波 + 触れた所の盛り上がりを、なめらかな曲線でつなぐ ──
    const draw = () => {
      const amp = Math.min(AMP, W * 0.08), k = 6.283 / (190 + W * 0.35);
      const base = H + 14 - level * (H + amp + 28), a = amp * Math.min(1, level * 6);
      const peak = crest * H * 0.22 * Math.sin(Math.PI * level ** 0.6), wide = 60 + W * 0.12;
      const y = (x) => base + a * (0.6 * Math.sin(x * k + time) + 0.4 * Math.sin(x * k * 2.25 - time * 1.3))
        - peak * Math.exp(-(((x - crestX) / wide) ** 2));
      const N = 24, s = W / N, f = (v) => v.toFixed(1);
      let q = y(s), d = `M0 ${f(y(0))}`;
      for (let i = 1; i < N; i++) {
        const r = y((i + 1) * s);
        d += `Q${f(i * s)} ${f(q)} ${f((i + 0.5) * s)} ${f((q + r) / 2)}`;
        q = r;
      }
      path.setAttribute('d', `${d}L${f(W)} ${f(q)}V${f(H + 60)}H0Z`);   // 底は枠より下へ（縁の線を見せない）
    };

    const tick = (now) => {
      const dt = Math.max(0, Math.min(50, now - last));
      last = now;
      time += dt / 1000 / WOBBLE;
      if (pour) {
        const { from, to, ms, ease, t0 } = pour;
        const p = Math.max(0, Math.min(1, (now - t0) / ms));
        level = from + (to - from) * ease(p);
        if (!to && level < 0.35) panels[index].classList.add('is-revealed');   // 引く波のあとから文字を出す
        if (p === 1) {
          pour = null;
          if (to === 1) show(target);              // 覆い切った裏で差し替える
          if (to) flow(0, REVEAL, cubic);
        }
      } else if (drag) level = chase(level, drag.want, dt, 70);
      crest = chase(crest, pour && !pour.to ? 0 : 1, dt, 120);
      crestX = chase(crestX, aim, dt, 70);
      draw();
      raf = pour || (drag && drag.on) ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (!level) { crest = 0; crestX = aim; }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };
    const flow = (to, ms, ease) => { pour = { from: level, to, ms, ease, t0: performance.now() }; wake(); };
    const tint = (i) => {
      path.style.transition = level ? '' : 'none';   // 見えていない間の色替えは、にじませない
      veil.style.setProperty('--fm-veil-color', colorOf(panels[i]));
    };

    // ── 札（色スウォッチ + パネル名）は枚数ぶん自動で作る ──
    const thumbs = thumbsWrap ? panels.map((p, i) => {
      const b = document.createElement('button'), sw = document.createElement('span');
      b.type = 'button'; b.className = 'fm-thumb'; sw.className = 'fm-thumb-sw';
      b.style.setProperty('--c', colorOf(p));
      b.append(sw, p.dataset.fmName || pad(i + 1));
      b.addEventListener('click', () => go(i, W * (i > target ? 0.8 : 0.2)));
      thumbsWrap.append(b);
      return b;
    }) : [];

    const mark = (i) => {                 // 札と枚数は、押した瞬間に変える
      const held = thumbs.includes(document.activeElement);
      thumbs.forEach((b, k) => b.setAttribute('aria-current', k === i));
      if (held) thumbs[i].focus({ preventScroll: true });
      if (countEl) countEl.textContent = `${pad(i + 1)} / ${pad(total)}`;
    };
    const show = (i) => {
      index = i;
      panels.forEach((p, k) => {
        p.classList.toggle('is-active', k === i);
        p.classList.toggle('is-revealed', k === i && calm.matches);
      });
      sync();
    };

    // i へ。x = 盛り上がる位置(px)
    const go = (i, x) => {
      i = wrap(i);
      if (i === target) return;
      met = true;
      target = i;
      mark(i);
      if (calm.matches) return show(i);
      if (i === index) return flow(0, 380, out);           // 満ちる途中で今のパネルへ戻された
      tint(i);
      aim = x;
      if (!pour || pour.to !== 1) flow(1, COVER * (1 - level * 0.5), level ? out : quad);
    };
    const step = (d) => go(target + d, W * (d > 0 ? 0.8 : 0.2));

    // ── 指・カーソル：横の動きだけを受け取る（縦は touch-action で頁の流しに渡す） ──
    stage.addEventListener('pointerdown', (e) => {
      if (total < 2 || !e.isPrimary || e.button || e.target.closest('a,button,input,select,textarea,label')) return;
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, left: stage.getBoundingClientRect().left, dir: 0, want: 0, on: false };
    });
    stage.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x0, far = Math.abs(dx), dir = dx < 0 ? 1 : -1;   // 左へ払うと次
      if (!drag.on) {
        if (!e.buttons) { drag = null; return; }           // 枠の外で離していた
        if (far < 8 || far < Math.abs(e.clientY - drag.y0)) return;
        drag.on = true;
        stage.setPointerCapture(drag.id);
      }
      if (calm.matches || (pour && pour.to === 1)) return; // 満ちている途中は、離したときに応える
      met = true;
      pour = null;
      if (dir !== drag.dir) { drag.dir = dir; tint(wrap(target + dir)); }
      drag.want = 0.8 * (1 - Math.exp(-2 * Math.max(0, far - 8) / Math.min(W, 420)));
      aim = e.clientX - drag.left;
      wake();
    });
    const drop = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { on, x0, y0, t0, left } = drag, up = e.type === 'pointerup';
      const dx = e.clientX - x0, far = Math.abs(dx), ms = e.timeStamp - t0;
      drag = null;
      if (!on) {
        if (up && ms < 500 && Math.hypot(dx, e.clientY - y0) < 8) go(target + 1, e.clientX - left);
      } else if (up && (far > Math.min(W * 0.22, 110) || (far > 24 && ms < 300))) {   // 十分に引いたか、短く払った
        go(target + (dx < 0 ? 1 : -1), e.clientX - left);
      } else if (!pour && !calm.matches) flow(0, 380, out);
    };
    stage.addEventListener('pointerup', drop);
    stage.addEventListener('pointercancel', drop);
    stage.addEventListener('dragstart', (e) => e.preventDefault());   // 絵が画像のとき、画像のドラッグに取られない

    $('[data-fm-prev]')?.addEventListener('click', () => step(-1));
    $('[data-fm-next]')?.addEventListener('click', () => step(1));

    // ── 見本の絵：流用するときは、ここから「見本の絵 ここまで」を消してよい ──
    // Moss Protocol：近づくほど密度が上がる粒子（触れていない間は、ひとりでに巡る）
    const cv = $('[data-fm-moss]'), cx = cv && cv.getContext('2d');
    if (cx) {
      const panel = cv.closest('.fm-panel');
      const dots = Array.from({ length: 240 }, () => ({ x: Math.random(), y: Math.random(), v: 5 + Math.random() * 19 }));
      let id = 0, was = 0, hand = null, mx = 0.68, my = 0.34;
      const paint = (now) => {
        const dt = Math.max(0, Math.min(50, now - was)), r = Math.min(170, W * 0.42);
        was = now;
        const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(W * dpr), h = Math.round(H * dpr);
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        cx.setTransform(dpr, 0, 0, dpr, 0, 0);
        cx.clearRect(0, 0, W, H);
        cx.fillStyle = '#beffd4';
        mx = chase(mx, hand ? hand.x : 0.66 + 0.2 * Math.sin(now / 1900), dt, 160);
        my = chase(my, hand ? hand.y : 0.34 + 0.14 * Math.cos(now / 2600), dt, 160);
        for (const p of dots) {
          p.y -= p.v * dt / 1000 / H;
          if (p.y < 0) { p.y = 1; p.x = Math.random(); }
          const dx = (mx - p.x) * W, dy = (my - p.y) * H, c = Math.max(0, 1 - Math.hypot(dx, dy) / r);
          cx.globalAlpha = 0.28 + c * 0.64;
          cx.beginPath(); cx.arc(p.x * W + dx * c * 0.3, p.y * H + dy * c * 0.3, 1.1 + c * 3.4, 0, 6.283); cx.fill();
        }
      };
      const loop = (now) => { paint(now); id = requestAnimationFrame(loop); };
      const feel = (e) => {
        if (!id) return;
        const r = stage.getBoundingClientRect();
        hand = { x: (e.clientX - r.left) / W, y: (e.clientY - r.top) / H };
      };
      stage.addEventListener('pointerdown', feel);
      stage.addEventListener('pointermove', feel);
      stage.addEventListener('pointerleave', () => { hand = null; });
      arts.push(() => {
        const here = panels[index] === panel, run = here && seen && !calm.matches;
        if (run && !id) { was = performance.now(); id = requestAnimationFrame(loop); }
        if (!run) { cancelAnimationFrame(id); id = 0; if (here && calm.matches) paint(was); }   // 止めるときも 1 枚は描いておく
      });
    }

    // Ember Fields：逆光に揺れる草。4 枚の層に分け、層ごと根元から傾ける
    const field = $('[data-fm-grass]');
    for (let k = 0; field && k < 4; k++) {
      const R = (a, b) => a + Math.random() * (b - a), f = (v) => v.toFixed(1);
      let d = '';
      for (let i = 0; i < 18; i++) {
        const x = R(0, 1000), h = R(90, 280), w = R(5, 14), b = R(-46, 46), m = `${f(x + b * 0.4)} ${f(300 - h * 0.6)}`;
        d += `M${f(x - w)} 300Q${m} ${f(x + b)} ${f(300 - h)}Q${m} ${f(x + w)} 300Z`;
      }
      field.insertAdjacentHTML('beforeend', `<svg class="fm-grass" viewBox="0 0 1000 300" preserveAspectRatio="none" style="animation-duration:${f(R(3, 6))}s;animation-delay:-${f(R(0, 4))}s"><path d="${d}"/></svg>`);
    }
    // ── 見本の絵 ここまで ──

    const sync = () => {
      root.classList.toggle('is-offscreen', !seen);   // 画面の外では CSS の動きも止まる
      arts.forEach((f) => f());
    };

    // 初めて見えたとき、次のパネルの色の波が 1 回だけ寄せて引き、文字を残していく
    const greet = () => {
      if (met) return;
      met = true;
      if (calm.matches || !PEEK || total < 2) return panels[index].classList.add('is-revealed');
      tint(1);
      aim = W * 0.8;
      flow(PEEK, COVER * 0.9, out);
    };

    veil.removeAttribute('viewBox');       // 縁は px で描く
    new ResizeObserver(() => { W = stage.clientWidth; H = stage.clientHeight; draw(); sync(); }).observe(stage);
    new IntersectionObserver((es) => {
      const e = es[es.length - 1];
      seen = e.isIntersecting;
      front = e.intersectionRatio >= 0.5 || e.intersectionRect.height >= innerHeight * 0.5;
      if (front) setTimeout(greet, 300);
      sync();
    }, { threshold: [0, 0.1, 0.25, 0.5] }).observe(stage);
    calm.addEventListener('change', () => { if (calm.matches) panels[index].classList.add('is-revealed'); sync(); });

    show(0);
    mark(0);
    root.classList.add('is-ready');        // 隠すのは、ここまで動いてから
    all.push({ root, step, front: () => front });
  };

  document.querySelectorAll('[data-fluid-mask]').forEach(init);

  // ← → キー：焦点のある部品、無ければ画面の中ほどに見えている部品へ
  window.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.target.closest?.('input,select,textarea,audio,video,[contenteditable]')) return;
    const hit = all.find((f) => f.root.contains(document.activeElement)) || all.find((f) => f.front());
    if (hit) { e.preventDefault(); hit.step(d); }
  });
})();
