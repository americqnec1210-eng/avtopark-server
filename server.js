// Запуск: BOT_TOKEN=123:ABC node server.js   (нужен Node 18+, зависимостей нет)
const http = require("http"), crypto = require("crypto"), fs = require("fs");
const BOT_TOKEN = process.env.BOT_TOKEN, FILE = "scores.json", PORT = process.env.PORT || 3000;
let db = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE)) : {};

// Проверка, что данные действительно пришли из Telegram
function verify(initData) {
  const p = new URLSearchParams(initData), hash = p.get("hash");
  p.delete("hash");
  const str = [...p.entries()].map(([k, v]) => k + "=" + v).sort().join("\n");
  const key = crypto.createHmac("sha256", "WebAppData").update(BOT_TOKEN).digest();
  const h = crypto.createHmac("sha256", key).update(str).digest("hex");
  return h === hash ? JSON.parse(p.get("user")) : null;
}

http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.end();
  if (req.method === "GET" && req.url === "/api/leaders") {
    const top = Object.entries(db).map(([id, v]) => ({ id: +id, name: v.name, score: v.score }))
      .sort((a, b) => b.score - a.score).slice(0, 50);
    return res.end(JSON.stringify(top));
  }
  if (req.method === "POST" && req.url === "/api/score") {
    let body = "";
    req.on("data", c => (body += c));
    req.on("end", () => {
      try {
        const { initData, score } = JSON.parse(body), u = verify(initData);
        if (!u || !Number.isFinite(score)) { res.statusCode = 403; return res.end("{}"); }
        const prev = db[u.id] ? db[u.id].score : 0;
        db[u.id] = { name: u.first_name || u.username || "Игрок", score: Math.max(prev, Math.floor(score)) };
        fs.writeFileSync(FILE, JSON.stringify(db));
        res.end("{}");
      } catch (e) { res.statusCode = 400; res.end("{}"); }
    });
    return;
  }
  res.statusCode = 404; res.end("{}");
}).listen(PORT);
