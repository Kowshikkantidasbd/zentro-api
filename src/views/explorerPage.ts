export interface ExplorerPageOptions {
  standalone: boolean;
  totalProducts: number;
  totalCategories: number;
  totalCoupons: number;
}

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderExplorerHtml(options: ExplorerPageOptions): string {
  const {
    standalone,
    totalProducts,
    totalCategories,
    totalCoupons
  } = options;

  const modeLabel = standalone ? "Standalone Backend Server" : "Unified Live API & Store Server";
  const authMode = "Better Auth + MongoDB / Persistent Local Store";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Digital Shop T.M — Live API Explorer & Data Hub</title>
  <style>
    :root {
      --bg: #090d16;
      --surface: #111827;
      --surface-2: #1a2334;
      --border: #263248;
      --text: #f3f4f6;
      --muted: #94a3b8;
      --accent: #f97316;
      --accent-hover: #fb923c;
      --green: #10b981;
      --blue: #3b82f6;
      --yellow: #eab308;
      --red: #ef4444;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      line-height: 1.5;
      padding: 24px 16px 64px;
    }
    .wrap { max-width: 1180px; margin: 0 auto; }
    .hero {
      background: linear-gradient(135deg, #c2410c 0%, #ea580c 45%, #f97316 100%);
      border-radius: 20px;
      padding: 28px;
      box-shadow: 0 20px 50px rgba(234, 88, 12, 0.25);
      margin-bottom: 24px;
    }
    .hero-top {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
    }
    .brand { font-size: 26px; font-weight: 800; letter-spacing: -0.02em; }
    .sub { font-size: 13px; color: rgba(255,255,255,0.9); margin-top: 4px; }
    .badge-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .pill {
      background: rgba(9, 13, 22, 0.35);
      border: 1px solid rgba(255,255,255,0.22);
      color: #fff;
      padding: 5px 11px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: #34d399; display: inline-block; }
    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 12px;
      margin-top: 20px;
    }
    .stat {
      background: rgba(9, 13, 22, 0.28);
      border: 1px solid rgba(255,255,255,0.16);
      border-radius: 14px;
      padding: 12px 16px;
    }
    .stat-k { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.85; }
    .stat-v { font-size: 20px; font-weight: 800; margin-top: 2px; font-family: ui-monospace, monospace; }

    .url-bar {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 14px 18px;
      margin-bottom: 24px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .url-label { font-size: 12px; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
    .url-val { font-family: ui-monospace, monospace; font-size: 14px; color: #38bdf8; word-break: break-all; }
    .btn {
      background: var(--accent);
      color: #fff;
      border: none;
      border-radius: 9px;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      text-decoration: none;
      transition: background 0.15s ease;
    }
    .btn:hover { background: var(--accent-hover); }
    .btn-ghost {
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text);
    }
    .btn-ghost:hover { background: #243047; }

    .layout {
      display: grid;
      grid-template-columns: 1.05fr 1fr;
      gap: 20px;
      align-items: start;
    }
    @media (max-width: 920px) {
      .layout { grid-template-columns: 1fr; }
    }

    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 20px;
    }
    .panel-title {
      font-size: 15px;
      font-weight: 800;
      color: #fb923c;
      margin-bottom: 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .ep-list { display: flex; flex-direction: column; gap: 10px; }
    .ep-card {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 12px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }
    .ep-card:hover { border-color: var(--accent); }
    .ep-left { display: flex; align-items: center; gap: 10px; min-width: 220px; flex: 1; }
    .m-badge {
      font-family: ui-monospace, monospace;
      font-size: 11px;
      font-weight: 800;
      padding: 4px 8px;
      border-radius: 6px;
      min-width: 48px;
      text-align: center;
    }
    .m-get { background: rgba(16,185,129,0.16); color: #34d399; }
    .m-post { background: rgba(59,130,246,0.18); color: #60a5fa; }
    .ep-path { font-family: ui-monospace, monospace; font-size: 13px; font-weight: 700; color: var(--text); }
    .ep-desc { font-size: 12px; color: var(--muted); }
    .ep-actions { display: flex; gap: 6px; }

    .builder-row { display: flex; gap: 8px; margin-bottom: 10px; flex-wrap: wrap; }
    select, input, textarea {
      background: #0b101b;
      border: 1px solid var(--border);
      color: var(--text);
      border-radius: 9px;
      padding: 9px 11px;
      font-size: 13px;
      font-family: ui-monospace, monospace;
      outline: none;
    }
    select:focus, input:focus, textarea:focus { border-color: var(--accent); }
    .grow { flex: 1; min-width: 180px; }
    textarea { width: 100%; min-height: 92px; resize: vertical; margin-bottom: 10px; }
    label { display: block; font-size: 11px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 5px; }

    .resp-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin: 12px 0 8px;
      font-size: 12px;
      color: var(--muted);
    }
    .status-pill {
      font-family: ui-monospace, monospace;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 6px;
      background: var(--surface-2);
      color: var(--text);
    }
    .status-ok { background: rgba(16,185,129,0.18); color: #34d399; }
    .status-err { background: rgba(239,68,68,0.18); color: #f87171; }
    pre {
      background: #060911;
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px;
      font-family: ui-monospace, monospace;
      font-size: 12px;
      color: #7dd3fc;
      overflow: auto;
      max-height: 460px;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .snippets { margin-top: 20px; }
    .snippet-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; margin-top: 12px; }
    .hint { font-size: 12px; color: var(--muted); margin-top: 8px; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hero">
      <div class="hero-top">
        <div>
          <div class="brand">Digital Shop T.M — Live Backend API & Data Hub</div>
          <div class="sub">${escapeHtml(modeLabel)} • Portable Express REST API + ${escapeHtml(authMode)}</div>
          <div class="badge-row">
            <span class="pill"><span class="dot"></span>API ONLINE</span>
            <span class="pill">Auth: Better Auth</span>
            <span class="pill">Store: Persistent JSON + MongoDB</span>
          </div>
        </div>
        ${standalone ? "" : '<a class="btn btn-ghost" href="/">Open Storefront</a>'}
      </div>

      <div class="stats">
        <div class="stat">
          <div class="stat-k">Catalog Products</div>
          <div class="stat-v" id="stat-products">${totalProducts}</div>
        </div>
        <div class="stat">
          <div class="stat-k">Departments</div>
          <div class="stat-v" id="stat-categories">${totalCategories}</div>
        </div>
        <div class="stat">
          <div class="stat-k">Coupons Configured</div>
          <div class="stat-v" id="stat-coupons">${totalCoupons}</div>
        </div>
        <div class="stat">
          <div class="stat-k">Registered Shops</div>
          <div class="stat-v" id="stat-shops">...</div>
        </div>
      </div>
    </div>

    <div class="url-bar">
      <div>
        <div class="url-label">Your Live API Base URL (Use this to connect any frontend or mobile app)</div>
        <div class="url-val" id="live-base-url">Detecting...</div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn" type="button" id="copy-base-btn">Copy Base URL</button>
        <button class="btn btn-ghost" type="button" id="refresh-overview-btn">Refresh Live Counts</button>
      </div>
    </div>

    <div class="layout">
      <div class="panel">
        <div class="panel-title">
          <span>Live Data Endpoints</span>
          <span style="font-size:11px;color:var(--muted);font-weight:600;">Click Inspect to load JSON live</span>
        </div>
        <div class="ep-list" id="ep-list"></div>
      </div>

      <div class="panel">
        <div class="panel-title">
          <span>Interactive Request Tester</span>
          <button class="btn btn-ghost" type="button" id="copy-response-btn">Copy JSON</button>
        </div>

        <div class="builder-row">
          <select id="req-method" aria-label="HTTP Method">
            <option value="GET">GET</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="PATCH">PATCH</option>
            <option value="DELETE">DELETE</option>
          </select>
          <input id="req-path" class="grow" type="text" value="/api/overview" placeholder="/api/products" />
          <button class="btn" type="button" id="send-req-btn">Send Request</button>
        </div>

        <label for="req-token">Optional Bearer Token (Better Auth Session Token for Admin / User Routes)</label>
        <input id="req-token" style="width:100%;margin-bottom:10px;" type="password" placeholder="Paste Better Auth Bearer Token (optional)" />

        <div id="body-wrap" style="display:none;">
          <label for="req-body">JSON Request Body</label>
          <textarea id="req-body" placeholder='{"code": "WELCOME50", "subtotalBDT": 2000}'></textarea>
        </div>

        <div class="resp-meta">
          <div>
            Status: <span class="status-pill" id="resp-status">Ready</span>
          </div>
          <div id="resp-time">Latency: —</div>
        </div>
        <pre id="resp-output">Click "Inspect" on any endpoint or press "Send Request" to inspect live store data...</pre>
      </div>
    </div>

    <div class="panel snippets">
      <div class="panel-title">
        <span>Link External Apps & Deploy Anywhere</span>
      </div>
      <div class="snippet-grid">
        <div>
          <label>1. Connect Another App / Frontend (JavaScript / React)</label>
          <pre id="snippet-fetch"></pre>
        </div>
        <div>
          <label>2. Connect This Frontend via Environment Variable</label>
          <pre id="snippet-env"></pre>
        </div>
      </div>
      <p class="hint">
        Portable deployment: Copy the entire <strong>Backend/</strong> folder anywhere and run
        <code>npm install &amp;&amp; npm run dev</code> (or deploy free on Render using <code>Backend/render.yaml</code>,
        Railway using <code>Backend/railway.json</code>, Vercel using <code>Backend/vercel.json</code>, or Docker using <code>Backend/Dockerfile</code>).
      </p>
    </div>
  </div>

  <script>
    (function () {
      const origin = window.location.origin;
      const baseEl = document.getElementById("live-base-url");
      baseEl.textContent = origin;

      const endpoints = [
        { method: "GET", path: "/api/overview", desc: "Complete store summary, data sources & sample live items" },
        { method: "GET", path: "/api/products", desc: "All products (?category=, ?brand=, ?search=, ?sort=, ?limit=)" },
        { method: "GET", path: "/api/categories", desc: "All departments with live product counts" },
        { method: "GET", path: "/api/site-config", desc: "Live site settings, delivery fees & announcement" },
        { method: "GET", path: "/api/coupons/public", desc: "Public active promo codes & discount rules" },
        { method: "GET", path: "/api/shops", desc: "Live merchant storefronts" },
        { method: "GET", path: "/api/reviews", desc: "Live customer product reviews (?productId=)" },
        { method: "GET", path: "/api/questions", desc: "Live customer product Q&A (?productId=)" },
        { method: "GET", path: "/api/orders", desc: "Live & session orders list" },
        { method: "GET", path: "/api/orders/track/DSP", desc: "Track order by ID, invoice number, or phone" },
        { method: "POST", path: "/api/coupons/validate", desc: "Test coupon calculation on a subtotal", sampleBody: { code: "WELCOME50", subtotalBDT: 2500 } },
        { method: "GET", path: "/api/node/info", desc: "Node.js runtime, memory usage, CORS policy & database status" },
        { method: "GET", path: "/api/node/ping", desc: "Ultra-fast Node.js runtime liveness & origin ping" },
        { method: "GET", path: "/api/cors/config", desc: "Inspect live CORS allowed origins, methods & exposed headers" },
        { method: "POST", path: "/api/cors/check", desc: "Validate Origin + Method against CORS rules", sampleBody: { origin: "http://localhost:3000", method: "POST" } },
        { method: "POST", path: "/api/cors/echo", desc: "Cross-origin test echo endpoint (GET/POST/PUT/PATCH/DELETE)", sampleBody: { hello: "Digital Shop T.M" } },
        { method: "GET", path: "/api/health", desc: "Server health, uptime, Better Auth & database status" },
        { method: "GET", path: "/api/time", desc: "Synchronized UTC & Asia/Dhaka server timestamp" }
      ];

      const epList = document.getElementById("ep-list");
      const methodSelect = document.getElementById("req-method");
      const pathInput = document.getElementById("req-path");
      const tokenInput = document.getElementById("req-token");
      const bodyWrap = document.getElementById("body-wrap");
      const bodyInput = document.getElementById("req-body");
      const statusEl = document.getElementById("resp-status");
      const timeEl = document.getElementById("resp-time");
      const outputEl = document.getElementById("resp-output");

      function updateBodyVisibility() {
        const m = methodSelect.value;
        bodyWrap.style.display = (m === "POST" || m === "PUT" || m === "PATCH") ? "block" : "none";
      }
      methodSelect.addEventListener("change", updateBodyVisibility);

      async function sendRequest(customMethod, customPath, customBody) {
        const method = customMethod || methodSelect.value;
        const reqPath = (customPath || pathInput.value || "/api/overview").trim();
        methodSelect.value = method;
        pathInput.value = reqPath;
        if (customBody !== undefined) {
          bodyInput.value = JSON.stringify(customBody, null, 2);
        }
        updateBodyVisibility();

        statusEl.className = "status-pill";
        statusEl.textContent = "Loading...";
        timeEl.textContent = "Measuring...";

        const headers = { "Accept": "application/json" };
        const token = tokenInput.value.trim();
        if (token) {
          headers["Authorization"] = "Bearer " + token;
        }

        const fetchOptions = { method, headers };
        if (method === "POST" || method === "PUT" || method === "PATCH") {
          headers["Content-Type"] = "application/json";
          if (bodyInput.value.trim()) {
            fetchOptions.body = bodyInput.value;
          }
        }

        const t0 = performance.now();
        try {
          const targetUrl = reqPath.startsWith("http") ? reqPath : origin + (reqPath.startsWith("/") ? reqPath : "/" + reqPath);
          const res = await fetch(targetUrl, fetchOptions);
          const ms = Math.round(performance.now() - t0);
          timeEl.textContent = "Latency: " + ms + " ms";
          statusEl.textContent = "HTTP " + res.status;
          statusEl.className = res.ok ? "status-pill status-ok" : "status-pill status-err";

          const contentType = res.headers.get("content-type") || "";
          if (contentType.includes("application/json")) {
            const json = await res.json();
            outputEl.textContent = JSON.stringify(json, null, 2);
          } else {
            const text = await res.text();
            outputEl.textContent = text;
          }
        } catch (err) {
          const ms = Math.round(performance.now() - t0);
          timeEl.textContent = "Latency: " + ms + " ms";
          statusEl.textContent = "NETWORK ERROR";
          statusEl.className = "status-pill status-err";
          outputEl.textContent = String(err && err.message ? err.message : err);
        }
      }

      endpoints.forEach(function (ep) {
        const card = document.createElement("div");
        card.className = "ep-card";

        const left = document.createElement("div");
        left.className = "ep-left";

        const badge = document.createElement("span");
        badge.className = "m-badge " + (ep.method === "GET" ? "m-get" : "m-post");
        badge.textContent = ep.method;

        const info = document.createElement("div");
        const pathDiv = document.createElement("div");
        pathDiv.className = "ep-path";
        pathDiv.textContent = ep.path;

        const descDiv = document.createElement("div");
        descDiv.className = "ep-desc";
        descDiv.textContent = ep.desc;

        info.appendChild(pathDiv);
        info.appendChild(descDiv);
        left.appendChild(badge);
        left.appendChild(info);

        const actions = document.createElement("div");
        actions.className = "ep-actions";

        const inspectBtn = document.createElement("button");
        inspectBtn.type = "button";
        inspectBtn.className = "btn";
        inspectBtn.textContent = "Inspect";
        inspectBtn.addEventListener("click", function () {
          sendRequest(ep.method, ep.path, ep.sampleBody);
        });
        actions.appendChild(inspectBtn);

        if (ep.method === "GET") {
          const rawLink = document.createElement("a");
          rawLink.className = "btn btn-ghost";
          rawLink.href = ep.path;
          rawLink.target = "_blank";
          rawLink.rel = "noopener noreferrer";
          rawLink.textContent = "Raw JSON";
          actions.appendChild(rawLink);
        }

        card.appendChild(left);
        card.appendChild(actions);
        epList.appendChild(card);
      });

      document.getElementById("send-req-btn").addEventListener("click", function () {
        sendRequest();
      });

      document.getElementById("copy-base-btn").addEventListener("click", function () {
        navigator.clipboard && navigator.clipboard.writeText(origin);
      });

      document.getElementById("copy-response-btn").addEventListener("click", function () {
        navigator.clipboard && navigator.clipboard.writeText(outputEl.textContent || "");
      });

      document.getElementById("snippet-fetch").textContent =
        "const API_BASE = '" + origin + "';\\n\\n" +
        "// Load all products\\n" +
        "const res = await fetch(API_BASE + '/api/products');\\n" +
        "const { data, total } = await res.json();\\n" +
        "console.log('Total live products:', total, data);";

      document.getElementById("snippet-env").textContent =
        "# Point any frontend build to your standalone backend:\\n" +
        "VITE_API_BASE_URL=" + origin + "\\n\\n" +
        "# Run portable backend folder locally:\\n" +
        "cd backend && npm install && npm run dev\\n" +
        "# Standalone port defaults to 5000 (or set PORT=5000)";

      async function loadLiveOverview() {
        try {
          const res = await fetch(origin + "/api/overview");
          if (!res.ok) return;
          const json = await res.json();
          if (json && json.summary) {
            document.getElementById("stat-products").textContent = String(json.summary.totalProducts ?? "-");
            document.getElementById("stat-coupons").textContent = String(json.summary.activeCoupons ?? "-");
            document.getElementById("stat-shops").textContent = String(json.summary.registeredShops ?? "0");
          }
          outputEl.textContent = JSON.stringify(json, null, 2);
          statusEl.textContent = "HTTP 200";
          statusEl.className = "status-pill status-ok";
          timeEl.textContent = "Live Overview Loaded";
        } catch {}
      }

      document.getElementById("refresh-overview-btn").addEventListener("click", loadLiveOverview);
      loadLiveOverview();
    })();
  </script>
</body>
</html>`;
}
