import { patchFactoryIqRelease } from "../lib/patch-release.js";

const DEFAULT_RELEASE_URL =
  "https://asidiepmmbatndifzfzo.supabase.co/functions/v1/factoryiq-live";

function publicOrigin(req) {
  const forwarded = String(req.headers["x-forwarded-proto"] || "https")
    .split(",")[0]
    .trim();
  const host = String(req.headers.host || "localhost:3000");
  return new URL(`${forwarded}://${host}`);
}

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).send("Method not allowed");
  }

  const releaseUrl = process.env.FACTORYIQ_RELEASE_URL || DEFAULT_RELEASE_URL;

  try {
    const upstream = await fetch(new URL(releaseUrl), {
      headers: { accept: "text/html" },
      signal: AbortSignal.timeout(15_000),
    });
    const source = await upstream.text();

    if (!upstream.ok || !source.toLowerCase().includes("<!doctype html")) {
      console.error("Invalid release response", upstream.status);
      return res.status(502).send("FactoryIQ release is temporarily unavailable");
    }

    const mlGateway = new URL("/api/ml", publicOrigin(req)).toString();
    const html = patchFactoryIqRelease(source, { mlUrl: mlGateway });
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    return req.method === "HEAD" ? res.status(200).end() : res.status(200).send(html);
  } catch (error) {
    console.error("FactoryIQ release proxy failed", error);
    return res.status(502).send("FactoryIQ is temporarily unavailable");
  }
}
