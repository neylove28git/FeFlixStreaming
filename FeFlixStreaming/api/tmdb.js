/** FeFlix TMDB proxy — endpoint estável com rewrite em vercel.json. */
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "GET") { res.setHeader("Allow", "GET"); return res.status(405).json({ status_message: "Method not allowed" }); }
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return res.status(500).json({ status_message: "TMDB_API_KEY is not configured" });
  const rawPath = req.query.path;
  const path = Array.isArray(rawPath) ? rawPath.join("/") : String(rawPath || "");
  if (!path || path.split("/").some(part => !part || part === "." || part === "..")) return res.status(400).json({ status_message: "Invalid TMDB path" });
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(req.query)) {
    if (key === "path" || value === undefined) continue;
    if (Array.isArray(value)) value.forEach(item => params.append(key, String(item)));
    else params.set(key, String(value));
  }
  params.set("api_key", apiKey);
  if (!params.has("language")) params.set("language", "pt-BR");
  try {
    const upstream = await fetch("https://api.themoviedb.org/3/" + path + "?" + params.toString(), { headers: { Accept: "application/json" } });
    const body = await upstream.json();
    return res.status(upstream.status).json(body);
  } catch (error) {
    console.error("[FeFlix TMDB proxy]", error && error.message ? error.message : "upstream request failed");
    return res.status(502).json({ status_message: "TMDB upstream unavailable" });
  }
};
