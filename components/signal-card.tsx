import { View } from "react-native";

import type { Scores, Signal } from "../convex/lib/insights";
import { signalRules } from "../convex/lib/insights";
import { space } from "../lib/theme";
import { Card, T, styles } from "./ui";

export const signalLabels: Record<Signal, string> = {
    improving: "Improving",
    steady: "Steady",
    worsening: "Worsening",
    "not-enough-data": "Not enough data yet",
};

export const signalTones = {
    improving: "accent",
    steady: "ink2",
    worsening: "warn",
    "not-enough-data": "ink3",
} as const;

function one(value: number) {
    return (Math.round(value * 10) / 10).toFixed(1);
}

function signed(value: number) {
    return `${value > 0 ? "+" : value < 0 ? "−" : "±"}${one(Math.abs(value))}`;
}

type Insight = {
    signal: Signal;
    because: string;
    feelingScore: number | null;
    loadRatio: number | null;
    trend: { recent: Scores | null; baseline: Scores | null; recentCount: number; baselineCount: number };
    weekly: { perWeek: number };
};

export function SignalCard({ insight }: { insight: Insight }) {
    const { trend } = insight;
    const rows: [string, string][] = [];
    if (trend.recent && trend.baseline && insight.feelingScore !== null) {
        for (const key of ["pain", "tension", "strength"] as const) {
            const label = key[0]!.toUpperCase() + key.slice(1);
            rows.push([label, `${one(trend.baseline[key])} → ${one(trend.recent[key])}`]);
        }
        rows.push(["Feeling change", `${signed(insight.feelingScore)} (needs ±${signalRules.feelingChange})`]);
    } else {
        rows.push(["Logs", `${trend.recentCount} recent · ${trend.baselineCount} before`]);
    }
    rows.push([
        "Sessions per week",
        `${one(insight.weekly.perWeek)} (improving needs ${signalRules.minSessionsPerWeek}+)`,
    ]);
    rows.push([
        "This week vs usual",
        insight.loadRatio === null
            ? "No training in 4 weeks"
            : `${one(insight.loadRatio)}× (a spike is ${signalRules.loadSpike}×+)`,
    ]);

    return (
        <Card>
            <T size="caption" tone="ink3">
                Signal
            </T>
            <T size="title" tone={signalTones[insight.signal]}>
                {signalLabels[insight.signal]}
            </T>
            <T tone="ink2">{insight.because}</T>
            <View style={{ gap: space.xs, marginTop: space.xs }}>
                {rows.map(([label, value]) => (
                    <View key={label} style={styles.row}>
                        <T size="caption" tone="ink3" style={styles.grow}>
                            {label}
                        </T>
                        <T size="caption">{value}</T>
                    </View>
                ))}
            </View>
            <T size="caption" tone="ink3">
                Compares your last 7 days with the 28 before. Feeling change adds up drops in pain and tension and gains
                in strength. This only lines up what you trained with what you logged. It can't show that one caused the
                other.
            </T>
        </Card>
    );
}
