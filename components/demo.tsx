import { openBrowserAsync } from "expo-web-browser";
import { useEffect, useState } from "react";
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
import { WebView } from "react-native-webview";

import { demos } from "../lib/demos";
import { videos } from "../lib/videos";
import { radius, space, useColors } from "../lib/theme";
import { Icon, T, styles } from "./ui";

const embed = "https://www.youtube-nocookie.com/embed/";

function Video({ id, channel, name }: { id: string; channel: string; name: string }) {
    const colors = useColors();
    const [playing, setPlaying] = useState(false);
    const watch = `https://www.youtube.com/watch?v=${id}`;

    return (
        <View style={{ gap: space.xs }}>
            <View style={[local.player, { backgroundColor: colors.panel }]}>
                {playing ? (
                    <WebView
                        source={{
                            uri: `${embed}${id}?playsinline=1&autoplay=1&rel=0`,
                            headers: { Referer: "https://com.bluejutzu.kinetic" },
                        }}
                        style={local.web}
                        allowsInlineMediaPlayback
                        allowsFullscreenVideo
                        mediaPlaybackRequiresUserAction={false}
                        onShouldStartLoadWithRequest={(request) => {
                            if (!request.isTopFrame || request.url.startsWith(embed)) return true;
                            void openBrowserAsync(request.url).catch(() => undefined);
                            return false;
                        }}
                    />
                ) : (
                    <Pressable
                        onPress={() => setPlaying(true)}
                        accessibilityRole="button"
                        accessibilityLabel={`Play a video on how to do ${name}`}
                        style={({ pressed }) => [StyleSheet.absoluteFill, local.center, { opacity: pressed ? 0.8 : 1 }]}
                    >
                        <Image
                            source={{ uri: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` }}
                            style={StyleSheet.absoluteFill}
                            resizeMode="cover"
                        />
                        <View style={local.play}>
                            <Icon name="play.fill" size={26} color="#ffffff" />
                        </View>
                    </Pressable>
                )}
            </View>
            <View style={styles.row}>
                <T size="caption" tone="ink3" style={styles.grow}>
                    Video by {channel}
                </T>
                <Pressable
                    accessibilityRole="link"
                    hitSlop={10}
                    onPress={() => void openBrowserAsync(watch).catch(() => undefined)}
                >
                    <T size="caption" tone="accent">
                        Open in YouTube
                    </T>
                </Pressable>
            </View>
        </View>
    );
}

export function Demo({ slug, name }: { slug: string; name: string }) {
    const frames = demos[slug];
    const video = videos[slug];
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
        <View style={{ gap: space.md }}>
            {video ? <Video id={video.id} channel={video.channel} name={name} /> : null}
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
        </View>
    );
}

const local = StyleSheet.create({
    frame: { width: "100%", aspectRatio: 1.5, borderRadius: radius.md, overflow: "hidden", borderCurve: "continuous" },
    player: {
        width: "100%",
        aspectRatio: 16 / 9,
        borderRadius: radius.md,
        overflow: "hidden",
        borderCurve: "continuous",
    },
    web: { flex: 1, backgroundColor: "#000000" },
    center: { alignItems: "center", justifyContent: "center" },
    play: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: "rgba(0,0,0,0.6)",
        alignItems: "center",
        justifyContent: "center",
    },
});
