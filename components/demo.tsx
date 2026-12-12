import { openBrowserAsync } from "expo-web-browser";
import { useEffect } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import Animated, {
    cancelAnimation,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withTiming,
} from "react-native-reanimated";

import { demos, videoSearch } from "../lib/demos";
import { radius, space, useColors } from "../lib/theme";
import { Icon, T, styles } from "./ui";

export function Demo({ slug, name }: { slug: string; name: string }) {
    const colors = useColors();
    const frames = demos[slug];
    const reduceMotion = useReducedMotion();
    const finish = useSharedValue(0);

    useEffect(() => {
        if (!frames || reduceMotion) return;
        finish.set(
            withRepeat(
                withSequence(
                    withDelay(900, withTiming(1, { duration: 350 })),
                    withDelay(900, withTiming(0, { duration: 350 })),
                ),
                -1,
            ),
        );
        return () => cancelAnimation(finish);
    }, [frames, reduceMotion, finish]);

    const finishStyle = useAnimatedStyle(() => ({ opacity: finish.get() }));

    return (
        <View style={{ gap: space.sm }}>
            {frames ? (
                reduceMotion ? (
                    <View style={styles.row}>
                        {frames.map((frame, i) => (
                            <View key={i} style={[styles.grow, { gap: space.xs }]}>
                                <Image source={frame} style={local.frame} resizeMode="cover" />
                                <T size="caption" tone="ink2">
                                    {i === 0 ? "Start" : "Finish"}
                                </T>
                            </View>
                        ))}
                    </View>
                ) : (
                    <View
                        style={local.frame}
                        accessible
                        accessibilityRole="image"
                        accessibilityLabel={`${name}, moving between the start and finish positions`}
                    >
                        <Image source={frames[0]} style={StyleSheet.absoluteFill} resizeMode="cover" />
                        <Animated.Image
                            source={frames[1]}
                            style={[StyleSheet.absoluteFill, finishStyle]}
                            resizeMode="cover"
                        />
                    </View>
                )
            ) : null}
            <Pressable
                accessibilityRole="link"
                onPress={() => void openBrowserAsync(videoSearch(name)).catch(() => undefined)}
                style={({ pressed }) => [local.video, { backgroundColor: colors.raised, opacity: pressed ? 0.7 : 1 }]}
            >
                <Icon name="play.rectangle.fill" size={20} color={colors.danger} />
                <T size="headline" style={styles.grow}>
                    Watch a video
                </T>
                <Icon name="arrow.up.right" size={14} color={colors.ink3} />
            </Pressable>
        </View>
    );
}

const local = StyleSheet.create({
    frame: { width: "100%", aspectRatio: 1.5, borderRadius: radius.md, overflow: "hidden", borderCurve: "continuous" },
    video: {
        flexDirection: "row",
        alignItems: "center",
        gap: space.md,
        minHeight: 48,
        paddingHorizontal: space.lg,
        borderRadius: radius.md,
    },
});
