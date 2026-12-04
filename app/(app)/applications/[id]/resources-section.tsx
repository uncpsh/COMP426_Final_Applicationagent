"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ErrorState } from "@/components/error-state";
import { ResourceFormDialog } from "@/components/resources/resource-form-dialog";
import { ResourceList } from "@/components/resources/resource-list";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/utils/trpc/api";

export function ResourcesSection({ applicationId }: { applicationId: string }) {
  const [isCreating, setIsCreating] = useState(false);
  const resources = api.resources.list.useQuery({ applicationId });

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
        <div className="grid gap-1.5">
          <CardTitle>Resources</CardTitle>
          <CardDescription>Links saved for this application.</CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          onClick={() => setIsCreating(true)}
        >
          <Plus aria-hidden /> Add resource
        </Button>
      </CardHeader>
      <CardContent>
        {resources.isPending ? (
          <div aria-busy="true" aria-label="Loading resources">
            <Skeleton className="h-16" />
          </div>
        ) : resources.isError ? (
          <ErrorState
            title="Could not load resources"
            onRetry={() => void resources.refetch()}
          />
        ) : resources.data.length === 0 ? (
          <p className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm">
            No resources saved for this application yet.
          </p>
        ) : (
          <>
            <ResourceList resources={resources.data} showApplication={false} />
            <Button size="sm" variant="link" className="mt-2 px-0" asChild>
              <Link href={{ pathname: "/resources", query: { applicationId } }}>
                View all resources for this application
              </Link>
            </Button>
          </>
        )}
      </CardContent>
      <ResourceFormDialog
        open={isCreating}
        onOpenChange={setIsCreating}
        applicationId={applicationId}
      />
    </Card>
  );
}
