import { painWarningThreshold, type RegionSlug, type Target } from "./model";

export const dayMs = 86_400_000;

export function needsCare(log: { pain: number; tags: readonly string[] } | null | undefined) {
    return !!log && (log.pain >= painWarningThreshold || log.tags.includes("sharp"));
}

export type LoggedSet = {
    exerciseSlug: string;
    reps?: number;
    seconds?: number;
    rpe: number;
};

export function setVolume(set: Pick<LoggedSet, "reps" | "seconds">) {
    return set.reps ?? set.seconds ?? 0;
}

export function setLoad(set: LoggedSet, loading: number) {
    return setVolume(set) * loading * (set.rpe / 10);
}

export function regionLoads(sets: LoggedSet[], targetsBySlug: Map<string, Target[]>) {
    const loads = new Map<RegionSlug, number>();
    for (const set of sets) {
        for (const target of targetsBySlug.get(set.exerciseSlug) ?? []) {
            loads.set(target.region, (loads.get(target.region) ?? 0) + setLoad(set, target.loading));
        }
    }
    return loads;
}

export const trendRules = { recentDays: 7, baselineDays: 28, minLogs: 3 };

// feelingChange is in summed points across pain, tension and strength; loadSpike is this week vs the 4-week weekly average
export const signalRules = { feelingChange: 1.5, minSessionsPerWeek: 1, loadSpike: 1.5 };

export type Scores = { pain: number; tension: number; strength: number };
export type FeelingPoint = Scores & { loggedAt: number };
export type Signal = "improving" | "steady" | "worsening" | "not-enough-data";

function average(logs: FeelingPoint[]): Scores | null {
    if (!logs.length) return null;
    const sum = (key: keyof Scores) => logs.reduce((total, log) => total + log[key], 0) / logs.length;
    return { pain: sum("pain"), tension: sum("tension"), strength: sum("strength") };
}

export function feelingTrend(logs: FeelingPoint[], now: number) {
    const recentStart = now - trendRules.recentDays * dayMs;
    const baselineStart = recentStart - trendRules.baselineDays * dayMs;
    const recentLogs = logs.filter((log) => log.loggedAt > recentStart && log.loggedAt <= now);
    const baselineLogs = logs.filter((log) => log.loggedAt > baselineStart && log.loggedAt <= recentStart);
    const recent = average(recentLogs);
    const baseline = average(baselineLogs);
    const enough = recentLogs.length >= trendRules.minLogs && baselineLogs.length >= trendRules.minLogs;
    const change =
        enough && recent && baseline
            ? {
                  pain: recent.pain - baseline.pain,
                  tension: recent.tension - baseline.tension,
                  strength: recent.strength - baseline.strength,
              }
            : null;
    return { recent, baseline, recentCount: recentLogs.length, baselineCount: baselineLogs.length, change };
}

export type Trend = ReturnType<typeof feelingTrend>;

export function consistency(sessionTimes: number[], now: number) {
    const weeks = [0, 0, 0, 0];
    for (const time of new Set(sessionTimes)) {
        const age = now - time;
        if (age < 0 || age >= 28 * dayMs) continue;
        const week = Math.floor(age / (7 * dayMs));
        weeks[week] = (weeks[week] ?? 0) + 1;
    }
    return { weeks, perWeek: weeks.reduce((a, b) => a + b, 0) / weeks.length };
}

export function improvementSignal(input: { trend: Trend; load7: number; load28: number; perWeek: number }) {
    const { trend, load7, load28, perWeek } = input;
    const loadRatio = load28 > 0 ? load7 / (load28 / 4) : null;
    if (!trend.change) {
        return {
            signal: "not-enough-data" as Signal,
            feelingScore: null,
            loadRatio,
            because: `Needs ${trendRules.minLogs} logs in the last ${trendRules.recentDays} days and ${trendRules.minLogs} in the ${trendRules.baselineDays} days before. You have ${trend.recentCount} and ${trend.baselineCount}.`,
        };
    }
    const feelingScore = -trend.change.pain - trend.change.tension + trend.change.strength;
    const spiking = loadRatio !== null && loadRatio >= signalRules.loadSpike;
    let signal: Signal = "steady";
    let because = "Your logs changed only a little.";
    if (feelingScore <= -signalRules.feelingChange) {
        signal = "worsening";
        because = "Your logs got worse compared with the weeks before.";
    } else if (feelingScore < 0 && spiking) {
        signal = "worsening";
        because = "Your logs dipped while this week's training jumped well above your usual.";
    } else if (feelingScore >= signalRules.feelingChange && perWeek >= signalRules.minSessionsPerWeek) {
        signal = "improving";
        because = "Your logs got better while you trained it regularly.";
    } else if (feelingScore >= signalRules.feelingChange) {
        because = "Your logs got better, but you trained it less than once a week, so it can't be linked to training.";
    }
    return { signal, feelingScore, loadRatio, because };
}
