import { useColorScheme } from "react-native";

const night = {
    bg: "#0b0b0c",
    panel: "#161618",
    raised: "#222225",
    line: "#2c2c30",
    ink: "#f4f4f5",
    ink2: "#a1a1aa",
    ink3: "#6b6b73",
    accent: "#9be37a",
    onAccent: "#0b0b0c",
    warn: "#f2b35b",
    danger: "#f07a6a",
};

const day: typeof night = {
    bg: "#f3f2ee",
    panel: "#ffffff",
    raised: "#e9e7e1",
    line: "#dcd9d1",
    ink: "#18181b",
    ink2: "#52525b",
    ink3: "#71717a",
    accent: "#3f8a2a",
    onAccent: "#ffffff",
    warn: "#9a5b0b",
    danger: "#b4382b",
};

export type Colors = typeof night;

export function useScheme(): "light" | "dark" {
    return useColorScheme() === "light" ? "light" : "dark";
}

export function useColors() {
    return useScheme() === "light" ? day : night;
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 8, md: 14, lg: 20, pill: 999 };
export const touch = 52;
