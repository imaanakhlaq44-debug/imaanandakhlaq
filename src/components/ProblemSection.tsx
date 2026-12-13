import { html, raw } from 'hono/html'

/*
  "The Crisis of Character" — a pinned, scroll-driven chapter right after the
  hero film. The screen holds still while the visitor scrolls and the story
  plays in five beats, each one taking the whole screen:

    A  0.00-0.24  a collage of our books and characters floats around the
                  heading, then flies out past the camera
    B  0.24-0.44  the lead paragraph, huge, lighting up word by word
    C  0.44-0.72  the three problems, one per screen, with a giant number
    D  0.72-0.86  "...but who they become." with its underline drawing in
    E  0.86-1.00  the video grows from a small card to fill the screen

  Then a band of dawn takes the dark down into the Solution's white: out of
  the dark, into the light. With reduced motion everything is simply stacked.
*/

// Where each picture sits around the heading (% of the stage), its size in
// vw, and its depth: deeper pictures fly out faster.
const COLLAGE: [string, number, number, number, number][] = [
  ['/assets/journey/imaan_pointing_nobg.webp', 10, 56, 13, 1.0],
  ['/assets/journey/akhlaq_pointing_nobg.webp', 90, 56, 13, 1.1],
  ['/assets/covers/lite/book1.webp', 30, 10, 7, 0.6],
  ['/assets/covers/lite/book3.webp', 70, 8, 6.5, 0.7],
  ['/kidba_assets/img/fc_puppet.webp', 10, 12, 9, 0.9],
  ['/assets/covers/lite/book5.webp', 90, 72, 7, 0.8],
  ['/kidba_assets/img/fc_coloring.webp', 26, 86, 9, 0.5],
  ['/assets/covers/lite/book2.webp', 68, 90, 6, 0.6],
  ['/kidba_assets/img/fc_audio.webp', 50, 6, 6, 0.4],
  ['/assets/covers/lite/book4.webp', 8, 86, 5.5, 0.5],
  ['/assets/covers/lite/book6.webp', 92, 12, 5.5, 0.5],
]

const PROBLEMS = ['Moral confusion', 'Weak sense of purpose', 'Disconnect between learning and living']

const LEAD =
  'In a world driven by information, we are losing transformation. Education is producing knowledgeable minds, but not responsible individuals.'

const span = (cls: string, words: string[], from = 0) =>
  words.map((w, i) => `<span class="${cls}" style="--i:${i + from}">${w}</span>`).join(' ')

export const ProblemSection = () => html`
<style>
  .problem-section {
    position: relative; z-index: 5; background: #0b1020; color: #fff; font-family: 'Inter', sans-serif;
    /* it slides up over the hero film (the film script sets the overlap) */
    border-radius: 36px 36px 0 0; box-shadow: 0 -40px 90px rgba(0,0,0,0.55);
  }
  .problem-section::before {
    content: ''; position: absolute; left: 8%; right: 8%; top: 0; height: 2px; z-index: 6;
    background: linear-gradient(90deg, transparent, #F0558F, #FDBA5C, transparent);
    box-shadow: 0 0 24px 4px rgba(240,85,143,0.45);
  }
  .pb-track { position: relative; height: 400vh; }
  .pb-stage { position: sticky; top: 0; height: 100vh; overflow: hidden; }

  /* glows that drift behind everything */
  .pb-glow { position: absolute; border-radius: 50%; filter: blur(100px); pointer-events: none; will-change: transform; }
  .pb-glow.g1 { width: 60vw; height: 60vw; left: -20vw; top: -10vw; background: rgba(214,54,120,0.20); }
  .pb-glow.g2 { width: 50vw; height: 50vw; right: -18vw; bottom: -14vw; background: rgba(224,128,32,0.16); }

  .pb-layer {
    position: absolute; inset: 0; display: flex; flex-direction: column;
    align-items: center; justify-content: center; text-align: center; padding: 0 6vw;
    pointer-events: none;
  }

  /* A: collage + heading */
  .pb-pic {
    position: absolute; left: 0; top: 0; border-radius: 14px; overflow: hidden;
    box-shadow: 0 24px 60px rgba(0,0,0,0.55); will-change: transform, opacity;
  }
  .pb-pic img { display: block; width: 100%; height: auto; filter: saturate(0.55) brightness(0.8); }
  .pb-pic span { display: block; animation: pbFloat 6s ease-in-out infinite; animation-delay: calc(var(--d) * -1s); }
  /* The characters are cut-outs: no card, no crop, full colour, a soft
     shadow on the shape itself. Akhlaq is mirrored so both point inwards. */
  .pb-pic.cut { overflow: visible; border-radius: 0; box-shadow: none; }
  .pb-pic.cut img { filter: drop-shadow(0 24px 40px rgba(0,0,0,0.55)) drop-shadow(0 0 30px rgba(253,186,92,0.18)); }
  .pb-pic.flip img { transform: scaleX(-1); }
  @keyframes pbFloat { 0%,100% { transform: translateY(-8px) rotate(-1deg); } 50% { transform: translateY(8px) rotate(1deg); } }

  .pb-kicker {
    font-family: 'Nunito', sans-serif; font-size: 0.85rem; font-weight: 800; letter-spacing: 4px;
    text-transform: uppercase; color: #FDBA5C; margin-bottom: 22px;
  }
  .pb-title {
    font-family: 'Fredoka One', cursive; font-size: clamp(2.8rem, 8.2vw, 8rem);
    line-height: 1.02; margin: 0; max-width: 14ch; color: #fff; text-shadow: 0 20px 60px rgba(0,0,0,0.6);
  }
  .pb-title .accent { background: linear-gradient(90deg, #F0558F, #E08020); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .tw { display: inline-block; will-change: transform, opacity, filter; }

  /* B: lead */
  .pb-lead {
    font-family: 'Fredoka One', cursive; font-weight: 400;
    font-size: clamp(1.8rem, 4.4vw, 4rem); line-height: 1.22; max-width: 22ch; margin: 0; color: #fff;
  }
  .lw { opacity: 0.14; transition: opacity .12s linear; }
  .lw.hot { color: #FDBA5C; }

  /* C: problems */
  .pb-prob { will-change: transform, opacity; }
  .pb-num {
    position: absolute; left: 50%; top: 50%; transform: translate(-50%, -54%);
    font-family: 'Fredoka One', cursive; font-size: clamp(14rem, 38vw, 34rem); line-height: 1;
    color: transparent; -webkit-text-stroke: 2px rgba(240,85,143,0.35); z-index: -1;
  }
  .pb-x {
    width: clamp(64px, 8vw, 110px); height: clamp(64px, 8vw, 110px); border-radius: 50%;
    display: flex; align-items: center; justify-content: center; margin-bottom: 26px;
    background: linear-gradient(135deg, #D63678, #E08020); box-shadow: 0 18px 50px rgba(214,54,120,0.5);
    font-size: clamp(1.8rem, 3.4vw, 3rem);
  }
  .pb-prob h3 { font-family: 'Fredoka One', cursive; font-weight: 400; font-size: clamp(2.6rem, 7.4vw, 7rem); line-height: 1.04; margin: 0; max-width: 13ch; color: #fff; }
  .pb-step { font-family: 'Nunito', sans-serif; font-weight: 800; letter-spacing: 4px; font-size: .85rem; color: rgba(255,255,255,0.55); margin-top: 26px; text-transform: uppercase; }

  /* D: closing line */
  .pb-close p { font-family: 'Fredoka One', cursive; font-size: clamp(2rem, 5.2vw, 4.8rem); line-height: 1.14; margin: 0; max-width: 18ch; color: #fff; }
  .pb-close .dim { color: rgba(255,255,255,0.5); }
  .pb-close .become { position: relative; display: inline-block; }
  .pb-close .become i {
    position: absolute; left: 0; right: 0; bottom: -0.08em; height: 0.12em; border-radius: 1em;
    background: linear-gradient(90deg, #D63678, #E08020); transform-origin: left; transform: scaleX(0);
  }

  /* E: video */
  .pb-video {
    position: relative; width: min(88vw, calc((100vh - 170px) * 16 / 9)); aspect-ratio: 16 / 9;
    border-radius: 22px; overflow: hidden; pointer-events: auto;
    box-shadow: 0 40px 100px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.1);
    will-change: transform, opacity;
  }
  .pb-video iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }

  /* progress rail */
  .pb-rail { position: absolute; right: 3vw; top: 50%; transform: translateY(-50%); display: flex; flex-direction: column; gap: 12px; z-index: 5; }
  .pb-rail i { display: block; width: 7px; height: 7px; border-radius: 50%; background: rgba(255,255,255,0.25); transition: background .4s, transform .4s; }
  .pb-rail i.on { background: #F0558F; transform: scale(1.7); }

  /* dawn: the night gives way to the Solution's white */
  .pb-dawn { height: 260px; background: linear-gradient(to bottom, #0b1020 0%, #3a2140 30%, #c9787a 62%, #fde3c8 82%, #fff 100%); }

  @media (max-width: 900px) {
    .pb-track { height: 380vh; }
    .pb-rail { display: none; }
    .pb-pic { border-radius: 10px; }
  }

  @media (prefers-reduced-motion: reduce) {
    .pb-track { height: auto; }
    .pb-stage { position: relative; height: auto; overflow: visible; padding: 90px 0; }
    .pb-layer { position: relative; inset: auto; padding: 50px 6vw; }
    .pb-collage, .pb-rail, .pb-num { display: none; }
    .lw { opacity: 1; }
    .pb-close .become i { transform: none; }
  }
</style>

<section class="problem-section" id="explore">
  <div class="pb-track">
    <div class="pb-stage">
      <div class="pb-glow g1"></div>
      <div class="pb-glow g2"></div>

      <div class="pb-layer pb-collage" data-l="a">
        ${raw(
          COLLAGE.map(
            ([src, x, y, w, z], i) =>
              `<div class="pb-pic${src.includes('_nobg') ? ' cut' : ''}${x > 50 && src.includes('_nobg') ? ' flip' : ''}" data-x="${x}" data-y="${y}" data-z="${z}" style="width:${w}vw;--d:${i * 0.7}"><span><img src="${src}" alt="" loading="lazy"></span></div>`
          ).join('')
        )}
      </div>

      <div class="pb-layer" data-l="title">
        <div class="pb-kicker">The Problem</div>
        <h2 class="pb-title">${raw(span('tw', ['The', 'Crisis', 'of']))} <span class="tw accent" style="--i:3">Character</span> ${raw(
          span('tw', ['in', "Today's", 'World'], 4)
        )}</h2>
      </div>

      <div class="pb-layer" data-l="b">
        <p class="pb-lead">${raw(
          LEAD.split(' ')
            .map((w, i) => `<span class="lw${/transformation|responsible/.test(w) ? ' hot' : ''}" style="--i:${i}">${w}</span>`)
            .join(' ')
        )}</p>
      </div>

      ${raw(
        PROBLEMS.map(
          (t, i) => `
      <div class="pb-layer pb-prob" data-l="c${i}">
        <div class="pb-num">0${i + 1}</div>
        <div class="pb-x"><i class="fas fa-times"></i></div>
        <h3>${t}</h3>
        <div class="pb-step">Problem ${i + 1} of ${PROBLEMS.length}</div>
      </div>`
        ).join('')
      )}

      <div class="pb-layer pb-close" data-l="d">
        <p><span class="dim">The question is no longer what children know&hellip;</span><br>but <span class="become">who they become.<i></i></span></p>
      </div>

      <div class="pb-layer" data-l="e">
        <div class="pb-video">
          <iframe src="https://www.youtube.com/embed/zPEgZV3FZbo" title="YouTube video player" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
        </div>
      </div>

      <div class="pb-rail"><i></i><i></i><i></i><i></i><i></i></div>
    </div>
  </div>
  <div class="pb-dawn"></div>
</section>

<script>
(function () {
  var section = document.querySelector('.problem-section');
  if (!section) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var track = section.querySelector('.pb-track');
  var stage = section.querySelector('.pb-stage');
  var header = document.getElementById('siteHeader');
  function L(k) { return section.querySelector('[data-l="' + k + '"]'); }
  var layA = L('a'), layT = L('title'), layB = L('b'), layD = L('d'), layE = L('e');
  var layC = [L('c0'), L('c1'), L('c2')];
  var pics = [].slice.call(layA.querySelectorAll('.pb-pic'));
  var tws = [].slice.call(layT.querySelectorAll('.tw'));
  var lws = [].slice.call(layB.querySelectorAll('.lw'));
  var bec = layD.querySelector('.become i');
  var vid = layE.querySelector('.pb-video');
  var rail = [].slice.call(section.querySelectorAll('.pb-rail i'));
  var g1 = section.querySelector('.g1'), g2 = section.querySelector('.g2');

  function c01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return c01((p - a) / (b - a)); }
  function eo(x) { return 1 - Math.pow(1 - x, 3); }
  function ei(x) { return x * x * x; }
  function show(el, o, tf) { el.style.opacity = o; el.style.visibility = o > 0.001 ? 'visible' : 'hidden'; if (tf != null) el.style.transform = tf; }

  // The stage sticks just under the site header, like the hero film.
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
    var W = stage.clientWidth, H = stage.clientHeight;

    // A: collage flies out past the camera; title comes in, then pushes away.
    var a = seg(p, 0, 0.24);
    var intro = c01((vh - r.top) / (vh * 0.9)); // the title arrives as the section comes up
    for (var i = 0; i < pics.length; i++) {
      var el = pics[i], x = +el.dataset.x, y = +el.dataset.y, z = +el.dataset.z;
      var spread = 1 + ei(a) * 2.4 * z;
      var px = W / 2 + (x / 100 * W - W / 2) * spread - el.offsetWidth / 2;
      var py = H / 2 + (y / 100 * H - H / 2) * spread - el.offsetHeight / 2;
      var s = (0.6 + 0.4 * eo(intro)) * (1 + ei(a) * 1.6 * z);
      show(el, eo(intro) * (1 - seg(a, 0.55, 1)), 'translate3d(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px,0) scale(' + s.toFixed(3) + ')');
    }
    for (var t = 0; t < tws.length; t++) {
      var k = eo(c01(intro * 1.6 - t * 0.09));
      tws[t].style.opacity = k;
      tws[t].style.transform = 'translateY(' + ((1 - k) * 60).toFixed(1) + 'px)';
      tws[t].style.filter = k > 0.98 ? 'none' : 'blur(' + ((1 - k) * 10).toFixed(1) + 'px)';
    }
    var tOut = seg(a, 0.45, 0.95);
    show(layT, 1 - tOut, 'scale(' + (1 + tOut * 0.5).toFixed(3) + ')');

    // B: lead lights word by word.
    var b = seg(p, 0.22, 0.45);
    var bIn = seg(b, 0, 0.12), bOut = seg(b, 0.88, 1);
    show(layB, Math.min(bIn, 1 - bOut), 'translateY(' + ((1 - eo(bIn)) * 60 - eo(bOut) * 60).toFixed(1) + 'px)');
    var lit = seg(b, 0.1, 0.8) * (lws.length + 2);
    for (var w = 0; w < lws.length; w++) lws[w].style.opacity = (0.14 + 0.86 * c01((lit - w) / 2)).toFixed(3);

    // C: one problem per screen.
    for (var c = 0; c < 3; c++) {
      var cs = seg(p, 0.44 + c * 0.093, 0.44 + (c + 1) * 0.093);
      var ci = seg(cs, 0, 0.3), co = c === 2 ? seg(cs, 0.8, 1) : seg(cs, 0.75, 1);
      var sc = 0.8 + 0.2 * eo(ci) + 0.15 * eo(co);
      show(layC[c], Math.min(eo(ci), 1 - co), 'translateY(' + ((1 - eo(ci)) * 90 - eo(co) * 90).toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')');
    }

    // D: closing line, its underline drawing in.
    var d = seg(p, 0.72, 0.9);
    var dIn = seg(d, 0, 0.25), dOut = seg(d, 0.78, 1);
    show(layD, Math.min(eo(dIn), 1 - dOut), 'translateY(' + ((1 - eo(dIn)) * 60).toFixed(1) + 'px) scale(' + (1 - dOut * 0.15).toFixed(3) + ')');
    bec.style.transform = 'scaleX(' + eo(seg(d, 0.2, 0.6)).toFixed(3) + ')';

    // E: video grows from a small card to fill the screen.
    var e = seg(p, 0.84, 0.98);
    show(layE, eo(seg(e, 0, 0.2)), 'scale(' + (0.28 + 0.72 * eo(e)).toFixed(4) + ')');
    vid.style.borderRadius = (44 - 26 * eo(e)).toFixed(1) + 'px';
    layE.style.pointerEvents = e > 0.9 ? 'auto' : 'none';

    var beat = p < 0.23 ? 0 : p < 0.44 ? 1 : p < 0.72 ? 2 : p < 0.86 ? 3 : 4;
    for (var q = 0; q < rail.length; q++) rail[q].classList.toggle('on', q === beat);

    g1.style.transform = 'translate3d(' + (p * 30).toFixed(1) + 'vw,' + (p * 20).toFixed(1) + 'vh,0)';
    g2.style.transform = 'translate3d(' + (p * -25).toFixed(1) + 'vw,' + (p * -30).toFixed(1) + 'vh,0)';
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);
  update();
})();
</script>
`
