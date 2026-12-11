import type { ReactNode } from "react";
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
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { radius, space, touch, useColors } from "../lib/theme";

type Tone = "ink" | "ink2" | "ink3" | "accent" | "warn" | "danger" | "onAccent";
type Size = "caption" | "body" | "title" | "display";

const sizes: Record<Size, TextStyle> = {
    caption: { fontSize: 13, lineHeight: 18 },
    body: { fontSize: 16, lineHeight: 22 },
    title: { fontSize: 20, lineHeight: 26, fontWeight: "600" },
    display: { fontSize: 32, lineHeight: 38, fontWeight: "700", letterSpacing: -0.5 },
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
    const padding = {
        paddingTop: header ? space.lg : insets.top + space.lg,
        paddingHorizontal: space.lg,
        paddingBottom: space.xxl + (header ? insets.bottom : 0),
    };
    if (!scroll) {
        return <View style={[styles.grow, padding, { backgroundColor: colors.bg }]}>{children}</View>;
    }
    return (
        <ScrollView
            style={{ backgroundColor: colors.bg }}
            contentContainerStyle={[padding, styles.stack]}
            contentInsetAdjustmentBehavior="never"
        >
            {children}
        </ScrollView>
    );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
    const colors = useColors();
    return (
        <View style={[styles.card, { backgroundColor: colors.panel, borderColor: colors.line }, style]}>
            {children}
        </View>
    );
}

export function Button({
    label,
    onPress,
    kind = "primary",
    disabled,
    busy,
}: {
    label: string;
    onPress: () => void;
    kind?: "primary" | "secondary" | "danger";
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
            style={({ pressed }) => [
                styles.button,
                { backgroundColor: background, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
            ]}
        >
            {busy ? (
                <ActivityIndicator color={colors[tone]} />
            ) : (
                <T tone={tone} weight="600">
                    {label}
                </T>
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
            style={[
                styles.chip,
                { backgroundColor: on ? colors.accent : colors.raised, borderColor: on ? colors.accent : colors.line },
            ]}
        >
            <T size="caption" tone={on ? "onAccent" : "ink2"} weight="600">
                {label}
            </T>
        </Pressable>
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
        <View style={[styles.notice, { borderColor: colors[tone], backgroundColor: colors.panel }]}>
            <T tone={tone} weight="600">
                {title}
            </T>
            <T size="caption" tone="ink2">
                {children}
            </T>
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
    const button = (label: string, next: number) => (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label === "−" ? "Less" : "More"}
            onPress={() => onChange(Math.min(max, Math.max(min, next)))}
            style={({ pressed }) => [styles.stepButton, { backgroundColor: colors.raised, opacity: pressed ? 0.7 : 1 }]}
        >
            <T size="title">{label}</T>
        </Pressable>
    );
    return (
        <View style={styles.row}>
            {button("−", value - step)}
            <View style={[styles.grow, styles.center]}>
                <T size="display">{value}</T>
                {unit ? (
                    <T size="caption" tone="ink3">
                        {unit}
                    </T>
                ) : null}
            </View>
            {button("+", value + step)}
        </View>
    );
}

export function Loading() {
    const colors = useColors();
    return (
        <View style={[styles.grow, styles.center, { backgroundColor: colors.bg }]}>
            <ActivityIndicator color={colors.ink2} />
        </View>
    );
}

export function Empty({ title, note }: { title: string; note: string }) {
    return (
        <Card style={styles.empty}>
            <T size="title">{title}</T>
            <T tone="ink2">{note}</T>
        </Card>
    );
}

export const styles = StyleSheet.create({
    grow: { flex: 1 },
    center: { alignItems: "center", justifyContent: "center" },
    stack: { gap: space.lg },
    row: { flexDirection: "row", alignItems: "center", gap: space.sm },
    wrap: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
    card: { borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, padding: space.lg, gap: space.sm },
    button: {
        minHeight: touch,
        borderRadius: radius.md,
        paddingHorizontal: space.xl,
        alignItems: "center",
        justifyContent: "center",
    },
    chip: {
        minHeight: 40,
        borderRadius: radius.pill,
        borderWidth: StyleSheet.hairlineWidth,
        paddingHorizontal: space.lg,
        justifyContent: "center",
    },
    notice: { borderRadius: radius.md, borderLeftWidth: 3, padding: space.md, gap: space.xs },
    empty: { gap: space.sm, paddingVertical: space.xl },
    bar: { height: 6, borderRadius: radius.pill, overflow: "hidden", flex: 1 },
    barFill: { height: "100%", borderRadius: radius.pill },
    stepButton: {
        width: touch + 8,
        height: touch + 8,
        borderRadius: radius.md,
        alignItems: "center",
        justifyContent: "center",
    },
});
