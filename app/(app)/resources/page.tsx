import type { Metadata } from "next";

import { ResourceListFilters } from "@/server/models/inputs";
import { requireUser } from "@/utils/supabase/auth";
import ResourcesPage from "./resources-page";

export const metadata: Metadata = { title: "Resources" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ applicationId?: string | string[] }>;
}) {
  await requireUser();
  const { applicationId } = await searchParams;
  const filters = ResourceListFilters.safeParse({ applicationId });
  const initialApplicationId = filters.success
    ? (filters.data.applicationId ?? undefined)
    : undefined;

  return (
    <ResourcesPage
      key={initialApplicationId ?? "all"}
      initialApplicationId={initialApplicationId}
    />
  );
}
