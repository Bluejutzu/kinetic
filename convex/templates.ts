import { ConvexError, v } from "convex/values";

import { mutation, query } from "./_generated/server";
import { requireUserId } from "./lib/auth";
import { checkPlan, text } from "./lib/checks";
import { limits, vPlanItem } from "./lib/model";
import { ownedTemplate, requireExercises } from "./lib/owned";

export const list = query({
    args: {},
    handler: async (ctx) => {
        const userId = await requireUserId(ctx);
        return await ctx.db
            .query("templates")
            .withIndex("by_user", (q) => q.eq("userId", userId))
            .order("desc")
            .collect();
    },
});

export const get = query({
    args: { templateId: v.id("templates") },
    handler: async (ctx, { templateId }) => {
        const userId = await requireUserId(ctx);
        const template = await ctx.db.get(templateId);
        if (!template || template.userId !== userId) return null;
        return template;
    },
});

export const save = mutation({
    args: { templateId: v.optional(v.id("templates")), name: v.string(), items: v.array(vPlanItem) },
    handler: async (ctx, { templateId, name, items }) => {
        const userId = await requireUserId(ctx);
        const cleanName = text(name, limits.name, "Name");
        if (!cleanName) throw new ConvexError("Give the template a name");
        if (!items.length) throw new ConvexError("Add at least one exercise");
        checkPlan(items);
        await requireExercises(
            ctx,
            items.map((item) => item.exerciseSlug),
        );
        if (templateId) {
            await ownedTemplate(ctx, templateId, userId);
            await ctx.db.patch(templateId, { name: cleanName, items, updatedAt: Date.now() });
            return templateId;
        }
        return await ctx.db.insert("templates", { userId, name: cleanName, items, updatedAt: Date.now() });
    },
});

export const remove = mutation({
    args: { templateId: v.id("templates") },
    handler: async (ctx, { templateId }) => {
        const userId = await requireUserId(ctx);
        await ownedTemplate(ctx, templateId, userId);
        await ctx.db.delete(templateId);
    },
});
