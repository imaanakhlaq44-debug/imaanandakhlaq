import { html } from 'hono/html'

/*
  "Enter the World of Imaan & Akhlaq": the visitor literally goes in. A
  pinned, scroll-driven chapter in four beats:

    A  0.00-0.28  a round, glowing portal hangs under the heading with the
                  world inside it; scrolling opens it until it fills the
                  screen and the heading rushes past the camera
    B  0.28-0.62  inside, Imaan walks in from the left and Akhlaq from the
                  right, each with a card about who they are
    C  0.62-0.80  the two walk off together down the path into the world:
                  "From Imaan & Akhlaq... to Raiah & Naseer."
    D  0.80-1.00  "...they are meant to be lived."

  With reduced motion everything is simply laid out.
*/

export const StoryWorldV2 = () => html`
<style>
  .story-world { position: relative; background: #141a3a; color: #fff; font-family: 'Inter', sans-serif; }
  .sw-track { position: relative; height: 340vh; }
  .sw-stage {
    position: sticky; top: 0; height: 100vh; overflow: hidden;
    background: radial-gradient(ellipse at 50% 30%, #3b2a6b 0%, #1E2D5A 45%, #12183a 100%);
  }

  /* twinkling stars around the portal */
  .sw-stars { position: absolute; inset: 0; pointer-events: none; }
  .sw-stars i {
    position: absolute; width: 3px; height: 3px; border-radius: 50%; background: #fff;
    box-shadow: 0 0 8px 2px rgba(255,236,190,0.7); animation: swTw 3s ease-in-out infinite;
  }
  @keyframes swTw { 0%,100% { opacity: .2; transform: scale(.6); } 50% { opacity: 1; transform: scale(1.2); } }

  /* the world, seen through the portal */
  .sw-world {
    position: absolute; inset: 0; will-change: clip-path;
    clip-path: circle(20vmin at 50% 64%);
  }
  .sw-world img {
    position: absolute; inset: -4%; width: 108%; height: 108%; object-fit: cover; object-position: 50% 62%;
    will-change: transform;
  }
  .sw-world::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to top, rgba(10,12,35,0.75), rgba(10,12,35,0) 45%); pointer-events: none; }
  .sw-ring {
    position: absolute; left: 50%; top: 64%; width: 40vmin; height: 40vmin; margin: -20vmin 0 0 -20vmin; border-radius: 50%;
    border: 3px solid rgba(253,186,92,0.9); pointer-events: none; will-change: transform, opacity;
    box-shadow: 0 0 40px 8px rgba(253,186,92,0.45), inset 0 0 40px 6px rgba(253,186,92,0.35);
  }
  .sw-ring::before {
    content: ''; position: absolute; inset: -18px; border-radius: 50%;
    border: 2px dashed rgba(255,255,255,0.35); animation: swSpin 24s linear infinite;
  }
  @keyframes swSpin { to { transform: rotate(360deg); } }

  .sw-head {
    position: absolute; left: 0; right: 0; top: 5vh; text-align: center; padding: 0 5vw; pointer-events: none;
    will-change: transform, opacity;
  }
  .sw-kicker { font-family: 'Nunito', sans-serif; font-weight: 800; letter-spacing: 5px; font-size: .85rem; text-transform: uppercase; color: #FDBA5C; }
  .sw-head h2 {
    font-family: 'Fredoka One', cursive; font-weight: 400; margin: 10px 0 0; color: #fff;
    font-size: clamp(2.4rem, 5.6vw, 5.2rem); line-height: 1.05; text-shadow: 0 14px 40px rgba(0,0,0,0.45);
  }
  .sw-head h2 em { font-style: normal; background: linear-gradient(90deg, #FDBA5C, #F0558F); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .sw-hint { margin-top: 12px; font-size: .95rem; color: rgba(255,255,255,0.7); }

  /* B: the heroes and their cards */
  .sw-hero { position: absolute; bottom: 4vh; width: min(22vw, 34vh); will-change: transform, opacity; pointer-events: none; }
  .sw-hero img { display: block; width: 100%; height: auto; filter: drop-shadow(0 24px 30px rgba(0,0,0,0.5)); }
  .sw-hero.imaan { left: 50%; }
  .sw-hero.akhlaq { left: 50%; }
  .sw-hero.akhlaq img { transform: scaleX(-1); }
  .sw-bob { animation: swBob 1.1s ease-in-out infinite; }
  @keyframes swBob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }

  .sw-card {
    position: absolute; top: 18vh; width: min(30vw, 360px); padding: 22px 24px; border-radius: 20px;
    background: rgba(16,20,52,0.62); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
    border: 1px solid rgba(255,255,255,0.28); box-shadow: 0 20px 50px rgba(0,0,0,0.35);
    will-change: transform, opacity; pointer-events: none;
  }
  .sw-card.imaan { left: 6vw; }
  .sw-card.akhlaq { right: 6vw; }
  .sw-card .tag { font-family: 'Nunito', sans-serif; font-weight: 800; letter-spacing: 3px; font-size: .75rem; text-transform: uppercase; color: #FDBA5C; }
  .sw-card h3 { font-family: 'Fredoka One', cursive; font-weight: 400; font-size: clamp(1.8rem, 2.8vw, 2.6rem); margin: 4px 0 8px; color: #fff; }
  .sw-card p { margin: 0; font-size: 1rem; line-height: 1.55; color: rgba(255,255,255,0.92); }

  /* C + D: lines over the world */
  .sw-line {
    position: absolute; left: 0; right: 0; text-align: center; padding: 0 6vw; pointer-events: none;
    font-family: 'Fredoka One', cursive; color: #fff; text-shadow: 0 10px 34px rgba(0,0,0,0.55);
    will-change: transform, opacity;
  }
  .sw-line.c { top: 12vh; font-size: clamp(2rem, 4.6vw, 4.2rem); line-height: 1.12; }
  .sw-line.c .to { color: #FFD08A; }
  .sw-line.d { top: 50%; transform: translateY(-50%); font-size: clamp(2rem, 4.8vw, 4.6rem); line-height: 1.15; }
  .sw-line.d .dim { color: rgba(255,255,255,0.65); }
  .sw-line.d .lived { position: relative; display: inline-block; color: #FDBA5C; }
  .sw-line.d .lived i { position: absolute; left: 0; right: 0; bottom: -0.06em; height: 0.11em; border-radius: 1em; background: linear-gradient(90deg, #F0558F, #FDBA5C); transform-origin: left; transform: scaleX(0); }
  .sw-veil { position: absolute; inset: 0; background: rgba(10,12,35,0.6); opacity: 0; pointer-events: none; }
  /* the veil dims the world behind the lines, never the lines themselves */
  .sw-veil { z-index: 2; } .sw-line { z-index: 3; }

  @media (max-width: 900px) {
    .sw-hero { width: min(40vw, 30vh); }
    .sw-card { top: auto; bottom: 40vh; width: auto; left: 6vw !important; right: 6vw !important; }
  }

  @media (prefers-reduced-motion: reduce) {
    .sw-track { height: auto; }
    .sw-stage { position: relative; height: auto; padding: 60px 0; }
    .sw-world { position: relative; height: 60vh; clip-path: none !important; }
    .sw-ring, .sw-stars, .sw-veil { display: none; }
    .sw-head, .sw-hero, .sw-card, .sw-line { position: relative; inset: auto; left: auto !important; right: auto !important; top: auto; bottom: auto; transform: none !important; margin: 24px auto; width: auto; max-width: 640px; }
    .sw-hero { width: 200px; display: inline-block; }
    .sw-line.d .lived i { transform: none; }
  }
</style>

<section class="story-world" id="stories">
  <div class="sw-track">
    <div class="sw-stage">
      <div class="sw-stars">
        ${[...Array(26)].map((_, i) => html`<i style="left:${(i * 37 + 11) % 100}%;top:${(i * 53 + 7) % 92}%;animation-delay:${((i * 0.37) % 3).toFixed(2)}s"></i>`)}
      </div>

      <div class="sw-world"><img src="/kidba_assets/img/hero_bg_magical.webp" alt="The world of Imaan & Akhlaq: a glowing town on green hills under the moon" loading="lazy"></div>
      <div class="sw-ring"></div>

      <div class="sw-head">
        <div class="sw-kicker">Step inside</div>
        <h2>Enter the World of <em>Imaan &amp; Akhlaq</em></h2>
        <div class="sw-hint">Follow two young heroes as they navigate challenges, defeat negative traits, and grow into symbols of faith and character.</div>
      </div>

      <div class="sw-hero imaan"><div class="sw-bob"><img src="/assets/journey/imaan_pointing_nobg.webp" alt="Imaan" loading="lazy"></div></div>
      <div class="sw-hero akhlaq"><div class="sw-bob" style="animation-delay:-.55s"><img src="/assets/journey/akhlaq_pointing_nobg.webp" alt="Akhlaq" loading="lazy"></div></div>

      <div class="sw-card imaan">
        <div class="tag">Meet</div>
        <h3>Imaan</h3>
        <p>A pure heart striving for goodness. Through every trial, she demonstrates faith and unwavering resolve.</p>
      </div>
      <div class="sw-card akhlaq">
        <div class="tag">Meet</div>
        <h3>Akhlaq</h3>
        <p>The embodiment of good manners and resilience. He shows what true ethical character looks like in action.</p>
      </div>

      <div class="sw-line c">From Imaan &amp; Akhlaq&hellip;<br><span class="to">to Raiah &amp; Naseer.</span></div>

      <div class="sw-veil"></div>
      <div class="sw-line d"><span class="dim">The values aren't just meant to be learned&hellip;</span><br>they are meant to be <span class="lived">lived.<i></i></span></div>
    </div>
  </div>
</section>

<script>
(function () {
  var section = document.querySelector('.story-world');
  if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var track = section.querySelector('.sw-track');
  var stage = section.querySelector('.sw-stage');
  var header = document.getElementById('siteHeader');
  var world = section.querySelector('.sw-world'), img = world.querySelector('img');
  var ring = section.querySelector('.sw-ring'), stars = section.querySelector('.sw-stars');
  var head = section.querySelector('.sw-head');
  var hI = section.querySelector('.sw-hero.imaan'), hA = section.querySelector('.sw-hero.akhlaq');
  var cI = section.querySelector('.sw-card.imaan'), cA = section.querySelector('.sw-card.akhlaq');
  var lineC = section.querySelector('.sw-line.c'), lineD = section.querySelector('.sw-line.d');
  var lived = lineD.querySelector('.lived i'), veil = section.querySelector('.sw-veil');

  function c01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return c01((p - a) / (b - a)); }
  function eo(x) { return 1 - Math.pow(1 - x, 3); }
  function eio(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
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
    var W = stage.clientWidth, H = stage.clientHeight;
    var narrow = window.innerWidth <= 900;
    var vmin = Math.min(W, H) / 100;

    // A: the portal opens until the world fills the screen
    var a = eio(seg(p, 0.02, 0.28));
    var r0 = 20 * vmin, rMax = Math.hypot(W, H) * 0.62;
    var cy = 64 - 14 * a; // the centre drifts up a little as it opens
    world.style.clipPath = 'circle(' + (r0 + (rMax - r0) * a).toFixed(1) + 'px at 50% ' + cy.toFixed(1) + '%)';
    var drift = seg(p, 0.28, 1);
    img.style.transform = 'scale(' + (1.35 - 0.3 * a + 0.12 * drift).toFixed(4) + ') translateY(' + (-drift * 2).toFixed(2) + '%)';
    ring.style.transform = 'scale(' + (1 + a * ((rMax / r0) - 1)).toFixed(3) + ')';
    vis(ring, 1 - seg(a, 0.35, 0.8));
    vis(stars, 1 - seg(a, 0.3, 0.9));
    var ho = seg(p, 0.06, 0.24);
    vis(head, 1 - ho);
    head.style.transform = 'scale(' + (1 + ho * 0.9).toFixed(3) + ') translateY(' + (-ho * 40).toFixed(1) + 'px)';

    // B: Imaan walks in from the left, then Akhlaq from the right
    var heroW = hI.offsetWidth;
    var gap = narrow ? W * 0.2 : W * 0.13;
    var iIn = eo(seg(p, 0.28, 0.4)), aIn = eo(seg(p, 0.4, 0.52));
    // C: both walk off together down the path, getting smaller
    var go = eio(seg(p, 0.62, 0.8));
    var walkY = -go * H * 0.24, walkS = 1 - go * 0.55;
    var ix = -heroW / 2 - gap + (1 - iIn) * -W * 0.6 + go * gap * 0.75;
    var ax = -heroW / 2 + gap + (1 - aIn) * W * 0.6 - go * gap * 0.75;
    hI.style.transform = 'translate3d(' + ix.toFixed(1) + 'px,' + walkY.toFixed(1) + 'px,0) scale(' + walkS.toFixed(3) + ')';
    hA.style.transform = 'translate3d(' + ax.toFixed(1) + 'px,' + walkY.toFixed(1) + 'px,0) scale(' + walkS.toFixed(3) + ')';
    hI.style.transformOrigin = hA.style.transformOrigin = '50% 100%';
    var heroFade = 1 - seg(p, 0.76, 0.82);
    vis(hI, c01(iIn * 1.5) * heroFade);
    vis(hA, c01(aIn * 1.5) * heroFade);

    var cIo = seg(p, 0.33, 0.4), cAo = seg(p, 0.45, 0.52), cOut = seg(p, 0.58, 0.63);
    vis(cI, Math.min(eo(cIo), 1 - cOut));
    cI.style.transform = 'translate(' + ((1 - eo(cIo)) * -60).toFixed(1) + 'px,' + (cOut * -40).toFixed(1) + 'px)';
    vis(cA, Math.min(eo(cAo), 1 - cOut));
    cA.style.transform = 'translate(' + ((1 - eo(cAo)) * 60).toFixed(1) + 'px,' + (cOut * -40).toFixed(1) + 'px)';

    // C: the line about where they are headed
    var lc = seg(p, 0.63, 0.7), lco = seg(p, 0.78, 0.83);
    vis(lineC, Math.min(eo(lc), 1 - lco));
    lineC.style.transform = 'translateY(' + ((1 - eo(lc)) * 40 - lco * 40).toFixed(1) + 'px)';

    // D: the world dims and the closing line lands
    var d = seg(p, 0.82, 0.9);
    veil.style.opacity = Math.max(eo(d), 0.55 * Math.min(eo(lc), 1 - lco));
    vis(lineD, eo(d));
    lineD.style.transform = 'translateY(calc(-50% + ' + ((1 - eo(d)) * 50).toFixed(1) + 'px))';
    lived.style.transform = 'scaleX(' + eo(seg(p, 0.88, 0.96)).toFixed(3) + ')';
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);
  update();
})();
</script>
`
