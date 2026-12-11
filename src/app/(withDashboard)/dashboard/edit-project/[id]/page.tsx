"use client";
import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { TProject } from "@/types/projectType";

const CATEGORIES = [
  "Portfolio Website",
  "E-commerce Website",
  "Hospital Management",
  "Learning/Tutoring Platform",
  "Job Board Website",
  "Blogging Platform",
  "SaaS Dashboard (Analytics/CRM/HRM/etc.)",
  "Real Estate Listing Website",
  "Forum/Community Website",
  "Event Management Website",
  "Travel Booking Website",
];

const inputClass =
  "block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm transition focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/25";

const optionalUrlRule = (label: string) => ({
  validate: (value: string) =>
    !value ||
    /^https?:\/\/.+\..+/i.test(value) ||
    `${label} must be a full link starting with http:// or https://`,
});

const Field = ({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) => (
  <label className="block">
    <span className="mb-1.5 block text-sm font-medium text-slate-800">
      {label}
    </span>
    {children}
    {error ? (
      <span className="mt-1.5 block text-xs font-medium text-red-600">
        {error}
      </span>
    ) : hint ? (
      <span className="mt-1.5 block text-xs text-slate-500">{hint}</span>
    ) : null}
  </label>
);

const Section = ({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) => (
  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <h3 className="text-base font-semibold text-slate-900">{title}</h3>
    <p className="mb-5 mt-0.5 text-sm text-slate-500">{description}</p>
    <div className="space-y-5">{children}</div>
  </section>
);

const EditProject = () => {
  const { id } = useParams(); // Get project ID from URL
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [existingData, setExistingData] = useState<TProject | null>(null);
  const [fetchError, setFetchError] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageInputKey, setImageInputKey] = useState(0);
  const [imageRemoved, setImageRemoved] = useState(false);
  const [status, setStatus] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    control,
    setValue,
    formState: { errors },
  } = useForm<TProject>();

  // Fetch existing project data
  useEffect(() => {
    if (!id) return;
    const fetchProject = async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/project/${id}`
        );
        if (!res.ok) throw new Error("Failed to load project");
        const data = await res.json();
        setExistingData(data.data);
      } catch (error) {
        console.error("Error fetching project:", error);
        setFetchError(true);
      }
    };

    fetchProject();
  }, [id]);

  const isActive = watch("isActive");

  const preview = selectedImage || (imageRemoved ? null : existingData?.image);

  const handleRemoveImage = () => {
    setSelectedImage(null);
    setImageRemoved(true);
    setValue("image", undefined);
    setImageInputKey((key) => key + 1);
  };

  // Handle form submission
  const onSubmit = async (data: TProject) => {
    setStatus(null);
    setLoading(true);
    try {
      const projectData = {
        ...data,
        displayOrder: existingData?.displayOrder ?? 1,
      };

      if (data.image && data.image.length > 0) {
        // Upload image to Cloudinary
        const formData = new FormData();
        formData.append("file", data.image[0]);
        formData.append("upload_preset", "Book-sell-shop");
        formData.append("cloud_name", "dvcbclqid");

        const imageRes = await fetch(
          `https://api.cloudinary.com/v1_1/dvcbclqid/image/upload`,
          {
            method: "POST",
            body: formData,
          }
        );

        if (!imageRes.ok) throw new Error("Image upload failed");

        const imgData = await imageRes.json();
        projectData.image = imgData.secure_url;
      } else if (imageRemoved) {
        projectData.image = "";
      } else {
        delete projectData.image;
      }

      // Send updated data to backend
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/project/${id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(projectData),
        }
      );

      if (!res.ok) throw new Error("Failed to update project");

      setStatus({
        type: "success",
        message: "Project updated. Taking you to all projects…",
      });
      setTimeout(() => router.push("/dashboard/all-project"), 1000);
    } catch (error) {
      console.error(error);
      setStatus({
        type: "error",
        message: "An error occurred while updating the project. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  if (fetchError) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          Could not load this project. It may have been deleted.
        </div>
        <button
          type="button"
          onClick={() => router.push("/dashboard/all-project")}
          className="mt-4 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40"
        >
          Back to all projects
        </button>
      </div>
    );
  }

  if (!existingData) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12" aria-busy="true">
        <div className="mb-8 h-9 w-56 animate-pulse rounded-lg bg-slate-200" />
        <div className="mb-6 h-4 w-96 max-w-full animate-pulse rounded bg-slate-200" />
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="h-96 animate-pulse rounded-xl bg-slate-200" />
          <div className="space-y-6">
            <div className="h-64 animate-pulse rounded-xl bg-slate-200" />
            <div className="h-48 animate-pulse rounded-xl bg-slate-200" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Edit project
        </h1>
        <p className="mt-1.5 max-w-xl text-sm text-slate-600">
          Update &ldquo;{existingData.title}&rdquo;. Changes are visible to
          visitors as soon as you save a published project.
        </p>
      </header>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          {/* Main column */}
          <div className="space-y-6">
            <Section
              title="Project details"
              description="What visitors see on the project card."
            >
              <Field label="Title" error={errors.title?.message}>
                <input
                  type="text"
                  placeholder="e.g. Hospital booking system"
                  defaultValue={existingData?.title}
                  {...register("title", { required: "Title is required" })}
                  className={inputClass}
                />
              </Field>

              <Field label="Category" error={errors.category?.message}>
                <select
                  defaultValue={existingData?.category}
                  {...register("category")}
                  className={inputClass}
                >
                  <option value="">Select a category</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Description" error={errors.content?.message}>
                <textarea
                  rows={6}
                  placeholder="What does it do, who is it for, and what did you build?"
                  defaultValue={existingData?.content}
                  {...register("content", { required: "Description is required" })}
                  className={`${inputClass} resize-y`}
                />
              </Field>
            </Section>

            <Section
              title="Links"
              description="Where people can see the code and the live site."
            >
              <Field
                label="Live site"
                hint="Leave blank if there is no live deployment."
                error={errors.liveLink?.message}
              >
                <input
                  type="url"
                  inputMode="url"
                  placeholder="https://myproject.com"
                  defaultValue={existingData?.liveLink}
                  {...register("liveLink", optionalUrlRule("Live site link"))}
                  className={inputClass}
                />
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Front-end repository"
                  error={errors.frontEndGitLink?.message}
                >
                  <input
                    type="url"
                    inputMode="url"
                    placeholder="https://github.com/you/client"
                    defaultValue={existingData?.frontEndGitLink}
                    {...register(
                      "frontEndGitLink",
                      optionalUrlRule("Front-end repository link")
                    )}
                    className={inputClass}
                  />
                </Field>
                <Field
                  label="Back-end repository"
                  error={errors.backEndGitLink?.message}
                >
                  <input
                    type="url"
                    inputMode="url"
                    placeholder="https://github.com/you/server"
                    defaultValue={existingData?.backEndGitLink}
                    {...register(
                      "backEndGitLink",
                      optionalUrlRule("Back-end repository link")
                    )}
                    className={inputClass}
                  />
                </Field>
              </div>
            </Section>
          </div>

          {/* Side column */}
          <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
            <Section
              title="Cover image"
              description="Shown at the top of the project card. Leave unchanged to keep the current image."
            >
              <div className="flex aspect-video items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50">
                {preview ? (
                  <div className="relative h-full w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={preview}
                      alt="Project cover preview"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      aria-label="Remove project image"
                      title="Remove image"
                      className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-rose-600 text-lg font-bold leading-none text-white shadow-md transition hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <span className="px-4 text-center text-sm text-slate-500">
                    No image
                  </span>
                )}
              </div>
              <Field label="Choose a new image" hint="Optional — only replaces the current image.">
                <Controller
                  name="image"
                  control={control}
                  render={({ field }) => (
                    <input
                      key={imageInputKey}
                      type="file"
                      accept="image/*"
                      onChange={(e) => field.onChange(e.target.files)}
                      onInput={(e) => {
                        const file = (e.currentTarget as HTMLInputElement).files?.[0];
                        setSelectedImage(file ? URL.createObjectURL(file) : null);
                        if (file) setImageRemoved(false);
                      }}
                      className="block w-full cursor-pointer text-sm text-slate-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-slate-900 file:px-3.5 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-slate-700"
                    />
                  )}
                />
              </Field>
            </Section>

            <Section
              title="Visibility"
              description="Control when and where it appears."
            >
              <label className="flex cursor-pointer items-start justify-between gap-4">
                <span>
                  <span className="block text-sm font-medium text-slate-800">
                    Publish project
                  </span>
                  <span className="block text-xs text-slate-500">
                    {isActive === undefined
                      ? existingData.isActive
                        ? "Visible to visitors."
                        : "Saved as a draft. Only you can see it."
                      : isActive
                        ? "Visible to visitors."
                        : "Saved as a draft. Only you can see it."}
                  </span>
                </span>
                <span className="relative mt-0.5 inline-flex shrink-0">
                  <input
                    type="checkbox"
                    defaultChecked={existingData?.isActive ?? true}
                    {...register("isActive")}
                    className="peer sr-only"
                  />
                  <span className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-teal-600 peer-focus-visible:ring-2 peer-focus-visible:ring-teal-600/40 peer-focus-visible:ring-offset-2" />
                  <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
                </span>
              </label>

              <p className="text-xs text-slate-500">
                Project position is managed from the All Projects page.
              </p>
            </Section>
          </aside>
        </div>

        {/* Status + actions */}
        {status && (
          <div
            role={status.type === "error" ? "alert" : "status"}
            className={`mt-6 rounded-lg border px-4 py-3 text-sm font-medium ${
              status.type === "error"
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-teal-200 bg-teal-50 text-teal-800"
            }`}
          >
            {status.message}
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => router.push("/dashboard/all-project")}
            disabled={loading}
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading && (
              <svg
                className="h-4 w-4 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  stroke="currentColor"
                  strokeOpacity="0.3"
                  strokeWidth="3"
                />
                <path
                  d="M21 12a9 9 0 0 0-9-9"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            )}
            {loading ? "Updating…" : "Update project"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditProject;
