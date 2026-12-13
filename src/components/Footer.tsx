import { html, raw } from 'hono/html';

/*
  Site footer, used on every page.

  The newsletter card used to be centred with translateX(-50%) and also carry
  data-aos="fade-up". When AOS animated it, it replaced that transform with
  its own, so the card slid half its width to the right and, on a phone, off
  the screen. It is now centred with plain margins and revealed by this
  footer's own script, which never touches its position.

  On scroll: the card rises in, the columns follow one by one, and a big
  outlined "Imaan & Akhlaq" wordmark rises letter by letter at the bottom.
  With reduced motion everything is simply shown.
*/

const WORD = 'Imaan & Akhlaq'

export const Footer = () => html`
<!-- ===== KIDBA FOOTER & NEWSLETTER ===== -->
  <style>
    .ft.kidba-footer-wrapper { background: transparent; margin-top: 0; padding-top: 60px; position: relative; overflow: hidden; }

    /* newsletter card: centred with margins, never with a transform */
    .ft-news-wrap { position: relative; z-index: 5; padding: 0 20px; margin-bottom: -90px; }
    .ft .kidba-newsletter {
      position: relative; top: auto; left: auto; transform: none; width: auto; max-width: 1040px; margin: 0 auto;
      padding: 44px 50px; border-radius: 28px; overflow: hidden; box-sizing: border-box;
      background: linear-gradient(135deg, #D63678 0%, #E0602A 100%);
      box-shadow: 0 30px 60px rgba(214, 54, 120, 0.28);
      display: grid; grid-template-columns: auto 1fr minmax(0, 480px); align-items: center; gap: 28px;
    }
    .ft .kidba-newsletter::before, .ft .kidba-newsletter::after { content: ''; position: absolute; border-radius: 50%; background: rgba(255,255,255,0.1); pointer-events: none; }
    .ft .kidba-newsletter::before { width: 260px; height: 260px; right: -70px; top: -120px; }
    .ft .kidba-newsletter::after { width: 160px; height: 160px; left: 30%; bottom: -110px; }
    .ft-env { position: relative; width: 74px; height: 74px; border-radius: 22px; background: rgba(255,255,255,0.18); display: flex; align-items: center; justify-content: center; font-size: 2rem; color: #fff; animation: ftBob 3.2s ease-in-out infinite; }
    @keyframes ftBob { 0%,100% { transform: translateY(0) rotate(-6deg); } 50% { transform: translateY(-8px) rotate(6deg); } }
    .ft .kn-content { position: relative; min-width: 0; }
    .ft .kn-content h3 { font-size: clamp(1.6rem, 2.6vw, 2.2rem); margin: 0 0 4px; }
    .ft .kn-content p { font-size: clamp(.95rem, 1.2vw, 1.05rem); }
    .ft .kn-form { position: relative; max-width: none; width: 100%; min-width: 0; display: flex; gap: 8px; padding: 6px; border-radius: 60px; background: #fff; box-shadow: 0 10px 30px rgba(0,0,0,0.12); box-sizing: border-box; }
    .ft .kn-form input { flex: 1; min-width: 0; width: auto; padding: 14px 20px; border-radius: 50px; font-size: 1rem; background: transparent; }
    .ft .kn-form button { position: static; flex: none; padding: 0 28px; min-height: 50px; font-size: 1rem; }
    .ft .kn-form button i { margin-left: 8px; transition: transform .3s; }
    .ft .kn-form button:hover i { transform: translate(4px, -4px); }

    /* the dark body, with a wave for its top edge */
    .ft-body { position: relative; background: #112A46; padding-top: 150px; }
    .ft-wave { position: absolute; left: 0; right: 0; top: 0; height: 70px; transform: translateY(-99%); line-height: 0; }
    .ft-wave svg { width: 100%; height: 100%; display: block; }
    .ft-wave path { fill: #112A46; }
    .ft .kidba-footer-main { padding: 40px 0 10px; }
    .ft .kfm-social a { transition: transform .3s cubic-bezier(.34,1.56,.64,1), background .3s; }
    .ft .kfm-social a:hover { transform: translateY(-4px) rotate(-8deg); }
    .ft .kfm-social a.fb:hover { background: #1877F2; }
    .ft .kfm-social a.tw:hover { background: #1DA1F2; }
    .ft .kfm-social a.yt:hover { background: #FF0000; }
    .ft .kfm-social a.ig:hover { background: linear-gradient(45deg, #F58529, #DD2A7B, #8134AF); }
    .ft .kfm-title { position: relative; padding-bottom: 12px; margin-bottom: 24px; }
    .ft .kfm-title::after { content: ''; position: absolute; left: 0; bottom: 0; width: 42px; height: 4px; border-radius: 4px; background: linear-gradient(90deg, #E08020, #D63678); }
    .ft .kfm-links a { display: inline-flex; align-items: center; gap: 0; transition: color .3s, gap .3s; }
    .ft .kfm-links a::before { content: '\\f105'; font-family: 'Font Awesome 6 Free', 'Font Awesome 5 Free'; font-weight: 900; width: 0; overflow: hidden; opacity: 0; transition: width .3s, opacity .3s; color: #FDBA5C; }
    .ft .kfm-links a:hover { color: #fff; gap: 8px; }
    .ft .kfm-links a:hover::before { width: 8px; opacity: 1; }
    .ft .kfm-address i { color: #FDBA5C; }
    .ft .kfm-address a { color: rgba(255,255,255,0.7); text-decoration: none; }
    .ft .kfm-address a:hover { color: #fff; }

    /* the big wordmark */
    .ft-word { text-align: center; white-space: nowrap; overflow: hidden; padding: 10px 2vw 0; line-height: .9; font-family: 'Fredoka One', cursive; font-size: clamp(2.6rem, 11.5vw, 11rem); user-select: none; }
    .ft-word span { display: inline-block; color: transparent; -webkit-text-stroke: 1.5px rgba(255,255,255,0.22); transition: color .35s, -webkit-text-stroke-color .35s; }
    .ft-word span:hover { color: #E0602A; -webkit-text-stroke-color: transparent; }
    .ft-word .sp { width: .28em; }

    .ft .kidba-map-section iframe { height: 320px; }
    .ft .kidba-footer-bottom { gap: 10px; }

    /* reveal on scroll */
    .ft-js .ft-rise { opacity: 0; transform: translateY(46px); transition: opacity .8s ease, transform .9s cubic-bezier(.2,.8,.2,1); transition-delay: var(--d, 0s); }
    .ft-js .ft-rise.in { opacity: 1; transform: none; }
    .ft-js .kidba-newsletter.ft-rise { transform: translateY(60px) scale(.94); }
    .ft-js .kidba-newsletter.ft-rise.in { transform: none; }
    .ft-js .ft-word span { transform: translateY(110%); transition: transform .9s cubic-bezier(.2,.9,.2,1), color .35s, -webkit-text-stroke-color .35s; transition-delay: calc(var(--i) * 45ms); }
    .ft-js .ft-word.in span { transform: none; }

    @media (max-width: 991px) {
      .ft .kidba-newsletter { grid-template-columns: auto 1fr; padding: 36px 32px; }
      .ft .kn-form { grid-column: 1 / -1; }
    }
    @media (max-width: 575px) {
      .ft-news-wrap { padding: 0 14px; }
      .ft .kidba-newsletter { grid-template-columns: 1fr; text-align: center; justify-items: center; padding: 30px 20px; gap: 18px; border-radius: 24px; }
      .ft-env { width: 60px; height: 60px; font-size: 1.6rem; }
      .ft .kn-form { flex-direction: column; border-radius: 22px; background: transparent; box-shadow: none; padding: 0; gap: 10px; }
      .ft .kn-form input { background: #fff; padding: 15px 20px; text-align: center; }
      .ft .kn-form button { width: 100%; min-height: 52px; }
      .ft-body { padding-top: 120px; }
      .ft .kidba-footer-bottom { justify-content: center !important; text-align: center; }
    }
    @media (prefers-reduced-motion: reduce) {
      .ft-env { animation: none; }
    }
    .hover-white:hover { color: #fff !important; }
  </style>

  <footer class="kidba-footer-wrapper ft" id="footer">

    <div class="ft-news-wrap">
      <div class="kidba-newsletter ft-rise">
        <div class="ft-env"><i class="fas fa-envelope-open-text"></i></div>
        <div class="kn-content">
          <h3>Join Our Newsletter</h3>
          <p>Subscribe to get our latest news &amp; updates!</p>
        </div>
        <form class="kn-form" novalidate>
          <input type="email" placeholder="Your email address" aria-label="Your email address" required>
          <button type="submit">Subscribe<i class="fas fa-paper-plane"></i></button>
        </form>
      </div>
    </div>

    <div class="ft-body">
      <div class="ft-wave"><svg viewBox="0 0 1440 70" preserveAspectRatio="none"><path d="M0,40 C240,80 480,0 720,30 C960,60 1200,10 1440,36 L1440,70 L0,70 Z"></path></svg></div>

      <div class="kidba-footer-main">
        <div class="container">
          <div class="row g-5">

            <!-- Column 1: Brand & About -->
            <div class="col-lg-4 ft-rise" style="--d:0s">
              <div class="kfm-about">
                <h2 style="font-family: 'Fredoka One', cursive; color: #fff; margin-bottom: 20px;">Imaan &amp; Akhlaq</h2>
                <p>Bringing Islamic values to life through joyful storytelling, puppet shows, and educational adventures for children aged 5-12.</p>
                <div class="kfm-social">
                  <a class="fb" href="https://www.facebook.com/ImaanAkhlaqTalks/" target="_blank" rel="noopener" aria-label="Facebook"><i class="fab fa-facebook-f"></i></a>
                  <a class="tw" href="https://twitter.com/ImaanAkhlaq" target="_blank" rel="noopener" aria-label="Twitter"><i class="fab fa-twitter"></i></a>
                  <a class="yt" href="https://www.youtube.com/@ImaanAkhlaq" target="_blank" rel="noopener" aria-label="YouTube"><i class="fab fa-youtube"></i></a>
                  <a class="ig" href="https://www.instagram.com/imaanakhlaq/" target="_blank" rel="noopener" aria-label="Instagram"><i class="fab fa-instagram"></i></a>
                </div>
              </div>
            </div>

            <!-- Column 2: Quick Links -->
            <div class="col-sm-6 col-lg-3 ft-rise" style="--d:.12s">
              <h4 class="kfm-title">Quick Links</h4>
              <ul class="kfm-links">
                <li><a href="/#home">Home</a></li>
                <li><a href="/about/intro">About Us</a></li>
                <li><a href="/products">Products &amp; Pricing</a></li>
                <li><a href="/#programs">Programs</a></li>
                <li><a href="/#stories">Stories</a></li>
                <li><a href="/contact">Contact Us</a></li>
              </ul>
            </div>

            <!-- Column 3: Contact Info -->
            <div class="col-sm-6 col-lg-5 ft-rise" style="--d:.24s">
              <h4 class="kfm-title">Contact Us</h4>
              <ul class="kfm-address">
                <li>
                  <i class="fas fa-map-marker-alt"></i>
                  <span style="color: rgba(255,255,255,0.7)">SEERAHT Initiatives, Ilm o Amal Center, Jinnah Garden, Islamabad, Pakistan</span>
                </li>
                <li>
                  <i class="fas fa-envelope"></i>
                  <a href="mailto:info@imaanakhlaq.org">info@imaanakhlaq.org</a>
                </li>
                <li>
                  <i class="fas fa-phone"></i>
                  <a href="tel:+923390106475">+92 339 0106475</a>
                </li>
              </ul>
            </div>

          </div>
        </div>
      </div>

      <div class="ft-word" aria-hidden="true">${raw(
        WORD.split('')
          .map((c, i) => (c === ' ' ? `<span class="sp" style="--i:${i}"> </span>` : `<span style="--i:${i}">${c === '&' ? '&amp;' : c}</span>`))
          .join('')
      )}</div>

      <!-- Google Map -->
      <div class="kidba-map-section">
        <iframe
          src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1660.2!2d73.1767332!3d33.5784375!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x38dfed00214d3841%3A0x3029ccd22ce26b5a!2sSEERAHT%20Initiatives!5e0!3m2!1sen!2spk!4v1711836000000"
          width="100%"
          height="320"
          style="border:0;"
          allowfullscreen=""
          loading="lazy"
          title="Map to SEERAHT Initiatives, Islamabad"
          referrerpolicy="no-referrer-when-downgrade">
        </iframe>
      </div>

      <div class="kidba-footer-bottom px-4" style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;">
        <span>&copy; 2026 Imaan &amp; Akhlaq - An Ilm O Amal Initiative. All rights reserved.</span>
        <div class="legal-links mt-2 mt-md-0">
          <a href="/privacy" class="text-white-50 text-decoration-none mx-2 hover-white">Privacy Policy</a>
          <a href="/terms" class="text-white-50 text-decoration-none mx-2 hover-white">Terms &amp; Conditions</a>
          <a href="/refund" class="text-white-50 text-decoration-none mx-2 hover-white">Return &amp; Refund</a>
          <a href="/shipping" class="text-white-50 text-decoration-none mx-2 hover-white">Shipping &amp; Delivery</a>
          <a href="/contact" class="text-white-50 text-decoration-none mx-2 hover-white">Contact Us</a>
        </div>
      </div>
    </div>

  </footer>

  <script>
  (function () {
    var ft = document.getElementById('footer');
    if (!ft || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    ft.classList.add('ft-js');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    [].forEach.call(ft.querySelectorAll('.ft-rise, .ft-word'), function (el) { io.observe(el); });
  })();
  </script>

  <!-- Bootstrap 5 JS -->
  <script src="/kidba_assets/vendor/js/bootstrap.bundle.min.js"></script>

  <!-- Swiper JS -->
  <script src="/kidba_assets/vendor/js/swiper-bundle.min.js"></script>

  <!-- AOS Animation -->
  <script src="/kidba_assets/vendor/js/aos.js"></script>

  <!-- Custom JS -->
  <script src="/kidba_assets/js/main.js"></script>
</body>
</html>
`;
