import { ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { ConvexReactClient, useConvexAuth } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { maybeCompleteAuthSession } from "expo-web-browser";
import { useMemo } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { SignIn } from "../components/sign-in";
import { Loading, styles } from "../components/ui";
import { useColors, useScheme } from "../lib/theme";

maybeCompleteAuthSession();

const convex = new ConvexReactClient(process.env.EXPO_PUBLIC_CONVEX_URL!, { logger: false });

export default function RootLayout() {
    return (
        <GestureHandlerRootView style={styles.grow}>
            <SafeAreaProvider>
                <ClerkProvider
                    publishableKey={process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!}
                    tokenCache={tokenCache}
                    telemetry={false}
                >
                    <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
                        <Themed>
                            <Gate />
                        </Themed>
                    </ConvexProviderWithClerk>
                </ClerkProvider>
            </SafeAreaProvider>
        </GestureHandlerRootView>
    );
}

function Themed({ children }: { children: React.ReactNode }) {
    const colors = useColors();
    const dark = useScheme() === "dark";
    const theme = useMemo(() => {
        const base = dark ? DarkTheme : DefaultTheme;
        return {
            ...base,
            colors: {
                ...base.colors,
                background: colors.bg,
                card: colors.panel,
                border: colors.line,
                text: colors.ink,
                primary: colors.accent,
            },
        };
    }, [dark, colors]);
    return <ThemeProvider value={theme}>{children}</ThemeProvider>;
}

function Gate() {
    const { isLoading, isAuthenticated } = useConvexAuth();
    if (isLoading) return <Loading />;
    if (!isAuthenticated) return <SignIn />;
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
        </Stack>
    );
}
