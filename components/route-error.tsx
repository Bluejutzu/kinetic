import type { ErrorBoundaryProps } from "expo-router";
import { router } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";

import { space, useColors } from "../lib/theme";
import { Button, Empty, Screen, T } from "./ui";

export function RouteError({ error, retry }: ErrorBoundaryProps) {
    const colors = useColors();
    return (
        <View style={[local.page, { backgroundColor: colors.bg }]}>
            <ScrollView contentContainerStyle={local.body}>
                <T size="display">Something went wrong</T>
                <T tone="ink2">Your data is safe. Try again, or go back to Today.</T>
                <T size="caption" tone="ink3">
                    {error.message}
                </T>
            </ScrollView>
            <View style={local.actions}>
                <Button label="Try again" onPress={() => void retry().catch(() => undefined)} />
                <Button
                    label="Go to Today"
                    kind="secondary"
                    onPress={() => {
                        try {
                            router.replace("/");
                        } catch {
                            void retry().catch(() => undefined);
                        }
                    }}
                />
            </View>
        </View>
    );
}

export function Gone() {
    return (
        <Screen header>
            <Empty title="Session not found" note="It may have been deleted." />
            <Button label="Go to Today" kind="secondary" onPress={() => router.replace("/")} />
        </Screen>
    );
}

const local = StyleSheet.create({
    page: { flex: 1, paddingTop: 80, paddingHorizontal: space.lg, paddingBottom: 48 },
    body: { gap: space.md },
    actions: { gap: space.md },
});
