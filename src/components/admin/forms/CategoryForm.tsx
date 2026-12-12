"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useState, type FormEvent, type MouseEvent } from "react";
import * as Yup from "yup";
import { Button } from "@/components/common/Button";
import type { AdminFormProps } from "./types";
import { AdminFormLayout } from "./shared/AdminFormLayout";
import {
  FormFullWidth,
  FormImageUpload,
  FormInput,
  FormSelect,
  FormCheckbox,
  FormQuill,
  FormTextarea,
  FormGridForBanners,
} from "./shared/FormFields";
import { FormStepper } from "./shared/FormStepper";
import { fetchCategoriesOptions, fetchOffersOptions } from "./shared/fetchOptions";
import { useAdminCrudForm } from "./shared/useAdminCrudForm";
import { UPLOAD_PATHS } from "./shared/uploadPaths";
import {
  activeField,
  htmlMinLength,
  optionalUrl,
  requiredString,
} from "./shared/validation";

type Values = {
  categoryName: string;
  shortDescription: string;
  description: string;
  parentId: string;
  offerId: number | "";
  isActive: boolean;
  showOnHomePage: boolean;
  useAsHeroBanner: boolean;
  image: string;
  categoryIcon: string;
  image3x2: string;
  desktopImage: string;
  tabletImage: string;
  mobileImage: string;
  video: string;
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  canonicalUrl: string;
  focusKeyword: string;
  secondaryKeywords: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  robotsIndex: boolean;
  robotsFollow: boolean;
  schemaType: string;
  seoContent: string;
  metaRobots: string;
  twitterCard: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
};

const CATEGORY_FORM_STEPS = [
  { id: 1, label: "General Information" },
  { id: 2, label: "Media Assets" },
  { id: 3, label: "SEO Settings" },
  { id: 4, label: "Category Settings" },
] as const;

const SHORT_DESC_MAX = 500;
const META_TITLE_MAX = 70;
const META_DESC_MAX = 320;

const STEP_TOUCH_FIELDS: Record<number, Array<keyof Values>> = {
  1: ["categoryName", "shortDescription", "description"],
  2: [],
  3: ["metaTitle", "metaDescription"],
};

const initialValues: Values = {
  categoryName: "",
  shortDescription: "",
  description: "",
  parentId: "",
  offerId: "",
  isActive: true,
  showOnHomePage: false,
  useAsHeroBanner: false,
  image: "",
  categoryIcon: "",
  image3x2: "",
  desktopImage: "",
  tabletImage: "",
  mobileImage: "",
  video: "",
  metaTitle: "",
  metaDescription: "",
  metaKeywords: "",
  canonicalUrl: "",
  focusKeyword: "",
  secondaryKeywords: "",
  ogTitle: "",
  ogDescription: "",
  ogImage: "",
  robotsIndex: true,
  robotsFollow: true,
  schemaType: "CollectionPage",
  seoContent: "",
  metaRobots: "",
  twitterCard: "",
  twitterTitle: "",
  twitterDescription: "",
  twitterImage: "",
};

const schema = Yup.object({
  categoryName: requiredString("Category name", 3, 100),
  shortDescription: requiredString("Short description", 3, SHORT_DESC_MAX),
  description: htmlMinLength("Description", 3),
  parentId: Yup.string(),
  offerId: Yup.mixed(),
  isActive: activeField,
  showOnHomePage: Yup.boolean(),
  useAsHeroBanner: Yup.boolean(),
  image: Yup.string(),
  categoryIcon: Yup.string(),
  image3x2: Yup.string(),
  desktopImage: Yup.string(),
  tabletImage: Yup.string(),
  mobileImage: Yup.string(),
  video: optionalUrl,
  metaTitle: requiredString("Meta title", 3, META_TITLE_MAX),
  metaDescription: requiredString("Meta description", 3, META_DESC_MAX),
  metaKeywords: Yup.string(),
  canonicalUrl: optionalUrl,
  focusKeyword: Yup.string().max(255),
  secondaryKeywords: Yup.string(),
  ogTitle: Yup.string().max(95),
  ogDescription: Yup.string().max(320),
  ogImage: optionalUrl,
  robotsIndex: Yup.boolean(),
  robotsFollow: Yup.boolean(),
  schemaType: Yup.string().max(50),
  seoContent: Yup.string(),
  metaRobots: Yup.string(),
  twitterCard: Yup.string(),
  twitterTitle: Yup.string(),
  twitterDescription: Yup.string(),
  twitterImage: optionalUrl,
});

function stripHtml(value: string) {
  return value.replace(/<[^>]*>/g, "").trim();
}

function isCategoryStepValid(step: number, values: Values, errors: Record<string, unknown>) {
  if (step === 1) {
    return (
      values.categoryName.trim().length >= 3 &&
      values.shortDescription.trim().length >= 3 &&
      stripHtml(values.description).length >= 3 &&
      !errors.categoryName &&
      !errors.shortDescription &&
      !errors.description
    );
  }

  if (step === 3) {
    return (
      values.metaTitle.trim().length >= 3 &&
      values.metaDescription.trim().length >= 3 &&
      !errors.metaTitle &&
      !errors.metaDescription
    );
  }

  return true;
}

function StatusToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex min-h-[42px] flex-1 items-center gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5">
      <span className="text-sm font-medium text-zinc-700">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onChange}
        className={`relative ml-auto inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-admin-primary" : "bg-zinc-300"
          }`}
      >
        <span
          className={`inline-block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"
            }`}
        />
      </button>
      <span
        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${checked ? "bg-emerald-50 text-emerald-700" : "bg-zinc-200 text-zinc-600"
          }`}
      >
        {checked ? "Active" : "Not Active"}
      </span>
    </div>
  );
}

export function CategoryForm({ module, recordId }: AdminFormProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [categories, setCategories] = useState<Array<{ label: string; value: string | number }>>([]);
  const [offers, setOffers] = useState<Array<{ label: string; value: string | number }>>([]);

  useEffect(() => {
    fetchCategoriesOptions().then(setCategories);
    fetchOffersOptions().then(setOffers);
  }, []);

  const { formik, loading, loadError, isEdit } = useAdminCrudForm<Values>({
    module,
    recordId,
    initialValues,
    validationSchema: schema,
    mapRecordToValues: (r) => {
      const seo = (r.seo ?? {}) as Record<string, unknown>;
      const assignedOfferId =
        (r.categoryOffer as { id?: number } | null)?.id ??
        (Array.isArray(r.categoryOffers)
          ? (r.categoryOffers as Array<{ id: number }>)[0]?.id
        : Array.isArray(r.offerIds)
          ? (r.offerIds as number[])[0]
          : undefined);
      return {
        categoryName: String(r.categoryName ?? ""),
        shortDescription: String(r.shortDescription ?? ""),
        description: String(r.description ?? ""),
        parentId: String(r.parentId ?? (r.parent as { id?: number })?.id ?? ""),
        offerId: assignedOfferId ? Number(assignedOfferId) : "",
        isActive: Boolean(r.isActive ?? true),
        showOnHomePage: Boolean(r.showOnHomePage ?? false),
        useAsHeroBanner: Boolean(r.useAsHeroBanner ?? false),
        image: String(r.image ?? ""),
        categoryIcon: String(r.categoryIcon ?? ""),
        image3x2: String(r.image3x2 ?? ""),
        desktopImage: String(r.desktopImage ?? r.desktopBanner ?? r.bannerImage ?? ""),
        tabletImage: String(r.tabletImage ?? r.tabletBanner ?? ""),
        mobileImage: String(r.mobileImage ?? r.mobileBanner ?? ""),
        video: String(r.video ?? ""),
        metaTitle: String(seo.metaTitle ?? r.metaTitle ?? ""),
        metaDescription: String(seo.metaDescription ?? r.metaDescription ?? ""),
        metaKeywords: String(seo.metaKeywords ?? r.metaKeywords ?? ""),
        canonicalUrl: String(seo.canonicalUrl ?? ""),
        focusKeyword: String(seo.focusKeyword ?? ""),
        secondaryKeywords: Array.isArray(seo.secondaryKeywords)
          ? (seo.secondaryKeywords as string[]).join(", ")
          : "",
        ogTitle: String(seo.ogTitle ?? ""),
        ogDescription: String(seo.ogDescription ?? ""),
        ogImage: String(seo.ogImage ?? ""),
        robotsIndex: Boolean(seo.robotsIndex ?? true),
        robotsFollow: Boolean(seo.robotsFollow ?? true),
        schemaType: String(seo.schemaType ?? "CollectionPage"),
        seoContent: String(seo.seoContent ?? ""),
        metaRobots: String(seo.metaRobots ?? ""),
        twitterCard: String(seo.twitterCard ?? ""),
        twitterTitle: String(seo.twitterTitle ?? ""),
        twitterDescription: String(seo.twitterDescription ?? ""),
        twitterImage: String(seo.twitterImage ?? ""),
      };
    },
    mapValuesToPayload: (v) => ({
      categoryName: v.categoryName,
      shortDescription: v.shortDescription,
      description: v.description,
      parentId: v.parentId ? Number(v.parentId) : null,
      offerIds: v.offerId === "" ? [] : [Number(v.offerId)],
      isActive: v.isActive,
      showOnHomePage: v.showOnHomePage,
      useAsHeroBanner: v.useAsHeroBanner,
      image: v.image || null,
      categoryIcon: v.categoryIcon || null,
      image3x2: v.image3x2 || null,
      desktopImage: v.desktopImage || null,
      tabletImage: v.tabletImage || null,
      mobileImage: v.mobileImage || null,
      video: v.video || null,
      seo: {
        metaTitle: v.metaTitle,
        metaDescription: v.metaDescription,
        metaKeywords: v.metaKeywords || null,
        canonicalUrl: v.canonicalUrl || null,
        focusKeyword: v.focusKeyword || null,
        secondaryKeywords: v.secondaryKeywords
          .split(/[,\n]/)
          .map((keyword) => keyword.trim())
          .filter(Boolean),
        ogTitle: v.ogTitle || null,
        ogDescription: v.ogDescription || null,
        ogImage: v.ogImage || null,
        robotsIndex: v.robotsIndex,
        robotsFollow: v.robotsFollow,
        schemaType: v.schemaType || "CollectionPage",
        seoContent: v.seoContent || null,
        metaRobots: v.metaRobots || null,
        twitterCard: v.twitterCard || null,
        twitterTitle: v.twitterTitle || null,
        twitterDescription: v.twitterDescription || null,
        twitterImage: v.twitterImage || null,
      },
    }),
  });

  async function touchStepFields(step: number) {
    const fields = STEP_TOUCH_FIELDS[step] ?? [];
    await Promise.all(fields.map((name) => formik.setFieldTouched(name, true, false)));
  }

  async function handleNextStep(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    await touchStepFields(currentStep);
    const errors = await formik.validateForm();

    if (!isCategoryStepValid(currentStep, formik.values, errors as Record<string, unknown>)) {
      return;
    }

    window.setTimeout(() => {
      setCurrentStep((step) => Math.min(step + 1, CATEGORY_FORM_STEPS.length));
    }, 0);
  }

  function handlePreviousStep() {
    setCurrentStep((step) => Math.max(step - 1, 1));
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (currentStep !== CATEGORY_FORM_STEPS.length) {
      return;
    }

    void formik.handleSubmit(event);
  }

  const stepValid = isCategoryStepValid(
    currentStep,
    formik.values,
    formik.errors as Record<string, unknown>
  );

  return (
    <AdminFormLayout
      title={isEdit ? "Edit Product Category" : "Add Product Category"}
      module={module}
      loading={loading}
      loadError={loadError}
      submitError={formik.status as string | undefined}
    >
      <form onSubmit={handleFormSubmit} className="space-y-6">
        <FormStepper
          steps={[...CATEGORY_FORM_STEPS]}
          currentStep={currentStep}
          onStepClick={(step) => {
            if (step < currentStep) setCurrentStep(step);
          }}
        />

        {currentStep === 1 && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <FormInput
              formik={formik}
              name="categoryName"
              label="Category Name"
              required
            />
            <FormSelect
              formik={formik}
              name="parentId"
              label="Select Parent Category"
              options={categories}
              placeholder="Select a Parent Category"
            />
            <FormFullWidth>
              <FormInput
                formik={formik}
                name="shortDescription"
                label="Short Description"
                required
                maxLength={SHORT_DESC_MAX}
              // hint={`${formik.values.shortDescription.length}/${SHORT_DESC_MAX}`}
              />
            </FormFullWidth>
            <FormFullWidth>
              <FormQuill
                formik={formik}
                name="description"
                label="Description"
                required
                minHeight={200}
                placeholder="Category description..."
              />
            </FormFullWidth>
          </div>
        )}

        {currentStep === 2 && (
          <FormGridForBanners>
            <div className="col-span-5">
              <FormImageUpload
                formik={formik}
                name="desktopImage"
                label="Desktop Category Banner (3:1, max 1920px)"
                uploadPath={UPLOAD_PATHS.categories.banner}
                imageType="category_banner"
                previewMode="full"
              />
            </div>
            <div className="col-span-4">
              <FormImageUpload
                formik={formik}
                name="tabletImage"
                label="Tablet Category Banner (2:1, max 1200px)"
                uploadPath={UPLOAD_PATHS.categories.banner}
                imageType="category_banner"
                previewMode="full"
              />
            </div>
            <div className="col-span-3">
              <FormImageUpload
                formik={formik}
                name="mobileImage"
                label="Mobile Category Banner (3:2, max 800px)"
                uploadPath={UPLOAD_PATHS.categories.mobile}
                imageType="category_mobile"
                previewMode="full"
              />
            </div>
            <div className="col-span-3">
              <FormImageUpload
                formik={formik}
                name="image"
                label="Category Image (1:1)"
                uploadPath={UPLOAD_PATHS.categories.image}
                imageType="category"
                previewMode="full"
              />
            </div>
            <div className="col-span-3">
              <FormImageUpload
                formik={formik}
                name="image3x2"
                label="Category Image (3:2)"
                uploadPath={UPLOAD_PATHS.categories.image}
                imageType="category"
                previewMode="full"
              />
            </div>
            <div className="col-span-3">
              <FormImageUpload
                formik={formik}
                name="video"
                label="Category Video"
                uploadPath={UPLOAD_PATHS.categories.video}
                mediaType="video"
                previewMode="full"
              />
            </div>
            <div className="col-span-3">
              <FormImageUpload
                formik={formik}
                name="categoryIcon"
                label="Category Icon (square image or SVG)"
                uploadPath={UPLOAD_PATHS.categories.image}
                imageType="category"
                hint="Use a square, transparent icon for best results."
                previewMode="full"
              />
            </div>
          </FormGridForBanners>
        )}

        {currentStep === 3 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <FormFullWidth>
                <FormInput
                  formik={formik}
                  name="metaTitle"
                  label="Meta Title"
                  required
                  maxLength={META_TITLE_MAX}
                  hint={`${formik.values.metaTitle.length}/${META_TITLE_MAX}`}
                />
              </FormFullWidth>
              <FormFullWidth>
                <FormTextarea
                  formik={formik}
                  name="metaDescription"
                  label="Meta Description"
                  required
                  rows={3}
                  maxLength={META_DESC_MAX}
                  hint={`${formik.values.metaDescription.length}/${META_DESC_MAX}`}
                />
              </FormFullWidth>
              <FormFullWidth>
                <FormTextarea
                  formik={formik}
                  name="seoContent"
                  label="SEO Content"
                  rows={6}
                />
              </FormFullWidth>
              <FormInput
                formik={formik}
                name="metaKeywords"
                label="Meta Keywords"
                hint="Separate keywords with commas"
              />
              <FormInput formik={formik} name="focusKeyword" label="Focus Keyword" />
              <FormInput
                formik={formik}
                name="canonicalUrl"
                label="Canonical URL"
                type="url"
              />
              <FormSelect
                formik={formik}
                name="schemaType"
                label="Schema Type"
                options={[
                  { label: "Collection Page", value: "CollectionPage" },
                  { label: "Web Page", value: "WebPage" },
                  { label: "Breadcrumb List", value: "BreadcrumbList" },
                ]}
              />
              <FormFullWidth>
                <FormTextarea
                  formik={formik}
                  name="secondaryKeywords"
                  label="Secondary Keywords"
                  rows={2}
                  hint="Separate keywords with commas or new lines"
                />
              </FormFullWidth>
              <FormFullWidth>
                <div className="flex flex-col gap-4 rounded-lg border border-zinc-200 p-4">
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Search Engine Directives
                  </h3>
                  <div className="flex flex-wrap gap-6">
                    <FormCheckbox
                      formik={formik}
                      name="robotsIndex"
                      label="Allow search engines to index this category"
                    />
                    <FormCheckbox
                      formik={formik}
                      name="robotsFollow"
                      label="Allow search engines to follow links"
                    />
                  </div>
                  <FormInput
                    formik={formik}
                    name="metaRobots"
                    label="Legacy Robots Directive"
                    hint="Optional compatibility field, e.g. index, follow"
                  />
                </div>
              </FormFullWidth>
              <FormFullWidth>
                <div className="space-y-4 rounded-lg border border-zinc-200 p-4">
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Open Graph (Social Sharing)
                  </h3>
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <FormInput formik={formik} name="ogTitle" label="OG Title" />
                    <FormInput
                      formik={formik}
                      name="ogImage"
                      label="OG Image URL"
                      type="url"
                    />
                    <FormFullWidth>
                      <FormTextarea
                        formik={formik}
                        name="ogDescription"
                        label="OG Description"
                        rows={2}
                      />
                    </FormFullWidth>
                  </div>
                </div>
              </FormFullWidth>
              <FormFullWidth>
                <div className="space-y-4 rounded-lg border border-zinc-200 p-4">
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Twitter Card (Legacy Social Sharing)
                  </h3>
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <FormInput
                      formik={formik}
                      name="twitterCard"
                      label="Twitter Card Type"
                    />
                    <FormInput
                      formik={formik}
                      name="twitterTitle"
                      label="Twitter Title"
                    />
                    <FormFullWidth>
                      <FormTextarea
                        formik={formik}
                        name="twitterDescription"
                        label="Twitter Description"
                        rows={2}
                      />
                    </FormFullWidth>
                    <FormInput
                      formik={formik}
                      name="twitterImage"
                      label="Twitter Image URL"
                      type="url"
                    />
                  </div>
                </div>
              </FormFullWidth>
            </div>
          </div>
        )}

        {currentStep === 4 && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <FormFullWidth>
              <FormSelect
                formik={formik}
                name="offerId"
                label="Select Offer"
                options={[{ label: "No offer", value: "" }, ...offers]}
              />
            </FormFullWidth>
            <div className="col-span-full grid grid-cols-1 gap-5 md:grid-cols-4">
              <StatusToggle
                label="Active Status"
                checked={formik.values.isActive}
                onChange={() => void formik.setFieldValue("isActive", !formik.values.isActive)}
              />
              <StatusToggle
                label="Show On Home Page"
                checked={formik.values.showOnHomePage}
                onChange={() =>
                  void formik.setFieldValue("showOnHomePage", !formik.values.showOnHomePage)
                }
              />
              <StatusToggle
                label="Use as Hero Banner"
                checked={formik.values.useAsHeroBanner}
                onChange={() =>
                  void formik.setFieldValue("useAsHeroBanner", !formik.values.useAsHeroBanner)
                }
              />
            </div>
          </div>
        )}

        <div
          className={`flex pt-6 ${currentStep === 1 ? "justify-end" : "justify-between"}`}
        >
          {currentStep > 1 && (
            <Button type="button" variant="secondary" onClick={handlePreviousStep}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          )}

          {currentStep < CATEGORY_FORM_STEPS.length ? (
            <Button type="button" onClick={handleNextStep} disabled={!stepValid}>
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button type="submit" disabled={!stepValid || formik.isSubmitting}>
              {formik.isSubmitting
                ? isEdit
                  ? "Updating Product Category..."
                  : "Creating Product Category..."
                : isEdit
                  ? "Update Product Category"
                  : "Create Product Category"}
            </Button>
          )}
        </div>
      </form>
    </AdminFormLayout>
  );
}
