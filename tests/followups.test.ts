import { describe, expect, test } from "bun:test";

import { checkInRegions, comingUp, dueNow, plannedCheckIns, reminderGroups } from "../convex/lib/followups";
import type { RegionSlug } from "../convex/lib/model";

const hour = 3_600_000;
const now = Date.UTC(2026, 11, 12, 12);

describe("check-in regions", () => {
    test("keeps regions with at least a quarter of the top load", () => {
        const loads: [RegionSlug, number][] = [
            ["quads", 100],
            ["glutes", 40],
            ["calves", 24],
            ["abs", 0],
        ];
        expect(checkInRegions(loads)).toEqual(["quads", "glutes"]);
    });

    test("asks about five regions at most", () => {
        const loads: [RegionSlug, number][] = [
            ["quads", 10],
            ["glutes", 10],
            ["calves", 10],
            ["knees", 10],
            ["hips", 10],
            ["abs", 10],
        ];
        expect(checkInRegions(loads)).toHaveLength(5);
    });

    test("nothing trained means no check-ins", () => {
        expect(checkInRegions([])).toEqual([]);
        expect(checkInRegions([["quads", 0]])).toEqual([]);
    });
});

describe("planning", () => {
    test("schedules a day, 3 days and a week after the session", () => {
        const planned = plannedCheckIns(["knees"], now);
        expect(planned.map((p) => [p.offset, (p.dueAt - now) / hour])).toEqual([
            ["24h", 24],
            ["3d", 72],
            ["7d", 168],
        ]);
    });
});

describe("what's due", () => {
    const items = [
        { region: "knees" as const, dueAt: now - 50 * hour, id: "knees-24h" },
        { region: "knees" as const, dueAt: now - 2 * hour, id: "knees-3d" },
        { region: "knees" as const, dueAt: now + 94 * hour, id: "knees-7d" },
        { region: "hips" as const, dueAt: now + 5 * hour, id: "hips-24h" },
        { region: "hips" as const, dueAt: now + 53 * hour, id: "hips-3d" },
    ];

    test("shows only the latest due check-in per region", () => {
        expect(dueNow(items, now).map((i) => i.id)).toEqual(["knees-3d"]);
    });

    test("coming up skips regions that are already due", () => {
        expect(comingUp(items, now).map((i) => i.id)).toEqual(["hips-24h"]);
    });
});

describe("reminders", () => {
    test("one notification per session and offset, future only", () => {
        const groups = reminderGroups(
            [
                { sessionId: "a", offset: "24h", region: "knees", dueAt: now + hour },
                { sessionId: "a", offset: "24h", region: "hips", dueAt: now + hour },
                { sessionId: "a", offset: "3d", region: "knees", dueAt: now + 49 * hour },
                { sessionId: "b", offset: "24h", region: "neck", dueAt: now - hour },
            ],
            now,
        );
        expect(groups).toEqual([
            { id: "check-in-a-24h", offset: "24h", dueAt: now + hour, regions: ["knees", "hips"] },
            { id: "check-in-a-3d", offset: "3d", dueAt: now + 49 * hour, regions: ["knees"] },
        ]);
    });
});
