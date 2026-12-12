import type { SFSymbol } from "expo-symbols";
import { useColorScheme, type TextStyle } from "react-native";

import type { Category } from "../convex/lib/model";

const night = {
    bg: "#000000",
    panel: "#1c1c1e",
    raised: "#2c2c2e",
    line: "#38383a",
    ink: "#ffffff",
    ink2: "#aeaeb2",
    ink3: "#8e8e93",
    accent: "#ff9f0a",
    onAccent: "#000000",
    good: "#30d158",
    warn: "#ffd60a",
    danger: "#ff6961",
};

const day: typeof night = {
    bg: "#f2f2f7",
    panel: "#ffffff",
    raised: "#e5e5ea",
    line: "#d1d1d6",
    ink: "#000000",
    ink2: "#555559",
    ink3: "#6d6d72",
    accent: "#b34a00",
    onAccent: "#ffffff",
    good: "#1f7a36",
    warn: "#8a6100",
    danger: "#d70015",
};

const categoryNight: Record<Category, string> = {
    strength: "#ff9f0a",
    mobility: "#30d158",
    stretch: "#bf5af2",
    stability: "#40a9ff",
};

const categoryDay: Record<Category, string> = {
    strength: "#b34a00",
    mobility: "#1f7a36",
    stretch: "#8944ab",
    stability: "#0062cc",
};

export const categorySymbols: Record<Category, SFSymbol> = {
    strength: "figure.strengthtraining.functional",
    mobility: "figure.flexibility",
    stretch: "figure.cooldown",
    stability: "figure.core.training",
};

export type Colors = typeof night;

export function useScheme(): "light" | "dark" {
    return useColorScheme() === "light" ? "light" : "dark";
}

export function useColors() {
    return useScheme() === "light" ? day : night;
}

export function useCategoryColors() {
    return useScheme() === "light" ? categoryDay : categoryNight;
}

export const workoutColors = { ...night, category: categoryNight };

export const type = {
    largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: "700", letterSpacing: 0.4 },
    title: { fontSize: 22, lineHeight: 28, fontWeight: "700" },
    headline: { fontSize: 17, lineHeight: 22, fontWeight: "600" },
    body: { fontSize: 17, lineHeight: 22 },
    subhead: { fontSize: 15, lineHeight: 20 },
    footnote: { fontSize: 13, lineHeight: 18 },
} satisfies Record<string, TextStyle>;

export const numerals: TextStyle = { fontFamily: "ui-rounded", fontVariant: ["tabular-nums"], fontWeight: "700" };

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 };
export const touch = 50;
