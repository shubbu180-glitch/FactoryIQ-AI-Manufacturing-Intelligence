const base = new URL(process.env.FACTORYIQ_BASE_URL || "http://localhost:3000");

async function check(path, predicate, label) {
  const url = new URL(path, base);
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  const text = await response.text();
  if (!response.ok || !predicate(text, response)) {
    throw new Error(`${label} failed: ${response.status} ${text.slice(0, 200)}`);
  }
  console.log(`PASS: ${label}`);
}

await check("/", (text) => /FactoryIQ/i.test(text) && /<!doctype html/i.test(text), "frontend release");
await check("/health", (text) => JSON.parse(text).ok === true, "dependency health");
await check("/api/ml", (text) => JSON.parse(text).ok === true, "ML metadata endpoint");
console.log("FactoryIQ public smoke checks passed.");
