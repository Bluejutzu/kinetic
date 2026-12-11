import type { Category, Difficulty, Equipment, Exercise, PlanItem, RegionSlug } from "./model";
import { defaultItem } from "./plan";

// avoidLoading: skip exercises that work a flagged region at least this much
export const suggestRules = {
    feelingAt: 3,
    feelingRegions: 2,
    minMinutes: 10,
    maxMinutes: 20,
    avoidLoading: 0.3,
    secondsPerRep: 3,
    setupSeconds: 30,
};

export type SuggestRegion = {
    slug: RegionSlug;
    pain: number | null;
    tension: number | null;
    care: boolean;
    load7: number;
};

type Candidate = Pick<Exercise, "slug" | "name" | "category" | "equipment" | "difficulty" | "dose" | "targets">;

export type SuggestedItem = PlanItem & {
    region: RegionSlug;
    why: "feel" | "load";
    pain: number | null;
    tension: number | null;
    load7: number;
};

const preferred: Record<SuggestedItem["why"], Category[]> = {
    feel: ["mobility", "stretch", "stability"],
    load: ["strength", "stability"],
};

export function itemSeconds(item: PlanItem, perSide: boolean) {
    const work =
        (item.reps !== undefined ? item.reps * suggestRules.secondsPerRep : (item.seconds ?? 0)) * (perSide ? 2 : 1);
    return item.sets * work + Math.max(0, item.sets - 1) * item.restSeconds + suggestRules.setupSeconds;
}

export function suggestSession(input: {
    regions: SuggestRegion[];
    exercises: Candidate[];
    equipment: Equipment[];
    maxDifficulty: Difficulty;
    minutes: number;
}) {
    const target = Math.min(suggestRules.maxMinutes, Math.max(suggestRules.minMinutes, input.minutes)) * 60;
    const limit = suggestRules.maxMinutes * 60;
    const order = new Map(input.regions.map((r, i) => [r.slug, i]));
    const flagged = new Set(input.regions.filter((r) => r.care).map((r) => r.slug));

    const allowed = input.exercises.filter(
        (e) =>
            e.difficulty <= input.maxDifficulty &&
            e.equipment.every((item) => input.equipment.includes(item)) &&
            !e.targets.some((t) => flagged.has(t.region) && t.loading >= suggestRules.avoidLoading),
    );

    const worst = (r: SuggestRegion) => Math.max(r.pain ?? 0, r.tension ?? 0);
    const byFeel = input.regions
        .filter((r) => !r.care && worst(r) >= suggestRules.feelingAt)
        .sort((a, b) => worst(b) - worst(a) || (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0))
        .slice(0, suggestRules.feelingRegions);
    const feelSlugs = new Set(byFeel.map((r) => r.slug));
    const byLoad = input.regions
        .filter((r) => !r.care && !feelSlugs.has(r.slug))
        .sort((a, b) => a.load7 - b.load7 || (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0));

    const focus = [
        ...byFeel.map((r) => ({ region: r, why: "feel" as const })),
        ...byLoad.map((r) => ({ region: r, why: "load" as const })),
    ];

    const items: SuggestedItem[] = [];
    const chosen = new Set<string>();
    let seconds = 0;
    for (const { region, why } of focus) {
        if (seconds >= target) break;
        const pick = allowed
            .filter((e) => !chosen.has(e.slug))
            .map((e) => ({ e, loading: e.targets.find((t) => t.region === region.slug)?.loading ?? 0 }))
            .filter(({ loading }) => loading > 0)
            .sort(
                (a, b) =>
                    Number(!preferred[why].includes(a.e.category)) - Number(!preferred[why].includes(b.e.category)) ||
                    b.loading - a.loading ||
                    a.e.name.localeCompare(b.e.name),
            )[0];
        if (!pick) continue;
        const item = defaultItem(pick.e);
        const time = itemSeconds(item, pick.e.dose.perSide);
        if (seconds + time > limit) continue;
        chosen.add(pick.e.slug);
        seconds += time;
        items.push({
            ...item,
            region: region.slug,
            why,
            pain: region.pain,
            tension: region.tension,
            load7: region.load7,
        });
    }

    return { items, minutes: Math.round(seconds / 60), skipped: [...flagged] };
}
