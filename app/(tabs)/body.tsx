import { useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { BodyMap } from "../../components/body-map";
import { Legend } from "../../components/legend";
import { Button, Card, Loading, Screen, Segmented, T, Title, styles } from "../../components/ui";
import { api } from "../../convex/_generated/api";
import type { RegionSlug } from "../../convex/lib/model";
import { regionName } from "../../lib/format";
import { feelColor, feelStops, loadColor, loadStops } from "../../lib/heat";
import { radius, space, useColors } from "../../lib/theme";
import { useHour } from "../../lib/use-now";

type Mode = "load" | "feel";

export default function Body() {
    const router = useRouter();
    const colors = useColors();
    const now = useHour();
    const regions = useQuery(api.body.overview, { now });
    const [mode, setMode] = useState<Mode>("load");

    if (!regions) return <Loading />;

    const top = Math.max(0, ...regions.map((r) => r.load));
    const fills: Partial<Record<RegionSlug, string>> = {};
    for (const region of regions) {
        if (mode === "load" && region.load > 0 && top > 0) fills[region.slug] = loadColor(region.load / top);
        if (mode === "feel" && region.feeling) {
            fills[region.slug] = feelColor(Math.max(region.feeling.pain, region.feeling.tension) / 10);
        }
    }
    const open = (slug: RegionSlug) => router.push(`/region/${slug}`);
    const nothingYet = regions.every((r) => r.load === 0 && !r.feeling);

    return (
        <Screen>
            <Title>Body</Title>
            <Segmented
                options={[
                    { key: "load", label: "Training Load" },
                    { key: "feel", label: "How It Feels" },
                ]}
                value={mode}
                onChange={setMode}
            />

            <BodyMap fills={fills} onPress={open} />

            {mode === "load" ? (
                <Legend
                    stops={loadStops}
                    low="Light"
                    high="Heavy"
                    note="Last 7 days, compared with your most-trained region."
                />
            ) : (
                <Legend
                    stops={feelStops}
                    low="Good"
                    high="Bad"
                    note="Your latest log for each region, using the worse of pain and tension."
                />
            )}

            {nothingYet ? (
                <T tone="ink2">
                    Finish a session or log how a region feels and the map fills in. Tap any region for details.
                </T>
            ) : null}

            <Button label="Log how something feels" kind="secondary" onPress={() => router.push("/feel")} />

            <Card style={{ gap: 0, paddingVertical: space.xs }}>
                {regions.map((region, index) => (
                    <Pressable
                        key={region.slug}
                        accessibilityRole="button"
                        onPress={() => open(region.slug)}
                        style={({ pressed }) => [
                            local.item,
                            index > 0 && { borderTopColor: colors.line, borderTopWidth: StyleSheet.hairlineWidth },
                            { opacity: pressed ? 0.6 : 1 },
                        ]}
                    >
                        <View style={[local.dot, { backgroundColor: fills[region.slug] ?? colors.raised }]} />
                        <T style={styles.grow}>{regionName(region.slug)}</T>
                        <T size="caption" tone={region.feeling?.care ? "danger" : "ink3"}>
                            {mode === "load"
                                ? region.load > 0
                                    ? `${Math.round((region.load / top) * 100)}%`
                                    : "Not trained"
                                : region.feeling
                                  ? `Pain ${region.feeling.pain} · Tension ${region.feeling.tension}`
                                  : "Not logged"}
                        </T>
                    </Pressable>
                ))}
            </Card>
        </Screen>
    );
}

const local = StyleSheet.create({
    item: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 48 },
    dot: { width: 12, height: 12, borderRadius: radius.pill },
});
