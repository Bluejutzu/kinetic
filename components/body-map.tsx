import * as Haptics from "expo-haptics";
import { useRef, useState } from "react";
import { StyleSheet, Text, View, type GestureResponderEvent } from "react-native";
import Svg, { Path } from "react-native-svg";

import type { RegionSlug } from "../convex/lib/model";
import { back, front, outline, viewBox, type Shape } from "../lib/body-shapes";
import { regionName } from "../lib/format";
import { radius, space, useColors } from "../lib/theme";
import { T } from "./ui";

const drawing = { width: 724, height: 1448 };
const reach = 150;

function nearest(shapes: Shape[], x: number, y: number) {
    let best: RegionSlug | null = null;
    let gap = reach * reach;
    for (const shape of shapes) {
        if (!shape.region) continue;
        const dx = shape.center[0] - x;
        const dy = shape.center[1] - y;
        if (dx * dx + dy * dy < gap) {
            gap = dx * dx + dy * dy;
            best = shape.region;
        }
    }
    return best;
}

function Figure({
    side,
    size,
    fills,
    selected,
    onPress,
}: {
    side: "front" | "back";
    size: number;
    fills: Partial<Record<RegionSlug, string>>;
    selected?: RegionSlug;
    onPress?: (region: RegionSlug) => void;
}) {
    const colors = useColors();
    const shapes = side === "front" ? front : back;
    const left = side === "front" ? 0 : drawing.width;
    const box = { width: size / 2, height: size };
    const [hover, setHover] = useState<{ region: RegionSlug | null; x: number; y: number } | null>(null);
    const scrubbing = useRef(false);
    const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
    const start = useRef({ x: 0, y: 0 });
    const last = useRef<RegionSlug | null>(null);

    const pick = (event: GestureResponderEvent) => {
        const { locationX, locationY } = event.nativeEvent;
        const region = nearest(
            shapes,
            left + (locationX / box.width) * drawing.width,
            (locationY / box.height) * drawing.height,
        );
        return { region, x: locationX, y: locationY };
    };

    const show = (spot: ReturnType<typeof pick>) => {
        if (spot.region !== last.current) {
            last.current = spot.region;
            if (spot.region) void Haptics.selectionAsync().catch(() => undefined);
        }
        setHover(spot);
    };

    const stop = () => {
        if (hold.current) clearTimeout(hold.current);
        hold.current = null;
        scrubbing.current = false;
        last.current = null;
        setHover(null);
    };

    const lit = hover?.region ?? selected;

    return (
        <View
            style={box}
            onStartShouldSetResponder={() => !!onPress}
            onResponderTerminationRequest={() => !scrubbing.current}
            onResponderGrant={(event) => {
                const spot = pick(event);
                start.current = { x: spot.x, y: spot.y };
                hold.current = setTimeout(() => {
                    scrubbing.current = true;
                    show(spot);
                }, 250);
            }}
            onResponderMove={(event) => {
                if (scrubbing.current) return show(pick(event));
                const dx = event.nativeEvent.locationX - start.current.x;
                const dy = event.nativeEvent.locationY - start.current.y;
                if (dx * dx + dy * dy > 100 && hold.current) {
                    clearTimeout(hold.current);
                    hold.current = null;
                }
            }}
            onResponderRelease={(event) => {
                const region = scrubbing.current ? last.current : hold.current ? pick(event).region : null;
                stop();
                if (region && onPress) onPress(region);
            }}
            onResponderTerminate={stop}
        >
            <Svg
                viewBox={side === "front" ? viewBox.front : viewBox.back}
                width="100%"
                height="100%"
                pointerEvents="none"
            >
                {shapes.map((shape, index) => (
                    <Path
                        key={index}
                        d={shape.d}
                        fill={shape.region ? (fills[shape.region] ?? colors.raised) : colors.panel}
                        stroke={shape.region && shape.region === lit ? colors.ink : "none"}
                        strokeWidth={shape.region && shape.region === lit ? 6 : 0}
                        strokeLinejoin="round"
                    />
                ))}
                <Path
                    d={side === "front" ? outline.front : outline.back}
                    fill="none"
                    stroke={colors.line}
                    strokeWidth={3}
                />
            </Svg>
            {hover?.region ? (
                <View
                    pointerEvents="none"
                    style={[
                        local.tag,
                        { backgroundColor: colors.ink, left: hover.x - 60, top: Math.max(0, hover.y - 64) },
                    ]}
                >
                    <Text style={[local.tagText, { color: colors.bg }]} numberOfLines={1}>
                        {regionName(hover.region)}
                    </Text>
                </View>
            ) : null}
        </View>
    );
}

export function BodyMap({
    fills,
    selected,
    onPress,
    size = 340,
}: {
    fills: Partial<Record<RegionSlug, string>>;
    selected?: RegionSlug;
    onPress?: (region: RegionSlug) => void;
    size?: number;
}) {
    return (
        <View style={{ gap: space.xs }}>
            <View
                style={local.row}
                accessibilityLabel="Body map. Use the list below to choose a region."
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
            >
                {(["front", "back"] as const).map((side) => (
                    <View key={side} style={local.side}>
                        <Figure side={side} size={size} fills={fills} selected={selected} onPress={onPress} />
                        <T size="caption" tone="ink3">
                            {side === "front" ? "Front" : "Back"}
                        </T>
                    </View>
                ))}
            </View>
            {onPress ? (
                <T size="caption" tone="ink3" style={{ textAlign: "center" }}>
                    Tap a region, or press and slide to find one
                </T>
            ) : null}
        </View>
    );
}

const local = StyleSheet.create({
    row: { flexDirection: "row", justifyContent: "space-evenly" },
    side: { alignItems: "center", gap: space.xs },
    tag: {
        position: "absolute",
        width: 120,
        minHeight: 32,
        borderRadius: radius.pill,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: space.sm,
    },
    tagText: { fontSize: 15, fontWeight: "700" },
});
