import { html, raw } from 'hono/html'

/*
  The closing vision, told as the quote itself. Pinned and scroll-driven:

    A  0.00-0.34  "We are not raising" ... "students for exams" sits on a
                  cold, grey exam-hall screen with grades drifting about.
                  A marker pen strikes the words through; they and the
                  grades fall away.
    B  0.34-0.62  "we are raising a generation for life." grows in warm
                  colour while the screen turns to dawn and Imaan & Akhlaq
                  rise up waving. The author's name follows.
    C  0.62-1.00  the quote moves up and the call to action arrives: the
                  vision link, then "Join the Movement" and its two buttons.

  With reduced motion everything is shown at once.
*/

const GRADES = ['A+', 'B-', '98%', 'C', '✓', '?', 'F', '72/100', 'A', '✗', 'B+', '100%']

export const VisionCallToAction = () => html`
<style>
  .vs-section { position: relative; color: #fff; font-family: 'Inter', sans-serif; }
  .vs-track { position: relative; height: 320vh; }
  .vs-stage { position: sticky; top: 0; height: 100vh; overflow: hidden; background: #1b2030; }
  .vs-cold, .vs-warm { position: absolute; inset: 0; }
  .vs-cold { background: linear-gradient(180deg, #2a3142 0%, #1b2030 100%); }
  .vs-cold::before { content: ''; position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px); background-size: 100% 42px; }
  .vs-warm { opacity: 0; background: radial-gradient(ellipse at 50% 110%, #FFD08A 0%, #F59E0B 22%, #D63678 52%, #1E2D5A 88%); }
  .vs-glow { position: absolute; left: 50%; bottom: -30vh; width: 90vh; height: 90vh; margin-left: -45vh; border-radius: 50%; background: radial-gradient(circle, rgba(255,236,190,0.9), rgba(255,200,120,0.25) 45%, transparent 70%); opacity: 0; }

  .vs-grades { position: absolute; inset: 0; pointer-events: none; }
  .vs-grades span { position: absolute; font-family: 'Fredoka One', cursive; color: rgba(255,255,255,0.14); will-change: transform, opacity; }

  .vs-sparks { position: absolute; inset: 0; pointer-events: none; opacity: 0; }
  .vs-sparks i { position: absolute; width: 6px; height: 6px; border-radius: 50%; background: #FFE7B0; box-shadow: 0 0 12px 3px rgba(255,220,150,0.8); animation: vsFloat 6s linear infinite; }
  @keyframes vsFloat { from { transform: translateY(0); opacity: 0; } 15% { opacity: 1; } to { transform: translateY(-60vh); opacity: 0; } }

  .vs-kids { position: absolute; left: 50%; bottom: -2vh; width: min(42vh, 46vw); margin-left: calc(min(42vh, 46vw) / -2); z-index: 2; transform: translateY(110%); will-change: transform; filter: drop-shadow(0 20px 40px rgba(0,0,0,0.25)); }
  .vs-kids img { width: 100%; display: block; }

  .vs-quote { position: absolute; left: 0; right: 0; top: 50%; z-index: 3; text-align: center; padding: 0 6vw; transform: translateY(-50%); will-change: transform; }
  .vs-mark { font-size: clamp(2.2rem, 4vw, 3.4rem); color: rgba(255,255,255,0.25); margin-bottom: 1.5vh; }
  .vs-line { font-family: 'Fredoka One', cursive; line-height: 1.12; font-size: clamp(2rem, 5vw, 4.6rem); }
  .vs-w { display: inline-block; opacity: 0; transform: translateY(30px); will-change: transform, opacity; }
  .vs-exam { position: relative; display: inline-block; color: #aeb6c8; white-space: nowrap; will-change: transform, opacity; }
  .vs-strike { position: absolute; left: -4%; top: 52%; width: 108%; height: .32em; overflow: visible; pointer-events: none; }
  .vs-strike path { fill: none; stroke: #F0558F; stroke-width: 10; stroke-linecap: round; }
  .vs-life { display: block; margin-top: .1em; color: #FFF1CF; text-shadow: 0 0 30px rgba(255,200,110,0.65), 0 6px 24px rgba(120,20,60,0.35); }
  .vs-life .vs-w { transform: translateY(40px) scale(.8); }
  .vs-author { margin-top: 2.6vh; font-size: clamp(1rem, 1.5vw, 1.25rem); font-weight: 800; color: #FFE3A3; opacity: 0; letter-spacing: .5px; }

  .vs-cta { position: absolute; left: 0; right: 0; bottom: 6vh; z-index: 4; text-align: center; padding: 0 6vw; pointer-events: none; }
  .vs-cta.live { pointer-events: auto; }
  .vs-desc { max-width: 680px; margin: 0 auto 2.2vh; font-size: clamp(.98rem, 1.3vw, 1.12rem); line-height: 1.6; color: #fff; font-weight: 600; opacity: 0; text-shadow: 0 2px 12px rgba(60,10,40,0.45); }
  .vs-vision { display: inline-block; padding: 11px 26px; border-radius: 30px; border: 2px solid #FFE3A3; color: #FFE3A3; font-weight: 800; text-decoration: none; background: rgba(0,0,0,0.12); opacity: 0; transition: background .3s, transform .3s; }
  .vs-vision:hover { background: rgba(255,227,163,0.18); color: #fff; transform: translateY(-2px); }
  .vs-join { font-family: 'Fredoka One', cursive; font-weight: 400; font-size: clamp(1.6rem, 3vw, 2.6rem); margin: 4vh 0 2.4vh; color: #fff; opacity: 0; }
  .vs-btns { display: flex; justify-content: center; gap: 18px; flex-wrap: wrap; }
  .vs-btn { padding: 15px 36px; border-radius: 40px; font-size: clamp(1rem, 1.3vw, 1.2rem); font-weight: 800; text-decoration: none; opacity: 0; transition: box-shadow .3s, filter .3s; }
  .vs-btn i { margin-right: 8px; }
  .vs-inst { background: #fff; color: #1E2D5A; box-shadow: 0 12px 30px rgba(0,0,0,0.25); }
  .vs-indv { background: linear-gradient(135deg, #E08020, #D63678); color: #fff; box-shadow: 0 12px 30px rgba(214,54,120,0.45); }
  .vs-btn:hover { filter: brightness(1.06); box-shadow: 0 18px 40px rgba(0,0,0,0.3); }
  .vs-indv:hover { color: #fff; }

  @media (max-width: 700px) {
    .vs-btn { padding: 12px 22px; font-size: .95rem; }
    .vs-cta { bottom: 3vh; }
    .vs-desc { font-size: .9rem; line-height: 1.5; margin-bottom: 1.6vh; }
    .vs-vision { padding: 9px 18px; font-size: .9rem; }
    .vs-join { font-size: 1.45rem; margin: 2.4vh 0 1.8vh; }
    .vs-btns { gap: 10px; }
    .vs-kids { width: 60vw; margin-left: -30vw; }
  }

  @media (prefers-reduced-motion: reduce) {
    .vs-track { height: auto; }
    .vs-stage { position: relative; height: auto; padding: 120px 0 80px; }
    .vs-cold, .vs-grades, .vs-sparks, .vs-kids, .vs-glow, .vs-strike, .vs-exam { display: none; }
    .vs-warm { opacity: 1; }
    .vs-quote, .vs-cta { position: relative; inset: auto; top: auto; bottom: auto; transform: none !important; pointer-events: auto; }
    .vs-cta { margin-top: 40px; }
    .vs-w, .vs-author, .vs-desc, .vs-vision, .vs-join, .vs-btn { opacity: 1 !important; transform: none !important; }
  }
</style>

<section class="vs-section vision-cta-section">
  <div class="vs-track">
    <div class="vs-stage">
      <div class="vs-cold"></div>
      <div class="vs-warm"></div>
      <div class="vs-glow"></div>

      <div class="vs-grades">
        ${raw(GRADES.map((g, i) => `<span style="left:${(i * 31 + 6) % 92}%;top:${(i * 43 + 9) % 86}%;font-size:${(1.4 + ((i * 7) % 5) * 0.5).toFixed(1)}rem;transform:rotate(${((i * 23) % 40) - 20}deg)" data-r="${((i * 23) % 40) - 20}">${g}</span>`).join(''))}
      </div>
      <div class="vs-sparks">
        ${raw([...Array(22)].map((_, i) => `<i style="left:${(i * 41 + 3) % 100}%;bottom:${(i * 13) % 30}%;animation-delay:${((i * 0.53) % 6).toFixed(2)}s;transform:scale(${(0.5 + ((i * 7) % 10) / 10).toFixed(2)})"></i>`).join(''))}
      </div>

      <div class="vs-kids"><img src="/assets/brand/welcome-imaan-akhlaq.webp" alt="Imaan and Akhlaq waving" loading="lazy"></div>

      <div class="vs-quote">
        <div class="vs-mark"><i class="fas fa-quote-left"></i></div>
        <div class="vs-line">
          <span class="vs-w a">We</span> <span class="vs-w a">are</span> <span class="vs-w a">not</span> <span class="vs-w a">raising</span>
          <span class="vs-exam"><span class="vs-w a">students</span> <span class="vs-w a">for</span> <span class="vs-w a">exams,</span><svg class="vs-strike" viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M1 6 C 20 2, 40 8, 60 4 S 90 6, 99 3"/></svg></span>
          <span class="vs-life"><span class="vs-w b">we</span> <span class="vs-w b">are</span> <span class="vs-w b">raising</span> <span class="vs-w b">a</span> <span class="vs-w b">generation</span> <span class="vs-w b">for</span> <span class="vs-w b">life.</span></span>
        </div>
        <div class="vs-author">— Saith Usama J. Chitrali (Shiekh Uncle)</div>
      </div>

      <div class="vs-cta">
        <p class="vs-desc">A vision that started with a concern close to home has now grown into a nationwide movement. See how the journey began and meet the team shaping the future.</p>
        <a href="/about" class="vs-vision"><i class="fas fa-book-open me-2"></i>Read Detailed Message &amp; Vision</a>
        <h2 class="vs-join">Join the Movement of Character Transformation</h2>
        <div class="vs-btns">
          <a href="/auth?role=school" class="vs-btn vs-inst"><i class="fas fa-school"></i>As an Institute</a>
          <a href="/auth?role=individual" class="vs-btn vs-indv"><i class="fas fa-user-astronaut"></i>As an Individual</a>
        </div>
      </div>
    </div>
  </div>
</section>

<script>
(function () {
  var section = document.querySelector('.vs-section');
  if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var track = section.querySelector('.vs-track');
  var stage = section.querySelector('.vs-stage');
  var header = document.getElementById('siteHeader');
  var q = function (s) { return section.querySelector(s); };
  var all = function (s) { return [].slice.call(section.querySelectorAll(s)); };
  var cold = q('.vs-cold'), warm = q('.vs-warm'), glow = q('.vs-glow'), sparks = q('.vs-sparks');
  var grades = all('.vs-grades span');
  var kids = q('.vs-kids'), quote = q('.vs-quote'), mark = q('.vs-mark');
  var wa = all('.vs-w.a'), wb = all('.vs-w.b');
  var exam = q('.vs-exam'), strike = q('.vs-strike path');
  var author = q('.vs-author');
  var cta = q('.vs-cta'), desc = q('.vs-desc'), vision = q('.vs-vision'), join = q('.vs-join');
  var btns = all('.vs-btn');
  var len = strike.getTotalLength ? strike.getTotalLength() : 110;
  strike.style.strokeDasharray = len;

  function c01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return c01((p - a) / (b - a)); }
  function eo(x) { return 1 - Math.pow(1 - x, 3); }
  function ei(x) { return x * x * x; }
  function back(x) { var c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
  function words(list, a, b, lift) {
    var n = list.length, w = (b - a) / n;
    for (var i = 0; i < n; i++) {
      var k = seg(P, a + i * w * 0.8, a + i * w * 0.8 + w * 1.6);
      list[i].style.opacity = c01(k * 1.6).toFixed(3);
      list[i].style.transform = 'translateY(' + ((1 - eo(k)) * lift).toFixed(1) + 'px) scale(' + (lift > 30 ? (0.8 + 0.2 * Math.max(0, back(k))) : 1).toFixed(3) + ')';
    }
  }

  var headH = -1, P = 0;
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
    var p = P = c01((off - r.top) / (track.offsetHeight - (vh - off)));
    var come = c01((vh - r.top) / (vh - off));
    var H = stage.clientHeight;

    // A: the cold line, then the strike, then it falls away
    mark.style.opacity = (0.4 + 0.6 * come).toFixed(3);
    words(wa, 0.0, 0.14, 30);
    var st = eo(seg(p, 0.16, 0.24));
    strike.style.strokeDashoffset = (len * (1 - st)).toFixed(2);
    var fall = ei(seg(p, 0.27, 0.38));
    exam.style.transform = 'translateY(' + (fall * H * 0.5).toFixed(1) + 'px) rotate(' + (fall * 14).toFixed(2) + 'deg)';
    exam.style.opacity = (1 - fall).toFixed(3);
    // the exam words take no room once they have fallen
    exam.style.display = fall >= 1 ? 'none' : '';
    for (var g = 0; g < grades.length; g++) {
      var d = ei(seg(p, 0.25 + (g % 4) * 0.015, 0.4));
      grades[g].style.transform = 'translateY(' + (d * H * 0.9).toFixed(1) + 'px) rotate(' + (+grades[g].dataset.r + d * 90).toFixed(1) + 'deg)';
      grades[g].style.opacity = (come * (1 - d)).toFixed(3);
    }

    // B: dawn, the kids, the new line
    var dawn = eo(seg(p, 0.3, 0.5));
    warm.style.opacity = dawn.toFixed(3);
    cold.style.opacity = (1 - dawn).toFixed(3);
    glow.style.opacity = dawn.toFixed(3);
    sparks.style.opacity = dawn.toFixed(3);
    words(wb, 0.36, 0.56, 40);
    author.style.opacity = seg(p, 0.55, 0.62).toFixed(3);
    var up = eo(seg(p, 0.42, 0.6));
    var cs = eo(seg(p, 0.64, 0.78));

    // C: the quote rises and shrinks; the call to action arrives
    // the quote ends up at the top of the screen, however tall it is
    var qs = 1 - 0.3 * cs;
    var qh = quote.offsetHeight;
    var lift = Math.max(0, H / 2 - (H * 0.03 + qh * 0.7 / 2));
    quote.style.transform = 'translateY(calc(-50% - ' + (cs * lift).toFixed(1) + 'px)) scale(' + qs.toFixed(3) + ')';
    kids.style.transform = 'translateY(' + ((1 - up) * 110 + cs * 120).toFixed(1) + '%)';
    desc.style.opacity = seg(p, 0.7, 0.78).toFixed(3);
    desc.style.transform = 'translateY(' + ((1 - eo(seg(p, 0.7, 0.78))) * 24).toFixed(1) + 'px)';
    vision.style.opacity = seg(p, 0.74, 0.82).toFixed(3);
    var jn = eo(seg(p, 0.8, 0.88));
    join.style.opacity = jn.toFixed(3);
    join.style.transform = 'translateY(' + ((1 - jn) * 30).toFixed(1) + 'px)';
    for (var b = 0; b < btns.length; b++) {
      var k = seg(p, 0.86 + b * 0.04, 0.94 + b * 0.04);
      btns[b].style.opacity = c01(k * 2).toFixed(3);
      btns[b].style.transform = 'translateY(' + ((1 - eo(k)) * 40).toFixed(1) + 'px) scale(' + (0.7 + 0.3 * Math.max(0, back(k))).toFixed(3) + ')';
    }
    cta.classList.toggle('live', p > 0.72);
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);
  update();
})();
</script>
`
