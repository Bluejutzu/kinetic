import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import type { RegionSlug } from "../convex/lib/model";
import { back, front, height, width, type Shape } from "../lib/body-shapes";
import { space, useColors } from "../lib/theme";
import { T } from "./ui";

function Figure({
    shapes,
    fills,
    selected,
    onPress,
}: {
    shapes: Shape[];
    fills: Partial<Record<RegionSlug, string>>;
    selected?: RegionSlug;
    onPress?: (region: RegionSlug) => void;
}) {
    const colors = useColors();
    return (
        <Svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%">
            {shapes.map((shape, index) => {
                const region = shape.region;
                const on = region !== null && region === selected;
                return (
                    <Path
                        key={index}
                        d={shape.d}
                        fill={region ? (fills[region] ?? colors.raised) : colors.line}
                        stroke={on ? colors.ink : colors.bg}
                        strokeWidth={on ? 2.5 : 1.5}
                        strokeLinejoin="round"
                        onPress={region && onPress ? () => onPress(region) : undefined}
                    />
                );
            })}
        </Svg>
    );
}

export function BodyMap({
    fills,
    selected,
    onPress,
    size = 320,
}: {
    fills: Partial<Record<RegionSlug, string>>;
    selected?: RegionSlug;
    onPress?: (region: RegionSlug) => void;
    size?: number;
}) {
    const figure = { height: size, aspectRatio: width / height };
    return (
        <View style={local.row}>
            {[
                { label: "Front", shapes: front },
                { label: "Back", shapes: back },
            ].map(({ label, shapes }) => (
                <View key={label} style={local.side}>
                    <View style={figure}>
                        <Figure shapes={shapes} fills={fills} selected={selected} onPress={onPress} />
                    </View>
                    <T size="caption" tone="ink3">
                        {label}
                    </T>
                </View>
            ))}
        </View>
    );
}

const local = StyleSheet.create({
    row: { flexDirection: "row", justifyContent: "space-evenly" },
    side: { alignItems: "center", gap: space.xs },
});
