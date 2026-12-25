export interface Env {
  DB: D1Database;
  ADMIN_PASSWORD: string;
  SESSION_SECRET: string;
  ALLOWED_ORIGIN?: string;
}

type GameInput = {
  title: string;
  platform: string;
  category?: string;
  description?: string;
  cover_url?: string;
  game_url: string;
  featured?: boolean;
  adblock_enabled?: boolean;
};

const headers = (env: Env) => ({
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type,Authorization"
});

function json(data: unknown, status = 200, env: Env) {
  return new Response(JSON.stringify(data), { status, headers: headers(env) });
}

async function digest(value: string) {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, "0")).join("");
}

async function sign(payload: string, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return btoa(String.fromCharCode(...new Uint8Array(signature))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function authorized(request: Request, env: Env) {
  const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || !env.SESSION_SECRET) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature || Number(expires) < Math.floor(Date.now() / 1000)) return false;
  return signature === await sign(expires, env.SESSION_SECRET);
}

function validUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch { return false; }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") return new Response(null, { headers: headers(env) });
    const url = new URL(request.url);
    try {
      if (url.pathname === "/api/health") return json({ ok: true, service: "keu-games-api" }, 200, env);

      if (url.pathname === "/api/login" && request.method === "POST") {
        const body = await request.json() as { password?: string };
        if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET || body.password !== env.ADMIN_PASSWORD) {
          return json({ error: "Senha incorreta." }, 401, env);
        }
        const expires = String(Math.floor(Date.now() / 1000) + 60 * 60 * 8);
        const signature = await sign(expires, env.SESSION_SECRET);
        return json({ token: expires + "." + signature, expires_in: 28800 }, 200, env);
      }

      if (url.pathname === "/api/games" && request.method === "GET") {
        const platform = url.searchParams.get("platform");
        const search = url.searchParams.get("q");
        let query = "SELECT * FROM games";
        const clauses: string[] = [];
        const values: string[] = [];
        if (platform && platform !== "Todos") { clauses.push("platform = ?"); values.push(platform); }
        if (search) { clauses.push("(title LIKE ? OR description LIKE ? OR category LIKE ?)"); values.push(`%${search}%`, `%${search}%`, `%${search}%`); }
        if (clauses.length) query += " WHERE " + clauses.join(" AND ");
        query += " ORDER BY featured DESC, title COLLATE NOCASE ASC";
        const result = await env.DB.prepare(query).bind(...values).all();
        return json({ games: result.results }, 200, env);
      }

      if (url.pathname === "/api/login") return json({ error: "Método não permitido." }, 405, env);

      if (!url.pathname.startsWith("/api/admin/")) return json({ error: "Rota não encontrada." }, 404, env);
      if (!await authorized(request, env)) return json({ error: "Acesso não autorizado." }, 401, env);

      if (url.pathname === "/api/admin/games/bulk" && request.method === "POST") {
        const body = await request.json() as { games?: GameInput[] };
        if (!Array.isArray(body.games) || body.games.length === 0 || body.games.length > 100) {
          return json({ error: "Envie uma lista com 1 a 100 jogos." }, 400, env);
        }

        const normalized: GameInput[] = [];
        const seen = new Set<string>();
        for (const game of body.games) {
          if (!game.title?.trim() || !game.platform?.trim() || !validUrl(game.game_url)) {
            return json({ error: "Cada jogo precisa de título, plataforma e link http(s) válido." }, 400, env);
          }
          if (game.cover_url && !validUrl(game.cover_url)) {
            return json({ error: "O link da capa precisa ser uma URL http(s) válida." }, 400, env);
          }
          const key = game.title.trim().toLocaleLowerCase() + "::" + game.platform.trim().toLocaleLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          normalized.push({ ...game, title: game.title.trim(), platform: game.platform.trim() });
        }

        const existing = await env.DB.prepare("SELECT title, platform FROM games").all<{title:string;platform:string}>();
        const existingKeys = new Set((existing.results || []).map(g =>
          g.title.trim().toLocaleLowerCase() + "::" + g.platform.trim().toLocaleLowerCase()
        ));
        const pending = normalized.filter(g =>
          !existingKeys.has(g.title.toLocaleLowerCase() + "::" + g.platform.toLocaleLowerCase())
        );
        if (pending.length) {
          const statements = pending.map(game => env.DB.prepare(
            "INSERT INTO games (id,title,platform,category,description,cover_url,game_url,featured,adblock_enabled) VALUES (?,?,?,?,?,?,?,?,?)"
          ).bind(crypto.randomUUID(), game.title, game.platform, game.category || "Geral",
            game.description || "", game.cover_url || "", game.game_url, game.featured ? 1 : 0, game.adblock_enabled ? 1 : 0));
          await env.DB.batch(statements);
        }
        return json({ ok: true, inserted: pending.length, skipped: normalized.length - pending.length }, 201, env);
      }

      if (url.pathname === "/api/admin/games" && request.method === "POST") {
        const game = await request.json() as GameInput;
        if (!game.title?.trim() || !game.platform?.trim() || !validUrl(game.game_url)) {
          return json({ error: "Informe título, plataforma e um link http(s) válido." }, 400, env);
        }
        const id = crypto.randomUUID();
        await env.DB.prepare(
          "INSERT INTO games (id,title,platform,category,description,cover_url,game_url,featured,adblock_enabled) VALUES (?,?,?,?,?,?,?,?,?)"
        ).bind(id, game.title.trim(), game.platform.trim(), game.category || "Geral", game.description || "",
          game.cover_url || "", game.game_url, game.featured ? 1 : 0, game.adblock_enabled ? 1 : 0).run();
        return json({ id, ok: true }, 201, env);
      }

      const match = url.pathname.match(/^\/api\/admin\/games\/([\w-]+)$/);
      if (match && request.method === "PUT") {
        const game = await request.json() as GameInput;
        if (!game.title?.trim() || !game.platform?.trim() || !validUrl(game.game_url)) {
          return json({ error: "Dados inválidos. Confira título, plataforma e link." }, 400, env);
        }
        await env.DB.prepare(
          "UPDATE games SET title=?,platform=?,category=?,description=?,cover_url=?,game_url=?,featured=?,adblock_enabled=?,updated_at=CURRENT_TIMESTAMP WHERE id=?"
        ).bind(game.title.trim(), game.platform.trim(), game.category || "Geral", game.description || "",
          game.cover_url || "", game.game_url, game.featured ? 1 : 0, game.adblock_enabled ? 1 : 0, match[1]).run();
        return json({ ok: true }, 200, env);
      }
      if (match && request.method === "DELETE") {
        await env.DB.prepare("DELETE FROM games WHERE id=?").bind(match[1]).run();
        return json({ ok: true }, 200, env);
      }
      return json({ error: "Rota não encontrada." }, 404, env);
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : "Erro interno." }, 500, env);
    }
  }
};