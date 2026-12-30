// Supabase Edge Function: sends the "problem with your order" email the Admin panel's Orders
// section triggers (src/orders.js's sendOrderIssueEmail). Uses Resend's HTTP API — the same
// account/domain (z0ne.store) already verified and used for this project's auth emails over
// Resend SMTP (see pack-site-support notes). Deploy with the Supabase dashboard's Edge Functions
// editor, or `supabase functions deploy send-order-issue-email` from the CLI.
//
// Required secret (set once, never in client code or this repo):
//   supabase secrets set RESEND_API_KEY=<your Resend API key>
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically by the Supabase Edge
// Functions runtime — nothing to set for those.
//
// Security notes (this project has no real backend, so admin status itself is still a client-side
// flag — the same "demo only" limitation as every other admin check here; a real caller-is-admin
// check would need the admin account to actually sign in through Supabase Auth with a
// profiles.role = 'admin' row, which the demo admin login deliberately does not do):
//   - Origin is restricted to this project's own deployed site and artifact, not "*", so a random
//     webpage's browser JS cannot call this.
//   - The recipient must be the email of a real, already-registered Supabase Auth user (looked up
//     server-side with the service role key) — the caller cannot send this template to an
//     arbitrary address off the internet, only to one of this project's own registered accounts.
//   - The caller must also send the operator key (adminKey), which is verified here through the
//     database function admin_verify (supabase/security.sql). The public anon key alone can no
//     longer trigger an email.

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const SUPABASE_URL = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const FROM = "Z1 Orders <noreply@z0ne.store>";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const ALLOWED_ORIGINS = new Set([
  "https://mhl411.github.io",
  "https://fc-zone.com",
  "https://www.fc-zone.com",
  "https://claude.ai",
  "https://claude.site",
]);

function corsFor(req: Request) {
  const origin = req.headers.get("origin") || "";
  const allow = ALLOWED_ORIGINS.has(origin) ? origin : "null";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
}

async function isOperator(key: string): Promise<boolean> {
  if (!SUPABASE_URL || !SERVICE_KEY || !key) return false;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/admin_verify`, {
    method: "POST",
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_key: key }),
  });
  if (r.ok) return (await r.json().catch(() => false)) === true;
  if (r.status !== 404) return false;
  // security.sql not run yet: fall back to the older operator check from support.sql
  const r2 = await fetch(`${SUPABASE_URL}/rest/v1/rpc/support_op_list`, {
    method: "POST",
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_key: key }),
  });
  return r2.ok;
}

async function isRegisteredEmail(email: string): Promise<boolean> {
  if (!SUPABASE_URL || !SERVICE_KEY) return false;
  const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users?email=${encodeURIComponent(email)}`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  });
  if (!r.ok) return false;
  const data = await r.json().catch(() => null);
  const users = Array.isArray(data) ? data : data?.users;
  return Array.isArray(users) && users.some((u: { email?: string }) => (u.email || "").toLowerCase() === email.toLowerCase());
}

Deno.serve(async req => {
  const cors = corsFor(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (cors["Access-Control-Allow-Origin"] === "null") return new Response(JSON.stringify({ ok: false, error: "Origin not allowed" }), { status: 403, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
  if (!RESEND_API_KEY) return new Response(JSON.stringify({ ok: false, error: "RESEND_API_KEY is not set" }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });

  let body: { adminKey?: string; userEmail?: string; orderId?: string; errorMessage?: string };
  try { body = await req.json(); } catch { return new Response(JSON.stringify({ ok: false, error: "Invalid JSON" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } }); }

  if (!(await isOperator(String(body.adminKey || "").slice(0, 128)))) return new Response(JSON.stringify({ ok: false, error: "Not authorised" }), { status: 401, headers: { ...cors, "Content-Type": "application/json" } });
  const userEmail = (body.userEmail || "").trim();
  const orderId = (body.orderId || "").trim().slice(0, 40);
  const errorMessage = (body.errorMessage || "").trim().slice(0, 2000);
  if (!EMAIL_RE.test(userEmail)) return new Response(JSON.stringify({ ok: false, error: "No valid email for this account" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
  if (!orderId || !errorMessage) return new Response(JSON.stringify({ ok: false, error: "orderId and errorMessage are required" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });

  if (!(await isRegisteredEmail(userEmail))) {
    return new Response(JSON.stringify({ ok: false, error: "Recipient is not a registered account" }), { status: 403, headers: { ...cors, "Content-Type": "application/json" } });
  }

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:auto;padding:24px;color:#0b0f1a">
      <h2 style="margin:0 0 12px">Проблема с заказом ${escapeHtml(orderId)}</h2>
      <p style="margin:0 0 16px;line-height:1.5">${escapeHtml(errorMessage)}</p>
      <p style="margin:0;color:#667;font-size:13px">Зайдите в Z1 → Клуб → История заявок, чтобы исправить и отправить заказ заново.</p>
    </div>`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [userEmail], subject: `Проблема с заказом ${orderId}`, html }),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok) return new Response(JSON.stringify({ ok: false, error: data?.message || `Resend responded ${r.status}` }), { status: 502, headers: { ...cors, "Content-Type": "application/json" } });
  return new Response(JSON.stringify({ ok: true, id: data?.id }), { headers: { ...cors, "Content-Type": "application/json" } });
});
