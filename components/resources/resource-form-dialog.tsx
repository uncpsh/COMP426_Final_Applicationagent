"use client";

import { Loader2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { FormField, fieldAria } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { RESOURCE_CATEGORIES, ResourceCategory } from "@/server/models/enums";
import { DraftResource } from "@/server/models/inputs";
import { RESOURCE_CATEGORY_LABELS } from "@/utils/labels";
import { api, type RouterOutputs } from "@/utils/trpc/api";

type Resource = RouterOutputs["resources"]["update"];
type FieldErrors = Partial<Record<keyof typeof DraftResource.shape, string[]>>;

type ResourceFormOptions = {
  resource?: Resource;
  applicationId?: string;
  initialCategory?: ResourceCategory;
};

type ResourceFormDialogProps = ResourceFormOptions & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const NO_APPLICATION = "none";

export function ResourceFormDialog({
  open,
  onOpenChange,
  ...options
}: ResourceFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {options.resource ? "Edit resource" : "Add resource"}
          </DialogTitle>
          <DialogDescription>
            Save a link and optionally connect it to one of your applications.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <ResourceForm {...options} onDone={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ResourceForm({
  resource,
  applicationId,
  initialCategory,
  onDone,
}: ResourceFormOptions & { onDone: () => void }) {
  const apiUtils = api.useUtils();
  const applications = api.applications.list.useQuery({ sort: "organization" });
  const [category, setCategory] = useState<ResourceCategory>(
    resource?.category ?? initialCategory ?? "requirements",
  );
  const [selectedApplication, setSelectedApplication] = useState(
    resource
      ? (resource.applicationId ?? NO_APPLICATION)
      : (applicationId ?? NO_APPLICATION),
  );
  const [errors, setErrors] = useState<FieldErrors>({});

  async function handleSaved(message: string) {
    await apiUtils.resources.list.invalidate();
    toast.success(message);
    onDone();
  }

  function handleFailed(fieldErrors?: FieldErrors, missing = false) {
    if (fieldErrors && Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
    } else {
      toast.error(
        missing
          ? "The resource or linked application is no longer available."
          : "Could not save the resource. Try again.",
      );
    }
  }

  const create = api.resources.create.useMutation({
    onSuccess: () => handleSaved("Resource added"),
    onError: (error) =>
      handleFailed(
        error.data?.zodError?.fieldErrors,
        error.data?.code === "NOT_FOUND",
      ),
  });
  const update = api.resources.update.useMutation({
    onSuccess: () => handleSaved("Resource saved"),
    onError: (error) =>
      handleFailed(
        error.data?.zodError?.fieldErrors,
        error.data?.code === "NOT_FOUND",
      ),
  });
  const isSaving = create.isPending || update.isPending;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    const fields = new FormData(event.currentTarget);
    const parsed = DraftResource.safeParse({
      title: fields.get("title"),
      url: fields.get("url"),
      category,
      applicationId:
        selectedApplication === NO_APPLICATION ? null : selectedApplication,
      notes: fields.get("notes"),
    });
    if (!parsed.success) {
      setErrors(parsed.error.flatten().fieldErrors);
      return;
    }

    setErrors({});
    if (resource) update.mutate({ id: resource.id, ...parsed.data });
    else create.mutate(parsed.data);
  }

  const applicationMissing =
    applications.isSuccess &&
    selectedApplication !== NO_APPLICATION &&
    !applications.data.some(
      (application) => application.id === selectedApplication,
    );
  const applicationError =
    errors.applicationId?.[0] ??
    (applicationMissing
      ? "This application is unavailable. Choose another or select No application."
      : undefined);

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      <FormField id="resource-title" label="Title" error={errors.title?.[0]}>
        <Input
          id="resource-title"
          name="title"
          defaultValue={resource?.title}
          placeholder="CS scholarship information"
          required
          {...fieldAria("resource-title", errors.title?.[0])}
        />
      </FormField>
      <FormField id="resource-url" label="URL" error={errors.url?.[0]}>
        <Input
          id="resource-url"
          name="url"
          type="url"
          defaultValue={resource?.url}
          placeholder="https://example.edu"
          required
          {...fieldAria("resource-url", errors.url?.[0])}
        />
      </FormField>
      <FormField id="resource-category" label="Category">
        <Select
          value={category}
          onValueChange={(value) => {
            const parsed = ResourceCategory.safeParse(value);
            if (parsed.success) setCategory(parsed.data);
          }}
        >
          <SelectTrigger id="resource-category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RESOURCE_CATEGORIES.map((option) => (
              <SelectItem key={option} value={option}>
                {RESOURCE_CATEGORY_LABELS[option]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>
      <FormField
        id="resource-application"
        label="Application (optional)"
        error={applicationError}
      >
        <Select
          value={selectedApplication}
          onValueChange={(value) => {
            setSelectedApplication(value);
            setErrors((previous) => ({
              ...previous,
              applicationId: undefined,
            }));
          }}
        >
          <SelectTrigger
            id="resource-application"
            {...fieldAria("resource-application", applicationError)}
          >
            <SelectValue placeholder="Choose an application" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_APPLICATION}>No application</SelectItem>
            {applications.data?.map((application) => (
              <SelectItem key={application.id} value={application.id}>
                {application.organization} · {application.position}
                {application.term && ` · ${application.term}`}
              </SelectItem>
            ))}
            {applications.isPending && (
              <SelectItem value="loading" disabled>
                Loading applications…
              </SelectItem>
            )}
            {applications.isError && (
              <SelectItem value="unavailable" disabled>
                Could not load applications
              </SelectItem>
            )}
            {applicationMissing && (
              <SelectItem value={selectedApplication} disabled>
                Unavailable application
              </SelectItem>
            )}
          </SelectContent>
        </Select>
        {applications.isError && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="justify-self-start"
            onClick={() => void applications.refetch()}
          >
            Retry applications
          </Button>
        )}
      </FormField>
      <FormField
        id="resource-notes"
        label="Notes (optional)"
        error={errors.notes?.[0]}
      >
        <Textarea
          id="resource-notes"
          name="notes"
          defaultValue={resource?.notes ?? ""}
          placeholder="What would you like to remember about this link?"
          rows={3}
          {...fieldAria("resource-notes", errors.notes?.[0])}
        />
      </FormField>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving || applicationMissing}>
          {isSaving && <Loader2Icon className="animate-spin" aria-hidden />}
          {resource ? "Save changes" : "Add resource"}
        </Button>
      </DialogFooter>
    </form>
  );
}
