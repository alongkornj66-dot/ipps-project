// intro.html — splash page before the home page (reference site). Seen once per browser session.
import { $, icon, session } from '../core.js';
import { carousel, reducedMotion } from '../ui.js';

function init() {
  const slides = carousel($('[data-intro]'), {
    loop: true, speed: 800, effect: 'fade', fadeEffect: { crossFade: true },
    autoplay: { delay: 6000, disableOnInteraction: false },
    pagination: { el: '[data-intro-dots]', clickable: true },
  });
  // pause button (hidden when the slides do not move by themselves)
  const toggle = $('[data-intro-toggle]');
  if (!slides?.autoplay || reducedMotion()) return;
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const playing = slides.autoplay.running;
    if (playing) slides.autoplay.stop(); else slides.autoplay.start();
    toggle.setAttribute('aria-pressed', String(playing));
    toggle.setAttribute('aria-label', playing ? 'เล่นสไลด์อัตโนมัติ' : 'หยุดเลื่อนสไลด์อัตโนมัติ');
    toggle.innerHTML = icon(playing ? 'play' : 'pause');
  });
}
if (window.Swiper) init(); else window.addEventListener('load', init);

session.set('intro-seen', 1);
// Enter opens the website, also before anything on the page has been selected
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (document.activeElement === document.body || !document.activeElement)) $('[data-enter]').click();
});
