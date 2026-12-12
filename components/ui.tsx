import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { useEffect, type ReactNode } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type TextStyle,
    type ViewStyle,
} from "react-native";
import Animated, {
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withRepeat,
    withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { safely } from "../lib/safely";
import { numerals, radius, space, touch, type, useColors } from "../lib/theme";

type Tone = "ink" | "ink2" | "ink3" | "accent" | "good" | "warn" | "danger" | "onAccent";
type Size = "caption" | "subhead" | "body" | "headline" | "title" | "display";

const sizes: Record<Size, TextStyle> = {
    caption: type.footnote,
    subhead: type.subhead,
    body: type.body,
    headline: type.headline,
    title: type.title,
    display: type.largeTitle,
};

export function T({
    children,
    tone = "ink",
    size = "body",
    weight,
    style,
}: {
    children: ReactNode;
    tone?: Tone;
    size?: Size;
    weight?: TextStyle["fontWeight"];
    style?: StyleProp<TextStyle>;
}) {
    const colors = useColors();
    return (
        <Text style={[sizes[size], { color: colors[tone] }, weight ? { fontWeight: weight } : null, style]}>
            {children}
        </Text>
    );
}

export function Icon({ name, size = 20, color }: { name: SFSymbol; size?: number; color: string }) {
    return (
        <SymbolView name={name} size={size} tintColor={color} weight="semibold" style={{ width: size, height: size }} />
    );
}

export const glassAvailable = safely(isLiquidGlassAvailable) ?? false;

export function Glass({
    children,
    style,
    tint,
    fallback,
    interactive,
    dark,
}: {
    children: ReactNode;
    style?: StyleProp<ViewStyle>;
    tint?: string;
    fallback: string;
    interactive?: boolean;
    dark?: boolean;
}) {
    if (!glassAvailable) return <View style={[style, { backgroundColor: tint ?? fallback }]}>{children}</View>;
    return (
        <GlassView
            style={[style, { overflow: "hidden" }]}
            tintColor={tint}
            isInteractive={interactive}
            colorScheme={dark ? "dark" : "auto"}
        >
            {children}
        </GlassView>
    );
}

export function Screen({
    children,
    scroll = true,
    header = false,
}: {
    children: ReactNode;
    scroll?: boolean;
    header?: boolean;
}) {
    const colors = useColors();
    const insets = useSafeAreaInsets();
    if (!scroll) {
        const padding = {
            paddingTop: header ? space.sm : insets.top + space.lg,
            paddingHorizontal: space.lg,
            paddingBottom: space.xxl + (header ? insets.bottom : 0),
        };
        return <View style={[styles.grow, padding, { backgroundColor: colors.bg }]}>{children}</View>;
    }
    return (
        <ScrollView
            style={{ backgroundColor: colors.bg }}
            contentContainerStyle={[
                styles.stack,
                { paddingTop: header ? space.sm : space.lg, paddingHorizontal: space.lg, paddingBottom: space.xxl },
            ]}
            contentInsetAdjustmentBehavior="automatic"
        >
            {children}
        </ScrollView>
    );
}

export function Title({ children, note }: { children: ReactNode; note?: ReactNode }) {
    return (
        <View style={{ gap: 2, marginBottom: space.xs }}>
            <T size="display">{children}</T>
            {note ? <T tone="ink2">{note}</T> : null}
        </View>
    );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
    const colors = useColors();
    return <View style={[styles.card, { backgroundColor: colors.panel }, style]}>{children}</View>;
}

export function Button({
    label,
    onPress,
    kind = "primary",
    icon,
    disabled,
    busy,
}: {
    label: string;
    onPress: () => void;
    kind?: "primary" | "secondary" | "danger";
    icon?: SFSymbol;
    disabled?: boolean;
    busy?: boolean;
}) {
    const colors = useColors();
    const background = kind === "primary" ? colors.accent : colors.raised;
    const tone: Tone = kind === "primary" ? "onAccent" : kind === "danger" ? "danger" : "ink";
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled || busy}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={({ pressed }) => [
                styles.button,
                { backgroundColor: background, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
            ]}
        >
            {busy ? (
                <ActivityIndicator color={colors[tone]} />
            ) : (
                <View style={styles.row}>
                    {icon ? <Icon name={icon} size={18} color={colors[tone]} /> : null}
                    <T tone={tone} size="headline">
                        {label}
                    </T>
                </View>
            )}
        </Pressable>
    );
}

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
    const colors = useColors();
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            style={({ pressed }) => [
                styles.chip,
                { backgroundColor: on ? colors.accent : colors.raised, opacity: pressed ? 0.75 : 1 },
            ]}
        >
            <T size="subhead" tone={on ? "onAccent" : "ink"} weight="600">
                {label}
            </T>
        </Pressable>
    );
}

export function Segmented<K extends string>({
    options,
    value,
    onChange,
}: {
    options: { key: K; label: string }[];
    value: K;
    onChange: (key: K) => void;
}) {
    const colors = useColors();
    return (
        <View style={[styles.segmented, { backgroundColor: colors.raised }]} accessibilityRole="tablist">
            {options.map((option) => {
                const on = option.key === value;
                return (
                    <Pressable
                        key={option.key}
                        onPress={() => onChange(option.key)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: on }}
                        style={[styles.segment, on ? { backgroundColor: colors.panel } : null]}
                    >
                        <T size="subhead" weight={on ? "600" : "500"} tone={on ? "ink" : "ink2"}>
                            {option.label}
                        </T>
                    </Pressable>
                );
            })}
        </View>
    );
}

export function Notice({
    title,
    children,
    tone = "warn",
}: {
    title: string;
    children: ReactNode;
    tone?: "warn" | "danger";
}) {
    const colors = useColors();
    return (
        <View style={[styles.notice, { backgroundColor: colors.panel }]}>
            <Icon
                name={tone === "danger" ? "cross.case.fill" : "exclamationmark.triangle.fill"}
                size={20}
                color={colors[tone]}
            />
            <View style={[styles.grow, { gap: 2 }]}>
                <T size="headline" tone={tone}>
                    {title}
                </T>
                <T size="subhead" tone="ink2">
                    {children}
                </T>
            </View>
        </View>
    );
}

export function Bar({ value, tone = "accent" }: { value: number; tone?: "accent" | "warn" | "danger" }) {
    const colors = useColors();
    return (
        <View style={[styles.bar, { backgroundColor: colors.raised }]}>
            <View
                style={[
                    styles.barFill,
                    { width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`, backgroundColor: colors[tone] },
                ]}
            />
        </View>
    );
}

export function Stepper({
    value,
    onChange,
    step,
    min = 1,
    max,
    unit,
}: {
    value: number;
    onChange: (value: number) => void;
    step: number;
    min?: number;
    max: number;
    unit?: string;
}) {
    const colors = useColors();
    const button = (symbol: SFSymbol, label: string, next: number) => (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={() => onChange(Math.min(max, Math.max(min, next)))}
            style={({ pressed }) => [styles.stepButton, { backgroundColor: colors.raised, opacity: pressed ? 0.7 : 1 }]}
        >
            <Icon name={symbol} size={22} color={colors.ink} />
        </Pressable>
    );
    return (
        <View style={styles.row}>
            {button("minus", "Less", value - step)}
            <View style={[styles.grow, styles.center]}>
                <T style={[numerals, { fontSize: 40, lineHeight: 46 }]}>{value}</T>
                {unit ? (
                    <T size="caption" tone="ink3">
                        {unit}
                    </T>
                ) : null}
            </View>
            {button("plus", "More", value + step)}
        </View>
    );
}

export function Loading() {
    const colors = useColors();
    const insets = useSafeAreaInsets();
    const still = useReducedMotion();
    const pulse = useSharedValue(1);

    useEffect(() => {
        if (!still) pulse.set(withRepeat(withTiming(0.45, { duration: 800 }), -1, true));
    }, [still, pulse]);

    const fade = useAnimatedStyle(() => ({ opacity: pulse.get() }));
    const block = { backgroundColor: colors.raised, borderRadius: radius.md, borderCurve: "continuous" } as const;

    return (
        <View
            accessible
            accessibilityLabel="Loading"
            accessibilityRole="progressbar"
            style={[styles.grow, { backgroundColor: colors.bg, paddingTop: insets.top + space.lg }]}
        >
            <Animated.View style={[{ paddingHorizontal: space.lg, gap: space.md }, fade]}>
                <View style={[block, { height: 34, width: "55%", borderRadius: radius.sm }]} />
                <View style={[block, { height: 168 }]} />
                <View style={[block, { height: 96 }]} />
                <View style={[block, { height: 96 }]} />
            </Animated.View>
        </View>
    );
}

export function Empty({ title, note }: { title: string; note: string }) {
    return (
        <View style={styles.empty}>
            <T size="title" style={{ textAlign: "center" }}>
                {title}
            </T>
            <T tone="ink2" style={{ textAlign: "center" }}>
                {note}
            </T>
        </View>
    );
}

export const styles = StyleSheet.create({
    grow: { flex: 1 },
    center: { alignItems: "center", justifyContent: "center" },
    stack: { gap: space.lg },
    row: { flexDirection: "row", alignItems: "center", gap: space.sm },
    wrap: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
    card: { borderRadius: radius.md, padding: space.lg, gap: space.sm, borderCurve: "continuous" },
    button: {
        minHeight: touch,
        borderRadius: radius.pill,
        paddingHorizontal: space.xl,
        alignItems: "center",
        justifyContent: "center",
    },
    chip: {
        minHeight: 36,
        borderRadius: radius.pill,
        paddingHorizontal: space.lg,
        justifyContent: "center",
    },
    segmented: { flexDirection: "row", borderRadius: radius.sm, padding: 2 },
    segment: {
        flex: 1,
        minHeight: 32,
        borderRadius: radius.sm - 2,
        alignItems: "center",
        justifyContent: "center",
    },
    notice: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: space.md,
        borderRadius: radius.md,
        padding: space.lg,
        borderCurve: "continuous",
    },
    empty: { gap: space.sm, paddingVertical: space.xxl, paddingHorizontal: space.xl, alignItems: "center" },
    bar: { height: 6, borderRadius: radius.pill, overflow: "hidden", flex: 1 },
    barFill: { height: "100%", borderRadius: radius.pill },
    stepButton: {
        width: touch + 6,
        height: touch + 6,
        borderRadius: radius.pill,
        alignItems: "center",
        justifyContent: "center",
    },
});
