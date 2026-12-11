import { useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { Button, Card, Loading, Screen, T, styles } from "../../components/ui";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { clock, report } from "../../lib/format";
import { useNow } from "../../lib/use-now";

export default function Today() {
    const router = useRouter();
    const active = useQuery(api.sessions.active);
    const templates = useQuery(api.templates.list);
    const start = useMutation(api.sessions.start);
    const [starting, setStarting] = useState<string | null>(null);
    const now = useNow(1000, Boolean(active));

    if (active === undefined || templates === undefined) return <Loading />;

    async function begin(key: string, templateId?: Id<"templates">) {
        setStarting(key);
        try {
            const sessionId = await start({ source: templateId ? "template" : "custom", templateId, plan: [] });
            router.push(`/session/${sessionId}`);
        } catch (error) {
            report(error);
        } finally {
            setStarting(null);
        }
    }

    return (
        <Screen>
            <T size="display">Today</T>

            {active ? (
                <Card>
                    <T size="title">Session in progress</T>
                    <T tone="ink2">
                        {clock(now - active.startedAt)} · {active.setCount} sets logged
                    </T>
                    <Button label="Resume" onPress={() => router.push(`/session/${active._id}`)} />
                </Card>
            ) : (
                <Card>
                    <T size="title">Suggested session</T>
                    <T tone="ink2">Suggestions arrive once there's some history to work from.</T>
                    <Button
                        label="Start an empty session"
                        onPress={() => void begin("empty")}
                        busy={starting === "empty"}
                    />
                </Card>
            )}

            <View style={styles.row}>
                <T size="title" style={styles.grow}>
                    Templates
                </T>
                <Pressable hitSlop={12} accessibilityRole="button" onPress={() => router.push("/template")}>
                    <T tone="accent" weight="600">
                        New
                    </T>
                </Pressable>
            </View>
            {templates.length === 0 ? (
                <T tone="ink2">Save a set of exercises you repeat, like a knee routine, to start it in one tap.</T>
            ) : (
                templates.map((template) => (
                    <Card key={template._id}>
                        <Pressable
                            accessibilityRole="button"
                            onPress={() => router.push({ pathname: "/template", params: { id: template._id } })}
                        >
                            <T weight="600">{template.name}</T>
                            <T size="caption" tone="ink2">
                                {template.items.length} exercises · tap to edit
                            </T>
                        </Pressable>
                        <Button
                            label="Start"
                            kind="secondary"
                            disabled={Boolean(active)}
                            busy={starting === template._id}
                            onPress={() => void begin(template._id, template._id)}
                        />
                    </Card>
                ))
            )}

            <Button label="History" kind="secondary" onPress={() => router.push("/history")} />
        </Screen>
    );
}
