import { mkdir, writeFile } from "node:fs/promises";

const users = { full: "preview-full", empty: "preview-empty" } as const;

async function run(fn: string, args: object, user?: string) {
    const quote = (value: object) => JSON.stringify(value).replaceAll('"', "'");
    const cmd = ["bunx", "convex", "run", fn, quote(args)];
    if (user) cmd.push("--identity", quote({ subject: user, issuer: "preview" }));
    const proc = Bun.spawn(cmd, { stdout: "pipe", stderr: "pipe" });
    const [out, err] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text()]);
    if ((await proc.exited) !== 0) throw new Error(`${fn} failed: ${err.trim()}`);
    return out.trim() ? JSON.parse(out) : null;
}

async function pool<T>(jobs: (() => Promise<T>)[], size = 8) {
    const results: T[] = [];
    let next = 0;
    await Promise.all(
        Array.from({ length: size }, async () => {
            while (next < jobs.length) {
                const index = next++;
                results[index] = await jobs[index]!();
            }
        }),
    );
    return results;
}

await run("account:deleteEverything", {}, users.full);
await Bun.sleep(5000);
await run("demo:fill", { userId: users.full });

const now = Date.now();
const regions: { slug: string }[] = await run("library:regions", {}, users.full);
const exercises: { slug: string }[] = await run("library:exercises", {}, users.full);

const shared: Record<string, unknown> = { "library:regions": regions, "library:exercises": exercises };
await pool(
    exercises.map((e) => async () => {
        shared[`library:exercise|${e.slug}`] = await run("library:exercise", { slug: e.slug }, users.full);
    }),
);

await mkdir("preview/data", { recursive: true });
for (const [name, user] of Object.entries(users)) {
    const data: Record<string, unknown> = { ...shared };
    const simple: [string, object][] = [
        ["sessions:active", {}],
        ["body:overview", { now }],
        ["checkIns:list", {}],
        ["insights:today", { now }],
        ["insights:overview", { now }],
        ["templates:list", {}],
        ["settings:get", {}],
    ];
    await pool(
        simple.map(([fn, args]) => async () => {
            data[fn] = await run(fn, args, user);
        }),
    );
    await pool(
        regions.map((r) => async () => {
            data[`body:region|${r.slug}`] = await run("body:region", { region: r.slug, now }, user);
        }),
    );
    const history = await run("sessions:history", { paginationOpts: { numItems: 50, cursor: null } }, user);
    data["sessions:history"] = history.page;
    await pool(
        history.page.slice(0, 3).map((s: { _id: string }) => async () => {
            data[`sessions:get|${s._id}`] = await run("sessions:get", { sessionId: s._id }, user);
            data[`feelings:forSession|${s._id}`] = await run("feelings:forSession", { sessionId: s._id }, user);
        }),
    );
    const templates = data["templates:list"] as { _id: string }[];
    for (const t of templates) data[`templates:get|${t._id}`] = await run("templates:get", { templateId: t._id }, user);
    const list = data["checkIns:list"] as { pending: { _id: string }[] };
    for (const c of list.pending.slice(0, 3))
        data[`checkIns:one|${c._id}`] = await run("checkIns:one", { checkInId: c._id }, user);

    await writeFile(`preview/data/${name}.json`, JSON.stringify({ capturedAt: now, data }));
    console.log(`${name}: ${Object.keys(data).length} results`);
}
