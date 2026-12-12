/** Relative paths — axios baseURL already includes `/backend/api`. */

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "auth/login",
    SEND_OTP: "auth/send-otp",
    VERIFY_OTP: "auth/verify-otp",
    RESET_PASSWORD: "auth/reset-password",
    CHANGE_PASSWORD: "auth/change-password",
    REFRESH_TOKEN: "auth/refresh-token",
    GET_USER: (id: number | string) => `auth/${id}`,
  },

  USERS: {
    LIST: "users",
    CREATE: "users",
    PERMISSIONS_TEMPLATE: "users/template/permissions",
    DELETE_REQUESTS: "users/delete-requests",
    DETAILS: (id: number | string) => `users/${id}`,
    UPDATE: (id: number | string) => `users/${id}`,
    DELETE: (id: number | string) => `users/${id}`,
    DEACTIVATE: (id: number | string) => `users/${id}/deactivate`,
  },

  ROLES: {
    LIST: "roles",
    CREATE: "roles",
    DETAILS: (id: number | string) => `roles/${id}`,
    UPDATE: (id: number | string) => `roles/${id}`,
    DELETE: (id: number | string) => `roles/${id}`,
  },

  MODULES: {
    LIST: "modules",
    CREATE: "modules",
    DETAILS: (id: number | string) => `modules/${id}`,
    UPDATE: (id: number | string) => `modules/${id}`,
    DELETE: (id: number | string) => `modules/${id}`,
    UPDATE_CATEGORY_NAME: "modules/update-modules-category-name",
    UPDATE_CATEGORY_ORDER: "modules/update-modules-category-order",
    UPDATE_ORDER: "modules/update-modules-order",
    DELETE_CATEGORY: "modules/delete-modules-category",
    UPDATE_CATEGORY: (moduleId: number | string) =>
      `modules/${moduleId}/updateCategory`,
  },

  PRODUCTS: {
    LIST: "products",
    REORDER: "products/reorder/list",
    CREATE: "products",
    DETAILS: (id: number | string) => `products/${id}`,
    UPDATE: (id: number | string) => `products/${id}`,
    DELETE: (id: number | string) => `products/${id}`,
  },

  CATEGORIES: {
    LIST: "categories",
    REORDER_LIST: "categories/reorder/list",
    REORDER: "categories/reorder/list",
    CREATE: "categories",
    DETAILS: (id: number | string) => `categories/${id}`,
    UPDATE: (id: number | string) => `categories/${id}`,
    DELETE: (id: number | string) => `categories/${id}`,
    NEXT_LEVEL: (parentId: number | string) => `categories/next/${parentId}`,
  },

  BRANDS: {
    LIST: "brands",
    CREATE: "brands",
    DETAILS: (id: number | string) => `brands/${id}`,
    UPDATE: (id: number | string) => `brands/${id}`,
    DELETE: (id: number | string) => `brands/${id}`,
  },

  WAREHOUSES: {
    LIST: "admin/warehouses",
    CREATE: "admin/warehouses",
    DETAILS: (id: number | string) => `admin/warehouses/${id}`,
    UPDATE: (id: number | string) => `admin/warehouses/${id}`,
    SET_DEFAULT: (id: number | string) => `admin/warehouses/${id}/default`,
    STATUS: (id: number | string) => `admin/warehouses/${id}/status`,
    SYNC_DELHIVERY: (id: number | string) =>
      `admin/warehouses/${id}/sync-delhivery`,
  },

  ATTRIBUTES: {
    LIST: "attributes",
    CREATE: "attributes",
    DETAILS: (id: number | string) => `attributes/${id}`,
    UPDATE: (id: number | string) => `attributes/${id}`,
    DELETE: (id: number | string) => `attributes/${id}`,
  },

  PRODUCT_TAGS: {
    LIST: "product-tags",
    CREATE: "product-tags",
    DETAILS: (id: number | string) => `product-tags/${id}`,
    UPDATE: (id: number | string) => `product-tags/${id}`,
    DELETE: (id: number | string) => `product-tags/${id}`,
  },

  OFFERS: {
    LIST: "offers",
    CREATE: "offers",
    DETAILS: (id: number | string) => `offers/${id}`,
    UPDATE: (id: number | string) => `offers/${id}`,
    DELETE: (id: number | string) => `offers/${id}`,
  },

  COUPONS: {
    LIST: "coupons",
    CREATE: "coupons",
    DETAILS: (id: number | string) => `coupons/${id}`,
    BY_CODE: (code: string) => `coupons/code/${code}`,
    UPDATE: (id: number | string) => `coupons/${id}`,
    DELETE: (id: number | string) => `coupons/${id}`,
  },

  REVIEWS: {
    LIST: "reviews",
    CREATE: "reviews",
    DETAILS: (id: number | string) => `reviews/${id}`,
    UPDATE: (id: number | string) => `reviews/${id}`,
    DELETE: (id: number | string) => `reviews/${id}`,
    BY_PRODUCT: (productId: number | string) => `reviews/product/${productId}`,
    BY_USER: (userId: number | string) => `reviews/user/${userId}`,
    PRODUCT_AVERAGE: (productId: number | string) =>
      `reviews/product/${productId}/average`,
  },

  FAQS: {
    LIST: "faqs",
    CREATE: "faqs",
    DETAILS: (id: number | string) => `faqs/${id}`,
    UPDATE: (id: number | string) => `faqs/${id}`,
    DELETE: (id: number | string) => `faqs/${id}`,
    BY_PRODUCT: (productId: number | string) => `faqs/product/${productId}`,
  },

  BLOGS: {
    LIST: "blogs",
    CREATE: "blogs",
    DETAILS: (id: number | string) => `blogs/${id}`,
    UPDATE: (id: number | string) => `blogs/${id}`,
    DELETE: (id: number | string) => `blogs/${id}`,
  },

  BLOG_CATEGORIES: {
    LIST: "blog-categories",
    CREATE: "blog-categories",
    DETAILS: (id: number | string) => `blog-categories/${id}`,
    UPDATE: (id: number | string) => `blog-categories/${id}`,
    DELETE: (id: number | string) => `blog-categories/${id}`,
  },

  BLOG_TAGS: {
    LIST: "blog-tags",
    CREATE: "blog-tags",
    DETAILS: (id: number | string) => `blog-tags/${id}`,
    UPDATE: (id: number | string) => `blog-tags/${id}`,
    DELETE: (id: number | string) => `blog-tags/${id}`,
  },

  BANNERS: {
    LIST: "banners",
    REORDER: "banners/reorder",
    CREATE: "banners",
    DETAILS: (id: number | string) => `banners/${id}`,
    UPDATE: (id: number | string) => `banners/${id}`,
    DELETE: (id: number | string) => `banners/${id}`,
  },

  ANNOUNCEMENTS: {
    LIST: "announcements",
    ACTIVE: "announcements/active",
    CREATE: "announcements",
    DETAILS: (id: number | string) => `announcements/${id}`,
    UPDATE: (id: number | string) => `announcements/${id}`,
    DELETE: (id: number | string) => `announcements/${id}`,
  },

  CMS_PAGES: {
    LIST: "cms-pages",
    CREATE: "cms-pages",
    DETAILS: (id: number | string) => `cms-pages/${id}`,
    UPDATE: (id: number | string) => `cms-pages/${id}`,
    DELETE: (id: number | string) => `cms-pages/${id}`,
  },

  CONTACT_LEADS: {
    LIST: "contact-us-leads",
    DETAILS: (id: number | string) => `contact-us-leads/${id}`,
    STATUS: (id: number | string) => `contact-us-leads/${id}/status`,
  },

  ORDERS: {
    LIST: "orders",
    DETAILS: (id: number | string) => `orders/${id}`,
  },

  DASHBOARD: {
    SUMMARY: "dashboard",
  },

  PAYMENTS: {
    LIST: "payments",
  },

  SETTINGS: {
    LIST: "settings",
  },
} as const;

export default API_ENDPOINTS;
