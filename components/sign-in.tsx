import { useSSO } from "@clerk/expo";
import { makeRedirectUri } from "expo-auth-session";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { space } from "../lib/theme";
import { Button, Screen, T } from "./ui";

export function SignIn() {
    const { startSSOFlow } = useSSO();
    const [pending, setPending] = useState(false);
    const [problem, setProblem] = useState<string | null>(null);

    async function withDiscord() {
        setPending(true);
        setProblem(null);
        try {
            const { createdSessionId, setActive } = await startSSOFlow({
                strategy: "oauth_discord",
                redirectUrl: makeRedirectUri({ scheme: "kinetic", path: "callback" }),
            });
            if (createdSessionId) await setActive?.({ session: createdSessionId });
            else setProblem("Use the Discord account you already sign in to Blight with.");
        } catch {
            setProblem("Sign-in didn't finish. Try again.");
        } finally {
            setPending(false);
        }
    }

    return (
        <Screen scroll={false}>
            <View style={local.hero}>
                <T size="display">Kinetic</T>
                <T tone="ink2">Short sessions for stronger, calmer joints.</T>
            </View>
            <View style={local.actions}>
                {problem ? <T tone="danger">{problem}</T> : null}
                <Button label="Continue with Discord" onPress={() => void withDiscord()} busy={pending} />
            </View>
        </Screen>
    );
}

const local = StyleSheet.create({
    hero: { flex: 1, justifyContent: "center", gap: space.sm },
    actions: { gap: space.md },
});
