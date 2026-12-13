import { html, raw } from 'hono/html'

/*
  "Impact Snapshot": one ordinary screen, no pinning. All four figures sit in
  a row. When the section comes into view the cards rise one after another,
  each number rolls up on real digit reels like an odometer, its bar fills
  and a "+" pops on. Icons drift slowly in the background the whole time.

  With reduced motion the figures are shown at their final values.
*/

// [target, label, icon, colour A, colour B, group thousands?]
const STATS: [number, string, string, string, string, boolean][] = [
  [2026, 'National Launch Year', 'fa-rocket', '#10B981', '#047857', false],
  [7000, 'Curriculum Books', 'fa-book-reader', '#F59E0B', '#E0602A', true],
  [4000, 'Puppet Shows', 'fa-theater-masks', '#06B6D4', '#2563EB', true],
  [12000, 'Club Engagements', 'fa-users', '#EC4899', '#9333EA', true],
]

const fmt = (n: number, group: boolean) => (group ? n.toLocaleString('en-US') : String(n))

// one reel per digit; commas are fixed characters
const reels = (n: number, group: boolean) =>
  fmt(n, group)
    .split('')
    .map((ch) =>
      ch === ','
        ? '<span class="im-comma">,</span>'
        : `<span class="im-reel"><span class="im-strip">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => `<b>${d}</b>`).join('')}</span></span>`
    )
    .join('')

// background icons, a deterministic scatter
const FLOAT = [...Array(18)].map((_, i) => ({
  icon: STATS[i % 4][2],
  x: (i * 37 + 5) % 96,
  y: (i * 53 + 11) % 90,
  s: (1.2 + ((i * 29) % 10) / 5).toFixed(2),
  d: ((i * 0.9) % 8).toFixed(2),
  t: (9 + ((i * 7) % 8)).toFixed(1),
}))

export const ImpactStatsV2 = () => html`
<style>
  .im-section { position: relative; overflow: hidden; color: #fff; font-family: 'Inter', sans-serif; padding: 110px 5vw 120px; background: linear-gradient(135deg, #F59E0B 0%, #E0602A 35%, #D63678 70%, #9333EA 100%); }
  .im-section::before { content: ''; position: absolute; inset: 0; background: radial-gradient(circle at 20% 10%, rgba(255,255,255,0.25), transparent 45%), radial-gradient(circle at 85% 90%, rgba(255,255,255,0.18), transparent 45%); pointer-events: none; }

  .im-float { position: absolute; inset: 0; pointer-events: none; }
  .im-float i { position: absolute; color: rgba(255,255,255,0.13); animation: imDrift linear infinite; }
  @keyframes imDrift { 0% { transform: translateY(0) rotate(-10deg); } 50% { transform: translateY(-40px) rotate(10deg); } 100% { transform: translateY(0) rotate(-10deg); } }

  .im-head { position: relative; text-align: center; max-width: 760px; margin: 0 auto 60px; }
  .im-kicker { font-family: 'Nunito', sans-serif; font-weight: 800; letter-spacing: 5px; font-size: .85rem; text-transform: uppercase; color: rgba(255,255,255,0.85); }
  .im-head h2 { font-family: 'Fredoka One', cursive; font-weight: 400; color: #fff; margin: 8px 0 10px; font-size: clamp(2.2rem, 4.6vw, 4rem); line-height: 1.05; }
  .im-head p { margin: 0; font-size: clamp(1rem, 1.4vw, 1.2rem); color: rgba(255,255,255,0.92); font-weight: 600; }

  .im-grid { position: relative; max-width: 1200px; margin: 0 auto; display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; }
  .im-card {
    position: relative; overflow: hidden; text-align: center; padding: 34px 18px 28px; border-radius: 28px;
    background: rgba(255,255,255,0.14); border: 1px solid rgba(255,255,255,0.32);
    -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
    box-shadow: 0 24px 50px rgba(60,10,40,0.18);
    transition: transform .4s cubic-bezier(.34,1.56,.64,1), background .3s;
  }
  .im-card:hover { transform: translateY(-8px); background: rgba(255,255,255,0.2); }
  .im-card::after { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 5px; background: linear-gradient(90deg, var(--a), var(--b)); }
  .im-badge {
    width: 74px; height: 74px; margin: 0 auto 22px; border-radius: 22px; transform: rotate(45deg);
    background: linear-gradient(135deg, var(--a), var(--b)); display: flex; align-items: center; justify-content: center;
    box-shadow: 0 14px 30px rgba(0,0,0,0.2); border: 3px solid rgba(255,255,255,0.7);
  }
  .im-badge i { transform: rotate(-45deg); font-size: 1.8rem; }
  .im-num { display: flex; justify-content: center; align-items: flex-start; font-family: 'Fredoka One', cursive; font-size: clamp(2.4rem, 4.2vw, 3.8rem); line-height: 1; height: 1em; text-shadow: 0 8px 24px rgba(60,10,40,0.2); }
  .im-reel { display: inline-block; height: 1em; overflow: hidden; width: .64em; text-align: center; }
  .im-strip { display: block; will-change: transform; }
  .im-strip b { display: block; height: 1em; font-weight: 400; }
  .im-comma { display: inline-block; width: .28em; }
  .im-plus { font-size: .55em; margin-left: .04em; }
  .im-label { margin-top: 14px; font-family: 'Nunito', sans-serif; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; font-size: .85rem; }
  .im-bar { height: 6px; border-radius: 6px; background: rgba(255,255,255,0.25); margin: 16px auto 0; width: 70%; overflow: hidden; }
  .im-bar i { display: block; height: 100%; background: #fff; border-radius: 6px; transform-origin: left; }

  /* before the section is seen (only when the script runs) */
  .im-js .im-head, .im-js .im-card { opacity: 0; transform: translateY(50px); }
  .im-js .im-badge { transform: rotate(45deg) scale(0); }
  .im-js .im-plus { opacity: 0; transform: scale(0); display: inline-block; }
  .im-js .im-bar i { transform: scaleX(0); }
  .im-js.im-in .im-head { opacity: 1; transform: none; transition: opacity .8s ease, transform .9s cubic-bezier(.2,.8,.2,1); }
  .im-js.im-in .im-card { opacity: 1; transform: none; transition: opacity .7s ease, transform .9s cubic-bezier(.34,1.4,.64,1), background .3s; transition-delay: calc(.15s + var(--i) * .14s); }
  .im-js.im-in .im-card:hover { transform: translateY(-8px); transition-delay: 0s; }
  .im-js.im-in .im-badge { transform: rotate(45deg) scale(1); transition: transform .7s cubic-bezier(.34,1.56,.64,1); transition-delay: calc(.4s + var(--i) * .14s); }
  .im-js.im-in .im-bar i { transform: scaleX(1); transition: transform 2s cubic-bezier(.65,0,.35,1); transition-delay: calc(.5s + var(--i) * .14s); }
  .im-js.im-in .im-plus { opacity: 1; transform: none; transition: opacity .3s, transform .5s cubic-bezier(.34,1.56,.64,1); transition-delay: calc(2.5s + var(--i) * .14s); }

  @media (max-width: 991px) { .im-grid { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 575px) {
    .im-section { padding: 80px 16px 90px; }
    .im-head { margin-bottom: 36px; }
    .im-grid { gap: 14px; }
    .im-card { padding: 24px 10px 20px; border-radius: 22px; }
    .im-badge { width: 54px; height: 54px; border-radius: 16px; margin-bottom: 16px; }
    .im-badge i { font-size: 1.3rem; }
    .im-num { font-size: 2.1rem; }
    .im-label { font-size: .68rem; letter-spacing: 1px; }
  }
  @media (prefers-reduced-motion: reduce) { .im-float i { animation: none; } }
</style>

<section class="im-section" id="stats">
  <div class="im-float">
    ${raw(FLOAT.map((f) => `<i class="fas ${f.icon}" style="left:${f.x}%;top:${f.y}%;font-size:${f.s}rem;animation-duration:${f.t}s;animation-delay:-${f.d}s"></i>`).join(''))}
  </div>

  <div class="im-head">
    <div class="im-kicker">Our reach so far</div>
    <h2>Impact Snapshot</h2>
    <p>A growing movement for character transformation across the nation.</p>
  </div>

  <div class="im-grid">
    ${raw(
      STATS.map(
        ([n, label, icon, a, b, group], i) => `
    <div class="im-card" style="--i:${i};--a:${a};--b:${b}" data-target="${n}">
      <div class="im-badge"><i class="fas ${icon}"></i></div>
      <div class="im-num" aria-label="${fmt(n, group)}${group ? '+' : ''}">${reels(n, group)}${group ? '<span class="im-plus">+</span>' : ''}</div>
      <div class="im-label">${label}</div>
      <div class="im-bar"><i></i></div>
    </div>`
      ).join('')
    )}
  </div>
</section>

<script>
(function () {
  var section = document.querySelector('.im-section');
  if (!section) return;
  var cards = [].slice.call(section.querySelectorAll('.im-card'));

  // put the reels of one card on value v (fractional values spin smoothly)
  function setNumber(card, v) {
    var reels = [].slice.call(card.querySelectorAll('.im-reel'));
    var n = reels.length, target = +card.dataset.target;
    for (var r = 0; r < n; r++) {
      var place = Math.pow(10, n - 1 - r);
      var pos;
      if (r === n - 1) pos = v % 10;
      else {
        // higher reels tick over as the one below passes 9
        var below = v % place, edge = place - place / 10;
        pos = Math.floor(v / place) % 10 + (below > edge ? (below - edge) / (place / 10) : 0);
      }
      reels[r].firstChild.style.transform = 'translateY(' + (-pos * 100 / 11).toFixed(3) + '%)';
      reels[r].style.opacity = v < place && place > 1 && target >= place ? 0.3 : 1;
    }
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    cards.forEach(function (c) { setNumber(c, +c.dataset.target); });
    return;
  }

  section.classList.add('im-js');
  cards.forEach(function (c) { setNumber(c, 0); });

  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function roll() {
    var start = performance.now();
    function frame(now) {
      var busy = false;
      cards.forEach(function (c, i) {
        var t = (now - start - 500 - i * 140) / 2000;
        if (t < 1) busy = true;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        setNumber(c, t >= 1 ? +c.dataset.target : +c.dataset.target * ease(t));
      });
      if (busy) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) { section.classList.add('im-in'); roll(); io.disconnect(); }
    });
  }, { threshold: 0.3 });
  io.observe(section.querySelector('.im-grid'));
})();
</script>
`
