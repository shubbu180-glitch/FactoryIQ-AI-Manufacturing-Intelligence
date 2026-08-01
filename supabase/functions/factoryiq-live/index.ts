import "jsr:@supabase/functions-js/edge-runtime.d.ts";

let cachedHtml: string | null = null;
let cachedAt = 0;
const CACHE_MS = 5 * 60 * 1000;
const RELEASE = Deno.env.get("FACTORYIQ_RELEASE_NAME") ?? "factoryiq-hightech-v3";

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function loadHtml(): Promise<string> {
  if (cachedHtml && Date.now() - cachedAt < CACHE_MS) return cachedHtml;
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) throw new Error("Missing Supabase runtime configuration");

  const endpoint = new URL("/rest/v1/frontend_release_assets", url);
  endpoint.searchParams.set("release", `eq.${RELEASE}`);
  endpoint.searchParams.set("select", "asset_index,content");
  endpoint.searchParams.set("order", "asset_index.asc");

  const response = await fetch(endpoint, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
  });
  if (!response.ok) throw new Error(`Release fetch failed (${response.status})`);

  const rows = await response.json() as Array<{ asset_index: number; content: string }>;
  const encoded = rows.sort((a, b) => a.asset_index - b.asset_index).map((row) => row.content).join("");
  const compressed = base64ToBytes(encoded);
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
  const html = await new Response(stream).text();
  if (!html.toLowerCase().includes("<!doctype html")) throw new Error("Invalid release payload");

  cachedHtml = html;
  cachedAt = Date.now();
  return html;
}

Deno.serve(async (req) => {
  if (!["GET", "HEAD"].includes(req.method)) {
    return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  try {
    const html = await loadHtml();
    return new Response(req.method === "HEAD" ? null : html, {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "public, max-age=60, s-maxage=300",
        "x-content-type-options": "nosniff",
        "referrer-policy": "strict-origin-when-cross-origin",
      },
    });
  } catch (error) {
    console.error(error);
    return new Response("FactoryIQ release unavailable", { status: 503, headers: { "cache-control": "no-store" } });
  }
});
