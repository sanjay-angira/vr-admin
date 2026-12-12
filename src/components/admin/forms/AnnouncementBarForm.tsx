"use client";

import { useRouter } from "next/navigation";
import * as Yup from "yup";
import type { AdminFormProps } from "./types";
import { AdminFormLayout } from "./shared/AdminFormLayout";
import {
  FormFullWidth,
  FormGrid,
  FormInput,
  FormTextarea,
  FormToggle,
} from "./shared/FormFields";
import { useAdminCrudForm } from "./shared/useAdminCrudForm";
import { activeField, requiredString } from "./shared/validation";

type Values = {
  message: string;
  position: number;
  isActive: boolean;
};

const initialValues: Values = {
  message: "",
  position: 1,
  isActive: true,
};

const schema = Yup.object({
  message: requiredString("Message", 1, 500),
  position: Yup.number()
    .integer("Position must be a whole number")
    .min(0, "Position cannot be negative")
    .required("Position is required"),
  isActive: activeField,
});

export function AnnouncementBarForm({ module, recordId }: AdminFormProps) {
  const router = useRouter();
  const { formik, loading, loadError, isEdit } = useAdminCrudForm<Values>({
    module,
    recordId,
    initialValues,
    validationSchema: schema,
    mapRecordToValues: (record) => ({
      message: String(record.message ?? ""),
      position: Number(record.position ?? 0),
      isActive: Boolean(record.isActive ?? true),
    }),
    mapValuesToPayload: (values) => ({
      message: values.message.trim(),
      position: Number(values.position),
      isActive: values.isActive,
    }),
  });

  return (
    <AdminFormLayout
      title={isEdit ? "Edit Announcement" : "Add Announcement"}
      module={module}
      loading={loading}
      loadError={loadError}
      submitError={formik.status as string | undefined}
    >
      <form onSubmit={formik.handleSubmit} className="space-y-8">
        <FormGrid>
          <FormFullWidth>
            <FormTextarea
              formik={formik}
              name="message"
              label="Announcement Message"
              required
              rows={3}
              maxLength={500}
              hint="Active messages rotate in the storefront announcement bar."
            />
          </FormFullWidth>
          <FormInput
            formik={formik}
            name="position"
            label="Display Position"
            type="number"
            min="0"
            step="1"
            required
          />
          <FormToggle formik={formik} name="isActive" label="Active" />
        </FormGrid>

        <div className="flex justify-end gap-3 border-t border-zinc-200 pt-6">
          <button
            type="button"
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            onClick={() => router.push(`/${module}`)}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={formik.isSubmitting}
            className="rounded-lg bg-admin-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
          >
            {formik.isSubmitting
              ? "Saving..."
              : isEdit
                ? "Update Announcement"
                : "Create Announcement"}
          </button>
        </div>
      </form>
    </AdminFormLayout>
  );
}
