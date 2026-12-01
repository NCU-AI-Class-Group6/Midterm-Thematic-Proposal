// 極簡靜態伺服器（僅供原型測試使用，無依賴）
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const root = path.resolve("prototype"); const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript" };
http.createServer((req, res) => {
  let p = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname)); if (p.endsWith(path.sep)) p += "index.html";
  if (!p.startsWith(root) || !fs.existsSync(p)) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "content-type": types[path.extname(p)] || "application/octet-stream" }); fs.createReadStream(p).pipe(res);
}).listen(5181, "127.0.0.1", () => console.log("http://127.0.0.1:5181"));
