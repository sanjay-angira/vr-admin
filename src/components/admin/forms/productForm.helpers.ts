import type { FormikErrors } from "formik";
import { getIn } from "formik";
import { generateSlug } from "./shared/generateSlug";
import {
  getRememberedImageSizes,
  rememberImageSizes,
} from "@/utils/imageSizesCache";

export { buildVariantSlug } from "./shared/generateSlug";

export const VARIANT_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type AttributeViewOption = "value" | "code" | "image";

export type AttributeMeta = {
  id: number;
  name: string;
  supportsImage: boolean;
};

export const ATTRIBUTE_CUSTOMER_DISPLAY_OPTIONS: Array<{
  label: string;
  value: AttributeViewOption;
  description: string;
}> = [
  { label: "Name only", value: "value", description: "Customers see the attribute value text only." },
  { label: "Color code (swatch)", value: "code", description: "Customers see a color swatch from the hex code." },
  { label: "Image", value: "image", description: "Customers see the uploaded image." },
];

export function isColorAttribute(attributeName: string): boolean {
  return attributeName.trim().toLowerCase() === "color";
}

export function buildAttributeMetaById(
  attributeOptions: Array<{ label: string; value: string | number; supportsImage?: boolean }>
): Record<number, AttributeMeta> {
  const map: Record<number, AttributeMeta> = {};
  for (const option of attributeOptions) {
    const id = Number(option.value);
    if (Number.isNaN(id) || id <= 0) continue;
    map[id] = {
      id,
      name: option.label,
      supportsImage: Boolean(option.supportsImage) || isColorAttribute(option.label),
    };
  }
  return map;
}

export function attributeSupportsImage(
  attributeId: number,
  attributeMetaById: Record<number, AttributeMeta>
): boolean {
  return Boolean(attributeMetaById[attributeId]?.supportsImage);
}

export function getImageEnabledAttributeIds(
  attributeIds: number[],
  attributeMetaById: Record<number, AttributeMeta>
): number[] {
  return attributeIds.filter((attributeId) =>
    attributeSupportsImage(attributeId, attributeMetaById)
  );
}

export function normalizeViewOption(value: unknown): AttributeViewOption | undefined {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (normalized === "value" || normalized === "code" || normalized === "image") return normalized;
  return undefined;
}

export function normalizeColorCode(code: string | undefined): string {
  if (!code?.trim()) return "#000000";
  const trimmed = code.trim();
  if (trimmed.startsWith("#")) return trimmed;
  if (/^[0-9a-fA-F]{6}$/.test(trimmed)) return `#${trimmed}`;
  return trimmed;
}

export function buildAttributeNameByIdFromRecord(
  record: Record<string, unknown>,
  variants: ProductVariant[] = []
): Record<number, string> {
  const map: Record<number, string> = {};
  if (Array.isArray(record.productAttributes)) {
    for (const item of record.productAttributes as Record<string, unknown>[]) {
      const attribute = item.attribute as { id?: number; name?: string } | undefined;
      if (attribute?.id) map[attribute.id] = String(attribute.name ?? "");
    }
  }
  if (Array.isArray(record.variants)) {
    for (const variant of record.variants as Record<string, unknown>[]) {
      if (!Array.isArray(variant.variantAttributes)) continue;
      for (const item of variant.variantAttributes as Record<string, unknown>[]) {
        const attribute = item.attribute as { id?: number; name?: string } | undefined;
        if (attribute?.id) map[attribute.id] = String(attribute.name ?? map[attribute.id] ?? "");
      }
    }
  }
  for (const variant of variants) {
    for (const item of variant.variantAttributes) {
      if (!map[item.attributeId] && item.viewOption) map[item.attributeId] = "Color";
    }
  }
  return map;
}

export function buildAttributeMetaByIdFromRecord(
  record: Record<string, unknown>,
  variants: ProductVariant[] = []
): Record<number, AttributeMeta> {
  const map: Record<number, AttributeMeta> = {};
  const addAttribute = (attribute?: { id?: number; name?: string; supportsImage?: boolean }) => {
    if (!attribute?.id) return;
    const name = String(attribute.name ?? map[attribute.id]?.name ?? "");
    map[attribute.id] = {
      id: attribute.id,
      name,
      supportsImage:
        Boolean(attribute.supportsImage) ||
        isColorAttribute(name) ||
        Boolean(map[attribute.id]?.supportsImage),
    };
  };
  if (Array.isArray(record.productAttributes)) {
    for (const item of record.productAttributes as Record<string, unknown>[]) {
      addAttribute(item.attribute as { id?: number; name?: string; supportsImage?: boolean });
    }
  }
  if (Array.isArray(record.variants)) {
    for (const variant of record.variants as Record<string, unknown>[]) {
      if (!Array.isArray(variant.variantAttributes)) continue;
      for (const item of variant.variantAttributes as Record<string, unknown>[]) {
        addAttribute(item.attribute as { id?: number; name?: string; supportsImage?: boolean });
      }
    }
  }
  for (const variant of variants) {
    for (const item of variant.variantAttributes) {
      if (!map[item.attributeId]) {
        map[item.attributeId] = {
          id: item.attributeId,
          name: "Attribute",
          supportsImage: Boolean(item.viewOption || item.code || item.image),
        };
      } else if (item.viewOption || item.code || item.image) {
        map[item.attributeId].supportsImage = true;
      }
    }
  }
  return map;
}

export function inferAttributeCustomerDisplay(
  variants: ProductVariant[],
  imageAttributeIds: number[]
): Record<number, AttributeViewOption> {
  const result: Record<number, AttributeViewOption> = {};
  for (const attributeId of imageAttributeIds) {
    for (const variant of variants) {
      const item = variant.variantAttributes.find((va) => va.attributeId === attributeId);
      if (!item) continue;
      const fromViewOption = normalizeViewOption(item.viewOption);
      if (fromViewOption) { result[attributeId] = fromViewOption; break; }
      if (item.image?.trim()) { result[attributeId] = "image"; break; }
      if (item.code?.trim() && item.code !== "#000000") { result[attributeId] = "code"; break; }
    }
    if (!result[attributeId]) result[attributeId] = "value";
  }
  return result;
}

export function syncAttributeCustomerDisplay(
  attributeIds: number[],
  attributeMetaById: Record<number, AttributeMeta>,
  current: Record<number, AttributeViewOption> = {}
): Record<number, AttributeViewOption> {
  const next: Record<number, AttributeViewOption> = {};
  for (const attributeId of getImageEnabledAttributeIds(attributeIds, attributeMetaById)) {
    next[attributeId] = current[attributeId] ?? "value";
  }
  return next;
}

export type VariantAttributeValue = {
  attributeId: number;
  value: string;
  code?: string;
  image?: string;
  viewOption?: AttributeViewOption;
};

export function buildAttributeNameById(
  attributeIds: number[],
  options: Array<{ label: string; value: string | number }>
): Record<number, string> {
  const map: Record<number, string> = {};
  for (const attributeId of attributeIds) {
    const option = options.find((item) => Number(item.value) === attributeId);
    if (option) map[attributeId] = option.label;
  }
  return map;
}

export function createEmptyVariantAttribute(
  attributeId: number,
  attributeMetaById: Record<number, AttributeMeta> = {}
): VariantAttributeValue {
  if (attributeSupportsImage(attributeId, attributeMetaById)) {
    return { attributeId, value: "", code: "#000000", image: "" };
  }
  return { attributeId, value: "" };
}

export type ProductVariant = {
  id?: number;
  name: string;
  slug: string;
  description: string;
  sku: string;
  price: number | "";
  stock: number | "";
  packageHeightCm: number | "";
  packageWidthCm: number | "";
  packageLengthCm: number | "";
  packageWeightGrams: number | "";
  productVariantTags: string;
  productVariantOffers: number[];
  images: string[];
  variantAttributes: VariantAttributeValue[];
};

export type ProductSeoValues = {
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  focusKeyword: string;
  canonicalUrl: string;
  metaRobots: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogType: string;
  twitterCard: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  schemaType: string;
  schemaData: string;
  slug: string;
  breadcrumbsTitle: string;
  primaryKeywordDensity: string;
};

export type ProductFormValues = {
  productName: string;
  shortDescription: string;
  description: string;
  certificate: string;
  productVideo: string;
  warehouseId: string;
  category: string;
  childCategories: string[];
  isActive: boolean;
  isFeatured: boolean;
  newArrival: boolean;
  bestSeller: boolean;
  productOffers: number[];
  productTags: number[];
  frequentlyBoughtTogether: number[];
  attributeIds: number[];
  attributeCustomerDisplay: Record<number, AttributeViewOption>;
  variants: ProductVariant[];
  seo: ProductSeoValues;
};

export const PRODUCT_FORM_STEPS = [
  { id: 1, label: "Product Information" },
  { id: 2, label: "Product Variations" },
  { id: 3, label: "Product SEO Settings" },
  { id: 4, label: "Product Settings" },
] as const;

export const emptyVariant = (): ProductVariant => ({
  name: "",
  slug: "",
  description: "",
  sku: "",
  price: "",
  stock: 1,
  packageHeightCm: "",
  packageWidthCm: "",
  packageLengthCm: "",
  packageWeightGrams: "",
  productVariantTags: "",
  productVariantOffers: [],
  images: [],
  variantAttributes: [],
});

export const productFormInitialValues: ProductFormValues = {
  productName: "",
  shortDescription: "",
  description: "",
  certificate: "",
  productVideo: "",
  warehouseId: "",
  category: "",
  childCategories: [],
  isActive: true,
  isFeatured: false,
  newArrival: false,
  bestSeller: false,
  productOffers: [],
  productTags: [],
  frequentlyBoughtTogether: [],
  attributeIds: [],
  attributeCustomerDisplay: {},
  variants: [emptyVariant()],
  seo: {
    metaTitle: "",
    metaDescription: "",
    metaKeywords: "",
    focusKeyword: "",
    canonicalUrl: "",
    metaRobots: "index, follow",
    ogTitle: "",
    ogDescription: "",
    ogImage: "",
    ogType: "product",
    twitterCard: "summary_large_image",
    twitterTitle: "",
    twitterDescription: "",
    twitterImage: "",
    schemaType: "Product",
    schemaData: "",
    slug: "",
    breadcrumbsTitle: "",
    primaryKeywordDensity: "",
  },
};

export function syncVariantAttributes(
  variants: ProductVariant[],
  attributeIds: number[],
  attributeMetaById: Record<number, AttributeMeta> = {}
): ProductVariant[] {
  return variants.map((variant) => ({
    ...variant,
    variantAttributes: attributeIds.map((attributeId) => {
      const existing = variant.variantAttributes.find((item) => item.attributeId === attributeId);
      if (existing) {
        if (attributeSupportsImage(attributeId, attributeMetaById)) {
          return {
            attributeId,
            value: existing.value ?? "",
            code: normalizeColorCode(existing.code),
            image: existing.image ?? "",
            viewOption: normalizeViewOption(existing.viewOption),
          };
        }
        if (existing.code || existing.image || existing.viewOption) {
          return {
            attributeId,
            value: existing.value ?? "",
            code: existing.code ? normalizeColorCode(existing.code) : undefined,
            image: existing.image ?? "",
            viewOption: normalizeViewOption(existing.viewOption),
          };
        }
        return { attributeId, value: existing.value ?? "" };
      }
      return createEmptyVariantAttribute(attributeId, attributeMetaById);
    }),
  }));
}

export function normalizeIds(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) =>
      typeof item === "object" && item && "id" in item
        ? Number((item as { id: number }).id)
        : Number(item)
    )
    .filter((id) => !Number.isNaN(id));
}

export function normalizeNumberArray(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => Number(item)).filter((id) => Number.isFinite(id));
}

export function mapAttributeIdsFromRecord(record: Record<string, unknown>): number[] {
  if (Array.isArray(record.productAttributes)) {
    return (record.productAttributes as Record<string, unknown>[])
      .map((item) => Number((item.attribute as { id?: number })?.id ?? item.attributeId))
      .filter((id) => !Number.isNaN(id) && id > 0);
  }
  if (Array.isArray(record.attributes)) {
    return (record.attributes as Record<string, unknown>[])
      .map((item) => Number(item.attributeId ?? item.id))
      .filter((id) => !Number.isNaN(id) && id > 0);
  }
  return [];
}

export function mapVariantAttributesFromRecord(
  variant: Record<string, unknown>
): VariantAttributeValue[] {
  if (!Array.isArray(variant.variantAttributes)) return [];
  return (variant.variantAttributes as Record<string, unknown>[])
    .map((item) => {
      const attribute = item.attribute as { name?: string; supportsImage?: boolean } | undefined;
      const attributeName = String(attribute?.name ?? "");
      const supportsImage = Boolean(attribute?.supportsImage) || isColorAttribute(attributeName);
      const mapped: VariantAttributeValue = {
        attributeId: Number((item.attribute as { id?: number })?.id ?? item.attributeId),
        value: String(item.value ?? ""),
      };
      if (supportsImage || item.code != null || item.image != null) {
        mapped.code = normalizeColorCode(item.code != null ? String(item.code) : undefined);
        mapped.image = String(item.image ?? "");
        mapped.viewOption =
          normalizeViewOption(item.viewOption) ??
          (mapped.image ? "image" : mapped.code && mapped.code !== "#000000" ? "code" : "value");
      }
      return mapped;
    })
    .filter((item) => !Number.isNaN(item.attributeId) && item.attributeId > 0);
}

export function normalizeImageArray(value: unknown): string[] {
  if (!value) return [];
  if (typeof value === "string") return value.trim() ? [value.trim()] : [];
  const arr = Array.isArray(value) ? value : typeof value === "object" ? Object.values(value as Record<string, unknown>) : [value];
  const orderedArray = arr
    .map((item, index) => {
      const rawSortOrder =
        item && typeof item === "object"
          ? (item as Record<string, unknown>).sortOrder
          : undefined;
      const sortOrder =
        rawSortOrder === null || rawSortOrder === undefined
          ? Number.NaN
          : Number(rawSortOrder);
      return {
        item,
        index,
        sortOrder: Number.isFinite(sortOrder) ? sortOrder : index,
      };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder || a.index - b.index)
    .map(({ item }) => item);
  const seen = new Set<string>();
  return orderedArray
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object") {
        const img = item as Record<string, unknown>;
        const url = String(
          img.originalUrl ?? img.url ?? img.image ?? img.Location ?? img.imageUrl ?? ""
        ).trim();
        if (
          url &&
          ["webp400", "webp800", "webp1200"].some((key) => key in img)
        ) {
          rememberImageSizes(url, {
            originalUrl: url,
            webp400: (img.webp400 as string) ?? null,
            webp800: (img.webp800 as string) ?? null,
            webp1200: (img.webp1200 as string) ?? null,
          });
        }
        return url;
      }
      return "";
    })
    .filter((url) => {
      if (!url) return false;
      if (seen.has(url)) return false;
      seen.add(url);
      return true;
    });
}


export function getDeepestCategoryId(values: ProductFormValues): number | "" {
  for (let i = values.childCategories.length - 1; i >= 0; i -= 1) {
    const child = values.childCategories[i];
    if (child) return Number(child);
  }
  return values.category ? Number(values.category) : "";
}

/** Persist remembered WebP columns with the original URL when available. */
function imagePayloadFromUrl(url: string, sortOrder: number) {
  const remembered = getRememberedImageSizes(url);
  return {
    originalUrl: url,
    sortOrder,
    ...(remembered
      ? {
          webp400: remembered.webp400 ?? null,
          webp800: remembered.webp800 ?? null,
          webp1200: remembered.webp1200 ?? null,
        }
      : {}),
  };
}

export function buildProductPayload(
  values: ProductFormValues,
  attributeMetaById: Record<number, AttributeMeta> = {}
): Record<string, unknown> {
  const productOffers = normalizeNumberArray(values.productOffers).slice(0, 1);
  const productTags = normalizeNumberArray(values.productTags);
  const frequentlyBoughtTogether = normalizeNumberArray(values.frequentlyBoughtTogether);
  const attributes = values.attributeIds
    .map((attributeId) => Number(attributeId))
    .filter((attributeId) => Number.isFinite(attributeId));

  return {
    productName: values.productName,
    shortDescription: values.shortDescription,
    description: values.description,
    certificate: values.certificate.trim() || null,
    productVideo: values.productVideo.trim() || null,
    isActive: values.isActive,
    isFeatured: values.isFeatured,
    newArrival: values.newArrival,
    bestSeller: values.bestSeller,
    warehouseId: Number(values.warehouseId),
    category: getDeepestCategoryId(values),
    productOffers,
    productTags,
    frequentlyBoughtTogether,
    attributes: attributes.map((attributeId) => ({ attributeId })),
    variants: values.variants.map((variant) => {
      const variantName = variant.name.trim();
      const variantPayload: Record<string, unknown> = {
        ...(variant.id ? { id: variant.id } : {}),
        name: variantName,
        description: variant.description || undefined,
        price: Number(variant.price),
        stock: Number(variant.stock),
        packageHeightCm: Number(variant.packageHeightCm),
        packageWidthCm: Number(variant.packageWidthCm),
        packageLengthCm: Number(variant.packageLengthCm),
        packageWeightGrams: Number(variant.packageWeightGrams),
        sku: variant.sku.trim(),
        productVariantTags: variant.productVariantTags.trim() || null,
      };
      variantPayload.productVariantOffers = normalizeNumberArray(
        variant.productVariantOffers
      ).slice(0, 1);
      const variantImages = normalizeImageArray(variant.images).map((url, idx) =>
        imagePayloadFromUrl(url, idx + 1),
      );
      // Always send images/offers/attributes so clearing them on edit reaches the API.
      // Omitting empty arrays left old ManyToMany / child rows attached.
      variantPayload.images = variantImages;
      const variantAttributes = variant.variantAttributes
        .filter((item) => item.value.trim())
        .map((item) => {
          const payload: Record<string, unknown> = {
            attributeId: Number(item.attributeId),
            value: item.value.trim(),
          };
          if (attributeSupportsImage(item.attributeId, attributeMetaById)) {
            const display = values.attributeCustomerDisplay[item.attributeId] ?? "value";
            payload.viewOption = display;
            if (display === "code") payload.code = normalizeColorCode(item.code?.trim());
            if (display === "image") payload.image = item.image?.trim() ?? "";
          } else {
            if (item.code?.trim()) payload.code = item.code.trim();
            if (item.image?.trim()) payload.image = item.image.trim();
            if (item.viewOption) payload.viewOption = item.viewOption;
          }
          return payload;
        })
        .filter((item) => {
          const attributeId = Number(item.attributeId);
          if (!attributeSupportsImage(attributeId, attributeMetaById)) return true;
          if (!item.value) return false;
          const display = values.attributeCustomerDisplay[attributeId] ?? "value";
          if (display === "code") return Boolean(item.code);
          if (display === "image") return Boolean(item.image);
          return true;
        });
      variantPayload.variantAttributes = variantAttributes;
      return variantPayload;
    }),
    seo: {
      metaTitle: values.seo.metaTitle,
      metaDescription: values.seo.metaDescription,
      metaKeywords: values.seo.metaKeywords,
      focusKeyword: values.seo.focusKeyword || null,
      canonicalUrl: values.seo.canonicalUrl || null,
      metaRobots: values.seo.metaRobots || "index, follow",
      ogTitle: values.seo.ogTitle || null,
      ogDescription: values.seo.ogDescription || null,
      ogImage: values.seo.ogImage || null,
      ogType: values.seo.ogType || "product",
      twitterCard: values.seo.twitterCard || "summary_large_image",
      twitterTitle: values.seo.twitterTitle || null,
      twitterDescription: values.seo.twitterDescription || null,
      twitterImage: values.seo.twitterImage || null,
      schemaType: values.seo.schemaType || "Product",
      schemaData: values.seo.schemaData.trim()
        ? JSON.parse(values.seo.schemaData)
        : null,
      slug: values.seo.slug || null,
      breadcrumbsTitle: values.seo.breadcrumbsTitle || null,
      primaryKeywordDensity: values.seo.primaryKeywordDensity || null,
    },
  };
}

function hasFieldError(errors: FormikErrors<ProductFormValues>, path: string) {
  return Boolean(getIn(errors, path));
}

function variantAttributesAreValid(
  values: ProductFormValues,
  attributeMetaById: Record<number, AttributeMeta> = {}
) {
  if (values.attributeIds.length === 0) return true;
  return values.variants.every((variant) =>
    values.attributeIds.every((attributeId) => {
      const match = variant.variantAttributes.find((item) => item.attributeId === attributeId);
      if (!match?.value?.trim()) return false;
      if (!attributeSupportsImage(attributeId, attributeMetaById)) return true;
      const display = values.attributeCustomerDisplay[attributeId] ?? "value";
      if (display === "code") return Boolean(match.code?.trim());
      if (display === "image") return Boolean(match.image?.trim());
      return true;
    })
  );
}

export function isProductStepValid(
  step: number,
  values: ProductFormValues,
  errors: FormikErrors<ProductFormValues>,
  attributeMetaById: Record<number, AttributeMeta> = {}
): boolean {
  switch (step) {
    case 1: {
      const categorySelected = Boolean(values.category || values.childCategories.some(Boolean));
      const descriptionText = values.description?.replace(/<[^>]*>/g, "").trim() ?? "";
      const displayValid = getImageEnabledAttributeIds(values.attributeIds, attributeMetaById).every(
        (attributeId) => Boolean(values.attributeCustomerDisplay[attributeId])
      );
      return (
        Boolean(values.productName?.trim()) &&
        Boolean(values.shortDescription?.trim()) &&
        Boolean(descriptionText) &&
        categorySelected &&
        displayValid &&
        !hasFieldError(errors, "productName") &&
        !hasFieldError(errors, "shortDescription") &&
        !hasFieldError(errors, "description") &&
        !hasFieldError(errors, "category")
      );
    }
    case 2: {
      if (values.variants.length === 0) return false;
      return (
        values.variants.every((variant, index) => {
          const hasValidName = Boolean(variant.name?.trim());
          return (
            hasValidName &&
            variant.price !== "" &&
            Number(variant.price) >= 0.01 &&
            variant.stock !== "" &&
            Number(variant.stock) >= 0 &&
            !hasFieldError(errors, `variants.${index}.name`) &&
            !hasFieldError(errors, `variants.${index}.price`) &&
            !hasFieldError(errors, `variants.${index}.stock`)
          );
        }) && variantAttributesAreValid(values, attributeMetaById)
      );
    }
    case 3:
      return (
        Boolean(values.seo.metaTitle?.trim()) &&
        Boolean(values.seo.metaDescription?.trim()) &&
        !hasFieldError(errors, "seo.metaTitle") &&
        !hasFieldError(errors, "seo.metaDescription")
      );
    case 4:
      return (
        Boolean(values.warehouseId) &&
        !hasFieldError(errors, "warehouseId") &&
        typeof values.isActive === "boolean" &&
        !hasFieldError(errors, "isActive")
      );
    default:
      return false;
  }
}

export const STEP_TOUCH_FIELDS: Record<number, string[]> = {
  1: ["productName", "shortDescription", "description", "category", "childCategories", "attributeIds", "attributeCustomerDisplay"],
  2: ["variants"],
  3: ["seo.metaTitle", "seo.metaDescription", "seo.metaKeywords", "seo.canonicalUrl", "seo.ogImage"],
  4: ["warehouseId", "productTags", "isActive"],
};
