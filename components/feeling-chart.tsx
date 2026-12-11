import { useState } from "react";
import { Pressable, StyleSheet, View, type GestureResponderEvent } from "react-native";
import Svg, { Circle, Line, Polyline, Text as SvgText } from "react-native-svg";

import { day } from "../lib/format";
import { space, useColors, useScheme } from "../lib/theme";
import { T, styles } from "./ui";

type Point = { loggedAt: number; pain: number; tension: number; strength: number };
type Key = "pain" | "tension" | "strength";

const series: { key: Key; label: string; light: string; dark: string }[] = [
    { key: "pain", label: "Pain", light: "#257de0", dark: "#338ced" },
    { key: "tension", label: "Tension", light: "#f47230", dark: "#e76624" },
    { key: "strength", label: "Strength", light: "#00b894", dark: "#00a888" },
];

const height = 180;
const pad = { left: 22, right: 64, top: 10, bottom: 22 };

function spread(values: number[], gap: number) {
    const order = values.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value);
    for (let i = 1; i < order.length; i++) {
        const prev = order[i - 1]!;
        const item = order[i]!;
        if (item.value - prev.value < gap) item.value = prev.value + gap;
    }
    const out = [...values];
    for (const { value, index } of order) out[index] = value;
    return out;
}

export function FeelingChart({
    from,
    to,
    points,
    sessions,
}: {
    from: number;
    to: number;
    points: Point[];
    sessions: number[];
}) {
    const colors = useColors();
    const dark = useScheme() === "dark";
    const [width, setWidth] = useState(0);
    const [picked, setPicked] = useState<number | null>(null);
    const sorted = [...points].sort((a, b) => a.loggedAt - b.loggedAt);
    const plotWidth = Math.max(1, width - pad.left - pad.right);
    const x = (time: number) => pad.left + ((time - from) / Math.max(1, to - from)) * plotWidth;
    const y = (value: number) => pad.top + (1 - value / 10) * (height - pad.top - pad.bottom);
    const active = sorted[picked ?? sorted.length - 1];
    const color = (s: (typeof series)[number]) => (dark ? s.dark : s.light);

    function pick(event: GestureResponderEvent) {
        if (!sorted.length) return;
        const at = event.nativeEvent.locationX;
        let best = 0;
        sorted.forEach((point, index) => {
            if (Math.abs(x(point.loggedAt) - at) < Math.abs(x(sorted[best]!.loggedAt) - at)) best = index;
        });
        setPicked(best);
    }

    const last = sorted.at(-1);
    const labelY = last
        ? spread(
              series.map((s) => y(last[s.key])),
              13,
          )
        : [];

    return (
        <View style={{ gap: space.sm }}>
            <View style={styles.wrap}>
                {series.map((s) => (
                    <View key={s.key} style={local.legend}>
                        <View style={[local.swatch, { backgroundColor: color(s) }]} />
                        <T size="caption" tone="ink2">
                            {s.label}
                        </T>
                    </View>
                ))}
                <View style={local.legend}>
                    <View style={[local.tick, { backgroundColor: colors.ink3 }]} />
                    <T size="caption" tone="ink2">
                        Session
                    </T>
                </View>
            </View>

            <T size="caption" tone="ink2">
                {active
                    ? `${day(active.loggedAt)} · Pain ${active.pain} · Tension ${active.tension} · Strength ${active.strength}`
                    : "No logs in this window yet."}
            </T>

            <Pressable
                accessibilityRole="adjustable"
                accessibilityLabel="Feeling scores over time. Tap to see a day's values."
                onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
                onPress={pick}
                style={{ height }}
            >
                {width > 0 ? (
                    <Svg width={width} height={height}>
                        {[0, 5, 10].map((value) => (
                            <Line
                                key={value}
                                x1={pad.left}
                                x2={pad.left + plotWidth}
                                y1={y(value)}
                                y2={y(value)}
                                stroke={colors.line}
                                strokeWidth={1}
                            />
                        ))}
                        {[0, 5, 10].map((value) => (
                            <SvgText
                                key={`l${value}`}
                                x={pad.left - 6}
                                y={y(value) + 4}
                                fontSize={11}
                                fill={colors.ink3}
                                textAnchor="end"
                            >
                                {value}
                            </SvgText>
                        ))}
                        {sessions.map((time) => (
                            <Line
                                key={`s${time}`}
                                x1={x(time)}
                                x2={x(time)}
                                y1={y(0)}
                                y2={y(0) - 8}
                                stroke={colors.ink3}
                                strokeWidth={2}
                                strokeLinecap="round"
                            />
                        ))}
                        {active ? (
                            <Line
                                x1={x(active.loggedAt)}
                                x2={x(active.loggedAt)}
                                y1={y(10)}
                                y2={y(0)}
                                stroke={colors.ink3}
                                strokeWidth={1}
                                strokeDasharray="3 3"
                            />
                        ) : null}
                        {series.map((s) => (
                            <Polyline
                                key={s.key}
                                points={sorted.map((p) => `${x(p.loggedAt)},${y(p[s.key])}`).join(" ")}
                                fill="none"
                                stroke={color(s)}
                                strokeWidth={2}
                                strokeLinejoin="round"
                                strokeLinecap="round"
                            />
                        ))}
                        {series.map((s) =>
                            sorted.map((p) => (
                                <Circle
                                    key={`${s.key}${p.loggedAt}`}
                                    cx={x(p.loggedAt)}
                                    cy={y(p[s.key])}
                                    r={4}
                                    fill={color(s)}
                                    stroke={colors.panel}
                                    strokeWidth={2}
                                />
                            )),
                        )}
                        {last
                            ? series.map((s, i) => (
                                  <SvgText
                                      key={`end${s.key}`}
                                      x={x(last.loggedAt) + 8}
                                      y={(labelY[i] ?? 0) + 4}
                                      fontSize={11}
                                      fill={colors.ink2}
                                  >
                                      {s.label}
                                  </SvgText>
                              ))
                            : null}
                        <SvgText x={pad.left} y={height - 4} fontSize={11} fill={colors.ink3}>
                            {day(from)}
                        </SvgText>
                        <SvgText
                            x={pad.left + plotWidth}
                            y={height - 4}
                            fontSize={11}
                            fill={colors.ink3}
                            textAnchor="end"
                        >
                            Today
                        </SvgText>
                    </Svg>
                ) : null}
            </Pressable>
        </View>
    );
}

const local = StyleSheet.create({
    legend: { flexDirection: "row", alignItems: "center", gap: space.xs, marginRight: space.sm },
    swatch: { width: 14, height: 3, borderRadius: 2 },
    tick: { width: 2, height: 10, borderRadius: 1 },
});
