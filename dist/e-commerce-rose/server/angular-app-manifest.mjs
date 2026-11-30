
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
      "chunk-3VGFODPL.js"
    ],
    "route": "/*/login"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-3CLYGNMP.js"
    ],
    "route": "/*/set-password"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-RC5MJYKI.js"
    ],
    "route": "/*/register"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-3L6SJ7GF.js"
    ],
    "route": "/*/reset-password"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-JDMDPA3Q.js"
    ],
    "route": "/*/claims-info"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-U3FHFXTR.js"
    ],
    "route": "/*/forgot-password"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-EQRTFZSP.js",
      "chunk-CQAVU7XG.js"
    ],
    "route": "/*/profile"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-26DC3NB3.js",
      "chunk-CQAVU7XG.js"
    ],
    "route": "/*/profile/edit-password"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-PAU7PQ2F.js",
      "chunk-JMGNQNQ3.js",
      "chunk-LOW7ZSZV.js",
      "chunk-3T6LWBUP.js"
    ],
    "route": "/*/medical-insurance"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-UYX6TMR7.js",
      "chunk-LOW7ZSZV.js",
      "chunk-3T6LWBUP.js"
    ],
    "route": "/*/motor-insurance"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-NHTUIVH2.js"
    ],
    "route": "/*/claims"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-Q52ZHNPD.js"
    ],
    "route": "/*/claims/*/*/comments"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-HRQARQLN.js",
      "chunk-JMGNQNQ3.js",
      "chunk-LOW7ZSZV.js",
      "chunk-3T6LWBUP.js"
    ],
    "route": "/*/building-insurance"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-7J4ZLODX.js",
      "chunk-JMGNQNQ3.js",
      "chunk-LOW7ZSZV.js",
      "chunk-3T6LWBUP.js"
    ],
    "route": "/*/job-insurance"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-OBIQFP7N.js"
    ],
    "route": "/*/contact"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-ZGZ52QDI.js",
      "chunk-3T6LWBUP.js"
    ],
    "route": "/*/privacy-policy"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-VUQXZGXU.js"
    ],
    "route": "/*/about"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-JD5JGLX4.js"
    ],
    "route": "/*/policies"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-PTXJ5R3S.js"
    ],
    "route": "/*/policies/*/*"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-QTATG2BA.js",
      "chunk-LUWCPXYV.js"
    ],
    "route": "/*/policies/*/*/corporate-details"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-232LVQCE.js",
      "chunk-LUWCPXYV.js"
    ],
    "route": "/*/policies/*/*/corporate-details/add"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-JWN3EW27.js"
    ],
    "route": "/*/policies/*/*/comments"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-7J4MOVSZ.js",
      "chunk-3T6LWBUP.js"
    ],
    "route": "/*/blog/*"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-5UVV64SH.js",
      "chunk-P7SE6GOJ.js"
    ],
    "route": "/*/english-blogs"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-Q5O2E6HX.js"
    ],
    "route": "/*/notifications"
  },
  {
    "renderMode": 0,
    "preload": [
      "chunk-XAM5ZDJF.js",
      "chunk-P7SE6GOJ.js"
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
    'index.csr.html': {size: 15530, hash: '414df7de3d77cbbb4ccd7f2725b566d5f9a7a575b180aa3274f20ac948d51752', text: () => import('./assets-chunks/index_csr_html.mjs').then(m => m.default)},
    'index.server.html': {size: 4047, hash: 'c5ad35115f6e7b62c2efa927420d6213abb8f1bb94ca850f8562ccf63c69be4d', text: () => import('./assets-chunks/index_server_html.mjs').then(m => m.default)},
    'styles-OMXTSINZ.css': {size: 116779, hash: 'YjO4894g3b8', text: () => import('./assets-chunks/styles-OMXTSINZ_css.mjs').then(m => m.default)}
  },
};
