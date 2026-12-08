
export default {
  bootstrap: () => import('./main.server.mjs').then(m => m.default),
  inlineCriticalCss: true,
  baseHref: '/',
  locale: undefined,
  routes: [
  {
    "renderMode": 0,
    "route": "/"
  },
  {
    "renderMode": 0,
    "route": "/*"
  },
  {
    "renderMode": 0,
    "route": "/*/home"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-ZZH5O3I3.js"
    ],
    "route": "/*/login"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-RTQY3JDL.js"
    ],
    "route": "/*/set-password"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-K7YKRTLC.js"
    ],
    "route": "/*/register"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-ZOVECXVJ.js"
    ],
    "route": "/*/reset-password"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-GJWN7ZH3.js"
    ],
    "route": "/*/claims-info"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-W6C3EAQR.js"
    ],
    "route": "/*/forgot-password"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-LY6I7O2B.js",
      "chunk-JE6ZE7N6.js"
    ],
    "route": "/*/profile"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-2GYY53S4.js",
      "chunk-JE6ZE7N6.js"
    ],
    "route": "/*/profile/edit-password"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-XAI2RTU3.js",
      "chunk-5HJ7NFQT.js",
      "chunk-WR4D4WA2.js",
      "chunk-JGUJDSHJ.js"
    ],
    "route": "/*/medical-insurance"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-TJUTNJ4L.js",
      "chunk-WR4D4WA2.js",
      "chunk-JGUJDSHJ.js"
    ],
    "route": "/*/motor-insurance"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-XMSZLQBX.js"
    ],
    "route": "/*/claims"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-ICMOSENT.js"
    ],
    "route": "/*/claims/*/*/comments"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-ZR5LXBLZ.js",
      "chunk-5HJ7NFQT.js",
      "chunk-WR4D4WA2.js",
      "chunk-JGUJDSHJ.js"
    ],
    "route": "/*/building-insurance"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-YQM3UCOI.js",
      "chunk-5HJ7NFQT.js",
      "chunk-WR4D4WA2.js",
      "chunk-JGUJDSHJ.js"
    ],
    "route": "/*/job-insurance"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-YWXGEGQ3.js"
    ],
    "route": "/*/contact"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-CCFJY4LA.js",
      "chunk-JGUJDSHJ.js"
    ],
    "route": "/*/privacy-policy"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-M6S7LQZI.js"
    ],
    "route": "/*/about"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-2AB5U7QL.js"
    ],
    "route": "/*/policies"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-44VC3VN5.js"
    ],
    "route": "/*/policies/*/*"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-EKZIE2ZN.js",
      "chunk-VU2AUNDO.js"
    ],
    "route": "/*/policies/*/*/corporate-details"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-DMX4UJ3O.js",
      "chunk-VU2AUNDO.js"
    ],
    "route": "/*/policies/*/*/corporate-details/add"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-S5GTLHBL.js"
    ],
    "route": "/*/policies/*/*/comments"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-ALRCWZ7Q.js",
      "chunk-JGUJDSHJ.js"
    ],
    "route": "/*/blog/*"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-5O3MABLP.js",
      "chunk-L6O3CU4Z.js"
    ],
    "route": "/*/english-blogs"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-LW4JF3OO.js"
    ],
    "route": "/*/notifications"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-VQFUMJIT.js",
      "chunk-L6O3CU4Z.js"
    ],
    "route": "/*/arabic-blogs"
  },
  {
    "renderMode": 0,
    "redirectTo": "/*/login",
    "route": "/*/logout"
  }
],
  entryPointToBrowserMapping: undefined,
  assets: {
    'index.csr.html': {size: 15530, hash: '6514e944cf56d9ca49b5516d94bee6d46ed4928f8dc20c629416cc0c402b8826', text: () => import('./assets-chunks/index_csr_html.mjs').then(m => m.default)},
    'index.server.html': {size: 4047, hash: '51fd6afb50c1de5e726493b0237e09bc0a187bdd384ce1e5abba56bf27bf5042', text: () => import('./assets-chunks/index_server_html.mjs').then(m => m.default)},
    'styles-OMXTSINZ.css': {size: 116779, hash: 'YjO4894g3b8', text: () => import('./assets-chunks/styles-OMXTSINZ_css.mjs').then(m => m.default)}
  },
};
