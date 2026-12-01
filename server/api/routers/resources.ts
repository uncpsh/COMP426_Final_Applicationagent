import { TRPCError } from "@trpc/server";
import { and, desc, eq, getColumns, isNull, type SQL } from "drizzle-orm";

import { db } from "@/server/db";
import { applicationsTable, resourcesTable } from "@/server/db/schema";
import {
  DraftResource,
  ResourceIdentity,
  ResourceListFilters,
  ResourceUpdate,
} from "@/server/models/inputs";
import { Deleted, Resource, ResourceSummary } from "@/server/models/responses";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";

function resourceOwnedBy(userId: string, resourceId: string) {
  return and(
    eq(resourcesTable.userId, userId),
    eq(resourcesTable.id, resourceId),
  );
}

async function requireOwnedApplication(
  userId: string,
  applicationId: string | null | undefined,
) {
  if (!applicationId) return;

  const application = await db.query.applicationsTable.findFirst({
    where: { id: applicationId, userId },
    columns: { id: true },
  });
  if (!application) throw new TRPCError({ code: "NOT_FOUND" });
}

export const resourcesApiRouter = createTRPCRouter({
  list: protectedProcedure
    .input(ResourceListFilters)
    .output(ResourceSummary.array())
    .query(({ ctx, input }) => {
      const filters: SQL[] = [eq(resourcesTable.userId, ctx.subject.id)];
      if (input.category) {
        filters.push(eq(resourcesTable.category, input.category));
      }
      if (input.applicationId === null) {
        filters.push(isNull(resourcesTable.applicationId));
      } else if (input.applicationId) {
        filters.push(eq(resourcesTable.applicationId, input.applicationId));
      }

      return db
        .select({
          ...getColumns(resourcesTable),
          application: {
            id: applicationsTable.id,
            organization: applicationsTable.organization,
            position: applicationsTable.position,
          },
        })
        .from(resourcesTable)
        .leftJoin(
          applicationsTable,
          and(
            eq(resourcesTable.applicationId, applicationsTable.id),
            eq(applicationsTable.userId, ctx.subject.id),
          ),
        )
        .where(and(...filters))
        .orderBy(desc(resourcesTable.createdAt), resourcesTable.id);
    }),

  create: protectedProcedure
    .input(DraftResource)
    .output(Resource)
    .mutation(async ({ ctx, input }) => {
      await requireOwnedApplication(ctx.subject.id, input.applicationId);
      const [resource] = await db
        .insert(resourcesTable)
        .values({ ...input, userId: ctx.subject.id })
        .returning();
      return resource;
    }),

  update: protectedProcedure
    .input(ResourceUpdate)
    .output(Resource)
    .mutation(async ({ ctx, input: { id, ...changes } }) => {
      await requireOwnedApplication(ctx.subject.id, changes.applicationId);
      const [resource] = await db
        .update(resourcesTable)
        .set(changes)
        .where(resourceOwnedBy(ctx.subject.id, id))
        .returning();
      if (!resource) throw new TRPCError({ code: "NOT_FOUND" });
      return resource;
    }),

  delete: protectedProcedure
    .input(ResourceIdentity)
    .output(Deleted)
    .mutation(async ({ ctx, input }) => {
      const [removed] = await db
        .delete(resourcesTable)
        .where(resourceOwnedBy(ctx.subject.id, input.id))
        .returning({ id: resourcesTable.id });
      if (!removed) throw new TRPCError({ code: "NOT_FOUND" });
      return removed;
    }),
});
