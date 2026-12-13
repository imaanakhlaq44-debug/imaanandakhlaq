import { html, raw } from 'hono/html'

/*
  "A Complete Learning Ecosystem" as a little solar system. Pinned and
  scroll-driven:

    A  0.00-0.18  Imaan & Akhlaq glow at the centre as the hub; the orbit
                  rings draw themselves around them
    B  0.18-0.82  the six parts launch from the hub one by one, each on its
                  own beam of light, and take their place on the orbit,
                  which keeps turning slowly as the visitor scrolls
    C  0.82-1.00  everything is lit; every planet is a link

  With reduced motion the six are a plain grid of links.
*/

// [title, link, picture, colour, light picture (white background)?]
const PARTS: [string, string, string, string, boolean][] = [
  ['Curriculum Books', '/products/books', '/kidba_assets/img/fc_books_real.webp', '#E08020', false],
  ['Coloring Books', '/products/coloring', '/kidba_assets/img/fc_coloring.webp', '#D63678', false],
  ['Imaan & Akhlaq Clubs', '/club', '/kidba_assets/img/lite/3d_school.webp', '#1A936F', false],
  ['Puppet Shows', '/products/puppet', '/kidba_assets/img/fc_puppet.webp', '#6382EB', false],
  ['Audio Stories Portal', '/products/audio', '/kidba_assets/img/fc_audio.webp', '#F59E0B', false],
  ['Games Portal', '/products/games', '/kidba_assets/img/lite/icon_game.webp', '#A855F7', true],
]

export const EcosystemSection = () => html`
<style>
  .eco-section { position: relative; background: #0d1222; color: #fff; font-family: 'Inter', sans-serif; }
  .eco-track { position: relative; height: 280vh; }
  .eco-stage {
    position: sticky; top: 0; height: 100vh; overflow: hidden;
    background: radial-gradient(ellipse at 50% 58%, #1d2550 0%, #111834 40%, #0b0f1f 100%);
  }
  .eco-dust { position: absolute; inset: 0; pointer-events: none; }
  .eco-dust i { position: absolute; width: 2px; height: 2px; border-radius: 50%; background: rgba(255,255,255,0.7); animation: ecoTw 4s ease-in-out infinite; }
  @keyframes ecoTw { 0%,100% { opacity: .15; } 50% { opacity: .9; } }

  .eco-head { position: absolute; left: 0; right: 0; top: 4vh; text-align: center; padding: 0 5vw; z-index: 4; pointer-events: none; will-change: transform, opacity; }
  .eco-kicker { font-family: 'Nunito', sans-serif; font-weight: 800; letter-spacing: 5px; font-size: .85rem; text-transform: uppercase; color: #FDBA5C; }
  .eco-section h2 { font-family: 'Fredoka One', cursive; font-weight: 400; margin: 6px 0 0; color: #fff; font-size: clamp(2rem, 4.4vw, 4rem); line-height: 1.05; }
  .eco-section h2 em { font-style: normal; background: linear-gradient(90deg, #FDBA5C, #F0558F, #A855F7); -webkit-background-clip: text; background-clip: text; color: transparent; }

  .eco-svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1; }
  .eco-svg ellipse { fill: none; stroke: rgba(255,255,255,0.14); stroke-width: 1.5; stroke-dasharray: 4 8; }
  .eco-svg line { stroke-width: 2.5; stroke-linecap: round; }

  .eco-hub {
    position: absolute; left: 50%; top: 56%; width: min(21vw, 27vh); height: min(21vw, 27vh); margin: calc(min(21vw, 27vh) / -2) 0 0 calc(min(21vw, 27vh) / -2);
    border-radius: 50%; z-index: 2; will-change: transform, opacity;
    background: radial-gradient(circle, #FFE3A3 0%, #FDBA5C 45%, #E08020 100%);
    box-shadow: 0 0 0 10px rgba(253,186,92,0.14), 0 0 80px 20px rgba(253,186,92,0.4);
    display: flex; align-items: flex-end; justify-content: center; overflow: hidden;
  }
  .eco-hub img { width: 118%; height: auto; margin-bottom: -6%; }
  .eco-hub-pulse { position: absolute; inset: -10px; border-radius: 50%; border: 2px solid rgba(253,186,92,0.6); animation: ecoPulse 2.6s ease-out infinite; }
  @keyframes ecoPulse { from { transform: scale(1); opacity: .8; } to { transform: scale(1.6); opacity: 0; } }

  .eco-node {
    position: absolute; left: 0; top: 0; z-index: 3; text-decoration: none; color: #fff; text-align: center;
    width: 150px; margin-left: -75px; will-change: transform, opacity;
  }
  .eco-orb {
    width: clamp(78px, 8.4vw, 118px); height: clamp(78px, 8.4vw, 118px); margin: 0 auto; border-radius: 50%; overflow: hidden;
    border: 4px solid var(--c); background: #0b0f1f;
    box-shadow: 0 0 0 6px color-mix(in srgb, var(--c) 18%, transparent), 0 14px 40px color-mix(in srgb, var(--c) 45%, transparent);
    transition: transform .35s cubic-bezier(.34,1.56,.64,1), box-shadow .35s;
  }
  .eco-orb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .eco-node.light .eco-orb { background: #fff; }
  .eco-node.light .eco-orb img { object-fit: contain; padding: 8%; }
  .eco-label {
    display: inline-block; margin-top: 10px; padding: 6px 14px; border-radius: 30px; font-weight: 800; font-size: .95rem; line-height: 1.25;
    background: rgba(13,18,34,0.75); border: 1px solid color-mix(in srgb, var(--c) 55%, transparent);
  }
  .eco-label i { margin-left: 6px; font-size: .8em; color: var(--c); }
  .eco-node:hover .eco-orb { transform: scale(1.14); box-shadow: 0 0 0 10px color-mix(in srgb, var(--c) 28%, transparent), 0 18px 50px color-mix(in srgb, var(--c) 65%, transparent); }

  .eco-hint { margin-top: 8px; font-size: .95rem; color: rgba(255,255,255,0.7); opacity: 0; }

  @media (max-width: 900px) {
    .eco-node { width: 110px; margin-left: -55px; }
    .eco-label { font-size: .78rem; padding: 4px 10px; }
    .eco-hub { width: 30vw; height: 30vw; margin: -15vw 0 0 -15vw; }
  }

  @media (prefers-reduced-motion: reduce) {
    .eco-track { height: auto; }
    .eco-stage { position: relative; height: auto; overflow: visible; padding: 90px 5vw; display: flex; flex-wrap: wrap; justify-content: center; gap: 40px; }
    .eco-head { position: relative; inset: auto; width: 100%; }
    .eco-svg, .eco-hub, .eco-dust, .eco-hint { display: none; }
    .eco-node { position: relative; margin: 0; transform: none !important; opacity: 1 !important; }
  }
</style>

<section class="eco-section" id="programs">
  <div class="eco-track">
    <div class="eco-stage">
      <div class="eco-dust">
        ${raw([...Array(40)].map((_, i) => `<i style="left:${(i * 29 + 5) % 100}%;top:${(i * 47 + 13) % 100}%;animation-delay:${((i * 0.41) % 4).toFixed(2)}s"></i>`).join(''))}
      </div>

      <div class="eco-head">
        <div class="eco-kicker">Everything in one place</div>
        <h2>A Complete Learning <em>Ecosystem</em></h2>
        <div class="eco-hint">Tap any planet to explore it</div>
      </div>

      <svg class="eco-svg">
        <ellipse class="o1"></ellipse>
        <ellipse class="o2"></ellipse>
        ${raw(PARTS.map(([, , , c]) => `<line stroke="${c}"></line>`).join(''))}
      </svg>

      <div class="eco-hub"><div class="eco-hub-pulse"></div><img src="/assets/brand/welcome-imaan-akhlaq.webp" alt="Imaan and Akhlaq" loading="lazy"></div>

      ${raw(
        PARTS.map(
          ([t, href, img, c, light]) => `
      <a class="eco-node${light ? ' light' : ''}" href="${href}" style="--c:${c}">
        <div class="eco-orb"><img src="${img}" alt="" loading="lazy"></div>
        <span class="eco-label">${t.replace('&', '&amp;')}<i class="fas fa-arrow-right"></i></span>
      </a>`
        ).join('')
      )}

    </div>
  </div>
</section>

<script>
(function () {
  var section = document.querySelector('.eco-section');
  if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var track = section.querySelector('.eco-track');
  var stage = section.querySelector('.eco-stage');
  var header = document.getElementById('siteHeader');
  var head = section.querySelector('.eco-head');
  var hub = section.querySelector('.eco-hub');
  var o1 = section.querySelector('.o1'), o2 = section.querySelector('.o2');
  var lines = [].slice.call(section.querySelectorAll('.eco-svg line'));
  var nodes = [].slice.call(section.querySelectorAll('.eco-node'));
  var hint = section.querySelector('.eco-hint');
  var N = nodes.length;

  function c01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return c01((p - a) / (b - a)); }
  function eo(x) { return 1 - Math.pow(1 - x, 3); }
  function back(x) { var c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }

  var headH = -1;
  function syncHeader() {
    var hh = header ? header.offsetHeight : 0;
    if (hh === headH) return;
    headH = hh;
    stage.style.top = hh + 'px';
    stage.style.height = 'calc(100vh - ' + hh + 'px)';
  }

  // an ellipse drawn as far as t (0..1) with a dash trick
  function drawEllipse(el, cx, cy, rx, ry, t) {
    el.setAttribute('cx', cx); el.setAttribute('cy', cy); el.setAttribute('rx', rx); el.setAttribute('ry', ry);
    var len = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
    el.style.strokeDasharray = t >= 1 ? '4 8' : (len * t).toFixed(1) + ' ' + len.toFixed(1);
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
    var W = stage.clientWidth, H = stage.clientHeight;
    var narrow = window.innerWidth <= 900;

    var cx = W / 2, cy = H * 0.56;
    var rx = Math.min(W * (narrow ? 0.36 : 0.34), 560), ry = Math.min(H * 0.25, narrow ? W * 0.55 : 340);

    // A: hub and rings
    var hubIn = back(c01(come * 0.7 + seg(p, 0, 0.1) * 0.3));
    hub.style.transform = 'scale(' + Math.max(0, hubIn).toFixed(3) + ')';
    hub.style.opacity = c01(come * 2);
    head.style.opacity = c01(come * 1.6);
    head.style.transform = 'translateY(' + ((1 - eo(c01(come))) * 40).toFixed(1) + 'px)';
    var ring = eo(seg(p, 0.02, 0.2));
    drawEllipse(o1, cx, cy, rx, ry, ring);
    drawEllipse(o2, cx, cy, rx * 0.62, ry * 0.62, eo(seg(p, 0.06, 0.22)));

    // B: launch each part onto the turning orbit
    var spin = p * 70; // degrees the orbit has turned
    for (var i = 0; i < N; i++) {
      var k = seg(p, 0.18 + i * 0.1, 0.3 + i * 0.1);
      var ang = (-90 + i * (360 / N) + spin) * Math.PI / 180;
      var tx = cx + Math.cos(ang) * rx, ty = cy + Math.sin(ang) * ry;
      var e = eo(k);
      var x = cx + (tx - cx) * e, y = cy + (ty - cy) * e;
      var orbH = nodes[i].querySelector('.eco-orb').offsetHeight;
      var s = 0.3 + 0.7 * Math.max(0, back(k));
      nodes[i].style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (y - orbH / 2).toFixed(1) + 'px,0) scale(' + s.toFixed(3) + ')';
      nodes[i].style.opacity = c01(k * 3);
      nodes[i].style.pointerEvents = k > 0.9 ? 'auto' : 'none';
      // nodes nearer the bottom of the orbit sit in front
      nodes[i].style.zIndex = 3 + Math.round((Math.sin(ang) + 1) * 5);
      var L = lines[i];
      L.setAttribute('x1', cx); L.setAttribute('y1', cy);
      L.setAttribute('x2', x.toFixed(1)); L.setAttribute('y2', y.toFixed(1));
      L.style.opacity = (k > 0 ? 0.25 + 0.6 * (1 - e) : 0).toFixed(3);
    }

    hint.style.opacity = seg(p, 0.8, 0.88);
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);
  update();
})();
</script>
`
