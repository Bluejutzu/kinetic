import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import Animated, { FadeOut, ZoomIn } from "react-native-reanimated";

import { numerals, workoutColors } from "../../lib/theme";
import { useNow } from "../../lib/use-now";

const seconds = 3;

export function Countdown({ color, title, onDone }: { color: string; title: string; onDone: () => void }) {
    const [startedAt] = useState(() => Date.now());
    const now = useNow(100);
    const left = seconds - Math.floor((now - startedAt) / 1000);
    const last = useRef(left + 1);
    const finished = left <= 0;

    useEffect(() => {
        if (left === last.current) return;
        last.current = left;
        const style = left > 0 ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Heavy;
        void Haptics.impactAsync(style).catch(() => undefined);
    }, [left]);

    useEffect(() => {
        if (!finished) return;
        const id = setTimeout(onDone, 450);
        return () => clearTimeout(id);
    }, [finished, onDone]);

    return (
        <Animated.View exiting={FadeOut.duration(200)} style={[StyleSheet.absoluteFill, local.wrap]}>
            <Pressable
                style={[StyleSheet.absoluteFill, local.wrap]}
                onPress={onDone}
                accessibilityRole="button"
                accessibilityLabel="Skip countdown"
            >
                <Text style={local.title} numberOfLines={2}>
                    {title}
                </Text>
                <Animated.Text
                    key={left}
                    entering={ZoomIn.springify().damping(14)}
                    style={[numerals, local.number, { color }]}
                    accessibilityLiveRegion="assertive"
                >
                    {finished ? "Go" : left}
                </Animated.Text>
                <Text style={local.hint}>Tap to skip</Text>
            </Pressable>
        </Animated.View>
    );
}

const local = StyleSheet.create({
    wrap: { backgroundColor: workoutColors.bg, alignItems: "center", justifyContent: "center", gap: 24 },
    title: { color: workoutColors.ink2, fontSize: 22, fontWeight: "600", textAlign: "center", paddingHorizontal: 32 },
    number: { fontSize: 180, lineHeight: 200 },
    hint: { color: workoutColors.ink3, fontSize: 15, position: "absolute", bottom: 64 },
});
