import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const headers = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type",
  "access-control-allow-methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers });

  try {
    const { prefix } = await req.json();
    if (!/^[A-F0-9]{5}$/i.test(String(prefix || ""))) {
      return Response.json({ error: "prefix must be five hexadecimal characters" }, { status: 400, headers });
    }

    const response = await fetch(`https://api.pwnedpasswords.com/range/${String(prefix).toUpperCase()}`, {
      headers: { "Add-Padding": "true", "User-Agent": "FactoryIQ-Password-Check" },
    });
    if (!response.ok) throw new Error(`Password range service failed (${response.status})`);
    const text = await response.text();
    const matches = text.split(/\r?\n/).map((line) => {
      const [suffix, count] = line.split(":");
      return { suffix, count: Number(count || 0) };
    }).filter((item) => /^[A-F0-9]{35}$/i.test(item.suffix));
    return Response.json({ matches }, { headers });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Password security check failed" }, { status: 502, headers });
  }
});
