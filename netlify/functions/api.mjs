// Private relay between the website and the data backend.
// Visitors and the admin page only ever talk to /api on this domain; the backend address stays on the server.
//
// Set the address in ONE of two ways:
//   1. Netlify → Site configuration → Environment variables → MLBM_BACKEND_URL = <your Apps Script web app URL>
//   2. or paste it below.
const FALLBACK_URL = 'https://script.google.com/macros/s/AKfycbyq5xH4YOiPLmUSFQv0QIPtxwN31JImsazbwnSXEbXk3d7rX6UnTJ4JrsbtH7eKRpIENQ/exec';

export default async (req) => {
  const target = process.env.MLBM_BACKEND_URL || FALLBACK_URL;
  const headers = { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
  if (req.method !== 'POST') return new Response(JSON.stringify({ ok: true }), { headers });
  if (!/^https:\/\/script\.google\.com\//.test(target)) {
    return new Response(JSON.stringify({ ok: false, error: 'The site is not connected yet.' }), { status: 503, headers });
  }
  const body = await req.text();
  if (body.length > 100000) return new Response(JSON.stringify({ ok: false, error: 'Request too large.' }), { status: 413, headers });
  try {
    const res = await fetch(target, { method: 'POST', body, headers: { 'content-type': 'text/plain;charset=utf-8' }, redirect: 'follow' });
    const text = await res.text();
    // Pass through JSON only; anything else becomes a generic error so nothing about the backend leaks.
    try { JSON.parse(text); return new Response(text, { headers }); }
    catch { return new Response(JSON.stringify({ ok: false, error: 'Something went wrong. Please try again.' }), { status: 502, headers }); }
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'Something went wrong. Please try again.' }), { status: 502, headers });
  }
};

export const config = { path: '/api' };
