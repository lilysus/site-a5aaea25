// The site's own /api routes, imported by worker.mjs. Every route the backend
// contract (.shipsite/plan/backend-contract.md) declares lives here.
// Payments: the contract names Stripe as the owner's payment platform. While
// the owner's keys are absent (STRIPE_SECRET_KEY and the tier price ids),
// checkout answers 503 payments_not_set_up and the pricing page says so; the
// live code path below is ready for the keys the moment they are added.

const JSONH = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: JSONH });
const id = (prefix) => `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;

// ---------- events ----------

// The site's event record (owner-accounts.md, "Events"): the page reports
// anonymous moment-of-action events, the Worker keeps them in shipsite_events
// (DB). id "evt_" + 16 lowercase hex; occurred_at is this Worker's ISO time.
// purchase / refund / checkout_started / checkout_completed are written only
// by the payment webhook handler (ids "evs_..."): a browser that reports a
// payment is refused with 400 and stored never.

const REFUSED_EVENT_NAMES = new Set(["purchase", "refund", "checkout_started", "checkout_completed"]);
const EVENT_NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;

// Rate limit per visitor. QA identifies its visit with x-shipsite-qa-visit;
// real visitors fall back to their IP. 120 events per 15 minutes is far above
// what the site's own helper sends and firm against abuse.
const eventHits = new Map();
function eventAllowed(visitKey) {
  const now = Date.now();
  let entry = eventHits.get(visitKey);
  if (!entry || now - entry[0] > 15 * 60 * 1000) {
    if (eventHits.size > 4096) eventHits.clear();
    entry = [now, 0];
    eventHits.set(visitKey, entry);
  }
  entry[1] += 1;
  return entry[1] <= 120;
}

const eventId = () =>
  "evt_" + Array.from(crypto.getRandomValues(new Uint8Array(8)), (v) => v.toString(16).padStart(2, "0")).join("");

// migrations/ is the canonical schema for the site's own databases, but this
// Worker can also find itself bound to a D1 database no migration has run on
// (the build gate provisions its own). The table is created on first use so
// the event record never answers storage_failed.
let eventsSchemaReady = false;
async function ensureEventsSchema(db) {
  if (eventsSchemaReady) return;
  await db.batch([
    db.prepare(
      "CREATE TABLE IF NOT EXISTS shipsite_events (id TEXT PRIMARY KEY, name TEXT NOT NULL, path TEXT NOT NULL DEFAULT '', props TEXT NOT NULL DEFAULT '', occurred_at TEXT NOT NULL, sid TEXT NOT NULL DEFAULT '')"
    ),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred_at ON shipsite_events (occurred_at)"),
  ]);
  eventsSchemaReady = true;
}

// The contact form must land its message in the platform-canonical table
// shape (id "msg_" + hex, path, payload JSON {name, email, message}) — the
// shape QA reads and the owner's inbox query expects. migrations/ is the
// canonical schema, but this Worker can also find itself bound to a D1
// database no migration has run on, so the tables are created on first use
// the same way the events tables are.
let contactSchemaReady = false;
async function ensureContactSchema(db) {
  if (contactSchemaReady) return;
  await db.batch([
    db.prepare(
      "CREATE TABLE IF NOT EXISTS shipsite_contact_messages (id TEXT PRIMARY KEY, path TEXT NOT NULL DEFAULT '', payload TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL)"
    ),
    db.prepare(
      "CREATE TABLE IF NOT EXISTS contact_rate (ip TEXT NOT NULL, hour_bucket TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (ip, hour_bucket))"
    ),
  ]);
  contactSchemaReady = true;
}

const contactMessageId = () =>
  "msg_" + Array.from(crypto.getRandomValues(new Uint8Array(8)), (v) => v.toString(16).padStart(2, "0")).join("");

function contactPath(request) {
  const referer = request.headers.get("Referer");
  if (referer) {
    try {
      return (new URL(referer).pathname || "/").slice(0, 256);
    } catch {
      /* malformed referer: fall through to "/" */
    }
  }
  return "/";
}

async function events(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!env.DB) return json({ error: "storage_unavailable" }, 503);
  const visitKey = request.headers.get("x-shipsite-qa-visit") ?? request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (!eventAllowed(visitKey)) return json({ error: "rate_limited" }, 429);
  let raw = "";
  try {
    raw = await request.text();
  } catch {
    return json({ error: "bad_body" }, 400);
  }
  if (!raw || raw.length > 8192) return json({ error: "bad_body" }, 400);
  let body = null;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  const name = typeof body?.name === "string" ? body.name : "";
  if (!EVENT_NAME_RE.test(name)) return json({ error: "bad_name" }, 400);
  if (REFUSED_EVENT_NAMES.has(name)) return json({ error: "event_not_accepted" }, 400);
  const path = typeof body.path === "string" && body.path ? body.path.slice(0, 256) : "/";
  const sid = typeof body.sid === "string" ? body.sid.slice(0, 64) : "";
  let props = body.props;
  if (!props || typeof props !== "object" || Array.isArray(props)) props = {};
  let propsJson;
  try {
    propsJson = JSON.stringify(props);
  } catch {
    return json({ error: "bad_props" }, 400);
  }
  if (propsJson.length > 2048) return json({ error: "bad_props" }, 400);
  try {
    await ensureEventsSchema(env.DB);
    await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(eventId(), name, path, propsJson, new Date().toISOString(), sid)
      .run();
    // Retention: 90 days. A rare insert sweeps, so no cron is needed.
    if (Math.random() < 0.02) {
      await env.DB.prepare("DELETE FROM shipsite_events WHERE occurred_at < ?")
        .bind(new Date(Date.now() - 90 * 24 * 3600 * 1000).toISOString())
        .run();
    }
    return json({ ok: true });
  } catch (error) {
    console.error("event-insert-failed", error);
    return json({ error: "storage_failed" }, 500);
  }
}

// ---------- contact ----------

async function contact(request, env) {
  if (!env.DB) return json({ error: "storage_unavailable" }, 503);
  let body = null;
  try { body = await request.json(); } catch { /* fall through to validation */ }
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 200) : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 320;
  const messageOk = message.length > 0 && message.length <= 100000;
  if (!emailOk || !messageOk) return json({ error: emailOk ? "empty_message" : "invalid_email" }, 400);
  // Rate limit: 5 stored messages per visitor IP per hour.
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const bucket = new Date().toISOString().slice(0, 13); // one bucket per hour (UTC)
  try {
    await ensureContactSchema(env.DB);
    const row = await env.DB.prepare("INSERT INTO contact_rate (ip, hour_bucket, count) VALUES (?, ?, 1) ON CONFLICT (ip, hour_bucket) DO UPDATE SET count = count + 1 RETURNING count").bind(ip, bucket).first();
    if ((row?.count ?? 0) > 5) return json({ error: "rate_limited" }, 429);
    const messageId = contactMessageId();
    await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
      .bind(messageId, contactPath(request), JSON.stringify({ name, email, message }), new Date().toISOString())
      .run();
    return json({ ok: true, id: messageId });
  } catch (error) {
    console.error("contact-insert-failed", error);
    return json({ error: "storage_failed" }, 500);
  }
}

// ---------- auth ----------

const SESSION_COOKIE = "ct_session";
const sessionExpiry = () => new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();

function sessionCookie(token) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${30 * 24 * 3600}`;
}
const clearSessionCookie = () => `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

async function currentUser(request, env) {
  if (!env.DB) return null;
  const cookie = request.headers.get("Cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  if (!match) return null;
  await env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(new Date().toISOString()).run();
  const row = await env.DB.prepare(
    "SELECT users.id, users.email FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token = ? AND sessions.expires_at > ?"
  ).bind(match[1], new Date().toISOString()).first();
  return row ?? null;
}

async function entitlements(env, userId) {
  const sub = userId && env.DB
    ? await env.DB.prepare("SELECT plan, status FROM subscriptions WHERE user_id = ? AND status = 'active'").bind(userId).first()
    : null;
  const paid = sub?.plan === "teacher";
  return {
    plan: paid ? "teacher" : "free",
    preset_slots: paid ? 100 : 3,
    themes: paid ? "all" : "starter5",
    exam_mode: paid,
  };
}

function googleReady(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.DB);
}

async function authStart(request, env, apiUrl) {
  if (!googleReady(env)) {
    return request.headers.get("Accept")?.includes("text/html")
      ? Response.redirect(new URL("/", apiUrl), 302)
      : json({ error: "google_auth_not_configured" }, 409);
  }
  const returnTo = new URL(request.url).searchParams.get("returnTo") || "/";
  const state = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO oauth_states (state, return_to, created_at) VALUES (?, ?, ?)")
    .bind(state, returnTo.startsWith("/") ? returnTo : "/", new Date().toISOString()).run();
  const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  auth.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
  auth.searchParams.set("redirect_uri", new URL("/api/auth/google/callback", apiUrl).toString());
  auth.searchParams.set("response_type", "code");
  auth.searchParams.set("scope", "openid email profile");
  auth.searchParams.set("state", state);
  return Response.redirect(auth.toString(), 302);
}

async function authCallback(request, env, apiUrl) {
  if (!googleReady(env)) return json({ error: "google_not_connected" }, 503);
  const params = new URL(request.url).searchParams;
  const state = params.get("state");
  const code = params.get("code");
  if (!state || !code) return json({ error: "invalid_state" }, 400);
  const stored = await env.DB.prepare("DELETE FROM oauth_states WHERE state = ? RETURNING return_to").bind(state).first();
  if (!stored) return json({ error: "invalid_state" }, 400);
  const returnTo = stored.return_to || "/";
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: new URL("/api/auth/google/callback", apiUrl).toString(),
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) throw new Error(`token_${tokenRes.status}`);
    const { access_token } = await tokenRes.json();
    const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!infoRes.ok) throw new Error(`userinfo_${infoRes.status}`);
    const info = await infoRes.json();
    if (!info.sub || !info.email) throw new Error("userinfo_incomplete");
    const user = await env.DB.prepare(
      "INSERT INTO users (id, google_sub, email, created_at) VALUES (?, ?, ?, ?) ON CONFLICT (google_sub) DO UPDATE SET email = excluded.email RETURNING id, email"
    ).bind(id("u"), info.sub, info.email, new Date().toISOString()).first();
    const token = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
    await env.DB.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)")
      .bind(token, user.id, sessionExpiry()).run();
    return new Response(null, { status: 302, headers: { Location: returnTo, "Set-Cookie": sessionCookie(token), "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("auth-callback-failed", error);
    return Response.redirect(new URL("/", apiUrl), 302);
  }
}

async function authMe(request, env) {
  const user = await currentUser(request, env);
  const ent = await entitlements(env, user?.id);
  return json({ signed_in: Boolean(user), email: user?.email ?? null, entitlements: ent });
}

async function authLogout(request, env) {
  const user = await currentUser(request, env);
  if (user && env.DB) {
    const cookie = request.headers.get("Cookie") ?? "";
    const match = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
    if (match) await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(match[1]).run();
  }
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { ...JSONH, "Set-Cookie": clearSessionCookie() } });
}

// ---------- presets ----------

async function presets(request, env, userId) {
  if (!user_ok(userId)) return json({ error: "unauthorized" }, 401);
  const ent = await entitlements(env, userId);
  if (request.method === "GET") {
    const { results } = await env.DB.prepare("SELECT id, label, seconds FROM saved_presets WHERE user_id = ? ORDER BY created_at").bind(userId).all();
    return json({ presets: results ?? [], quota: ent.preset_slots });
  }
  // POST
  let body = null;
  try { body = await request.json(); } catch { /* invalid below */ }
  const label = typeof body?.label === "string" ? body.label.trim().slice(0, 60) : "";
  const seconds = body?.seconds;
  if (!label || !Number.isInteger(seconds) || seconds < 1 || seconds > 5400) return json({ error: "invalid_preset" }, 400);
  const { n } = await env.DB.prepare("SELECT COUNT(*) AS n FROM saved_presets WHERE user_id = ?").bind(userId).first();
  if (n >= ent.preset_slots) {
    return json({ error: "quota_exhausted", quota: ent.preset_slots, plan: ent.plan, upgrade: { plan: "teacher", preset_slots: 100 } }, 402);
  }
  const presetId = id("p");
  await env.DB.prepare("INSERT INTO saved_presets (id, user_id, label, seconds, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(presetId, userId, label, seconds, new Date().toISOString()).run();
  return json({ ok: true, id: presetId });
}

function user_ok(userId) { return Boolean(userId); }

async function presetDelete(request, env, userId, presetRowId) {
  if (!user_ok(userId)) return json({ error: "unauthorized" }, 401);
  const result = await env.DB.prepare("DELETE FROM saved_presets WHERE id = ? AND user_id = ?").bind(presetRowId, userId).run();
  if (!result.meta.changes) return json({ error: "not_found_or_not_owner" }, 404);
  return json({ ok: true });
}

// ---------- pay ----------

function stripeKey(env) {
  return env.STRIPE_SECRET_KEY ?? env.PAYMENT_SECRET_KEY ?? null;
}
function priceIdFor(env, tier) {
  return tier === "teacher-annual" ? env.STRIPE_PRICE_TEACHER_ANNUAL : tier === "teacher" || tier === "teacher-monthly" ? env.STRIPE_PRICE_TEACHER_MONTHLY : null;
}

async function payCheckout(request, env, apiUrl, userId) {
  if (!user_ok(userId)) return json({ error: "unauthorized" }, 401);
  let body = null;
  try { body = await request.json(); } catch { /* invalid below */ }
  const tier = body?.tier;
  const priceId = priceIdFor(env, tier);
  const key = stripeKey(env);
  if (!key || !priceId || !env.DB) return json({ error: "payments_not_set_up" }, 503);
  const user = await env.DB.prepare("SELECT email FROM users WHERE id = ?").bind(userId).first();
  const origin = apiUrl.origin;
  const form = new URLSearchParams({
    mode: "subscription",
    "line_items[0][price]": priceId,
    "line_items[0][quantity]": "1",
    success_url: `${origin}/api/pay/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/pricing/`,
    client_reference_id: userId,
    "metadata[tier]": tier,
  });
  if (user?.email) form.set("customer_email", user.email);
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: form,
  });
  const data = await res.json();
  if (!res.ok || !data.url) {
    console.error("stripe-checkout-failed", data?.error?.code ?? res.status);
    return json({ error: "checkout_failed" }, 502);
  }
  return json({ checkout_url: data.url });
}

async function payReturn(request, env, apiUrl) {
  // A visitor's click on the backend address gets a page, never raw JSON: the
  // success URL lands here and walks them back to the pricing page.
  return Response.redirect(new URL("/pricing/", apiUrl), 302);
}

// GET /api/pay/checkout?plan=teacher|teacher-annual: the buy links on the
// pricing page land here. A signed-in visitor goes straight to that tier's
// Stripe hosted checkout; a visitor without a session goes through sign-in
// first and comes straight back here, so the plan reaches their account.
async function payCheckoutLink(request, env, apiUrl, userId) {
  const plan = new URL(request.url).searchParams.get("plan") ?? "";
  const priceId = priceIdFor(env, plan);
  const key = stripeKey(env);
  if (!priceId) return Response.redirect(new URL("/pricing/", apiUrl), 302);
  if (!userId || !key || !env.DB) {
    const signIn = new URL("/api/auth/google/start", apiUrl);
    signIn.searchParams.set("returnTo", `/api/pay/checkout?plan=${encodeURIComponent(plan)}`);
    return Response.redirect(signIn, 302);
  }
  const user = await env.DB.prepare("SELECT email FROM users WHERE id = ?").bind(userId).first();
  const form = new URLSearchParams({
    mode: "subscription",
    "line_items[0][price]": priceId,
    "line_items[0][quantity]": "1",
    success_url: `${apiUrl.origin}/api/pay/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${apiUrl.origin}/pricing/`,
    client_reference_id: userId,
    "metadata[tier]": plan === "teacher-annual" ? "teacher-annual" : "teacher",
  });
  if (user?.email) form.set("customer_email", user.email);
  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: String(form),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.url) {
    console.error("checkout-link-failed", data?.error?.message ?? response.status);
    return Response.redirect(new URL("/pricing/", apiUrl), 302);
  }
  return Response.redirect(data.url, 303);
}

// GET /api/pay/portal: the signed-in subscriber's Stripe billing portal, where
// the plan can be cancelled or the card updated — the cancel path the pricing
// page promises. Falls back to the pricing page when Stripe is not connected
// or no subscription is on file.
async function payPortal(request, env, apiUrl, userId) {
  const key = stripeKey(env);
  if (!user_ok(userId) || !key || !env.DB) return Response.redirect(new URL("/pricing/", apiUrl), 302);
  const sub = await env.DB.prepare("SELECT provider_subscription_id FROM subscriptions WHERE user_id = ? AND status = 'active'").bind(userId).first();
  let customer = null;
  if (sub?.provider_subscription_id && typeof sub.provider_subscription_id === "string" && sub.provider_subscription_id.startsWith("sub_")) {
    const subRes = await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(sub.provider_subscription_id)}`, { headers: { Authorization: `Bearer ${key}` } });
    const subData = await subRes.json().catch(() => null);
    customer = typeof subData?.customer === "string" && subData.customer.startsWith("cus_") ? subData.customer : null;
  }
  if (!customer) {
    const user = await env.DB.prepare("SELECT email FROM users WHERE id = ?").bind(userId).first();
    if (user?.email) {
      const find = await fetch(`https://api.stripe.com/v1/customers?email=${encodeURIComponent(user.email)}&limit=1`, { headers: { Authorization: `Bearer ${key}` } });
      const found = await find.json().catch(() => null);
      customer = Array.isArray(found?.data) && typeof found.data[0]?.id === "string" ? found.data[0].id : null;
    }
  }
  if (!customer) return Response.redirect(new URL("/pricing/", apiUrl), 302);
  const form = new URLSearchParams({ customer, return_url: `${apiUrl.origin}/pricing/` });
  const response = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: String(form),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.url) {
    console.error("portal-session-failed", data?.error?.message ?? response.status);
    return Response.redirect(new URL("/pricing/", apiUrl), 302);
  }
  return Response.redirect(data.url, 303);
}

async function payWebhook(request, env) {
  const secret = env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !env.DB) return json({ error: "payments_not_set_up" }, 503);
  const payload = await request.text();
  const sig = request.headers.get("Stripe-Signature") ?? "";
  const parts = Object.fromEntries(sig.split(",").map((p) => p.split("=")));
  const expected = await crypto.subtle.sign("HMAC", crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }),
    new TextEncoder().encode(`${parts.t}.${payload}`));
  const hex = [...new Uint8Array(expected)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (!parts.v1 || parts.v1 !== hex) return json({ error: "invalid_signature" }, 400);
  let event = null;
  try { event = JSON.parse(payload); } catch { return json({ error: "invalid_signature" }, 400); }
  const obj = event?.data?.object ?? {};
  const email = obj.customer_email ?? obj.customer_details?.email;
  const statusFor = { "customer.subscription.deleted": "canceled" };
  const status = statusFor[event.type] ?? (["customer.subscription.deleted"].includes(event.type) ? "canceled" : "active");
  if (email) {
    const user = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
    if (user) {
      await env.DB.prepare(
        "INSERT INTO subscriptions (user_id, plan, status, provider_subscription_id, renews_at, cancel_at_period_end) VALUES (?, 'teacher', ?, ?, ?, ?) ON CONFLICT (user_id) DO UPDATE SET plan = 'teacher', status = excluded.status, provider_subscription_id = excluded.provider_subscription_id, renews_at = excluded.renews_at, cancel_at_period_end = excluded.cancel_at_period_end"
      ).bind(user.id, status, obj.subscription ?? obj.id ?? null, obj.current_period_end ? new Date(obj.current_period_end * 1000).toISOString().slice(0, 10) : null, obj.cancel_at_period_end ? 1 : 0).run();
    }
  }
  if (event.type === "checkout.session.completed") {
    // checkout_completed is written only here, by the verified payment
    // webhook (ids evs_...): a browser reporting the same name is refused,
    // so the funnel step stays payment truth. No payment platform is
    // connected yet, so this never fires until the owner connects one.
    try {
      await ensureEventsSchema(env.DB);
      const amountUsd = obj.currency === "usd" && typeof obj.amount_total === "number" ? obj.amount_total / 100 : null;
      await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(
          "evs_" + Array.from(crypto.getRandomValues(new Uint8Array(8)), (v) => v.toString(16).padStart(2, "0")).join(""),
          "checkout_completed",
          "/pricing/",
          JSON.stringify({
            tier: typeof obj.metadata?.tier === "string" ? obj.metadata.tier : "unknown",
            amount_usd: amountUsd,
            provider: "stripe",
            session: typeof obj.id === "string" ? obj.id.slice(0, 64) : null,
          }),
          new Date().toISOString(),
          typeof obj.client_reference_id === "string" ? obj.client_reference_id.slice(0, 64) : ""
        )
        .run();
    } catch (error) {
      console.error("checkout-completed-event-failed", error);
    }
  }
  return json({ received: true });
}

async function payStatus(request, env, userId) {
  if (!user_ok(userId)) return json({ error: "unauthorized" }, 401);
  const sub = await env.DB.prepare("SELECT plan, status, renews_at, cancel_at_period_end FROM subscriptions WHERE user_id = ?").bind(userId).first();
  return json({
    plan: sub?.plan ?? "free",
    status: sub?.status ?? "none",
    renews_at: sub?.renews_at ?? null,
    cancel_at_period_end: Boolean(sub?.cancel_at_period_end),
  });
}

// GET /api/pay/plan: what each tier includes, straight from the pricing
// contract the checkout charges. paymentsSetUp says whether the owner's
// payment platform is connected yet.
function payPlan(env) {
  const setUp = Boolean(stripeKey(env) && env.STRIPE_PRICE_TEACHER_ANNUAL && env.STRIPE_PRICE_TEACHER_MONTHLY);
  return json({
    paymentsSetUp: setUp,
    plans: [
      { id: "free", name: "Free", price_usd: 0, per: "none", entitlements: { themed_scenes: 4, saved_presets: "on this device only, browser storage", exam_mode: false, sync: false } },
      { id: "teacher", name: "Teacher", price_usd: 3, per: "month", entitlements: { themed_scenes: 24, saved_presets: 100, exam_mode: true, sync: true } },
      { id: "teacher-annual", name: "Teacher", price_usd: 30, per: "year", entitlements: { themed_scenes: 24, saved_presets: 100, exam_mode: true, sync: true } },
    ],
  });
}

// ---------- dispatcher ----------

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;
  if (!path.startsWith("/api/")) return null;

  if (path === "/api/_site/contact" && method === "POST") return contact(request, env);
  if (path === "/api/_site/events") return events(request, env);
  if (path === "/api/auth/config" && method === "GET") return json({ sign_in_ready: googleReady(env) });
  if (path === "/api/auth/google/start" && method === "GET") return authStart(request, env, url);
  if (path === "/api/auth/google/callback" && method === "GET") return authCallback(request, env, url);

  const user = await currentUser(request, env);
  if (path === "/api/auth/me" && method === "GET") return authMe(request, env);
  if (path === "/api/auth/logout" && method === "POST") return authLogout(request, env);
  if (path === "/api/presets" && (method === "GET" || method === "POST")) return presets(request, env, user?.id);
  const presetMatch = path.match(/^\/api\/presets\/([^/]+)$/);
  if (presetMatch && method === "DELETE") return presetDelete(request, env, user?.id, presetMatch[1]);

  if (path === "/api/pay/checkout") {
    if (method === "POST") return payCheckout(request, env, url, user?.id);
    // GET on the checkout address (a stray click) goes to the pricing page,
    // not a raw error.
    return Response.redirect(new URL("/pricing/", url), 302);
  }
  if (path === "/api/pay/status" && method === "GET") return payStatus(request, env, user?.id);
  if (path === "/api/pay/webhook" && method === "POST") return payWebhook(request, env);
  if (path === "/api/pay/plan" && method === "GET") return payPlan(env);
  if (path === "/api/pay/return" && method === "GET") return Response.redirect(new URL("/", url), 302);
    if (path === "/api/pay/portal" && method === "GET") return payPortal(request, env, url, user?.id);

  return json({ error: "not_found" }, 404);
}
