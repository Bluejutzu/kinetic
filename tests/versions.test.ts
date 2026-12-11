import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

function version(name: string) {
    return JSON.parse(readFileSync(`node_modules/${name}/package.json`, "utf8")).version as string;
}

test("react-dom matches react, or the app crashes on launch", () => {
    expect(version("react-dom")).toBe(version("react"));
});

test("react-dom/client loads", () => {
    expect(() => require("react-dom/client")).not.toThrow();
});
