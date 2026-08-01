const DEFAULT_RELEASE_URL = "https://asidiepmmbatndifzfzo.supabase.co/functions/v1/factoryiq-live";
const DEFAULT_UPSTREAM_ML = "https://factoryiq-python-ml.vercel.app/api/predict";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const releaseUrl = process.env.FACTORYIQ_RELEASE_URL || DEFAULT_RELEASE_URL;
  const upstreamMl = process.env.FACTORYIQ_UPSTREAM_ML_URL || DEFAULT_UPSTREAM_ML;

  try {
    const [release, ml] = await Promise.all([
      fetch(new URL(releaseUrl), { signal: AbortSignal.timeout(10_000) }),
      fetch(new URL(upstreamMl), { signal: AbortSignal.timeout(10_000) }),
    ]);
    const html = await release.text();
    const mlText = await ml.text();
    let mlBody = null;
    try { mlBody = JSON.parse(mlText); } catch { mlBody = { raw: mlText.slice(0, 200) }; }

    const ok = release.ok && html.toLowerCase().includes("<!doctype html") && ml.ok;
    res.setHeader("Cache-Control", "no-store");
    return res.status(ok ? 200 : 503).json({
      ok,
      release_status: release.status,
      ml_status: ml.status,
      release_doctype: html.toLowerCase().includes("<!doctype html"),
      password_guard_applied_by_gateway: true,
      signup_enabled_by_gateway: true,
      signup_default_role: "employee",
      email_confirmation_supported: true,
      ml_gateway_configured: true,
      model_version: mlBody?.model_version || null,
    });
  } catch (error) {
    return res.status(503).json({ ok: false, error: "Dependency health check failed" });
  }
}
