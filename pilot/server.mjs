// Standalone loopback-only player. No API handlers, uploads, or application database.
import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { extname } from "node:path";
const mime = {
  ".js": "text/javascript",
  ".html": "text/html",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};
createServer((req, res) => {
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self'; frame-ancestors 'none'",
  );
  if (!["HEAD", "GET"].includes(req.method)) {
    res.writeHead(405);
    return res.end();
  }
  const path = req.url.split("?")[0];
  if (path === "/api/generate") {
    res.setHeader("Content-Type", "application/json");
    return res.end('{"enabled":false}');
  }
  if (path.startsWith("/api/")) {
    res.writeHead(404);
    return res.end();
  }
  const file =
    /^\/pilot\/videos\/(landscape\.mp4|portrait\.mp4|square\.webm)$/.test(path)
      ? path.slice(7)
      : /^\/(assets\/[\w.-]+|logo\.svg)$/.test(path)
        ? "app" + path
        : "app/index.html";
  const url = new URL(file, import.meta.url);
  try {
    const size = statSync(url).size;
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? "");
    const start = range ? +range[1] : 0,
      end = range?.[2] ? Math.min(+range[2], size - 1) : size - 1;
    if (start > end) {
      res.writeHead(416);
      return res.end();
    }
    if (range)
      res.setHeader("Content-Range", "bytes " + start + "-" + end + "/" + size);
    res.writeHead(range ? 206 : 200, {
      "Content-Length": end - start + 1,
      "Accept-Ranges": "bytes",
      "Content-Type": mime[extname(file)] ?? "application/octet-stream",
    });
    if (req.method === "HEAD") return res.end();
    createReadStream(url, { start, end }).pipe(res);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(5261, "127.0.0.1", () =>
  console.log("Review at http://127.0.0.1:5261/review"),
);
