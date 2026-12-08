export const API_CONFIG = {
  BASE_URL: 'https://api.cairohere.mshmohm.com/api/',
  BASE_URL_IMAGE: 'https://api.cairohere.mshmohm.com/',
  firebaseConfig: {
    apiKey: "AIzaSyBx_5Mkbp76vr567skuSFOeMyODI8r6Cng",
    authDomain: "capital-insurance-47e59.firebaseapp.com",
    projectId: "capital-insurance-47e59",
    storageBucket: "capital-insurance-47e59.firebasestorage.app",
    messagingSenderId: "132232512320",
    appId: "1:132232512320:web:5c1453955b1ff3b96670a5",
    measurementId: "G-6LGQC9ZSBJ"
  },
  HOME: {
    GET: 'home',
  },
  CATEGORY: {
    GET_ALL: 'menu/category',
  },

  BLOG: {
    GET_ALL: 'blogs',
    GET_SINGLE: 'blogs/ar-blog-title',
  },

  STATIC_PAGES: {
    ABOUT_US: 'home/about-us',
    CONTACT_US: 'home/contact-us',
  },

  AUTH: {
    UPDATE_USER_DATA: 'auth/update-data',
    REGISTER: 'auth/signup',
    LOGIN: 'auth/signin',
    SET_PASS: "auth/create-password",
    LOGIN_GOOGLE: 'auth/signinGoogle',
    FORGET_PASSWORD: 'auth/resetUserCode',
    RESET_PASSWORD: 'auth/resetUserPassword',
  },



  USER_MANAGEMENT: {
    GET_USER_INFO: 'users',
    GET_USER_ORDERS: 'users/showOrders',
    /* Pending */
    GET_USER_LAST_ORDER: 'users/userneworders',
    GET_USER_ORDER: 'users/order',
    ADD_NEW_ADDRESS: 'users/addNewAddress',
    DEACTIVATE_USER: 'users/deactiveuser/',
    DELETE_USER: 'users/deleteuser/',
    LOCATION: 'menu/locations',
    UPDATE_USER_INFO: 'updateprofile',
    SHOW_ORDERS: 'users/showOrders',
  },


};
