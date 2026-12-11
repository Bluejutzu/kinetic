import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

import {
    exerciseFields,
    regionFields,
    vCheckInOffset,
    vDifficulty,
    vEquipment,
    vFeelingTag,
    vRegion,
} from "./lib/model";

export default defineSchema({
    exercises: defineTable(exerciseFields).index("by_slug", ["slug"]),

    regions: defineTable(regionFields).index("by_slug", ["slug"]),

    templates: defineTable({
        userId: v.string(),
        name: v.string(),
        items: v.array(
            v.object({
                exerciseSlug: v.string(),
                sets: v.number(),
                reps: v.optional(v.number()),
                seconds: v.optional(v.number()),
                restSeconds: v.number(),
            }),
        ),
        updatedAt: v.number(),
    }).index("by_user", ["userId", "updatedAt"]),

    sessions: defineTable({
        userId: v.string(),
        startedAt: v.number(),
        endedAt: v.optional(v.number()),
        source: v.union(v.literal("template"), v.literal("custom"), v.literal("suggested")),
        templateId: v.optional(v.string()),
        plannedSlugs: v.array(v.string()),
        note: v.optional(v.string()),
        healthKitUuid: v.optional(v.string()),
        healthSyncedAt: v.optional(v.number()),
    }).index("by_user_time", ["userId", "startedAt"]),

    sets: defineTable({
        userId: v.string(),
        sessionId: v.id("sessions"),
        exerciseSlug: v.string(),
        order: v.number(),
        reps: v.optional(v.number()),
        seconds: v.optional(v.number()),
        weightKg: v.optional(v.number()),
        band: v.optional(v.string()),
        rpe: v.number(),
        completedAt: v.number(),
    })
        .index("by_session", ["sessionId", "order"])
        .index("by_user_time", ["userId", "completedAt"]),

    feelingLogs: defineTable({
        userId: v.string(),
        region: vRegion,
        loggedAt: v.number(),
        pain: v.number(),
        tension: v.number(),
        strength: v.number(),
        note: v.optional(v.string()),
        tags: v.array(vFeelingTag),
        kind: v.union(v.literal("post-session"), v.literal("follow-up"), v.literal("manual")),
        sessionId: v.optional(v.id("sessions")),
        checkInId: v.optional(v.id("checkIns")),
    })
        .index("by_user_time", ["userId", "loggedAt"])
        .index("by_user_region_time", ["userId", "region", "loggedAt"]),

    checkIns: defineTable({
        userId: v.string(),
        sessionId: v.id("sessions"),
        region: vRegion,
        offset: vCheckInOffset,
        dueAt: v.number(),
        status: v.union(v.literal("pending"), v.literal("done"), v.literal("skipped")),
        baselineLogId: v.optional(v.id("feelingLogs")),
        logId: v.optional(v.id("feelingLogs")),
        notificationId: v.optional(v.string()),
    })
        .index("by_user_status_due", ["userId", "status", "dueAt"])
        .index("by_session", ["sessionId"]),

    userSettings: defineTable({
        userId: v.string(),
        equipment: v.array(vEquipment),
        maxDifficulty: vDifficulty,
        sessionMinutes: v.number(),
        healthEnabled: v.boolean(),
        updatedAt: v.number(),
    }).index("by_user", ["userId"]),
});
