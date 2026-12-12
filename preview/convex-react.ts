import { getFunctionName, type FunctionReference } from "convex/server";
import type { ReactNode } from "react";

import empty from "./data/empty.json";
import full from "./data/full.json";

type Snapshot = { capturedAt: number; data: Record<string, unknown> };

const keyArgs = ["region", "slug", "sessionId", "templateId", "checkInId"];

function pick() {
    const asked = new URLSearchParams(globalThis.location?.search ?? "").get("data");
    if (asked) globalThis.sessionStorage?.setItem("preview-data", asked);
    return (globalThis.sessionStorage?.getItem("preview-data") ?? asked) === "empty" ? empty : full;
}

function shift(value: unknown, from: number, by: number): unknown {
    if (typeof value === "number")
        return value > from - 400 * 86_400_000 && value < from + 60 * 86_400_000 ? value + by : value;
    if (Array.isArray(value)) return value.map((v) => shift(v, from, by));
    if (value && typeof value === "object") {
        return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shift(v, from, by)]));
    }
    return value;
}

const snapshot = pick() as Snapshot;
const data = shift(snapshot.data, snapshot.capturedAt, Date.now() - snapshot.capturedAt) as Record<string, unknown>;

function lookup(ref: FunctionReference<"query">, args: Record<string, unknown> | "skip" | undefined) {
    if (args === "skip") return undefined;
    const name = getFunctionName(ref);
    const key = keyArgs.find((k) => args && typeof args[k] === "string");
    const id = key && args ? `${name}|${String(args[key])}` : name;
    return id in data ? data[id] : null;
}

export function useQuery(ref: FunctionReference<"query">, args?: Record<string, unknown> | "skip") {
    return lookup(ref, args);
}

export function usePaginatedQuery(ref: FunctionReference<"query">) {
    return { results: (lookup(ref, {}) as unknown[]) ?? [], status: "Exhausted", isLoading: false, loadMore() {} };
}

function noop() {
    const run = () => Promise.resolve(null);
    run.withOptimisticUpdate = () => run;
    return run;
}

export const useMutation = noop;
export const useAction = noop;

export function useConvexAuth() {
    return { isLoading: false, isAuthenticated: true };
}

export function useConvexConnectionState() {
    return {
        hasInflightRequests: false,
        isWebSocketConnected: true,
        timeOfOldestInflightRequest: null,
        hasEverConnected: true,
        connectionCount: 1,
        connectionRetries: 0,
        inflightMutations: 0,
        inflightActions: 0,
    };
}

export class ConvexReactClient {
    url = "preview";
}

export function ConvexProvider({ children }: { children: ReactNode }) {
    return children;
}
