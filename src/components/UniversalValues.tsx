import { html, raw } from 'hono/html'

/*
  "Values Integration Focus": the moral backbone, drawn as one.

    1  The ten values hang off a spine that draws itself down the middle of
       the page as the visitor scrolls. A glowing bead rides its tip, and each
       value swings out from its side (icon spinning in) as the bead passes.
    2  "From stories -> to emotions -> to lifelong behaviour" lights up one
       step at a time.
    3  Progression: the four phases are a stack of cards. Each one slides up
       and settles over the last, which sinks back and dims, while a little
       plant beside them grows from a seed into a tree.

  Nothing here pins the page except the cards, which use plain CSS sticky.
  With reduced motion everything is simply shown.
*/

const VALUES: [string, string, string][] = [
  ['Honesty', 'fa-balance-scale', '#D63678, #E08020'],
  ['Compassion', 'fa-heart', '#10B981, #059669'],
  ['Responsibility', 'fa-hands-helping', '#3B82F6, #2563EB'],
  ['Respect', 'fa-handshake', '#F59E0B, #D97706'],
  ['Integrity', 'fa-shield-alt', '#8B5CF6, #6D28D9'],
  ['Self-Discipline', 'fa-brain', '#EC4899, #BE185D'],
  ['Humility', 'fa-seedling', '#14B8A6, #0F766E'],
  ['Perseverance', 'fa-mountain', '#EF4444, #B91C1C'],
  ['Gratitude', 'fa-praying-hands', '#6366F1, #4338CA'],
  ['Fairness', 'fa-equals', '#0EA5E9, #0369A1'],
]

// [label, ages, description, picture, gradient, growth icon]
const PHASES: [string, string, string, string, string, string][] = [
  ['Phase 1', 'Ages 5 - 8', 'Foundational Character Building: Storytelling, Basic Activity Modules, and Introduction to Prophetic Narratives.', '/kidba_assets/img/prog_new_p1.webp', '#10B981, #059669', 'fa-seedling'],
  ['Phase 2', 'Ages 9 - 10', 'Interactive Development: Advanced Club Engagements, Responsibility Focus, and Group Tasks.', '/kidba_assets/img/prog_new_p2.webp', '#3B82F6, #2563EB', 'fa-leaf'],
  ['Phase 3', 'Ages 11 - 13', 'Ethical Maturation: Real-World Scenarios, Peer Mentoring, and Leadership through Prophetic Stories.', '/kidba_assets/img/prog_new_p3.webp', '#F59E0B, #D97706', 'fa-tree'],
  ['Phase 4', 'Age 14+', 'Uswah e Hasana Practice: Embodying Character, Leading Clubs, and Complex Behavioral Transformation.', '/kidba_assets/img/prog_new_p4.webp', '#EF4444, #DC2626', 'fa-tree'],
]

export const UniversalValues = () => html`
<style>
  .values-section { position: relative; background: #FDF8F5; font-family: 'Inter', sans-serif; color: #1E2D5A; padding: 110px 0 60px; }
  .vl-head { text-align: center; padding: 0 6vw; margin-bottom: 70px; }
  .vl-kicker { font-family: 'Nunito', sans-serif; font-weight: 800; letter-spacing: 5px; font-size: .85rem; text-transform: uppercase; color: #D63678; }
  .values-section h2 { font-family: 'Fredoka One', cursive; font-weight: 400; margin: 8px 0 16px; font-size: clamp(2.3rem, 5vw, 4.4rem); line-height: 1.05; color: #1E2D5A; }
  .values-section h2 em { font-style: normal; background: linear-gradient(90deg, #D63678, #E08020); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .vl-sub { font-size: clamp(1.05rem, 1.5vw, 1.25rem); color: #64748b; max-width: 620px; margin: 0 auto; line-height: 1.6; font-weight: 500; }
  .vl-rise { opacity: 0; transform: translateY(40px); transition: opacity .8s ease, transform .9s cubic-bezier(.2,.8,.2,1); }
  .vl-in .vl-rise { opacity: 1; transform: none; }
  .vl-in .vl-rise:nth-child(2) { transition-delay: .12s; } .vl-in .vl-rise:nth-child(3) { transition-delay: .24s; }

  /* 1: the spine */
  .vl-spine { position: relative; max-width: 980px; margin: 0 auto; padding: 10px 6vw 40px; overflow: hidden; }
  .vl-line { position: absolute; left: 50%; top: 0; bottom: 0; width: 6px; margin-left: -3px; border-radius: 6px; background: rgba(30,45,90,0.08); }
  .vl-line i { position: absolute; left: 0; right: 0; top: 0; height: 100%; border-radius: 6px; transform-origin: top; transform: scaleY(0); background: linear-gradient(#D63678, #E08020, #10B981, #3B82F6, #8B5CF6, #0EA5E9); }
  .vl-bead {
    position: absolute; left: 50%; top: 0; width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 50%; z-index: 2;
    background: #fff; border: 5px solid #E08020; box-shadow: 0 0 0 8px rgba(224,128,32,0.18), 0 0 30px 6px rgba(224,128,32,0.45);
  }
  .vl-row { position: relative; display: flex; align-items: center; min-height: 118px; }
  .vl-row:nth-child(odd) { justify-content: flex-start; }
  .vl-row:nth-child(even) { justify-content: flex-end; }
  .vl-knot { position: absolute; left: 50%; top: 50%; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%; background: #fff; border: 3px solid rgba(30,45,90,0.18); transition: border-color .4s, transform .4s; z-index: 1; }
  .vl-row.on .vl-knot { border-color: #E08020; transform: scale(1.3); }
  .vl-arm { position: absolute; top: 50%; height: 3px; width: calc(50% - 46% + 0px); background: rgba(30,45,90,0.12); }
  .vl-card {
    width: 44%; display: flex; align-items: center; gap: 18px; padding: 18px 24px; border-radius: 22px; background: #fff;
    box-shadow: 0 16px 40px rgba(30,45,90,0.08); border: 1px solid rgba(30,45,90,0.06);
    opacity: 0; transition: opacity .6s ease, transform .75s cubic-bezier(.34,1.56,.64,1), box-shadow .3s;
  }
  .vl-row:nth-child(odd) .vl-card { transform: translateX(-80px) rotate(-4deg); flex-direction: row-reverse; text-align: right; }
  .vl-row:nth-child(even) .vl-card { transform: translateX(80px) rotate(4deg); }
  .vl-row.on .vl-card { opacity: 1; transform: none; }
  .vl-card:hover { box-shadow: 0 22px 50px rgba(214,54,120,0.16); }
  .vl-icon {
    flex: none; width: 62px; height: 62px; border-radius: 50%; color: #fff; font-size: 1.5rem; display: flex; align-items: center; justify-content: center;
    background: linear-gradient(135deg, var(--g)); box-shadow: 0 8px 20px rgba(0,0,0,0.15);
    transform: scale(0) rotate(-180deg); transition: transform .7s cubic-bezier(.34,1.56,.64,1) .1s;
  }
  .vl-row.on .vl-icon { transform: none; }
  .vl-card h4 { margin: 0; font-family: 'Fredoka One', cursive; font-weight: 400; font-size: clamp(1.4rem, 2.2vw, 1.9rem); color: #1E2D5A; }
  .vl-card small { display: block; font-family: 'Nunito', sans-serif; font-weight: 800; letter-spacing: 2px; font-size: .72rem; color: #94a3b8; text-transform: uppercase; margin-bottom: 2px; }

  /* 2: stories -> emotions -> behaviour */
  .vl-flow { text-align: center; padding: 70px 6vw 30px; }
  .vl-steps { display: flex; justify-content: center; align-items: center; flex-wrap: wrap; gap: 14px 18px; font-family: 'Fredoka One', cursive; font-size: clamp(1.6rem, 3.4vw, 3rem); color: #1E2D5A; }
  .vl-step { opacity: .15; transform: scale(.9); transition: opacity .6s ease, transform .6s cubic-bezier(.34,1.56,.64,1), color .6s; }
  .vl-step.on { opacity: 1; transform: none; }
  .vl-step.on.last { color: #E08020; }
  .vl-arrow { width: 54px; height: 4px; border-radius: 4px; background: linear-gradient(90deg, #D63678, #E08020); transform-origin: left; transform: scaleX(0); transition: transform .6s ease; position: relative; }
  .vl-arrow::after { content: ''; position: absolute; right: -2px; top: 50%; width: 12px; height: 12px; margin-top: -6px; border-top: 4px solid #E08020; border-right: 4px solid #E08020; transform: rotate(45deg); }
  .vl-arrow.on { transform: scaleX(1); }
  .vl-quote { margin: 26px auto 0; max-width: 720px; font-size: clamp(1.05rem, 1.6vw, 1.3rem); line-height: 1.6; font-weight: 600; color: #475569; opacity: 0; transform: translateY(20px); transition: opacity .8s ease, transform .8s ease; }
  .vl-quote.on { opacity: 1; transform: none; }

  /* 3: progression, a stack of cards */
  .vl-prog { max-width: 1120px; margin: 0 auto; padding: 70px 6vw 0; display: grid; grid-template-columns: 1fr 150px; gap: 40px; }
  .vl-prog-head { grid-column: 1 / -1; text-align: center; }
  .vl-prog-head h3 { font-family: 'Fredoka One', cursive; font-weight: 400; font-size: clamp(2rem, 3.6vw, 3.2rem); margin: 6px 0 0; color: #1E2D5A; }
  .vl-stack { position: relative; }
  .vl-pcard {
    position: sticky; top: calc(var(--hh, 90px) + 40px + var(--i) * 26px);
    height: min(58vh, 440px); margin-bottom: 14vh; border-radius: 34px; overflow: hidden; color: #fff;
    display: grid; grid-template-columns: 1.05fr 1fr; background: linear-gradient(135deg, var(--g));
    box-shadow: 0 30px 70px rgba(30,45,90,0.22); transform-origin: 50% 0; will-change: transform, filter;
  }
  .vl-pcard:last-child { margin-bottom: 8vh; }
  .vl-pimg { position: relative; overflow: hidden; }
  .vl-pimg img { width: 100%; height: 100%; object-fit: cover; display: block; transform: scale(1.12); will-change: transform; }
  .vl-pbody { padding: clamp(24px, 4vw, 50px); display: flex; flex-direction: column; justify-content: center; position: relative; }
  .vl-pbody::before { content: ''; position: absolute; right: -60px; top: -60px; width: 220px; height: 220px; border-radius: 50%; background: rgba(255,255,255,0.14); }
  .vl-plabel { font-family: 'Nunito', sans-serif; font-weight: 800; letter-spacing: 4px; font-size: .85rem; text-transform: uppercase; opacity: .9; }
  .vl-page { font-family: 'Fredoka One', cursive; font-size: clamp(2.4rem, 5vw, 4.4rem); line-height: 1; margin: 10px 0 18px; }
  .vl-pdesc { font-size: clamp(1rem, 1.4vw, 1.15rem); line-height: 1.6; opacity: .95; margin: 0; }

  /* the plant that grows beside the stack */
  .vl-grow { position: relative; }
  .vl-grow-in { position: sticky; top: calc(var(--hh, 90px) + 70px); display: flex; flex-direction: column; align-items: center; gap: 14px; }
  .vl-pot { position: relative; width: 120px; height: 150px; display: flex; align-items: flex-end; justify-content: center; }
  .vl-pot i.plant { position: absolute; bottom: 34px; color: #10B981; transform-origin: 50% 100%; will-change: transform; font-size: 74px; }
  .vl-pot .soil { width: 96px; height: 40px; border-radius: 0 0 26px 26px; background: linear-gradient(#C27A44, #9A5B2E); box-shadow: inset 0 6px 0 rgba(0,0,0,0.12); }
  .vl-gauge { width: 10px; height: 180px; border-radius: 10px; background: rgba(30,45,90,0.08); position: relative; overflow: hidden; }
  .vl-gauge i { position: absolute; left: 0; right: 0; bottom: 0; height: 100%; transform-origin: bottom; transform: scaleY(0); background: linear-gradient(to top, #10B981, #3B82F6, #F59E0B, #EF4444); }
  .vl-age { font-family: 'Fredoka One', cursive; font-size: 1.3rem; color: #1E2D5A; text-align: center; min-height: 1.4em; }

  @media (max-width: 900px) {
    .vl-line, .vl-bead, .vl-knot { left: 28px; }
    .vl-row, .vl-row:nth-child(even), .vl-row:nth-child(odd) { justify-content: flex-end; }
    .vl-card { width: calc(100% - 56px); }
    .vl-row:nth-child(odd) .vl-card { flex-direction: row; text-align: left; transform: translateX(60px); }
    .vl-row:nth-child(even) .vl-card { transform: translateX(60px); }
    .vl-row.on:nth-child(n) .vl-card { transform: none; }
    .vl-prog { grid-template-columns: 1fr; }
    .vl-grow { display: none; }
    .vl-pcard { grid-template-columns: 1fr; grid-template-rows: 42% 1fr; height: min(72vh, 560px); }
    .vl-pbody { padding: 22px; }
  }

  @media (prefers-reduced-motion: reduce) {
    .vl-rise, .vl-card, .vl-icon, .vl-step, .vl-quote { opacity: 1 !important; transform: none !important; transition: none !important; }
    .vl-arrow { transform: none; transition: none; }
    .vl-line i { transform: none; }
    .vl-bead { display: none; }
    .vl-pcard { position: relative; top: auto; margin-bottom: 30px; transform: none !important; filter: none !important; }
    .vl-grow { display: none; }
  }
</style>

<section class="values-section" id="gallery">
  <div class="vl-head">
    <div class="vl-kicker vl-rise">The moral backbone</div>
    <h2 class="vl-rise">Values Integration <em>Focus</em></h2>
    <p class="vl-sub vl-rise">The Moral Backbone of the Program. In every element, we focus on developing these ethics.</p>
  </div>

  <div class="vl-spine">
    <div class="vl-line"><i></i></div>
    <div class="vl-bead"></div>
    ${raw(
      VALUES.map(
        ([t, icon, g], i) => `
    <div class="vl-row">
      <div class="vl-knot"></div>
      <div class="vl-card" style="--g:${g}">
        <div class="vl-icon"><i class="fas ${icon}"></i></div>
        <div><small>Value ${String(i + 1).padStart(2, '0')}</small><h4>${t}</h4></div>
      </div>
    </div>`
      ).join('')
    )}
  </div>

  <div class="vl-flow">
    <div class="vl-steps">
      <span class="vl-step">From stories</span><span class="vl-arrow"></span><span class="vl-step">to emotions</span><span class="vl-arrow"></span><span class="vl-step last">to lifelong behavior.</span>
    </div>
    <p class="vl-quote">Good character is the condition of Complete faith, let's help our children with it.</p>
  </div>

  <div class="vl-prog">
    <div class="vl-prog-head">
      <div class="vl-kicker">Growing up with good character</div>
      <h3>Progression Focus</h3>
    </div>
    <div class="vl-stack">
      ${raw(
        PHASES.map(
          ([label, ages, desc, img, g], i) => `
      <div class="vl-pcard" style="--i:${i};--g:${g}">
        <div class="vl-pimg"><img src="${img}" alt="${label}" loading="lazy"></div>
        <div class="vl-pbody">
          <span class="vl-plabel">${label}</span>
          <div class="vl-page">${ages}</div>
          <p class="vl-pdesc">${desc}</p>
        </div>
      </div>`
        ).join('')
      )}
    </div>
    <div class="vl-grow">
      <div class="vl-grow-in">
        <div class="vl-pot"><i class="fas fa-seedling plant"></i><div class="soil"></div></div>
        <div class="vl-age"></div>
        <div class="vl-gauge"><i></i></div>
      </div>
    </div>
  </div>
</section>

<script>
(function () {
  var section = document.querySelector('.values-section');
  if (!section) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.getElementById('siteHeader');
  var head = section.querySelector('.vl-head');
  if (reduced) { head.classList.add('vl-in'); [].forEach.call(section.querySelectorAll('.vl-row,.vl-step,.vl-arrow,.vl-quote'), function (e) { e.classList.add('on'); }); return; }

  var spine = section.querySelector('.vl-spine');
  var fill = section.querySelector('.vl-line i');
  var bead = section.querySelector('.vl-bead');
  var rows = [].slice.call(section.querySelectorAll('.vl-row'));
  var flow = section.querySelector('.vl-flow');
  var flowBits = [].slice.call(flow.querySelectorAll('.vl-step, .vl-arrow'));
  var quote = flow.querySelector('.vl-quote');
  var cards = [].slice.call(section.querySelectorAll('.vl-pcard'));
  var imgs = cards.map(function (c) { return c.querySelector('img'); });
  var plant = section.querySelector('.vl-pot .plant');
  var gauge = section.querySelector('.vl-gauge i');
  var age = section.querySelector('.vl-age');
  var AGES = ${raw(JSON.stringify(PHASES.map((p) => p[1])))};
  var ICONS = ${raw(JSON.stringify(PHASES.map((p) => p[5])))};
  var COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444'];

  function c01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { head.classList.add('vl-in'); io.disconnect(); } }); }, { threshold: 0.3 });
    io.observe(head);
  } else head.classList.add('vl-in');

  var plantStage = -1;
  var ticking = false;
  function update() {
    ticking = false;
    var vh = window.innerHeight;
    var hh = header ? header.offsetHeight : 0;
    section.style.setProperty('--hh', hh + 'px');
    var sr = section.getBoundingClientRect();
    if (sr.bottom < 0 || sr.top > vh) return;

    // 1: the spine draws down to 62% of the screen; rows light as it passes
    var r = spine.getBoundingClientRect();
    var tip = c01((vh * 0.62 - r.top) / r.height);
    fill.style.transform = 'scaleY(' + tip.toFixed(4) + ')';
    bead.style.top = (tip * r.height).toFixed(1) + 'px';
    bead.style.opacity = tip > 0 && tip < 1 ? 1 : 0;
    for (var i = 0; i < rows.length; i++) {
      var mid = (rows[i].offsetTop + rows[i].offsetHeight / 2) / r.height;
      rows[i].classList.toggle('on', tip >= mid);
    }

    // 2: the three steps light in turn as the line passes up the screen
    var fr = flow.getBoundingClientRect();
    var fp = c01((vh * 0.85 - fr.top) / (vh * 0.4));
    for (var f = 0; f < flowBits.length; f++) flowBits[f].classList.toggle('on', fp > f / (flowBits.length + 1));
    quote.classList.toggle('on', fp >= 0.95);

    // 3: each card sinks back and dims as the next one covers it
    var grown = 0, front = -1;
    for (var c = 0; c < cards.length; c++) {
      var cr = cards[c].getBoundingClientRect();
      var cover = 0;
      if (c + 1 < cards.length) {
        var nr = cards[c + 1].getBoundingClientRect();
        cover = c01((cr.bottom - nr.top) / cr.height);
      }
      cards[c].style.transform = 'scale(' + (1 - 0.07 * cover).toFixed(4) + ')';
      cards[c].style.filter = cover > 0.01 ? 'brightness(' + (1 - 0.35 * cover).toFixed(3) + ')' : '';
      // the picture drifts inside its frame while the card is on screen
      var vis = c01((vh - cr.top) / (vh + cr.height));
      imgs[c].style.transform = 'scale(1.12) translateY(' + ((vis - 0.5) * -8).toFixed(2) + '%)';
      // how far the stack has got: a card counts once it has arrived
      var arrived = c01((vh - cr.top) / (vh * 0.55));
      grown += arrived;
      if (cr.top < vh * 0.5) front = c;
    }
    var g = grown / cards.length;
    gauge.style.transform = 'scaleY(' + g.toFixed(4) + ')';
    var st = front;
    if (st !== plantStage) {
      plantStage = st;
      plant.className = 'fas ' + (st < 0 ? 'fa-seedling' : ICONS[st]) + ' plant';
      plant.style.color = st < 0 ? '#10B981' : COLORS[st];
      age.textContent = st < 0 ? '' : AGES[st];
    }
    plant.style.transform = 'scale(' + (0.45 + 0.85 * g).toFixed(3) + ')';
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);
  update();
})();
</script>
`
