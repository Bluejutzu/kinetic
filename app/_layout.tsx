import { ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { ConvexReactClient, useConvexAuth } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { maybeCompleteAuthSession } from "expo-web-browser";
import { useMemo, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { OfflineBanner } from "../components/offline-banner";
import { RouteError } from "../components/route-error";
import { Empty, Loading, styles } from "../components/ui";
import { UpdateBanner } from "../components/update-banner";
import { setUpReminders } from "../lib/reminders";
import { safely } from "../lib/safely";
import { useColors, useScheme } from "../lib/theme";

export { RouteError as ErrorBoundary };

safely(() => maybeCompleteAuthSession());
setUpReminders();

const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
const clerkKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
const convex = convexUrl ? safely(() => new ConvexReactClient(convexUrl, { logger: false })) : undefined;

export default function RootLayout() {
    return (
        <GestureHandlerRootView style={styles.grow}>
            <SafeAreaProvider>
                <Themed>
                    {convex && clerkKey ? (
                        <ClerkProvider publishableKey={clerkKey} tokenCache={tokenCache} telemetry={false}>
                            <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
                                <Gate />
                            </ConvexProviderWithClerk>
                        </ClerkProvider>
                    ) : (
                        <Misconfigured />
                    )}
                </Themed>
            </SafeAreaProvider>
        </GestureHandlerRootView>
    );
}

function Misconfigured() {
    const colors = useColors();
    return (
        <View style={[styles.grow, { backgroundColor: colors.bg, paddingTop: 80, paddingHorizontal: 16 }]}>
            <Empty
                title="Kinetic isn't set up"
                note="This build is missing its Convex or Clerk settings. Rebuild it with both repository variables set."
            />
        </View>
    );
}

function Themed({ children }: { children: ReactNode }) {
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
    return (
        <View style={styles.grow}>
            <Stack screenOptions={{ headerShown: true, headerBackButtonDisplayMode: "minimal" }}>
                <Stack.Protected guard={isAuthenticated}>
                    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                    <Stack.Screen
                        name="session/[id]"
                        options={{ gestureEnabled: false, headerShown: false, animation: "fade" }}
                    />
                    <Stack.Screen name="exercise/[slug]" />
                    <Stack.Screen name="summary/[id]" />
                    <Stack.Screen name="history" />
                    <Stack.Screen name="template" />
                    <Stack.Screen name="region/[slug]" />
                    <Stack.Screen name="feel" options={{ presentation: "modal", title: "How it feels" }} />
                    <Stack.Screen name="check-in" options={{ title: "Check-ins" }} />
                </Stack.Protected>
                <Stack.Protected guard={!isAuthenticated}>
                    <Stack.Screen name="sign-in" options={{ headerShown: false, animation: "fade" }} />
                </Stack.Protected>
                <Stack.Screen name="callback" options={{ headerShown: false }} />
            </Stack>
            {isLoading && (
                <View style={StyleSheet.absoluteFill}>
                    <Loading />
                </View>
            )}
            <UpdateBanner />
            <OfflineBanner />
        </View>
    );
}
