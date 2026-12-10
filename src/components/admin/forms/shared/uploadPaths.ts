/** S3 folder paths — aligned with vr-admin upload paths. */
export const UPLOAD_PATHS = {
  products: "/products/images",
  productCertificate: "/products/certificates",
  productVideo: "/products/videos",
  variantImages: "/products/variant-images",
  categories: {
    image: "/product-category/images",
    video: "/product-category/videos",
    mobile: "/product-category/mobile",
    banner: "/product-category/banner",
  },
  offers: "/offers/images",
  coupons: "/coupons/images",
  banners: "/banners/images",
  blogs: "/blog/images",
  users: "/user/images",
  attributeColors: "/products/attribute-colors",
} as const;
