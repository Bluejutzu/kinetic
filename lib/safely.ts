export function safely<T>(run: () => T): T | undefined {
    try {
        return run();
    } catch {
        return undefined;
    }
}
