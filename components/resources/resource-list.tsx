"use client";

import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { ResourceFormDialog } from "@/components/resources/resource-form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RESOURCE_CATEGORY_LABELS } from "@/utils/labels";
import { api, type RouterOutputs } from "@/utils/trpc/api";

type Resource = RouterOutputs["resources"]["list"][number];

export function ResourceList({
  resources,
  showApplication = true,
}: {
  resources: Resource[];
  showApplication?: boolean;
}) {
  const apiUtils = api.useUtils();
  const [editing, setEditing] = useState<Resource>();
  const [deleting, setDeleting] = useState<Resource>();
  const remove = api.resources.delete.useMutation({
    onSuccess: async () => {
      await apiUtils.resources.list.invalidate();
      toast.success("Resource deleted");
      setDeleting(undefined);
    },
    onError: () => toast.error("Could not delete the resource. Try again."),
  });

  return (
    <>
      <ul className="grid gap-2">
        {resources.map((resource) => {
          const url = URL.canParse(resource.url) ? new URL(resource.url) : null;
          const safeUrl =
            url && (url.protocol === "https:" || url.protocol === "http:")
              ? url
              : null;
          return (
            <li
              key={resource.id}
              className="flex items-start justify-between gap-2 rounded-lg border p-3 sm:gap-4 sm:p-4"
            >
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {safeUrl ? (
                    <a
                      href={safeUrl.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-w-0 items-center gap-1.5 font-medium underline-offset-4 hover:underline"
                    >
                      <span className="min-w-0 wrap-anywhere">
                        {resource.title}
                      </span>
                      <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ) : (
                    <span className="font-medium wrap-anywhere">
                      {resource.title}
                    </span>
                  )}
                  <Badge variant="outline">
                    {RESOURCE_CATEGORY_LABELS[resource.category]}
                  </Badge>
                </div>
                <div className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 text-xs">
                  <span className="wrap-anywhere">
                    {safeUrl?.hostname ?? "Invalid link"}
                  </span>
                  {showApplication &&
                    (resource.application ? (
                      <Link
                        href={`/applications/${resource.application.id}`}
                        className="wrap-anywhere underline-offset-4 hover:underline"
                      >
                        {resource.application.organization} ·{" "}
                        {resource.application.position}
                      </Link>
                    ) : (
                      <span>No application</span>
                    ))}
                </div>
                {resource.notes && (
                  <p className="text-muted-foreground text-sm wrap-anywhere whitespace-pre-wrap">
                    {resource.notes}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Edit ${resource.title}`}
                  title="Edit resource"
                  onClick={() => setEditing(resource)}
                >
                  <Pencil aria-hidden />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  aria-label={`Delete ${resource.title}`}
                  title="Delete resource"
                  onClick={() => setDeleting(resource)}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <ResourceFormDialog
        key={editing?.id}
        open={Boolean(editing)}
        resource={editing}
        onOpenChange={(open) => {
          if (!open) setEditing(undefined);
        }}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open && !remove.isPending) setDeleting(undefined);
        }}
        title="Delete this resource?"
        description={`“${deleting?.title ?? ""}” will be removed from your saved resources.`}
        confirmLabel="Delete"
        isPending={remove.isPending}
        onConfirm={() => {
          if (deleting) remove.mutate({ id: deleting.id });
        }}
      />
    </>
  );
}
