import { useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { BodyMap } from "../../components/body-map";
import { Legend } from "../../components/legend";
import { Bar, Button, Card, Icon, Loading, Press, Screen, Segmented, T, Title, styles } from "../../components/ui";
import { api } from "../../convex/_generated/api";
import type { RegionSlug } from "../../convex/lib/model";
import { regionName } from "../../lib/format";
import { feelColor, feelStops, loadColor, loadStops } from "../../lib/heat";
import { space, useColors } from "../../lib/theme";
import { useHour } from "../../lib/use-now";

type Mode = "load" | "feel";

function amount(share: number) {
    return share >= 0.66 ? "Heavy" : share >= 0.33 ? "Moderate" : "Light";
}

export default function Body() {
    const router = useRouter();
    const colors = useColors();
    const now = useHour();
    const regions = useQuery(api.body.overview, { now });
    const [mode, setMode] = useState<Mode>("load");

    if (!regions) return <Loading />;

    const top = Math.max(0, ...regions.map((r) => r.load));
    const rows = regions
        .map((region) => {
            const worse = region.feeling ? Math.max(region.feeling.pain, region.feeling.tension) / 10 : 0;
            const share = mode === "load" ? (top > 0 ? region.load / top : 0) : worse;
            const has = mode === "load" ? region.load > 0 : Boolean(region.feeling);
            const fill = mode === "load" ? loadColor(share) : feelColor(worse);
            return { ...region, share, has, fill };
        })
        .sort((a, b) => Number(b.feeling?.care ?? false) - Number(a.feeling?.care ?? false) || b.share - a.share);
    const shown = rows.filter((r) => r.has);
    const rest = rows.filter((r) => !r.has);
    const fills: Partial<Record<RegionSlug, string>> = {};
    for (const row of shown) fills[row.slug] = row.fill;
    const open = (slug: RegionSlug) => router.push(`/region/${slug}`);
    const nothingYet = regions.every((r) => r.load === 0 && !r.feeling);

    return (
        <Screen>
            <Title>Body</Title>

            <BodyMap fills={fills} onPress={open} />

            <Segmented
                options={[
                    { key: "load", label: "Training Load" },
                    { key: "feel", label: "How It Feels" },
                ]}
                value={mode}
                onChange={setMode}
            />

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

            {nothingYet ? <T tone="ink2">Finish a session or log how a region feels and the map fills in.</T> : null}

            <Button label="Log how something feels" icon="plus" onPress={() => router.push("/feel")} />

            {shown.length ? (
                <Card style={local.list}>
                    {shown.map((row, index) => (
                        <Press
                            key={row.slug}
                            accessibilityRole="button"
                            onPress={() => open(row.slug)}
                            style={[
                                local.item,
                                index > 0 && { borderTopColor: colors.line, borderTopWidth: StyleSheet.hairlineWidth },
                            ]}
                        >
                            <View style={[styles.grow, { gap: space.xs }]}>
                                <View style={styles.row}>
                                    <T style={styles.grow}>{regionName(row.slug)}</T>
                                    <T size="caption" tone={row.feeling?.care ? "danger" : "ink2"} weight="600">
                                        {mode === "load"
                                            ? amount(row.share)
                                            : `Pain ${row.feeling?.pain ?? 0} · Tension ${row.feeling?.tension ?? 0}`}
                                    </T>
                                </View>
                                <Bar value={Math.max(0.04, row.share)} color={row.fill} />
                            </View>
                            <Icon name="chevron.right" size={13} color={colors.ink3} />
                        </Press>
                    ))}
                </Card>
            ) : null}

            {rest.length && !nothingYet ? (
                <Card>
                    <T size="subhead" tone="ink2">
                        {mode === "load" ? "Not trained this week" : "Not logged yet"}
                    </T>
                    <View style={styles.wrap}>
                        {rest.map((row) => (
                            <Press
                                key={row.slug}
                                accessibilityRole="button"
                                onPress={() => open(row.slug)}
                                scale={0.92}
                                style={[local.pill, { backgroundColor: colors.raised }]}
                            >
                                <T size="subhead">{regionName(row.slug)}</T>
                            </Press>
                        ))}
                    </View>
                </Card>
            ) : null}
        </Screen>
    );
}

const local = StyleSheet.create({
    list: { gap: 0, paddingVertical: space.xs },
    item: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 56, paddingVertical: space.sm },
    pill: { borderRadius: 999, paddingHorizontal: space.md, minHeight: 36, justifyContent: "center" },
});
