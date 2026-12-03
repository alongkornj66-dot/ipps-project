// Site settings — change these instead of editing the scripts.
export const CONFIG = {
  siteName: 'สถาบันนโยบายศึกษา',
  siteNameEn: 'Institute of Public Policy Studies (IPPS)',

  // Splash page before the home page (like the reference site). Shown once per browser session.
  intro: { enabled: true },

  // Effects (ลูกเล่น), see main.css section 21. Set one to false to switch it off. None of them moves anything when the
  // visitor's device is set to reduce motion.
  effects: {
    pageTransition: true,  // pages fade into each other (Chrome and Edge; other browsers simply open the page)
    quickSearch: true,     // results appear while typing in the search box at the top; the "/" key jumps to that box
    spotlight: true,       // soft light that follows the mouse on cards
    bookshelf3d: true,     // books lean out of the shelf under the mouse or keyboard
    readingProgress: true, // bar at the top showing how far an article has been read; ring around "back to top"
    scrollMotion: true,    // the triangle pattern in page headers moves slower than the page; heading lines draw in
    headingLinks: true,    // a button beside each heading of an article copies a link to that heading
  },

  // Grey out the whole site (mourning periods)
  mourning: false,

  // REQ-FILE-02: which files need a member login is set per file in the back office (ระบบหลังบ้าน → ไฟล์ให้ดาวน์โหลด)
  // and checked by the server; there is no switch for it here any more.

  // Footer visitor counter — fill in from the real statistics service; hidden while value is 0
  visitorCounter: { value: 0, sinceBE: 2545 },

  // Categories to hide on the whole site (menus, home page, lists, search, articles). Their data is not deleted.
  // Empty list = show every category. To hide the political categories, use this line instead:
  // hiddenCats: ['social-reform', 'political-reform', 'qa', 'from-ipps', 'democracy', 'democracy-en'],
  // (slugs: see data/taxonomy.json; with both 'from-ipps' and 'democracy' hidden, the newsletter pages are hidden too)
  hiddenCats: [],

  // How many of the newest items get a "NEW!" badge on the home page
  newBadgeCount: 3,

  // Items per page on list pages
  pageSize: 12,

  contact: {
    nameTh: 'สถาบันนโยบายศึกษา มูลนิธิส่งเสริมนโยบายศึกษา',
    nameEn: 'Institute of Public Policy Studies, Foundation for the Promotion of Public Policy Studies',
    addressTh: 'เลขที่ 17 ซอยลาดปลาเค้า 89 ถนนลาดปลาเค้า แขวงอนุสาวรีย์ เขตบางเขน กรุงเทพฯ 10220',
    addressEn: '17 Soi Ladplaklao 89, Ladplaklao Road, Anusawaree, Bangkhen, Bangkok 10220, Thailand',
    phone: '06-4467-4486',
    phoneHref: '+66644674486',
    emails: ['ipps_fpps@yahoo.com', 'ipps2564@gmail.com'],
    mapQuery: 'ซอยลาดปลาเค้า 89 แขวงอนุสาวรีย์ เขตบางเขน กรุงเทพมหานคร 10220',
  },

  // Official social accounts (leave empty to show "share this site" buttons instead)
  social: { facebook: '', line: '', youtube: '' },

  // reCAPTCHA v2 site key for the contact form (REQ-CONT-01). Empty = shows a placeholder box.
  recaptchaSiteKey: '',
};
