import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

export function Ring({
    progress,
    color,
    track,
    size = 260,
    stroke = 18,
    children,
}: {
    progress: number;
    color: string;
    track: string;
    size?: number;
    stroke?: number;
    children?: ReactNode;
}) {
    const r = (size - stroke) / 2;
    const length = 2 * Math.PI * r;
    const shown = Math.min(1, Math.max(0, progress));
    return (
        <View style={{ width: size, height: size }}>
            <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
                <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
                <Circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    stroke={color}
                    strokeWidth={stroke}
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={`${length} ${length}`}
                    strokeDashoffset={length * (1 - shown)}
                />
            </Svg>
            <View style={[StyleSheet.absoluteFill, local.center]}>{children}</View>
        </View>
    );
}

const local = StyleSheet.create({ center: { alignItems: "center", justifyContent: "center" } });
