// Site settings — change these instead of editing the scripts.
export const CONFIG = {
  siteName: 'สถาบันนโยบายศึกษา',
  siteNameEn: 'Institute of Public Policy Studies (IPPS)',

  // Splash page before the home page (like the reference site). Shown once per browser session.
  intro: { enabled: true },

  // Grey out the whole site (mourning periods)
  mourning: false,

  // REQ-FILE-02: files need a member login before download unless a file says otherwise (data-gated="false")
  gatedDownloads: true,

  // Footer visitor counter — fill in from the real statistics service; hidden while value is 0
  visitorCounter: { value: 0, sinceBE: 2545 },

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
