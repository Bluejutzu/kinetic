function channels(hex: string) {
    const n = Number.parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
}

function mix(a: string, b: string, t: number) {
    const from = channels(a);
    const to = channels(b);
    const out = from.map((value, i) => Math.round(value + ((to[i] ?? 0) - value) * t));
    return `#${out.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

function scale(stops: readonly [string, string, string], t: number) {
    const clamped = Math.min(1, Math.max(0, t));
    return clamped < 0.5 ? mix(stops[0], stops[1], clamped * 2) : mix(stops[1], stops[2], (clamped - 0.5) * 2);
}

export const loadStops = ["#3d7ea6", "#e3b448", "#e4533a"] as const;
export const feelStops = ["#58b368", "#e3b448", "#de4b3a"] as const;

export function loadColor(t: number) {
    return scale(loadStops, 0.12 + t * 0.88);
}

export function feelColor(t: number) {
    return scale(feelStops, t);
}
