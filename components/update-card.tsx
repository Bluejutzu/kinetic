import Constants from "expo-constants";
import * as Updates from "expo-updates";
import { useState } from "react";
import { View } from "react-native";

import { when } from "../lib/format";
import { fetchUpdate, restartApp } from "../lib/updates";
import { Button, Card, T, styles } from "./ui";

const results = {
    none: "You're on the latest version.",
    failed: "Couldn't reach the update server. Check your connection and try again.",
    off: "Updates are off in development builds.",
    new: "",
} as const;

export function UpdateCard() {
    const { currentlyRunning, isChecking, isDownloading, isUpdatePending } = Updates.useUpdates();
    const [result, setResult] = useState<keyof typeof results | null>(null);
    const working = isChecking || isDownloading;

    const running = currentlyRunning.isEmbeddedLaunch
        ? "The version that came with this install"
        : currentlyRunning.createdAt
          ? `Update from ${when(currentlyRunning.createdAt.getTime())}`
          : "An over-the-air update";

    return (
        <Card>
            <T size="headline">App updates</T>
            <View style={styles.row}>
                <T tone="ink2" style={styles.grow}>
                    Version
                </T>
                <T>{Constants.expoConfig?.version ?? "?"}</T>
            </View>
            <View style={styles.row}>
                <T tone="ink2" style={styles.grow}>
                    Running
                </T>
                <T style={{ flexShrink: 1, textAlign: "right" }}>{running}</T>
            </View>
            <T size="caption" tone="ink2">
                Kinetic checks for fixes each time you open it and downloads them in the background. Nothing you logged
                is touched.
            </T>
            {isUpdatePending ? (
                <Button label="Restart to update" icon="arrow.clockwise" onPress={restartApp} />
            ) : (
                <>
                    {result && result !== "new" ? (
                        <T size="subhead" tone={result === "failed" ? "danger" : "ink2"}>
                            {results[result]}
                        </T>
                    ) : null}
                    <Button
                        label={isDownloading ? "Downloading" : isChecking ? "Checking" : "Check for updates"}
                        kind="secondary"
                        busy={working}
                        onPress={() => {
                            setResult(null);
                            void fetchUpdate().then(setResult);
                        }}
                    />
                </>
            )}
        </Card>
    );
}
