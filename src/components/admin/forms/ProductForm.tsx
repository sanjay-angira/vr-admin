"use client";

import type { FormikProps } from "formik";
import { FieldArray, FormikProvider, getIn } from "formik";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Plus,
  Trash2,
} from "lucide-react";
import { useEffect, useState, useCallback, type FormEvent, type MouseEvent } from "react";
import * as Yup from "yup";
import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import type { AdminFormProps } from "./types";
import { AdminFormLayout } from "./shared/AdminFormLayout";
import { FormDropdown } from "./shared/FormDropdown";
import { FormMultiDropdown } from "./shared/FormMultiDropdown";
import { FormStepper } from "./shared/FormStepper";
import {
  FormFullWidth,
  FormImageUpload,
  FormInput,
  FormTextarea,
  FormToggle,
} from "./shared/FormFields";
import { MultiImageUploadField, ImageUploadField } from "./shared/ImageUploadField";
import { UPLOAD_PATHS } from "./shared/uploadPaths";
import {
  fetchAttributesOptions,
  fetchChildCategoriesOptions,
  fetchOffersOptions,
  fetchProductsOptions,
  fetchProductTagsOptions,
  createProductTag,
  deleteProductTag,
  fetchRootCategoriesOptions,
  fetchRegisteredWarehousesOptions,
  type AttributeOption,
  type WarehouseOption,
} from "./shared/fetchOptions";
import { useAdminCrudForm } from "./shared/useAdminCrudForm";
import { activeField, htmlMinLength, requiredString } from "./shared/validation";
import {
  ATTRIBUTE_CUSTOMER_DISPLAY_OPTIONS,
  attributeSupportsImage,
  buildAttributeMetaById,
  buildAttributeMetaByIdFromRecord,
  buildAttributeNameById,
  buildAttributeNameByIdFromRecord,
  buildProductPayload,
  createEmptyVariantAttribute,
  emptyVariant,
  getImageEnabledAttributeIds,
  inferAttributeCustomerDisplay,
  isProductStepValid,
  mapAttributeIdsFromRecord,
  mapVariantAttributesFromRecord,
  normalizeColorCode,
  normalizeIds,
  normalizeImageArray,
  PRODUCT_FORM_STEPS,
  productFormInitialValues,
  syncAttributeCustomerDisplay,
  syncVariantAttributes,
  STEP_TOUCH_FIELDS,
  type AttributeMeta,
  type AttributeViewOption,
  type ProductFormValues,
  type ProductVariant,
} from "./productForm.helpers";
import { FormQuillEditor } from "./shared/FormQuillEditor";

const variantSchema = Yup.object({
  name: requiredString("Variant name", 1),
  description: Yup.string(),
  sku: Yup.string().trim().required("SKU is required"),
  price: Yup.number().min(0.01, "Selling price must be at least 0.01").required("Selling price is required"),
  stock: Yup.number().min(0, "Stock must be 0 or more").required("Stock is required"),
  packageHeightCm: Yup.number()
    .moreThan(0, "Height must be greater than zero")
    .required("Package height is required"),
  packageWidthCm: Yup.number()
    .moreThan(0, "Width must be greater than zero")
    .required("Package width is required"),
  packageLengthCm: Yup.number()
    .moreThan(0, "Length must be greater than zero")
    .required("Package length is required"),
  packageWeightGrams: Yup.number()
    .moreThan(0, "Weight must be greater than zero")
    .required("Package weight is required"),
  productVariantTags: Yup.string(),
  productVariantOffers: Yup.array().of(Yup.number()).max(1, "Select only one offer"),
  images: Yup.array().of(Yup.string()),
  variantAttributes: Yup.array().of(
    Yup.object({
      attributeId: Yup.number().required(),
      value: Yup.string(),
      code: Yup.string(),
      image: Yup.string(),
      viewOption: Yup.string().oneOf(["value", "code", "image"]),
    })
  ),
});

const schema = Yup.object({
  productName: requiredString("Product name", 2),
  shortDescription: requiredString("Short description", 2),
  description: htmlMinLength("Description", 2),
  certificate: Yup.string().url("Enter a valid certificate URL").nullable().transform((value) => value || ""),
  productVideo: Yup.string().url("Enter a valid video URL").nullable().transform((value) => value || ""),
  warehouseId: Yup.string().required("Pickup address is required"),
  category: Yup.string(),
  childCategories: Yup.array().of(Yup.string()),
  isActive: activeField,
  productOffers: Yup.array().of(Yup.number()).max(1, "Select only one offer"),
  productTags: Yup.array().of(Yup.number()),
  frequentlyBoughtTogether: Yup.array().of(Yup.number()),
  attributeIds: Yup.array().of(Yup.number()),
  attributeCustomerDisplay: Yup.object(),
  variants: Yup.array()
    .of(variantSchema)
    .min(1, "At least one variant is required"),
  seo: Yup.object({
    metaTitle: requiredString("Meta title", 2),
    metaDescription: requiredString("Meta description", 2),
    metaKeywords: Yup.string(),
    focusKeyword: Yup.string(),
    canonicalUrl: Yup.string().url("Enter a valid URL").nullable().transform((v) => v || ""),
    metaRobots: Yup.string(),
    ogTitle: Yup.string(),
    ogDescription: Yup.string(),
    ogImage: Yup.string(),
    ogType: Yup.string(),
    twitterCard: Yup.string(),
    twitterTitle: Yup.string(),
    twitterDescription: Yup.string(),
    twitterImage: Yup.string(),
    schemaType: Yup.string(),
    schemaData: Yup.string().test(
      "valid-schema-json",
      "Enter valid JSON object data",
      (value) => {
        if (!value?.trim()) return true;
        try {
          const parsed: unknown = JSON.parse(value);
          return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed);
        } catch {
          return false;
        }
      },
    ),
    slug: Yup.string(),
    breadcrumbsTitle: Yup.string(),
    primaryKeywordDensity: Yup.string(),
  }),
});

type ChildCategoryLevel = {
  options: Array<{ label: string; value: string | number }>;
};

function getNestedError(
  touched: Record<string, unknown>,
  errors: Record<string, unknown>,
  path: string
) {
  const isTouched = getIn(touched, path);
  const error = getIn(errors, path);
  return isTouched && error ? String(error) : undefined;
}

function VariantPanel({
  variant,
  index,
  expanded,
  onToggle,
  offers,
  onRemove,
  canRemove,
  formik,
  selectedAttributes,
  attributeMetaById,
  attributeCustomerDisplay,
}: {
  variant: ProductVariant;
  index: number;
  expanded: boolean;
  onToggle: () => void;
  offers: Array<{ label: string; value: string | number }>;
  onRemove: () => void;
  canRemove: boolean;
  formik: FormikProps<ProductFormValues>;
  selectedAttributes: Array<{ id: number; name: string }>;
  attributeMetaById: Record<number, AttributeMeta>;
  attributeCustomerDisplay: Record<number, AttributeViewOption>;
}) {
  const prefix = `variants.${index}`;

  function handleVariantNameChange(value: string) {
    void formik.setFieldValue(`${prefix}.name`, value, false);
  }

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-zinc-50"
      >
        <div>
          <p className="font-medium text-zinc-900">
            Variant #{index + 1}: {variant.name || "Untitled"}
          </p>
          <p className="mt-0.5 text-sm text-zinc-500">
            Selling price: ₹{variant.price || "0"} | Stock: {variant.stock || "0"}
          </p>
        </div>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-zinc-400 transition-transform ${expanded ? "rotate-180" : ""}`}
        />
      </button>

      {expanded && (
        <div className="border-t border-zinc-100 px-5 py-5">
          <div className="col-span-full grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            <Input
              label="Variant Name"
              required
              name={`${prefix}.name`}
              value={variant.name}
              onChange={(event) => handleVariantNameChange(event.target.value)}
              onBlur={formik.handleBlur}
              error={getNestedError(formik.touched, formik.errors, `${prefix}.name`)}
            />
            <Input
              label="SKU"
              required
              name={`${prefix}.sku`}
              value={variant.sku}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={getNestedError(formik.touched, formik.errors, `${prefix}.sku`)}
            />
            <Input
              label="Selling price"
              required
              name={`${prefix}.price`}
              type="number"
              step="0.01"
              min="0"
              value={variant.price}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={getNestedError(formik.touched, formik.errors, `${prefix}.price`)}
            />
            <Input
              label="Stock"
              required
              name={`${prefix}.stock`}
              type="number"
              min="0"
              value={variant.stock}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={getNestedError(formik.touched, formik.errors, `${prefix}.stock`)}
            />

            <div className="col-span-2">
              <FormDropdown
                label="Variant Offer"
                value={variant.productVariantOffers[0] ?? ""}
                onChange={(value) =>
                  formik.setFieldValue(
                    `${prefix}.productVariantOffers`,
                    value ? [Number(value)] : [],
                  )
                }
                onBlur={() =>
                  formik.setFieldTouched(`${prefix}.productVariantOffers`, true)
                }
                options={[{ label: "No offer", value: "" }, ...offers]}
                placeholder="Select one offer"
              />
            </div>
            <div className="col-span-2">
              <Input
                label="Variant Tag"
                name={`${prefix}.productVariantTags`}
                value={variant.productVariantTags}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Enter a tag for this variant"
              />
            </div>
            <Input
              label="Package Height (cm)"
              required
              name={`${prefix}.packageHeightCm`}
              type="number"
              min="0.01"
              step="0.01"
              value={variant.packageHeightCm}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={getNestedError(
                formik.touched,
                formik.errors,
                `${prefix}.packageHeightCm`,
              )}
            />
            <Input
              label="Package Width (cm)"
              required
              name={`${prefix}.packageWidthCm`}
              type="number"
              min="0.01"
              step="0.01"
              value={variant.packageWidthCm}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={getNestedError(
                formik.touched,
                formik.errors,
                `${prefix}.packageWidthCm`,
              )}
            />
            <Input
              label="Package Length (cm)"
              required
              name={`${prefix}.packageLengthCm`}
              type="number"
              min="0.01"
              step="0.01"
              value={variant.packageLengthCm}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={getNestedError(
                formik.touched,
                formik.errors,
                `${prefix}.packageLengthCm`,
              )}
            />
            <Input
              label="Package Weight (g)"
              required
              name={`${prefix}.packageWeightGrams`}
              type="number"
              min="0.01"
              step="0.01"
              value={variant.packageWeightGrams}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={getNestedError(
                formik.touched,
                formik.errors,
                `${prefix}.packageWeightGrams`,
              )}
            />

            <div className="col-span-full">
              <FormQuillEditor
                label="Variant Description"
                value={variant.description}
                onChange={(content) => formik.setFieldValue(`${prefix}.description`, content)}
                onBlur={() => formik.setFieldTouched(`${prefix}.description`, true)}
                error={getNestedError(formik.touched, formik.errors, `${prefix}.description`)}
                placeholder="Variant Description"
              />
            </div>

            <div className="col-span-full">
              <MultiImageUploadField
                label="Variant Images"
                values={variant.images}
                onChange={(urls) => formik.setFieldValue(`${prefix}.images`, urls)}
                reorderable
                uploadPath={UPLOAD_PATHS.variantImages}
                imageType="product"
              />
            </div>

            {selectedAttributes.length > 0 && (
              <div className="col-span-full space-y-3 rounded-lg border border-zinc-100 bg-zinc-50 p-4">
                <div>
                  <h4 className="text-sm font-medium text-zinc-900">Attribute Values</h4>
                  <p className="mt-1 text-xs text-zinc-500">
                    Enter a value for each attribute. Image-enabled attributes may also need a
                    color code or image depending on the display setting chosen above.
                  </p>
                </div>
                <div className="space-y-4">
                  {selectedAttributes.map((attribute) => {
                    const attributeIndex = variant.variantAttributes.findIndex(
                      (item) => item.attributeId === attribute.id
                    );
                    const basePath = `${prefix}.variantAttributes.${attributeIndex}`;
                    const attributeValue =
                      attributeIndex >= 0
                        ? variant.variantAttributes[attributeIndex]
                        : undefined;
                    const supportsImage = attributeSupportsImage(
                      attribute.id,
                      attributeMetaById
                    );
                    const customerDisplay =
                      attributeCustomerDisplay[attribute.id] ?? "value";

                    if (!supportsImage) {
                      return (
                        <Input
                          key={attribute.id}
                          label={attribute.name}
                          required
                          name={`${basePath}.value`}
                          value={attributeValue?.value ?? ""}
                          onChange={formik.handleChange}
                          onBlur={formik.handleBlur}
                          placeholder={`Enter ${attribute.name}`}
                          error={getNestedError(
                            formik.touched,
                            formik.errors,
                            `${basePath}.value`
                          )}
                        />
                      );
                    }

                    return (
                      <div key={attribute.id}>
                        <div
                          className={`grid grid-cols-1 gap-4 ${customerDisplay === "value" ? "md:grid-cols-1" : "md:grid-cols-2"
                            }`}
                        >
                          <Input
                            label={`${attribute.name} value`}
                            required
                            name={`${basePath}.value`}
                            value={attributeValue?.value ?? ""}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            placeholder={`Enter ${attribute.name}`}
                            error={getNestedError(
                              formik.touched,
                              formik.errors,
                              `${basePath}.value`
                            )}
                          />
                          {customerDisplay === "code" && (
                            <Input
                              label={`${attribute.name} color code`}
                              required
                              type="color"
                              name={`${basePath}.code`}
                              value={normalizeColorCode(attributeValue?.code)}
                              onChange={formik.handleChange}
                              onBlur={formik.handleBlur}
                              error={getNestedError(
                                formik.touched,
                                formik.errors,
                                `${basePath}.code`
                              )}
                            />
                          )}
                          {customerDisplay === "image" && (
                            <ImageUploadField
                              label={`${attribute.name} image`}
                              required
                              variant="compact"
                              value={attributeValue?.image ?? ""}
                              onChange={(url) =>
                                formik.setFieldValue(`${basePath}.image`, url)
                              }
                              uploadPath={UPLOAD_PATHS.attributeColors}
                              error={getNestedError(
                                formik.touched,
                                formik.errors,
                                `${basePath}.image`
                              )}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}


            <div className="col-span-full flex justify-end">
              {canRemove && (
                <Button type="button" variant="secondary" onClick={onRemove}>
                  <Trash2 className="h-4 w-4" />
                  Remove Variant
                </Button>
              )}
            </div>

          </div>
        </div>
      )}
    </div>
  );
}

export function ProductForm({ module, recordId }: AdminFormProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [expandedVariant, setExpandedVariant] = useState<number | null>(0);
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [warehouseLoadError, setWarehouseLoadError] = useState("");

  const [rootCategories, setRootCategories] = useState<
    Array<{ label: string; value: string | number }>
  >([]);
  const [childCategoryLevels, setChildCategoryLevels] = useState<ChildCategoryLevel[]>([]);
  const [offers, setOffers] = useState<Array<{ label: string; value: string | number }>>([]);
  const [tags, setTags] = useState<Array<{ label: string; value: string | number }>>([]);
  const [products, setProducts] = useState<Array<{ label: string; value: string | number }>>([]);
  const [attributes, setAttributes] = useState<AttributeOption[]>([]);

  const handleCreateTag = useCallback(async (tagName: string) => {
    const created = await createProductTag(tagName);
    setTags((current) => {
      if (current.some((tag) => String(tag.value) === String(created.value))) {
        return current;
      }
      return [...current, created];
    });
    return created;
  }, []);

  const handleDeleteTag = useCallback(async (option: { label: string; value: string | number }) => {
    await deleteProductTag(option.value);
    setTags((current) =>
      current.filter((tag) => String(tag.value) !== String(option.value))
    );
  }, []);

  useEffect(() => {
    fetchRootCategoriesOptions().then(setRootCategories);
    fetchOffersOptions().then(setOffers);
    fetchProductTagsOptions().then(setTags);
    fetchProductsOptions().then(setProducts);
    fetchAttributesOptions().then(setAttributes);
    fetchRegisteredWarehousesOptions()
      .then(setWarehouses)
      .catch((error: unknown) =>
        setWarehouseLoadError(
          error instanceof Error
            ? error.message
            : "Could not load pickup addresses"
        )
      );
  }, []);

  const { formik, loading, loadError, isEdit } = useAdminCrudForm<ProductFormValues>({
    module,
    recordId,
    initialValues: productFormInitialValues,
    validationSchema: schema,
    mapRecordToValues: (record) => {
      const seo = (record.seo ?? {}) as Record<string, unknown>;

      const variants = Array.isArray(record.variants)
        ? (record.variants as Record<string, unknown>[]).map((variant) => ({
          id: variant.id ? Number(variant.id) : undefined,
          name: String(variant.name ?? ""),
          slug: String(variant.slug ?? ""),
          description: String(variant.description ?? ""),
          sku: String(variant.sku ?? ""),
          price: variant.price != null ? Number(variant.price) : ("" as const),
          stock: variant.stock != null ? Number(variant.stock) : (1 as const),
          packageHeightCm:
            variant.packageHeightCm != null
              ? Number(variant.packageHeightCm)
              : ("" as const),
          packageWidthCm:
            variant.packageWidthCm != null
              ? Number(variant.packageWidthCm)
              : ("" as const),
          packageLengthCm:
            variant.packageLengthCm != null
              ? Number(variant.packageLengthCm)
              : ("" as const),
          packageWeightGrams:
            variant.packageWeightGrams != null
              ? Number(variant.packageWeightGrams)
              : ("" as const),
          productVariantOffers: normalizeIds(
            Array.isArray(variant.productVariantOffers ?? variant.productOffers)
              ? variant.productVariantOffers ?? variant.productOffers
              : variant.productVariantOffer
                ? [variant.productVariantOffer]
                : []
          ).slice(0, 1),
          productVariantTags: String(variant.productVariantTags ?? ""),
          images: normalizeImageArray(
            variant.images ?? variant.variantImages ?? variant.image
          ),
          variantAttributes: mapVariantAttributesFromRecord(variant),
        }))
        : [emptyVariant()];

      const attributeIds = mapAttributeIdsFromRecord(record);
      const attributeMetaById = buildAttributeMetaByIdFromRecord(record, variants);
      const imageAttributeIds = getImageEnabledAttributeIds(attributeIds, attributeMetaById);
      const attributeCustomerDisplay = inferAttributeCustomerDisplay(
        variants.length > 0 ? variants : [emptyVariant()],
        imageAttributeIds
      );
      const syncedVariants = syncVariantAttributes(
        variants.length > 0 ? variants : [emptyVariant()],
        attributeIds,
        attributeMetaById
      );

      return {
        productName: String(record.productName ?? ""),
        shortDescription: String(record.shortDescription ?? ""),
        description: String(record.description ?? ""),
        certificate: String(record.certificate ?? ""),
        productVideo: String(record.productVideo ?? ""),
        warehouseId: String(record.warehouseId ?? (record.warehouse as { id?: number })?.id ?? ""),
        category: String((record.category as { id?: number })?.id ?? record.category ?? ""),
        childCategories: [],
        isActive: Boolean(record.isActive ?? true),
        isFeatured: Boolean(record.isFeatured ?? false),
        newArrival: Boolean(record.newArrival ?? false),
        bestSeller: Boolean(record.bestSeller ?? false),
        productOffers: normalizeIds(
          Array.isArray(record.productOffers)
            ? record.productOffers
            : record.productOffer
              ? [record.productOffer]
              : []
        ).slice(0, 1),
        productTags: normalizeIds(record.productTags ?? record.tags),
        frequentlyBoughtTogether: normalizeIds(record.frequentlyBoughtTogether),
        attributeIds,
        attributeCustomerDisplay,
        variants: syncedVariants,
        seo: {
          metaTitle: String(seo.metaTitle ?? record.metaTitle ?? ""),
          metaDescription: String(seo.metaDescription ?? record.metaDescription ?? ""),
          metaKeywords: String(seo.metaKeywords ?? record.metaKeywords ?? ""),
          focusKeyword: String(seo.focusKeyword ?? ""),
          canonicalUrl: String(seo.canonicalUrl ?? ""),
          metaRobots: String(seo.metaRobots ?? "index, follow"),
          ogTitle: String(seo.ogTitle ?? ""),
          ogDescription: String(seo.ogDescription ?? ""),
          ogImage: String(seo.ogImage ?? ""),
          ogType: String(seo.ogType ?? "product"),
          twitterCard: String(seo.twitterCard ?? "summary_large_image"),
          twitterTitle: String(seo.twitterTitle ?? ""),
          twitterDescription: String(seo.twitterDescription ?? ""),
          twitterImage: String(seo.twitterImage ?? ""),
          schemaType: String(seo.schemaType ?? "Product"),
          schemaData:
            seo.schemaData && typeof seo.schemaData === "object"
              ? JSON.stringify(seo.schemaData, null, 2)
              : "",
          slug: String(seo.slug ?? ""),
          breadcrumbsTitle: String(seo.breadcrumbsTitle ?? ""),
          primaryKeywordDensity: String(seo.primaryKeywordDensity ?? ""),
        },
      };
    },
    mapValuesToPayload: (values) =>
      buildProductPayload(values, buildAttributeMetaById(attributes)),
  });


  async function loadChildLevelsFromParent(parentId: string, resetFromLevel = 0) {
    if (!parentId) {
      setChildCategoryLevels([]);
      formik.setFieldValue("childCategories", []);
      return;
    }

    const options = await fetchChildCategoriesOptions(parentId);
    setChildCategoryLevels((prev) => {
      const next = prev.slice(0, resetFromLevel);
      if (options.length > 0) {
        next.push({ options });
      }
      return next;
    });

    formik.setFieldValue(
      "childCategories",
      formik.values.childCategories.slice(0, resetFromLevel)
    );
  }

  async function handleCategoryChange(value: string) {
    formik.setFieldValue("category", value);
    formik.setFieldValue("childCategories", []);
    setChildCategoryLevels([]);
    if (value) {
      await loadChildLevelsFromParent(value, 0);
    }
  }

  async function handleChildCategoryChange(levelIndex: number, value: string) {
    const nextChildCategories = [...formik.values.childCategories];
    nextChildCategories[levelIndex] = value;
    nextChildCategories.length = levelIndex + 1;
    formik.setFieldValue("childCategories", nextChildCategories);

    setChildCategoryLevels((prev) => prev.slice(0, levelIndex + 1));

    if (value) {
      const options = await fetchChildCategoriesOptions(value);
      if (options.length > 0) {
        setChildCategoryLevels((prev) => {
          const next = prev.slice(0, levelIndex + 1);
          next.push({ options });
          return next;
        });
      }
    }
  }

  async function touchStepFields(step: number) {
    const fields = STEP_TOUCH_FIELDS[step] ?? [];
    for (const field of fields) {
      await formik.setFieldTouched(field, true, false);
    }
    if (step === 2) {
      const attributeMetaById = buildAttributeMetaById(attributes);

      formik.values.variants.forEach((variant, index) => {
        formik.setFieldTouched(`variants.${index}.name`, true, false);
        formik.setFieldTouched(`variants.${index}.price`, true, false);
        formik.setFieldTouched(`variants.${index}.stock`, true, false);
        variant.variantAttributes.forEach((item, attributeIndex) => {
          formik.setFieldTouched(
            `variants.${index}.variantAttributes.${attributeIndex}.value`,
            true,
            false
          );
          if (!attributeSupportsImage(item.attributeId, attributeMetaById)) return;

          const display =
            formik.values.attributeCustomerDisplay[item.attributeId] ?? "value";
          if (display === "code") {
            formik.setFieldTouched(
              `variants.${index}.variantAttributes.${attributeIndex}.code`,
              true,
              false
            );
          }
          if (display === "image") {
            formik.setFieldTouched(
              `variants.${index}.variantAttributes.${attributeIndex}.image`,
              true,
              false
            );
          }
        });
      });
    }
  }

  async function handleNextStep(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    await touchStepFields(currentStep);
    const errors = await formik.validateForm();
    const metaById = buildAttributeMetaById(attributes);

    if (!isProductStepValid(currentStep, formik.values, errors, metaById)) {
      return;
    }

    // Defer step change so the same click cannot land on the submit button
    // when Next is replaced after advancing to the final step.
    window.setTimeout(() => {
      setCurrentStep((step) => Math.min(step + 1, PRODUCT_FORM_STEPS.length));
    }, 0);
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (currentStep !== PRODUCT_FORM_STEPS.length) {
      return;
    }

    void formik.handleSubmit(event);
  }

  function handlePreviousStep() {
    setCurrentStep((step) => Math.max(step - 1, 1));
  }

  const selectedAttributes = formik.values.attributeIds
    .map((attributeId) => {
      const option = attributes.find((item) => Number(item.value) === attributeId);
      return option
        ? { id: attributeId, name: option.label }
        : null;
    })
    .filter((item): item is { id: number; name: string } => item !== null);
  const attributeMetaById = buildAttributeMetaById(attributes);
  const imageEnabledAttributes = getImageEnabledAttributeIds(
    formik.values.attributeIds,
    attributeMetaById
  );
  const stepValid = isProductStepValid(
    currentStep,
    formik.values,
    formik.errors,
    attributeMetaById
  );

  return (
    <AdminFormLayout
      title={isEdit ? "Edit Product" : "Add Product"}
      module={module}
      loading={loading}
      loadError={loadError}
      submitError={formik.status as string | undefined}
    >
      <FormikProvider value={formik}>
        <form onSubmit={handleFormSubmit} className="space-y-6">
          <FormStepper
            steps={[...PRODUCT_FORM_STEPS]}
            currentStep={currentStep}
            onStepClick={(step) => {
              if (step < currentStep) setCurrentStep(step);
            }}
          />

          {currentStep === 1 && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <FormInput
                formik={formik}
                name="productName"
                label="Product Name"
                required
              />
              <FormDropdown
                label="Category"
                required
                value={formik.values.category}
                onChange={handleCategoryChange}
                onBlur={() => formik.setFieldTouched("category", true)}
                error={getNestedError(formik.touched, formik.errors, "category")}
                options={rootCategories}
                placeholder="Select a category"
              />

              {childCategoryLevels.map((level, index) =>
                level.options.length > 0 ? (
                  <FormDropdown
                    key={`child-category-${index}`}
                    label={`Select Child Category Level ${index + 1}`}
                    value={formik.values.childCategories[index] ?? ""}
                    onChange={(value) => handleChildCategoryChange(index, value)}
                    options={level.options}
                    placeholder="Select a child category"
                  />
                ) : null
              )}

              <FormFullWidth>
                <FormInput
                  formik={formik}
                  name="shortDescription"
                  label="Short Description"
                  required
                />
              </FormFullWidth>

              <FormFullWidth>
                <FormQuillEditor
                  label="Description"
                  required
                  value={formik.values.description}
                  onChange={(content) => formik.setFieldValue("description", content)}
                  onBlur={() => formik.setFieldTouched("description", true)}
                  error={getNestedError(formik.touched, formik.errors, "description")}
                />
              </FormFullWidth>

              <FormFullWidth>
                <FormMultiDropdown
                  label="Product Attributes"
                  value={formik.values.attributeIds}
                  onChange={(values) => {
                    const nextMetaById = buildAttributeMetaById(
                      attributes.filter((option) => values.includes(Number(option.value)))
                    );

                    formik.setFieldValue("attributeIds", values);
                    formik.setFieldValue(
                      "variants",
                      syncVariantAttributes(
                        formik.values.variants,
                        values,
                        nextMetaById
                      )
                    );
                    formik.setFieldValue(
                      "attributeCustomerDisplay",
                      syncAttributeCustomerDisplay(
                        values,
                        nextMetaById,
                        formik.values.attributeCustomerDisplay
                      )
                    );
                  }}
                  onBlur={() => formik.setFieldTouched("attributeIds", true)}
                  options={attributes}
                  placeholder="Select attributes for this product"
                />


                {imageEnabledAttributes.length > 0 && (
                  <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
                    {imageEnabledAttributes.map((attributeId) => {
                      const attributeName =
                        attributeMetaById[attributeId]?.name ??
                        attributes.find((item) => Number(item.value) === attributeId)?.label ??
                        "Attribute";

                      return (
                        <FormDropdown
                          key={attributeId}
                          label={`Display on customer side (${attributeName})`}
                          required
                          value={formik.values.attributeCustomerDisplay[attributeId] ?? "value"}
                          onChange={(value) =>
                            formik.setFieldValue("attributeCustomerDisplay", {
                              ...formik.values.attributeCustomerDisplay,
                              [attributeId]: value as AttributeViewOption,
                            })
                          }
                          onBlur={() =>
                            formik.setFieldTouched("attributeCustomerDisplay", true)
                          }
                          options={ATTRIBUTE_CUSTOMER_DISPLAY_OPTIONS.map((option) => ({
                            label: option.label,
                            value: option.value,
                          }))}
                          placeholder="Select display type"
                        />
                      );
                    })}
                  </div>
                )}
              </FormFullWidth>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-5">
              <div>
                <h3 className="text-base font-semibold text-zinc-900">Variations</h3>
                <div className="mt-3 border-t border-zinc-200" />
              </div>

              <FieldArray name="variants">
                {({ push, remove }) => (
                  <>
                    {formik.values.variants.length > 0 ? (
                      <div className="space-y-4">
                        {formik.values.variants.map((variant, index) => (
                          <VariantPanel
                            key={index}
                            variant={variant}
                            index={index}
                            expanded={expandedVariant === index}
                            onToggle={() =>
                              setExpandedVariant((current) => (current === index ? null : index))
                            }
                            offers={offers}
                            onRemove={() => remove(index)}
                            canRemove={formik.values.variants.length > 1}
                            formik={formik}
                            selectedAttributes={selectedAttributes}
                            attributeMetaById={attributeMetaById}
                            attributeCustomerDisplay={formik.values.attributeCustomerDisplay}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-lg border-2 border-dashed border-zinc-200 py-10 text-center">
                        <h4 className="text-lg font-semibold text-zinc-500">No Variants Added</h4>
                        <p className="mt-2 text-sm text-zinc-400">
                          Create different versions of your product (e.g., size, color)
                        </p>
                      </div>
                    )}

                    <div className="border-t border-zinc-200 pt-5 text-center">
                      <Button
                        type="button"
                        onClick={() => {
                          push({
                            ...emptyVariant(),
                            variantAttributes: formik.values.attributeIds.map((attributeId) =>
                              createEmptyVariantAttribute(attributeId, attributeMetaById)
                            ),
                          });
                          setExpandedVariant(formik.values.variants.length);
                        }}
                      >
                        <Plus className="h-4 w-4" />
                        Add Variant
                      </Button>
                    </div>
                  </>
                )}
              </FieldArray>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <FormFullWidth>
                  <FormInput
                    formik={formik}
                    name="seo.metaTitle"
                    label="Meta Title"
                    required
                  />
                </FormFullWidth>
                <FormFullWidth>
                  <FormTextarea
                    formik={formik}
                    name="seo.metaDescription"
                    label="Meta Description"
                    required
                    rows={3}
                  />
                </FormFullWidth>
                <FormInput
                  formik={formik}
                  name="seo.metaKeywords"
                  label="Meta Keywords"
                  hint="Separate keywords with commas"
                />
                <FormInput
                  formik={formik}
                  name="seo.focusKeyword"
                  label="Focus Keyword"
                />
                <FormInput
                  formik={formik}
                  name="seo.canonicalUrl"
                  label="Canonical URL"
                  type="url"
                />
                <FormInput
                  formik={formik}
                  name="seo.schemaType"
                  label="Schema Type"
                />
                <FormFullWidth>
                  <FormInput
                    formik={formik}
                    name="seo.primaryKeywordDensity"
                    label="Primary Keyword Density"
                    hint="Optional internal SEO tracking value."
                  />
                </FormFullWidth>
                <FormFullWidth>
                  <div className="flex flex-col gap-4 rounded-lg border border-zinc-200 p-4">
                    <h3 className="text-sm font-semibold text-zinc-900">
                      Search Engine Directives
                    </h3>
                    <FormInput
                      formik={formik}
                      name="seo.metaRobots"
                      label="Robots Directive"
                      hint="Examples: index, follow or noindex, nofollow"
                    />
                  </div>
                </FormFullWidth>
                <FormFullWidth>
                  <div className="space-y-4 rounded-lg border border-zinc-200 p-4">
                    <h3 className="text-sm font-semibold text-zinc-900">
                      Open Graph (Social Sharing)
                    </h3>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      <FormInput
                        formik={formik}
                        name="seo.ogTitle"
                        label="OG Title"
                      />
                      <FormInput
                        formik={formik}
                        name="seo.ogType"
                        label="OG Type"
                      />
                      <FormFullWidth>
                        <FormTextarea
                          formik={formik}
                          name="seo.ogDescription"
                          label="OG Description"
                          rows={2}
                        />
                      </FormFullWidth>
                      <FormFullWidth>
                        <FormImageUpload
                          formik={formik}
                          name="seo.ogImage"
                          label="OG Image"
                          uploadPath={UPLOAD_PATHS.products}
                        />
                      </FormFullWidth>
                    </div>
                  </div>
                </FormFullWidth>
                <FormFullWidth>
                  <div className="space-y-4 rounded-lg border border-zinc-200 p-4">
                    <h3 className="text-sm font-semibold text-zinc-900">
                      Twitter Card
                    </h3>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      <FormInput
                        formik={formik}
                        name="seo.twitterCard"
                        label="Card Type"
                      />
                      <FormInput
                        formik={formik}
                        name="seo.twitterTitle"
                        label="Twitter Title"
                      />
                      <FormFullWidth>
                        <FormTextarea
                          formik={formik}
                          name="seo.twitterDescription"
                          label="Twitter Description"
                          rows={2}
                        />
                      </FormFullWidth>
                      <FormFullWidth>
                        <FormImageUpload
                          formik={formik}
                          name="seo.twitterImage"
                          label="Twitter Image"
                          uploadPath={UPLOAD_PATHS.products}
                        />
                      </FormFullWidth>
                    </div>
                  </div>
                </FormFullWidth>
                <FormFullWidth>
                  <div className="space-y-4 rounded-lg border border-zinc-200 p-4">
                    <h3 className="text-sm font-semibold text-zinc-900">
                      Structured Data and Breadcrumbs
                    </h3>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      <FormInput
                        formik={formik}
                        name="seo.slug"
                        label="SEO Slug Override"
                      />
                      <FormInput
                        formik={formik}
                        name="seo.breadcrumbsTitle"
                        label="Breadcrumb Title"
                      />
                      <FormFullWidth>
                        <FormTextarea
                          formik={formik}
                          name="seo.schemaData"
                          label="Schema Data (JSON)"
                          rows={6}
                          hint="Optional JSON-LD overrides. Enter a JSON object."
                        />
                      </FormFullWidth>
                    </div>
                  </div>
                </FormFullWidth>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <FormDropdown
                label="Pickup address"
                required
                value={formik.values.warehouseId}
                onChange={(value) => formik.setFieldValue("warehouseId", value)}
                onBlur={() => formik.setFieldTouched("warehouseId", true)}
                error={
                  getNestedError(formik.touched, formik.errors, "warehouseId") ||
                  warehouseLoadError
                }
                options={warehouses}
                placeholder={
                  warehouseLoadError
                    ? "Could not load pickup addresses"
                    : warehouses.length
                      ? "Select a pickup address"
                      : "No active registered pickup addresses"
                }
                disabled={!warehouses.length}
              />
              <FormMultiDropdown
                label="Product Tags"
                value={formik.values.productTags}
                onChange={(values) => formik.setFieldValue("productTags", values)}
                options={tags}
                placeholder="Select or create tags"
                creatable
                createLabel="Add tag"
                createPlaceholder="New tag name"
                onCreate={handleCreateTag}
                deletable
                onDeleteOption={handleDeleteTag}
              />
              <FormDropdown
                label="Product Offer"
                value={formik.values.productOffers[0] ?? ""}
                onChange={(value) =>
                  formik.setFieldValue(
                    "productOffers",
                    value ? [Number(value)] : [],
                  )
                }
                onBlur={() => formik.setFieldTouched("productOffers", true)}
                options={[{ label: "No offer", value: "" }, ...offers]}
                placeholder="Select one offer"
              />

              <FormMultiDropdown
                label="Frequently Bought Together"
                value={formik.values.frequentlyBoughtTogether}
                onChange={(values) => formik.setFieldValue("frequentlyBoughtTogether", values)}
                options={products}
              />
              <FormImageUpload
                formik={formik}
                name="certificate"
                label="Product Certificate"
                uploadPath={UPLOAD_PATHS.productCertificate}
                previewMode="full"
              />
              <FormImageUpload
                formik={formik}
                name="productVideo"
                label="Product Video"
                uploadPath={UPLOAD_PATHS.productVideo}
                mediaType="video"
                previewMode="full"
              />
              <div className="col-span-full grid grid-cols-1 gap-5 md:grid-cols-4">
                <FormToggle formik={formik} name="isActive" label="Active Status" />
                <FormToggle formik={formik} name="isFeatured" label="Featured" />
                <FormToggle formik={formik} name="newArrival" label="New Arrival" />
                <FormToggle formik={formik} name="bestSeller" label="Best Seller" />
              </div>
            </div>
          )}

          <div
            className={`flex pt-6 ${currentStep === 1 ? "justify-end" : "justify-between"}`}
          >
            {currentStep > 1 && (
              <Button type="button" variant="secondary" onClick={handlePreviousStep}>
                <ArrowLeft className="h-4 w-4" />
                Previous
              </Button>
            )}

            {currentStep < PRODUCT_FORM_STEPS.length ? (
              <Button
                type="button"
                onClick={handleNextStep}
                disabled={!stepValid}
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={!stepValid || formik.isSubmitting}
              >
                {formik.isSubmitting
                  ? isEdit
                    ? "Updating Product..."
                    : "Creating Product..."
                  : isEdit
                    ? "Update Product"
                    : "Create Product"}
              </Button>
            )}
          </div>
        </form>
      </FormikProvider>
    </AdminFormLayout>
  );
}
