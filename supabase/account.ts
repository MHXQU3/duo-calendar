// Username sign-in for the two calendars. Passwords go straight to Supabase Auth and are never stored or logged here.
const SITE = "https://mhxqu3.github.io", PAGE = SITE + "/duo-calendar/";
const URL_ = Deno.env.get("SUPABASE_URL")!;
const ADMIN = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default;
const head = { apikey: ADMIN, Authorization: "Bearer " + ADMIN, "Content-Type": "application/json" };
const cors = { "Access-Control-Allow-Origin": SITE, "Access-Control-Allow-Headers": "apikey, content-type", "Access-Control-Allow-Methods": "POST", "Vary": "Origin" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const no = (error: string, status = 400) => reply({ error }, status);

async function call(path: string, body?: unknown, method = "POST") {
  const r = await fetch(URL_ + path, { method, headers: head, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text();
  let data: any = null;
  try { data = t ? JSON.parse(t) : null; } catch { /* not JSON */ }
  return { ok: r.ok, status: r.status, data };
}
async function rpc(name: string, args: unknown) {
  const r = await call("/rest/v1/rpc/" + name, args);
  if (!r.ok) throw new Error(name + " " + r.status);
  return r.data;
}
const newCode = () => {
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", b = crypto.getRandomValues(new Uint32Array(20));
  return [...b].map((n) => abc[n % abc.length]).join("").match(/.{5}/g)!.join("-");
};
const hash = async (code: string) => {
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(clean)))].map((x) => x.toString(16).padStart(2, "0")).join("");
};
const signIn = (email: string, password: string) => call("/auth/v1/token?grant_type=password", { email, password });
const goodPassword = (p: string) => p.length >= 8 && new TextEncoder().encode(p).length <= 72;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return no("bad_request", 405);
  let b: any;
  try { b = await req.json(); } catch { return no("bad_request"); }
  const str = (k: string, max = 200) => typeof b?.[k] === "string" ? b[k].slice(0, max) : "";
  const username = str("username", 40).trim().toLowerCase(), password = str("password", 200), email = str("email").trim().toLowerCase();
  try {
    const acct = username ? (await rpc("acct_get", { p_username: username }))?.[0] : null;
    if (!acct) return no("unknown_username", 404);
    if (b.action === "check") return reply({ claimed: !!acct.user_id });

    if (b.action === "signup") {
      if (acct.user_id) return no("already_set_up", 409);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return no("bad_email");
      if (!goodPassword(password)) return no("weak_password");
      if (!await rpc("acct_invite", { p_username: username, p_email: email })) return no("already_set_up", 409);
      const u = await call("/auth/v1/admin/users", { email, password, email_confirm: true });
      if (!u.ok) return no(u.data?.error_code === "email_exists" ? "email_used" : u.data?.error_code === "weak_password" ? "weak_password" : "try_again", 400);
      const code = newCode();
      let claimed = false;
      try { claimed = await rpc("acct_claim", { p_username: username, p_user: u.data.id, p_hash: await hash(code) }); }
      finally { if (!claimed) await call("/auth/v1/admin/users/" + u.data.id, undefined, "DELETE"); }
      if (!claimed) return no("already_set_up", 409);
      const s = await signIn(email, password);
      return reply({ session: s.ok ? s.data : null, code });
    }

    if (!acct.user_id) return no("not_set_up", 409);
    if (b.action === "email") {
      const r = await call("/auth/v1/recover?redirect_to=" + encodeURIComponent(PAGE), { email: acct.email });
      return r.ok ? reply({ sent: true }) : no(r.status === 429 ? "wait" : "email_unavailable");
    }
    if (acct.locked) return no("locked", 429);

    if (b.action === "login") {
      const s = await signIn(acct.email, password);
      if (!s.ok && s.status !== 400) return no("try_again", 503);
      await rpc("acct_try", { p_username: username, p_ok: s.ok });
      return s.ok ? reply({ session: s.data }) : no("wrong_password", 401);
    }
    if (b.action === "recover") {
      if (!goodPassword(password)) return no("weak_password");
      if (!acct.recovery_hash || await hash(str("code")) !== acct.recovery_hash) {
        await rpc("acct_try", { p_username: username, p_ok: false });
        return no("wrong_code", 401);
      }
      const u = await call("/auth/v1/admin/users/" + acct.user_id, { password }, "PUT");
      if (!u.ok) return no(u.data?.error_code === "weak_password" ? "weak_password" : "try_again");
      const code = newCode();
      await rpc("acct_try", { p_username: username, p_ok: true, p_hash: await hash(code) });
      const s = await signIn(acct.email, password);
      return reply({ session: s.ok ? s.data : null, code });
    }
    return no("bad_request");
  } catch (e) {
    console.error(username ? "account error" : "error", (e as Error).message);
    return no("try_again", 503);
  }
});
