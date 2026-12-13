import { html, raw } from 'hono/html'

/*
  "Introducing Imaan & Akhlaq": the sunrise after the Problem's night. A
  pinned, scroll-driven chapter in three beats:

    A  0.00-0.34  a sun rises behind the stage, its rays turning; Imaan and
                  Akhlaq pop up waving, and the name drops in letter by letter
    B  0.34-0.60  the two step aside and the promise is written out, each key
                  word swiped with its own highlighter colour
    C  0.60-1.00  the three pillars arrive one after another along a dotted
                  path that draws itself between them

  With reduced motion everything is simply laid out.
*/

const NAME = 'Imaan & Akhlaq'

const PILLARS: [string, string, string][] = [
  ['Believe with Conviction', '/kidba_assets/img/icon_conviction.webp', '#E08020'],
  ['Act with Integrity', '/kidba_assets/img/icon_integrity.webp', '#D63678'],
  ['Live with Purpose', '/kidba_assets/img/icon_purpose.webp', '#6382EB'],
]

export const SolutionSection = () => html`
<style>
  .solution-section { position: relative; background: #fff; font-family: 'Inter', sans-serif; color: #1E2D5A; }
  .sl-track { position: relative; height: 320vh; }
  .sl-stage { position: sticky; top: 0; height: 100vh; overflow: hidden; background: linear-gradient(#fff 0%, #FFF8EE 100%); }

  /* the sun and its slowly turning rays */
  .sl-sun {
    position: absolute; left: 50%; top: 58%; width: 150vmax; height: 150vmax; margin: -75vmax 0 0 -75vmax;
    border-radius: 50%; pointer-events: none; will-change: transform, opacity;
  }
  .sl-sun::before {
    content: ''; position: absolute; inset: 0; border-radius: 50%;
    background: repeating-conic-gradient(from 0deg, rgba(253,186,92,0.20) 0deg 6deg, rgba(253,186,92,0) 6deg 18deg);
    -webkit-mask: radial-gradient(circle, #000 8%, transparent 62%); mask: radial-gradient(circle, #000 8%, transparent 62%);
    animation: slSpin 60s linear infinite;
  }
  .sl-sun::after {
    content: ''; position: absolute; left: 50%; top: 50%; width: 46vmin; height: 46vmin; margin: -23vmin 0 0 -23vmin; border-radius: 50%;
    background: radial-gradient(circle, #FFE3A3 0%, #FDBA5C 38%, rgba(253,186,92,0.35) 62%, rgba(253,186,92,0) 72%);
    filter: blur(6px);
  }
  @keyframes slSpin { to { transform: rotate(360deg); } }

  .sl-layer { position: absolute; inset: 0; pointer-events: none; }

  /* A: kicker + name */
  .sl-head { display: flex; flex-direction: column; align-items: center; padding-top: 7vh; text-align: center; }
  .sl-kicker { font-family: 'Nunito', sans-serif; font-weight: 800; letter-spacing: 5px; text-transform: uppercase; font-size: .9rem; color: #C2410C; margin-bottom: 10px; }
  .sl-name { font-family: 'Fredoka One', cursive; font-weight: 400; margin: 0; font-size: clamp(3rem, 8.6vw, 8.4rem); line-height: 1; color: #1E2D5A; white-space: nowrap; }
  .sl-name .ch { display: inline-block; will-change: transform, opacity; }
  .sl-name .amp { background: linear-gradient(135deg, #D63678, #E08020); -webkit-background-clip: text; background-clip: text; color: transparent; }

  /* the two characters, waving */
  .sl-kids {
    position: absolute; left: 50%; bottom: 0; width: min(56vw, 78vh); margin-left: calc(min(56vw, 78vh) / -2);
    transform-origin: 50% 100%; will-change: transform, opacity;
  }
  .sl-kids img { display: block; width: 100%; height: auto; filter: drop-shadow(0 30px 40px rgba(120,60,20,0.22)); }

  /* B: the promise */
  .sl-promise {
    position: absolute; left: 7vw; top: 50%; transform: translateY(-50%); width: min(46vw, 640px); will-change: transform, opacity;
  }
  .sl-promise p.big { font-family: 'Fredoka One', cursive; font-size: clamp(2rem, 4.2vw, 3.9rem); line-height: 1.18; margin: 0 0 26px; color: #1E2D5A; }
  .sl-promise .mk {
    background-repeat: no-repeat; background-position: 0 90%; background-size: 0% 44%;
    padding: 0 .08em; border-radius: .12em;
  }
  .sl-promise .mk.m1 { background-image: linear-gradient(rgba(253,186,92,0.75), rgba(253,186,92,0.75)); }
  .sl-promise .mk.m2 { background-image: linear-gradient(rgba(240,85,143,0.45), rgba(240,85,143,0.45)); }
  .sl-promise .mk.m3 { background-image: linear-gradient(rgba(99,130,235,0.40), rgba(99,130,235,0.40)); }
  .sl-promise .mk.m4 { background-image: linear-gradient(rgba(52,199,120,0.40), rgba(52,199,120,0.40)); }
  .sl-promise p.small { font-size: clamp(1.05rem, 1.5vw, 1.3rem); line-height: 1.6; color: #64748b; margin: 0; font-weight: 500; }

  /* C: the pillars */
  .sl-pillars { display: flex; align-items: center; justify-content: center; }
  .sl-path { position: absolute; left: 10vw; right: 10vw; top: 50%; height: 40px; margin-top: -20px; width: 80vw; overflow: visible; }
  .sl-path path { fill: none; stroke: #EE9A4D; stroke-width: 5; stroke-dasharray: 1 16; stroke-linecap: round; vector-effect: non-scaling-stroke; }
  .sl-cards { position: relative; display: flex; gap: clamp(18px, 3vw, 46px); justify-content: center; padding: 0 5vw; }
  .sl-card {
    width: clamp(210px, 24vw, 320px); background: #fff; border-radius: 30px; padding: 92px 26px 34px; position: relative; text-align: center;
    box-shadow: 0 30px 70px rgba(120,60,20,0.14); border: 2px solid transparent; pointer-events: auto;
    will-change: transform, opacity; transition: border-color .3s, box-shadow .3s;
  }
  .sl-card:hover { border-color: var(--c); box-shadow: 0 34px 80px color-mix(in srgb, var(--c) 30%, transparent); }
  .sl-icon {
    position: absolute; left: 50%; top: -58px; width: 132px; height: 132px; margin-left: -66px; border-radius: 50%;
    background: #fff; border: 5px solid var(--c); overflow: hidden; display: flex; align-items: center; justify-content: center;
    box-shadow: 0 18px 40px color-mix(in srgb, var(--c) 35%, transparent);
  }
  .sl-icon img { width: 92%; height: 92%; object-fit: contain; mix-blend-mode: multiply; }
  .sl-num { font-family: 'Nunito', sans-serif; font-weight: 800; letter-spacing: 3px; font-size: .8rem; color: var(--c); text-transform: uppercase; }
  .sl-card h4 { font-family: 'Fredoka One', cursive; font-weight: 400; font-size: clamp(1.4rem, 2vw, 1.9rem); line-height: 1.2; color: #1E2D5A; margin: 8px 0 0; }

  @media (max-width: 900px) {
    .sl-track { height: 340vh; }
    .sl-kids { width: min(92vw, 60vh); margin-left: calc(min(92vw, 60vh) / -2); }
    .sl-promise { left: 7vw; right: 7vw; width: auto; top: 42%; bottom: auto; transform: none; text-align: center; }
    .sl-promise p.big { font-size: clamp(1.6rem, 7.4vw, 2.4rem); margin-bottom: 16px; }
    .sl-promise p.small { font-size: 1rem; }
    .sl-cards { flex-direction: column; align-items: center; gap: 22px; }
    .sl-card { width: min(86vw, 380px); padding: 22px 18px 22px 112px; text-align: left; min-height: 104px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: center; }
    .sl-icon { width: 80px; height: 80px; top: 50%; left: 16px; margin: -40px 0 0 0; border-width: 4px; }
    .sl-card h4 { font-size: 1.3rem; margin-top: 4px; }
    .sl-path { display: none; }
  }

  @media (prefers-reduced-motion: reduce) {
    .sl-track { height: auto; }
    .sl-stage { position: relative; height: auto; overflow: visible; padding: 60px 0 90px; }
    .sl-layer, .sl-kids, .sl-promise { position: relative; inset: auto; left: auto; bottom: auto; top: auto; transform: none; margin: 0 auto; }
    .sl-promise { padding: 40px 7vw; width: auto; text-align: center; }
    .sl-promise .mk { background-size: 100% 44%; }
    .sl-cards { flex-wrap: wrap; gap: 90px 30px; padding-top: 70px; }
    .sl-path, .sl-sun::before { display: none; }
  }
</style>

<section class="solution-section" id="solution">
  <div class="sl-track">
    <div class="sl-stage">
      <div class="sl-sun"></div>

      <div class="sl-layer sl-head" data-s="head">
        <div class="sl-kicker">Introducing</div>
        <h2 class="sl-name">${raw(
          [...NAME]
            .map((c) => (c === ' ' ? ' ' : `<span class="ch${c === '&' ? ' amp' : ''}">${c === '&' ? '&amp;' : c}</span>`))
            .join('')
        )}</h2>
      </div>

      <div class="sl-kids" data-s="kids"><img src="/assets/brand/welcome-imaan-akhlaq.webp" alt="Imaan and Akhlaq waving hello" loading="lazy"></div>

      <div class="sl-promise" data-s="promise">
        <p class="big">Where <span class="mk m1">faith</span> meets <span class="mk m2">character</span>, and <span class="mk m3">learning</span> becomes <span class="mk m4">living.</span></p>
        <p class="small">A holistic program designed to raise children with strong foundations.</p>
      </div>

      <div class="sl-layer sl-pillars" data-s="pillars">
        <svg class="sl-path" viewBox="0 0 1000 40" preserveAspectRatio="none"><path d="M0 20 C 160 -10, 330 50, 500 20 S 840 -10, 1000 20" /></svg>
        <div class="sl-cards">
          ${raw(
            PILLARS.map(
              ([t, img, c], i) => `
          <div class="sl-card" style="--c:${c}">
            <div class="sl-icon"><img src="${img}" alt="" loading="lazy"></div>
            <div class="sl-num">Pillar ${i + 1}</div>
            <h4>${t}</h4>
          </div>`
            ).join('')
          )}
        </div>
      </div>
    </div>
  </div>
</section>

<script>
(function () {
  var section = document.querySelector('.solution-section');
  if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var track = section.querySelector('.sl-track');
  var stage = section.querySelector('.sl-stage');
  var header = document.getElementById('siteHeader');
  function S(k) { return section.querySelector('[data-s="' + k + '"]'); }
  var head = S('head'), kids = S('kids'), promise = S('promise'), pillars = S('pillars');
  var sun = section.querySelector('.sl-sun');
  var chs = [].slice.call(head.querySelectorAll('.ch'));
  var kicker = head.querySelector('.sl-kicker');
  var marks = [].slice.call(promise.querySelectorAll('.mk'));
  var small = promise.querySelector('.small');
  var cards = [].slice.call(section.querySelectorAll('.sl-card'));
  var path = section.querySelector('.sl-path path');
  var pathLen = 0;

  function c01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return c01((p - a) / (b - a)); }
  function eo(x) { return 1 - Math.pow(1 - x, 3); }
  // overshoot, for the pop-ups
  function back(x) { var c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
  function vis(el, o) { el.style.opacity = o; el.style.visibility = o > 0.001 ? 'visible' : 'hidden'; }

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
    var come = c01((vh - r.top) / (vh - off)); // 0 as the section appears, 1 once pinned
    var narrow = window.innerWidth <= 900;
    var W = stage.clientWidth, H = stage.clientHeight;

    // the sun rises as the section comes up, and sinks a little at the end
    var rise = eo(c01(come * 0.8 + seg(p, 0, 0.2) * 0.2));
    sun.style.transform = 'translateY(' + ((1 - rise) * 40 + seg(p, 0.6, 1) * 12).toFixed(2) + 'vh) scale(' + (0.6 + 0.4 * rise).toFixed(3) + ')';
    sun.style.opacity = (0.35 + 0.65 * rise - seg(p, 0.7, 1) * 0.4).toFixed(3);

    // A: name drops in letter by letter
    var a = seg(p, 0, 0.2);
    var nameIn = c01(come * 0.5 + a * 0.9);
    vis(kicker, eo(c01(nameIn * 3)));
    for (var i = 0; i < chs.length; i++) {
      var k = c01(nameIn * 1.8 - i * 0.06);
      chs[i].style.opacity = c01(k * 2);
      chs[i].style.transform = 'translateY(' + ((1 - back(k)) * -80).toFixed(1) + 'px) rotate(' + ((1 - eo(k)) * (i % 2 ? 12 : -12)).toFixed(1) + 'deg)';
    }
    var headOut = seg(p, 0.3, 0.42);
    vis(head, 1 - headOut);
    head.style.transform = 'translateY(' + (-headOut * 60).toFixed(1) + 'px)';

    // characters pop up, then step aside for the promise
    var pop = back(c01(come * 0.6 + a * 0.6));
    var b = seg(p, 0.32, 0.46);
    var eb = eo(b);
    var cOut = seg(p, 0.58, 0.68);
    var kx = narrow ? 0 : eb * W * 0.22;
    // on a phone the kids go up into the top part of the screen so the
    // promise has the lower part to itself
    var kidsH = kids.offsetHeight || 1;
    var ksT = narrow ? Math.min(0.6, (H * 0.38 - 16) / kidsH) : 0.82;
    var ky = (1 - pop) * H * 0.6 + (narrow ? -eb * H * 0.6 : 0);
    var ks = (1 - (1 - ksT) * eb) * (1 - 0.15 * cOut);
    kids.style.transform = 'translate3d(' + kx.toFixed(1) + 'px,' + (ky - cOut * H * 0.25).toFixed(1) + 'px,0) scale(' + ks.toFixed(3) + ')';
    vis(kids, c01(come * 3) * (1 - cOut));

    // B: the promise, its words swiped one after another
    var bIn = seg(p, 0.36, 0.46);
    var bOut = seg(p, 0.58, 0.66);
    vis(promise, Math.min(eo(bIn), 1 - bOut));
    var px = narrow ? 0 : (1 - eo(bIn)) * -60;
    promise.style.transform = (narrow ? '' : 'translateY(-50%) ') + 'translate(' + px.toFixed(1) + 'px,' + (bOut * -50).toFixed(1) + 'px)';
    for (var m = 0; m < marks.length; m++) {
      var mk = eo(seg(p, 0.42 + m * 0.035, 0.46 + m * 0.035));
      marks[m].style.backgroundSize = (mk * 100).toFixed(1) + '% 44%';
    }
    small.style.opacity = eo(seg(p, 0.5, 0.56));

    // C: pillars one by one, the path drawing itself between them
    vis(pillars, seg(p, 0.6, 0.64));
    if (!pathLen) { try { pathLen = path.getTotalLength(); } catch (e) { pathLen = 1100; } }
    var draw = eo(seg(p, 0.62, 0.92));
    path.parentNode.style.clipPath = 'inset(0 ' + ((1 - draw) * 100).toFixed(1) + '% 0 0)';
    for (var c = 0; c < cards.length; c++) {
      var ck = c01(seg(p, 0.64 + c * 0.09, 0.74 + c * 0.09));
      var from = narrow ? [0, 120] : [[-160, 60], [0, 160], [160, 60]][c];
      var bk = back(ck);
      cards[c].style.opacity = c01(ck * 2.5);
      cards[c].style.transform = 'translate(' + ((1 - bk) * from[0]).toFixed(1) + 'px,' + ((1 - bk) * from[1]).toFixed(1) + 'px) rotate(' + ((1 - eo(ck)) * (c - 1) * 14).toFixed(1) + 'deg) scale(' + (0.7 + 0.3 * bk).toFixed(3) + ')';
      var ic = cards[c].querySelector('.sl-icon');
      ic.style.transform = 'rotate(' + ((1 - eo(ck)) * -180).toFixed(1) + 'deg) scale(' + (0.4 + 0.6 * back(c01(ck * 1.2))).toFixed(3) + ')';
    }
    if (narrow) {
      // on a phone the column is taller than the screen: slide it up as the pillars arrive
      var colH = pillars.querySelector('.sl-cards').offsetHeight;
      var shift = Math.max(0, colH - H * 0.82) * eo(seg(p, 0.7, 0.95));
      pillars.querySelector('.sl-cards').style.transform = 'translateY(' + (-shift + Math.max(0, colH - H * 0.82) / 2).toFixed(1) + 'px)';
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);
  update();
})();
</script>
`
