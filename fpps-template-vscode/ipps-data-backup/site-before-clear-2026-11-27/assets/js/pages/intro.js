// intro.html — splash page before the home page (reference site). Seen once per browser session.
import { $, session } from '../core.js';
import { carousel } from '../ui.js';

const init = () => carousel($('[data-intro]'), { loop: true, speed: 800, effect: 'fade', fadeEffect: { crossFade: true }, autoplay: { delay: 4500 }, pagination: { el: '[data-intro] .swiper-pagination', clickable: true } });
if (window.Swiper) init(); else window.addEventListener('load', init);
session.set('intro-seen', 1);
$('[data-enter]').focus({ preventScroll: true });
