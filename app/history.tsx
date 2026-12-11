import { usePaginatedQuery } from "convex/react";
import { Stack, useRouter } from "expo-router";
import { Pressable, View } from "react-native";

import { Button, Card, Empty, Loading, Screen, T, styles } from "../components/ui";
import { api } from "../convex/_generated/api";
import { day, minutes } from "../lib/format";

export default function History() {
    const router = useRouter();
    const { results, status, loadMore } = usePaginatedQuery(api.sessions.history, {}, { initialNumItems: 20 });

    if (status === "LoadingFirstPage") return <Loading />;

    return (
        <>
            <Stack.Screen options={{ title: "History" }} />
            <Screen header>
                {results.length === 0 ? (
                    <Empty title="No sessions yet" note="Finished sessions show up here." />
                ) : (
                    results.map((row) => (
                        <Pressable
                            key={row._id}
                            accessibilityRole="button"
                            onPress={() => router.push(row.endedAt ? `/summary/${row._id}` : `/session/${row._id}`)}
                        >
                            {({ pressed }) => (
                                <Card style={{ opacity: pressed ? 0.7 : 1 }}>
                                    <View style={styles.row}>
                                        <T weight="600" style={styles.grow}>
                                            {day(row.startedAt)}
                                        </T>
                                        <T size="caption" tone={row.endedAt ? "ink3" : "accent"}>
                                            {row.endedAt ? minutes(row.endedAt - row.startedAt) : "In progress"}
                                        </T>
                                    </View>
                                    <T size="caption" tone="ink2">
                                        {row.exerciseCount} exercises · {row.setCount} sets
                                    </T>
                                </Card>
                            )}
                        </Pressable>
                    ))
                )}
                {status === "CanLoadMore" ? (
                    <Button label="Load more" kind="secondary" onPress={() => loadMore(20)} />
                ) : null}
            </Screen>
        </>
    );
}
