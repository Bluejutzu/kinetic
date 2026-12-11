import { useEffect, useState } from "react";

export function useNow(intervalMs = 1000, enabled = true) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        if (!enabled) return;
        const id = setInterval(() => setNow(Date.now()), intervalMs);
        return () => clearInterval(id);
    }, [intervalMs, enabled]);
    return now;
}

export function useHour() {
    const now = useNow(60_000);
    return Math.ceil(now / 3_600_000) * 3_600_000;
}

export function stamp() {
    return Date.now();
}
