import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { patchFactoryIqRelease } from "../lib/patch-release.js";

const supabaseUrl = process.env.FACTORYIQ_SUPABASE_URL;
const publishableKey = process.env.FACTORYIQ_SUPABASE_PUBLISHABLE_KEY;
const release = process.env.FACTORYIQ_RELEASE_NAME || "factoryiq-hightech-v3";
const output = resolve(process.argv[2] || "public/index.html");

if (!supabaseUrl || !publishableKey) {
  console.error("Set FACTORYIQ_SUPABASE_URL and FACTORYIQ_SUPABASE_PUBLISHABLE_KEY first.");
  process.exit(1);
}

const endpoint = new URL("/rest/v1/frontend_release_assets", supabaseUrl);
endpoint.searchParams.set("release", `eq.${release}`);
endpoint.searchParams.set("select", "asset_index,content");
endpoint.searchParams.set("order", "asset_index.asc");

const response = await fetch(endpoint, {
  headers: { apikey: publishableKey },
  signal: AbortSignal.timeout(20_000),
});
if (!response.ok) {
  throw new Error(`Release export failed (${response.status}): ${await response.text()}`);
}

const chunks = await response.json();
if (!Array.isArray(chunks) || chunks.length === 0) throw new Error("Release has no stored chunks");
const encoded = chunks.sort((a, b) => a.asset_index - b.asset_index).map((row) => row.content).join("");
let html = gunzipSync(Buffer.from(encoded, "base64")).toString("utf8");
if (!html.toLowerCase().includes("<!doctype html")) throw new Error("Decompressed release is not HTML");

html = patchFactoryIqRelease(html, { mlUrl: "/api/ml" });

await mkdir(dirname(output), { recursive: true });
await writeFile(output, html, "utf8");
console.log(`Exported ${release} to ${output} (${Buffer.byteLength(html)} bytes)`);
