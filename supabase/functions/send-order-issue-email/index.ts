// Supabase Edge Function: sends the "problem with your order" email the Admin panel's Orders
// section triggers (src/orders.js's sendOrderIssueEmail). Uses Resend's HTTP API — the same
// account/domain (z0ne.store) already verified and used for this project's auth emails over
// Resend SMTP (see pack-site-support notes). Deploy with the Supabase dashboard's Edge Functions
// editor, or `supabase functions deploy send-order-issue-email` from the CLI.
//
// Required secret (set once, never in client code or this repo):
//   supabase secrets set RESEND_API_KEY=<your Resend API key>
//
// This project has no real backend, so there is no way to verify server-side that the caller is
// actually an admin — the same "demo only" limitation as every other client-side admin check
// here. This function only ever sends TO the address already on an existing account (looked up
// nowhere here — the caller supplies it), so at worst it can be used to re-send this one fixed
// template to an arbitrary address; it cannot read or change any data. Keep it that narrow if you
// extend it.

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const FROM = "Z1 Orders <noreply@z0ne.store>";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
  if (!RESEND_API_KEY) return new Response(JSON.stringify({ ok: false, error: "RESEND_API_KEY is not set" }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });

  let body: { userEmail?: string; orderId?: string; errorMessage?: string };
  try { body = await req.json(); } catch { return new Response(JSON.stringify({ ok: false, error: "Invalid JSON" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } }); }

  const userEmail = (body.userEmail || "").trim();
  const orderId = (body.orderId || "").trim().slice(0, 40);
  const errorMessage = (body.errorMessage || "").trim().slice(0, 2000);
  if (!EMAIL_RE.test(userEmail)) return new Response(JSON.stringify({ ok: false, error: "No valid email for this account" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
  if (!orderId || !errorMessage) return new Response(JSON.stringify({ ok: false, error: "orderId and errorMessage are required" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });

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
