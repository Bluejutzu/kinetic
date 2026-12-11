import { ConvexError } from "convex/values";

import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

export async function ownedSession(ctx: QueryCtx | MutationCtx, sessionId: Id<"sessions">, userId: string) {
    const session = await ctx.db.get(sessionId);
    if (!session || session.userId !== userId) throw new ConvexError("Session not found");
    return session;
}

export async function ownedTemplate(ctx: QueryCtx | MutationCtx, templateId: Id<"templates">, userId: string) {
    const template = await ctx.db.get(templateId);
    if (!template || template.userId !== userId) throw new ConvexError("Template not found");
    return template;
}

export async function exerciseBySlug(ctx: QueryCtx | MutationCtx, slug: string) {
    return await ctx.db
        .query("exercises")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .unique();
}

export async function exerciseMap(ctx: QueryCtx | MutationCtx, slugs: Iterable<string>) {
    const found = new Map<string, Doc<"exercises">>();
    for (const slug of new Set(slugs)) {
        const exercise = await exerciseBySlug(ctx, slug);
        if (exercise) found.set(slug, exercise);
    }
    return found;
}

export async function requireExercises(ctx: QueryCtx | MutationCtx, slugs: string[]) {
    for (const slug of new Set(slugs)) {
        if (!(await exerciseBySlug(ctx, slug))) throw new ConvexError(`Unknown exercise: ${slug}`);
    }
}
