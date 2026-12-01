"use client";

import { Bookmark, Plus, SearchX } from "lucide-react";
import { useState } from "react";

import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { PageHeader } from "@/components/page-header";
import { ResourceFormDialog } from "@/components/resources/resource-form-dialog";
import { ResourceList } from "@/components/resources/resource-list";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { RESOURCE_CATEGORIES, ResourceCategory } from "@/server/models/enums";
import { RESOURCE_CATEGORY_LABELS } from "@/utils/labels";
import { api } from "@/utils/trpc/api";

const ALL = "all";
const UNLINKED = "unlinked";

export default function ResourcesPage({
  initialApplicationId,
}: {
  initialApplicationId?: string;
}) {
  const [category, setCategory] = useState<ResourceCategory | typeof ALL>(ALL);
  const [application, setApplication] = useState(initialApplicationId ?? ALL);
  const [isCreating, setIsCreating] = useState(false);
  const categoryFilter = category === ALL ? undefined : category;
  const applicationFilter = application === ALL ? undefined : application;
  const selectedApplication =
    applicationFilter === UNLINKED ? null : applicationFilter;
  const hasFilters =
    categoryFilter !== undefined || applicationFilter !== undefined;

  const resources = api.resources.list.useQuery({
    category: categoryFilter,
    applicationId: selectedApplication,
  });
  const applications = api.applications.list.useQuery({ sort: "organization" });
  const filterApplicationMissing =
    Boolean(selectedApplication) &&
    !applications.data?.some((item) => item.id === selectedApplication);

  function resetFilters() {
    setCategory(ALL);
    setApplication(ALL);
  }

  return (
    <>
      <PageHeader
        title="Resources"
        description="Save useful links for your applications."
      >
        <Button onClick={() => setIsCreating(true)}>
          <Plus aria-hidden /> Add resource
        </Button>
      </PageHeader>
      <div className="mb-4 grid gap-2 sm:flex sm:flex-wrap">
        <Select
          value={category}
          onValueChange={(value) => {
            const parsed = ResourceCategory.safeParse(value);
            setCategory(parsed.success ? parsed.data : ALL);
          }}
        >
          <SelectTrigger className="sm:w-48" aria-label="Filter by category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All categories</SelectItem>
            {RESOURCE_CATEGORIES.map((option) => (
              <SelectItem key={option} value={option}>
                {RESOURCE_CATEGORY_LABELS[option]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={application} onValueChange={setApplication}>
          <SelectTrigger className="sm:w-64" aria-label="Filter by application">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All applications</SelectItem>
            <SelectItem value={UNLINKED}>No application</SelectItem>
            {applications.data?.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.organization} · {item.position}
                {item.term && ` · ${item.term}`}
              </SelectItem>
            ))}
            {selectedApplication && filterApplicationMissing && (
              <SelectItem value={selectedApplication} disabled>
                {applications.isPending
                  ? "Loading application…"
                  : "Unavailable application"}
              </SelectItem>
            )}
          </SelectContent>
        </Select>
        {applications.isError && (
          <Button variant="outline" onClick={() => void applications.refetch()}>
            Retry application filters
          </Button>
        )}
      </div>

      {resources.isPending ? (
        <div
          aria-busy="true"
          aria-label="Loading resources"
          className="grid gap-2"
        >
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : resources.isError ? (
        <ErrorState
          title="Could not load resources"
          onRetry={() => void resources.refetch()}
        />
      ) : resources.data.length > 0 ? (
        <ResourceList resources={resources.data} />
      ) : hasFilters ? (
        <EmptyState
          icon={SearchX}
          title="No matching resources"
          description="Try a different category or application."
        >
          <Button size="sm" variant="outline" onClick={resetFilters}>
            Clear filters
          </Button>
        </EmptyState>
      ) : (
        <EmptyState
          icon={Bookmark}
          title="No resources yet"
          description="Save a link to application requirements, funding, or another page you want to revisit."
        >
          <Button size="sm" onClick={() => setIsCreating(true)}>
            <Plus aria-hidden /> Add resource
          </Button>
        </EmptyState>
      )}

      <ResourceFormDialog
        open={isCreating}
        onOpenChange={setIsCreating}
        applicationId={selectedApplication ?? undefined}
        initialCategory={categoryFilter}
      />
    </>
  );
}
