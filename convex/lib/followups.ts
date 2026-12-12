import { checkInOffsets, type CheckInOffset, type RegionSlug } from "./model";

const hourMs = 3_600_000;

export const checkInDelay: Record<CheckInOffset, number> = {
    "24h": 24 * hourMs,
    "3d": 72 * hourMs,
    "7d": 168 * hourMs,
};

export const checkInLabels: Record<CheckInOffset, string> = {
    "24h": "a day",
    "3d": "3 days",
    "7d": "a week",
};

export function checkInRegions(loads: Iterable<[RegionSlug, number]>) {
    const sorted = [...loads].filter(([, load]) => load > 0).sort((a, b) => b[1] - a[1]);
    const top = sorted[0]?.[1] ?? 0;
    return sorted
        .filter(([, load]) => load >= top * 0.25)
        .slice(0, 5)
        .map(([region]) => region);
}

export function plannedCheckIns(regions: RegionSlug[], endedAt: number) {
    return regions.flatMap((region) =>
        checkInOffsets.map((offset) => ({ region, offset, dueAt: endedAt + checkInDelay[offset] })),
    );
}

type Timed = { region: RegionSlug; dueAt: number };

export function dueNow<T extends Timed>(items: T[], now: number) {
    const latest = new Map<RegionSlug, T>();
    for (const item of items) {
        if (item.dueAt > now) continue;
        const seen = latest.get(item.region);
        if (!seen || item.dueAt > seen.dueAt) latest.set(item.region, item);
    }
    return [...latest.values()].sort((a, b) => b.dueAt - a.dueAt);
}

export function comingUp<T extends Timed>(items: T[], now: number) {
    const due = new Set(dueNow(items, now).map((item) => item.region));
    const next = new Map<RegionSlug, T>();
    for (const item of items) {
        if (item.dueAt <= now || due.has(item.region)) continue;
        const seen = next.get(item.region);
        if (!seen || item.dueAt < seen.dueAt) next.set(item.region, item);
    }
    return [...next.values()].sort((a, b) => a.dueAt - b.dueAt);
}

export function reminderGroups(
    items: { sessionId: string; offset: CheckInOffset; region: RegionSlug; dueAt: number }[],
    now: number,
) {
    const groups = new Map<string, { id: string; offset: CheckInOffset; dueAt: number; regions: RegionSlug[] }>();
    for (const item of items) {
        if (item.dueAt <= now) continue;
        const id = `check-in-${item.sessionId}-${item.offset}`;
        const group = groups.get(id) ?? { id, offset: item.offset, dueAt: item.dueAt, regions: [] };
        group.regions.push(item.region);
        group.dueAt = Math.min(group.dueAt, item.dueAt);
        groups.set(id, group);
    }
    return [...groups.values()].sort((a, b) => a.dueAt - b.dueAt);
}
