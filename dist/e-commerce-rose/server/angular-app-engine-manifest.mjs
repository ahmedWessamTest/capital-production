
export default {
  basePath: "/",
  allowedHosts: [
  "localhost",
  "127.0.0.1",
  "cairohere.com",
  "*.cairohere.com",
  "*.mshmohm.com",
  "*.vercel.app"
],
  supportedLocales: {
  "en-US": ""
},
  entryPoints: {
    "": () => import('./main.server.mjs')
  },
};
