import type { ReactNode } from "react";

export function ClerkProvider({ children }: { children: ReactNode }) {
    return children;
}

export function ConvexProviderWithClerk({ children }: { children: ReactNode }) {
    return children;
}

export function useAuth() {
    return {
        isLoaded: true,
        isSignedIn: true,
        signOut: () => Promise.resolve(),
        getToken: () => Promise.resolve(null),
    };
}

export function useSSO() {
    return { startSSOFlow: () => Promise.resolve({ createdSessionId: null }) };
}

export const tokenCache = undefined;
