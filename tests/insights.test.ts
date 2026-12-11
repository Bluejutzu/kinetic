import { describe, expect, test } from "bun:test";

import {
    consistency,
    dayMs,
    feelingTrend,
    improvementSignal,
    regionLoads,
    type FeelingPoint,
} from "../convex/lib/insights";

const now = Date.UTC(2026, 11, 11, 12);

function log(daysAgo: number, pain: number, tension: number, strength: number): FeelingPoint {
    return { loggedAt: now - daysAgo * dayMs, pain, tension, strength };
}

function signal(logs: FeelingPoint[], perWeek = 2, load7 = 100, load28 = 400) {
    return improvementSignal({ trend: feelingTrend(logs, now), load7, load28, perWeek });
}

const baseline = [log(10, 6, 6, 4), log(15, 6, 6, 4), log(20, 6, 6, 4)];

describe("feelingTrend", () => {
    test("empty has nothing", () => {
        const trend = feelingTrend([], now);
        expect(trend.recent).toBeNull();
        expect(trend.baseline).toBeNull();
        expect(trend.change).toBeNull();
    });

    test("sparse averages each window but reports no change", () => {
        const trend = feelingTrend([log(1, 2, 2, 6), log(2, 4, 4, 6), ...baseline], now);
        expect(trend.recentCount).toBe(2);
        expect(trend.baselineCount).toBe(3);
        expect(trend.recent?.pain).toBe(3);
        expect(trend.change).toBeNull();
    });

    test("windows split at 7 days and stop at 35", () => {
        const trend = feelingTrend([log(6.9, 1, 1, 1), log(7.1, 9, 9, 9), log(34.9, 9, 9, 9), log(35.1, 0, 0, 0)], now);
        expect(trend.recentCount).toBe(1);
        expect(trend.baselineCount).toBe(2);
    });

    test("ignores logs from the future", () => {
        expect(feelingTrend([log(-1, 5, 5, 5)], now).recentCount).toBe(0);
    });
});

describe("improvementSignal", () => {
    test("empty is not enough data", () => {
        const result = signal([]);
        expect(result.signal).toBe("not-enough-data");
        expect(result.because).toContain("You have 0 and 0");
    });

    test("sparse is not enough data", () => {
        expect(signal([log(1, 1, 1, 9), log(2, 1, 1, 9), ...baseline]).signal).toBe("not-enough-data");
        expect(signal([log(1, 1, 1, 9), log(2, 1, 1, 9), log(3, 1, 1, 9), log(10, 6, 6, 4)]).signal).toBe(
            "not-enough-data",
        );
    });

    test("improving when logs get better and training is regular", () => {
        const result = signal([log(1, 4, 4, 5), log(3, 4, 4, 5), log(5, 4, 4, 5), ...baseline]);
        expect(result.signal).toBe("improving");
        expect(result.feelingScore).toBeCloseTo(5);
    });

    test("better logs without regular training stay steady", () => {
        const result = signal([log(1, 4, 4, 5), log(3, 4, 4, 5), log(5, 4, 4, 5), ...baseline], 0.5);
        expect(result.signal).toBe("steady");
        expect(result.because).toContain("can't be linked");
    });

    test("steady when logs barely move", () => {
        const result = signal([log(1, 6, 5, 4), log(3, 6, 6, 4), log(5, 6, 6, 4), ...baseline]);
        expect(result.signal).toBe("steady");
    });

    test("worsening when logs get worse", () => {
        const result = signal([log(1, 7, 7, 3), log(3, 7, 7, 3), log(5, 7, 7, 3), ...baseline]);
        expect(result.signal).toBe("worsening");
        expect(result.feelingScore).toBeCloseTo(-3);
    });

    test("a small dip with a load spike counts as worsening", () => {
        const logs = [log(1, 6.5, 6, 4), log(3, 6.5, 6, 4), log(5, 6.5, 6, 4), ...baseline];
        expect(signal(logs, 2, 100, 400).signal).toBe("steady");
        const spiked = signal(logs, 2, 200, 400);
        expect(spiked.signal).toBe("worsening");
        expect(spiked.loadRatio).toBe(2);
    });

    test("no 28-day load gives no ratio", () => {
        expect(signal([], 0, 0, 0).loadRatio).toBeNull();
    });
});

describe("consistency", () => {
    test("counts distinct sessions per week for 4 weeks", () => {
        const times = [
            now - 1 * dayMs,
            now - 1 * dayMs,
            now - 2 * dayMs,
            now - 9 * dayMs,
            now - 27 * dayMs,
            now - 29 * dayMs,
        ];
        const result = consistency(times, now);
        expect(result.weeks).toEqual([2, 1, 0, 1]);
        expect(result.perWeek).toBe(1);
    });

    test("empty is zero", () => {
        expect(consistency([], now)).toEqual({ weeks: [0, 0, 0, 0], perWeek: 0 });
    });
});

describe("regionLoads", () => {
    test("adds volume × loading × effort per region", () => {
        const targets = new Map([
            [
                "squat",
                [
                    { region: "quads" as const, loading: 1, role: "primary" as const },
                    { region: "knees" as const, loading: 0.5, role: "stabilizer" as const },
                ],
            ],
        ]);
        const loads = regionLoads(
            [
                { exerciseSlug: "squat", reps: 10, rpe: 5 },
                { exerciseSlug: "squat", seconds: 30, rpe: 10 },
                { exerciseSlug: "unknown", reps: 99, rpe: 10 },
            ],
            targets,
        );
        expect(loads.get("quads")).toBe(35);
        expect(loads.get("knees")).toBe(17.5);
        expect(loads.size).toBe(2);
    });
});
