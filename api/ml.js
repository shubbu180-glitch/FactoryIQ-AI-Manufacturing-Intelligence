const DEFAULT_SUPABASE_URL = "https://asidiepmmbatndifzfzo.supabase.co";
const DEFAULT_PUBLISHABLE_KEY = "sb_publishable_f9rwQZP58LOPciUI_CGwBw_mTv365Cm";
const DEFAULT_UPSTREAM_ML = "https://factoryiq-python-ml.vercel.app/api/predict";

const buckets = new Map();
const RATE_LIMIT = 60;
const WINDOW_MS = 60_000;

function json(res, status, body) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.status(status).send(JSON.stringify(body));
}

function allowRequest(req) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown")
    .split(",")[0]
    .trim();
  const now = Date.now();
  const bucket = buckets.get(ip);
  if (!bucket || now - bucket.startedAt >= WINDOW_MS) {
    buckets.set(ip, { startedAt: now, count: 1 });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= RATE_LIMIT;
}

async function authenticate(req) {
  const supabaseUrl = process.env.FACTORYIQ_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const key = process.env.FACTORYIQ_SUPABASE_PUBLISHABLE_KEY || DEFAULT_PUBLISHABLE_KEY;
  const authorization = String(req.headers.authorization || "");
  if (!authorization.startsWith("Bearer ")) {
    throw Object.assign(new Error("Missing authentication token"), { status: 401 });
  }

  const userResponse = await fetch(new URL("/auth/v1/user", supabaseUrl), {
    headers: { apikey: key, Authorization: authorization },
    signal: AbortSignal.timeout(10_000),
  });
  if (!userResponse.ok) {
    throw Object.assign(new Error("Invalid or expired session"), { status: 401 });
  }

  const user = await userResponse.json();
  const role = user.app_metadata?.role;
  if (!user.id || !["admin", "employee"].includes(role)) {
    throw Object.assign(new Error("FactoryIQ access is not assigned"), { status: 403 });
  }

  const profileUrl = new URL("/rest/v1/profiles", supabaseUrl);
  profileUrl.searchParams.set("id", `eq.${user.id}`);
  profileUrl.searchParams.set("select", "is_active");
  const profileResponse = await fetch(profileUrl, {
    headers: { apikey: key, Authorization: authorization },
    signal: AbortSignal.timeout(10_000),
  });
  const profiles = profileResponse.ok ? await profileResponse.json() : [];
  if (!profiles[0]?.is_active) {
    throw Object.assign(new Error("FactoryIQ profile is inactive"), { status: 403 });
  }

  return { id: user.id, email: user.email, role, authorization };
}

function number(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function assistantAnswer(question, context = {}) {
  const q = String(question || "").toLowerCase();
  const machines = Array.isArray(context.machines) ? context.machines.slice(0, 100) : [];
  const inventory = Array.isArray(context.inventory) ? context.inventory.slice(0, 100) : [];
  const alerts = Array.isArray(context.alerts) ? context.alerts.slice(0, 200) : [];
  const workOrders = Array.isArray(context.work_orders) ? context.work_orders.slice(0, 200) : [];
  const oee = Array.isArray(context.oee) ? context.oee.slice(0, 200) : [];

  if (/machine|failure|risk|attention|health|temperature|vibration/.test(q)) {
    if (!machines.length) return "No machine snapshot is available yet.";
    const ranked = [...machines].sort((a, b) => {
      const scoreA = (100 - number(a.health_score, 100)) + Math.max(0, number(a.temperature) - 78) * 1.4 + Math.max(0, number(a.vibration) - 4) * 8;
      const scoreB = (100 - number(b.health_score, 100)) + Math.max(0, number(b.temperature) - 78) * 1.4 + Math.max(0, number(b.vibration) - 4) * 8;
      return scoreB - scoreA;
    });
    const machine = ranked[0];
    const urgent = number(machine.health_score) < 70 || number(machine.temperature) > 90 || number(machine.vibration) > 6;
    return `${machine.code || machine.name || "The highest-risk machine"} needs the most attention because health is ${number(machine.health_score)}%, temperature is ${number(machine.temperature)} °C, vibration is ${number(machine.vibration)}. ${urgent ? "Plan an immediate inspection and create a high-priority work order." : "Continue enhanced monitoring and inspect it at the next planned stop."}`;
  }

  if (/inventory|stock|material|reorder|supplier/.test(q)) {
    const low = inventory.filter((item) => number(item.current_stock) < number(item.reorder_level));
    if (!low.length) return "No tracked material is below its reorder level.";
    return `Low-stock materials: ${low.map((item) => `${item.material_name} (${number(item.current_stock)} ${item.unit || "units"}; reorder level ${number(item.reorder_level)})`).join("; ")}.`;
  }

  if (/oee|availability|performance|quality/.test(q)) {
    if (!oee.length) return "No OEE records are available for the selected period.";
    const average = (key) => oee.reduce((sum, row) => sum + number(row[key]), 0) / oee.length;
    return `Average OEE is ${average("oee_pct").toFixed(1)}%, with ${average("availability_pct").toFixed(1)}% availability, ${average("performance_pct").toFixed(1)}% performance, and ${average("quality_pct").toFixed(1)}% quality.`;
  }

  if (/maintenance|work order|technician|pending/.test(q)) {
    const open = workOrders.filter((row) => !["completed", "cancelled"].includes(row.status));
    const critical = open.filter((row) => row.priority === "critical");
    return `There are ${open.length} open maintenance work orders, including ${critical.length} critical order${critical.length === 1 ? "" : "s"}.`;
  }

  if (/alert|warning|critical/.test(q)) {
    const active = alerts.filter((row) => !row.is_resolved);
    const critical = active.filter((row) => row.severity === "critical");
    return `There are ${active.length} active alerts, including ${critical.length} critical alert${critical.length === 1 ? "" : "s"}.`;
  }

  return `Factory snapshot: ${machines.length} machines, ${alerts.filter((row) => !row.is_resolved).length} active alerts, ${workOrders.filter((row) => !["completed", "cancelled"].includes(row.status)).length} open work orders, and ${inventory.filter((item) => number(item.current_stock) < number(item.reorder_level)).length} low-stock materials.`;
}

async function proxyUpstream(req, res, body, user) {
  const upstreamUrl = process.env.FACTORYIQ_UPSTREAM_ML_URL || DEFAULT_UPSTREAM_ML;
  const response = await fetch(new URL(upstreamUrl), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: user.authorization,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25_000),
  });
  const text = await response.text();
  res.setHeader("Content-Type", response.headers.get("content-type") || "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.status(response.status).send(text);
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  if (req.method === "OPTIONS") return res.status(204).end();

  if (!allowRequest(req)) return json(res, 429, { ok: false, error: "Rate limit exceeded" });

  const upstreamUrl = process.env.FACTORYIQ_UPSTREAM_ML_URL || DEFAULT_UPSTREAM_ML;
  if (req.method === "GET") {
    try {
      const response = await fetch(new URL(upstreamUrl), { signal: AbortSignal.timeout(10_000) });
      const text = await response.text();
      res.setHeader("Content-Type", response.headers.get("content-type") || "application/json");
      res.setHeader("Cache-Control", "no-store");
      return res.status(response.status).send(text);
    } catch (error) {
      return json(res, 502, { ok: false, error: "Upstream ML service is unavailable" });
    }
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST, OPTIONS");
    return json(res, 405, { ok: false, error: "Method not allowed" });
  }

  try {
    const user = await authenticate(req);
    const body = req.body && typeof req.body === "object" ? req.body : JSON.parse(req.body || "{}");
    if (body.type === "assistant") {
      const answer = assistantAnswer(body.question, body.context);
      return json(res, 200, {
        ok: true,
        type: "assistant",
        model_source: "factory_context_rules",
        model_version: "factoryiq-assistant-2026.08.01",
        user_role: user.role,
        result: { answer },
      });
    }
    return await proxyUpstream(req, res, body, user);
  } catch (error) {
    const status = Number(error.status) || 400;
    return json(res, status, { ok: false, error: error.message || "Request failed" });
  }
}
