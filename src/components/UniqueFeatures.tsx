import { html, raw } from 'hono/html'

/*
  "What Makes It Unique?" as a pinned, sideways gallery: the visitor scrolls
  down and the five features slide past from right to left, one at a time.
  The card in the middle stands up straight and full size; the ones either
  side turn away in 3D and fade. Behind them a giant outlined "UNIQUE" drifts
  the other way, and a counter and progress bar show how far along it is.
  With reduced motion the cards are a plain wrapped grid.
*/

const FEATURES: [string, string, string, string, string][] = [
  ['Interactive Storytelling', 'Stories children step into, where every choice teaches a value.', '/kidba_assets/img/lite/icon_story.webp', '#E08020', '#FFF1E0'],
  ['Gamified Learning (No Exams)', 'Points, badges and play instead of tests: progress children want to make.', '/kidba_assets/img/lite/icon_game.webp', '#6382EB', '#EAF0FF'],
  ['Behavioral Transformation', 'Success is how children act at home and at school, not what they memorise.', '/kidba_assets/img/lite/icon_heart.webp', '#D63678', '#FFE8F1'],
  ['Puppet Shows & Animations', 'Live puppet performances and animated episodes bring the heroes to life.', '/kidba_assets/img/lite/icon_theater.webp', '#8B5CF6', '#F1EAFF'],
  ['Parent + Teacher Integration', 'Parents and teachers follow along and reinforce the same values together.', '/kidba_assets/img/lite/icon_collab.webp', '#10B981', '#E3F8EF'],
]

export const UniqueFeatures = () => html`
<style>
  .unique-section { position: relative; background: #F8FAFC; font-family: 'Inter', sans-serif; color: #1E2D5A; }
  .uq-track { position: relative; height: 320vh; }
  .uq-stage { position: sticky; top: 0; height: 100vh; overflow: hidden; perspective: 1400px; }

  .uq-bigword {
    position: absolute; top: 50%; left: 0; white-space: nowrap; pointer-events: none;
    font-family: 'Fredoka One', cursive; font-size: clamp(10rem, 30vw, 30rem); line-height: 1;
    color: transparent; -webkit-text-stroke: 2px rgba(30,45,90,0.07); transform: translateY(-50%);
    will-change: transform;
  }

  .uq-top {
    position: absolute; left: 6vw; right: 6vw; top: 5vh; display: flex; align-items: flex-end; justify-content: space-between; gap: 20px;
  }
  .uq-kicker { font-family: 'Nunito', sans-serif; font-weight: 800; letter-spacing: 5px; font-size: .85rem; text-transform: uppercase; color: #E08020; }
  .unique-section h2 { font-family: 'Fredoka One', cursive; font-weight: 400; margin: 6px 0 0; font-size: clamp(2.2rem, 5vw, 4.6rem); line-height: 1; color: #1E2D5A; }
  .unique-section h2 em {
    font-style: normal; background: linear-gradient(90deg, #E08020, #D63678, #6382EB); -webkit-background-clip: text; background-clip: text; color: transparent;
  }
  .uq-count { font-family: 'Fredoka One', cursive; font-size: clamp(1.6rem, 3vw, 2.6rem); color: #1E2D5A; white-space: nowrap; }
  .uq-count span { color: rgba(30,45,90,0.35); }
  .uq-count b { display: inline-block; font-weight: 400; min-width: 1.3em; text-align: right; }

  .uq-row { position: absolute; left: 0; top: 54%; display: flex; gap: 3vw; transform-style: preserve-3d; will-change: transform; }
  .uq-card {
    width: min(30vw, 400px); flex: none; background: #fff; border-radius: 32px; overflow: hidden;
    box-shadow: 0 30px 70px rgba(30,45,90,0.13); border: 2px solid transparent;
    transform-origin: 50% 50%; will-change: transform, opacity; transition: border-color .3s;
  }
  .uq-card:hover { border-color: var(--c); }
  .uq-art { position: relative; height: min(24vh, 230px); background: var(--t); display: flex; align-items: center; justify-content: center; overflow: hidden; }
  .uq-art img { height: 118%; width: auto; mix-blend-mode: multiply; will-change: transform; }
  .uq-num {
    position: absolute; left: 22px; top: 16px; font-family: 'Fredoka One', cursive; font-size: 2.6rem; line-height: 1;
    color: var(--c); opacity: .9;
  }
  .uq-body { padding: 24px 28px 30px; }
  .uq-body h3 { font-family: 'Fredoka One', cursive; font-weight: 400; font-size: clamp(1.4rem, 2vw, 1.9rem); line-height: 1.15; margin: 0 0 10px; color: #1E2D5A; }
  .uq-body p { margin: 0; font-size: 1.02rem; line-height: 1.55; color: #64748b; }
  .uq-bar { height: 5px; border-radius: 5px; margin-top: 18px; background: var(--c); transform-origin: left; transform: scaleX(0.15); will-change: transform; }

  .uq-progress { position: absolute; left: 6vw; right: 6vw; bottom: 5vh; height: 4px; border-radius: 4px; background: rgba(30,45,90,0.1); overflow: hidden; }
  .uq-progress i { position: absolute; inset: 0; background: linear-gradient(90deg, #E08020, #D63678, #6382EB, #8B5CF6, #10B981); transform-origin: left; transform: scaleX(0); }

  @media (max-width: 900px) {
    .uq-card { width: 76vw; }
    .uq-top { flex-direction: column; align-items: flex-start; }
    .uq-row { top: 50%; }
  }

  @media (prefers-reduced-motion: reduce) {
    .uq-track { height: auto; }
    .uq-stage { position: relative; height: auto; overflow: visible; padding: 90px 0; }
    .uq-top { position: relative; inset: auto; margin-bottom: 40px; }
    .uq-row { position: relative; top: auto; flex-wrap: wrap; justify-content: center; gap: 24px; padding: 0 5vw; transform: none !important; }
    .uq-card { width: min(90vw, 360px); transform: none !important; opacity: 1 !important; }
    .uq-bigword, .uq-progress, .uq-count { display: none; }
    .uq-bar { transform: none; }
  }
</style>

<section class="unique-section" id="team">
  <div class="uq-track">
    <div class="uq-stage">
      <div class="uq-bigword">UNIQUE UNIQUE</div>

      <div class="uq-top">
        <div>
          <div class="uq-kicker">Why it works</div>
          <h2>What Makes It <em>Unique?</em></h2>
        </div>
        <div class="uq-count"><b>01</b><span> / 0${FEATURES.length}</span></div>
      </div>

      <div class="uq-row">
        ${raw(
          FEATURES.map(
            ([t, d, img, c, tint], i) => `
        <div class="uq-card" style="--c:${c};--t:${tint}">
          <div class="uq-art"><span class="uq-num">0${i + 1}</span><img src="${img}" alt="" loading="lazy"></div>
          <div class="uq-body">
            <h3>${t.replace('&', '&amp;')}</h3>
            <p>${d}</p>
            <div class="uq-bar"></div>
          </div>
        </div>`
          ).join('')
        )}
      </div>

      <div class="uq-progress"><i></i></div>
    </div>
  </div>
</section>

<script>
(function () {
  var section = document.querySelector('.unique-section');
  if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var track = section.querySelector('.uq-track');
  var stage = section.querySelector('.uq-stage');
  var header = document.getElementById('siteHeader');
  var row = section.querySelector('.uq-row');
  var cards = [].slice.call(section.querySelectorAll('.uq-card'));
  var arts = cards.map(function (c) { return c.querySelector('.uq-art img'); });
  var bars = cards.map(function (c) { return c.querySelector('.uq-bar'); });
  var big = section.querySelector('.uq-bigword');
  var countEl = section.querySelector('.uq-count b');
  var prog = section.querySelector('.uq-progress i');
  var N = cards.length;

  function c01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function eo(x) { return 1 - Math.pow(1 - x, 3); }

  var headH = -1;
  function syncHeader() {
    var hh = header ? header.offsetHeight : 0;
    if (hh === headH) return;
    headH = hh;
    stage.style.top = hh + 'px';
    stage.style.height = 'calc(100vh - ' + hh + 'px)';
  }

  var ticking = false;
  function update() {
    ticking = false;
    syncHeader();
    var vh = window.innerHeight, off = headH > 0 ? headH : 0;
    var r = track.getBoundingClientRect();
    if (r.bottom < -vh || r.top > vh * 1.5) return;
    var total = track.offsetHeight - (vh - off);
    var p = c01((off - r.top) / total);
    var come = c01((vh - r.top) / (vh - off));
    var W = stage.clientWidth;

    // Which card is centred, as a continuous number: 0 .. N-1, with a short
    // hold at each end so the first and last cards get a moment on their own.
    var pos = c01((p - 0.06) / 0.86) * (N - 1);

    var cw = cards[0].offsetWidth;
    var gap = parseFloat(getComputedStyle(row).columnGap) || W * 0.03;
    var step = cw + gap;
    var x = W / 2 - cw / 2 - pos * step + (1 - eo(come)) * W * 0.5; // the row slides in as the section arrives
    row.style.transform = 'translate3d(' + x.toFixed(1) + 'px,-50%,0)';

    for (var i = 0; i < N; i++) {
      var d = i - pos, ad = Math.min(Math.abs(d), 1.6);
      var s = 1 - 0.14 * Math.min(ad, 1);
      var ry = Math.max(-1, Math.min(1, d)) * -22;
      var o = 1 - 0.5 * Math.min(ad, 1) - 0.4 * Math.max(0, ad - 1);
      cards[i].style.transform = 'rotateY(' + ry.toFixed(2) + 'deg) scale(' + s.toFixed(3) + ')';
      cards[i].style.opacity = (o * c01(come * 2 - i * 0.15)).toFixed(3);
      // the picture inside slides against the card for a little depth
      arts[i].style.transform = 'translateX(' + (Math.max(-1.5, Math.min(1.5, d)) * -40).toFixed(1) + 'px) scale(' + (1 + 0.08 * (1 - Math.min(ad, 1))).toFixed(3) + ')';
      bars[i].style.transform = 'scaleX(' + (0.15 + 0.85 * (1 - Math.min(ad, 1))).toFixed(3) + ')';
    }

    big.style.transform = 'translate3d(' + (-p * W * 0.9 + W * 0.1).toFixed(1) + 'px,-50%,0)';
    countEl.textContent = '0' + (Math.round(pos) + 1);
    prog.style.transform = 'scaleX(' + p.toFixed(4) + ')';
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);
  update();
})();
</script>
`
