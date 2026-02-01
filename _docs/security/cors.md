## CORS configuration (Local, Test, Staging)

This document explains how CORS is configured for the backend and how to verify it from the frontend for local, test, and staging environments.

### Backend (Express) configuration

Backend entry: `backend/index.js`

- We use the `cors` middleware with a whitelist based on the `CORS_ORIGINS` environment variable.
- Credentials are enabled, preflight (OPTIONS) is handled, and common headers/methods are allowed.

Relevant snippet:
```12:40:backend/index.js
// CORS configuration
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173").split(",");
const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH", "HEAD"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Origin",
    "Accept",
    "api_key",
  ],
  exposedHeaders: ["Content-Range", "X-Content-Range"],
  maxAge: 600,
  preflightContinue: false,
  optionsSuccessStatus: 204,
};

// Applied globally + preflight
expressApp.use(cors(corsOptions));
expressApp.options("*", cors(corsOptions));
```

### Standard Operating Procedure (SOP)

Follow these steps whenever CORS errors appear in any environment:

1) Confirm environment variables
   - Ensure `CORS_ORIGINS` contains the exact frontend origins (scheme + host + port) separated by commas.
   - Ensure frontend `VITE_REACT_APP_API_BASE_URL` points to the backend `/api/` root.

2) Verify middleware order
   - In `backend/index.js`, ensure CORS is the first middleware applied in `createApp()`:
     - `expressApp.use(cors(corsOptions))` and `expressApp.options("*", cors(corsOptions))` should be at the very top, above helmet, body parsers, rate limiters, etc.

3) Restart and validate preflight
   - Restart backend to apply changes.
   - Run preflight curl (see Verification) and ensure ACAO and ACC headers are present.

4) Validate actual request
   - Run the POST (or GET) curl with `Origin` set; confirm ACAO and ACC headers on the response.

5) Check server-side 4xx/5xx
   - If server returns 4xx/5xx (e.g., 403/404), ensure it still includes CORS headers. If not, re-check step 2.

6) Rate limiter and middlewares
   - Temporarily disable strict rate limiters on auth endpoints to isolate CORS vs logic errors.

7) Browser specifics
   - If using cookies/sessions, avoid `*` for ACAO and ensure `withCredentials: true` on frontend.
   - Some browsers block third-party cookies; prefer same-site subdomains.

8) Document and commit
   - Update `CORS_ORIGINS` in the environment README or infra configuration and commit these docs.

### Environment variables

Set these per environment:

- `CORS_ORIGINS`: Comma-separated list of allowed origins.
  - Local example: `http://localhost:5173`
  - Test example: `https://test.regsurance.app,https://test-admin.regsurance.app`
  - Staging example: `https://staging.regsurance.app,https://staging-admin.regsurance.app`
- `PORT`, `HOST`: Backend listener settings (defaults are fine for local).

Update `.env` on the backend host:

```bash
# Local
CORS_ORIGINS=http://localhost:5173

# Test
# CORS_ORIGINS=https://test.regsurance.app,https://test-admin.regsurance.app

# Staging
# CORS_ORIGINS=https://staging.regsurance.app,https://staging-admin.regsurance.app
```

Restart the backend after changes.

### Frontend configuration

Axios instance: `frontend/src/utils/axiosInstance.ts`

- `withCredentials: true` is enabled so session cookies are sent/received.
- `VITE_REACT_APP_API_BASE_URL` should point to the backend `/api` root.

Example `.env` for the frontend:

```bash
# Local
VITE_REACT_APP_API_BASE_URL=http://localhost:5000/api/

# Test
# VITE_REACT_APP_API_BASE_URL=https://api.test.regsurance.app/api/

# Staging
# VITE_REACT_APP_API_BASE_URL=https://api.staging.regsurance.app/api/
```

Ensure the value ends with `/api/` (trailing slash is normalized automatically in code).

### Verification steps

1) **Check for multiple servers** (CRITICAL):
```bash
ps aux | grep node
# Kill all Node processes if multiple are running
pkill -f node
# Restart backend
pnpm run dev
```

2) **Preflight check** (from any shell):

```bash
curl -i -X OPTIONS "$BACKEND/api/auth/verify-otp" \
  -H "Origin: $FRONTEND" \
  -H "Access-Control-Request-Method: POST"
```

Expect headers:
- `Access-Control-Allow-Origin: <FRONTEND>`
- `Access-Control-Allow-Credentials: true`

3) **Simple POST check** (no body validation):

```bash
curl -i -X POST "$BACKEND/api/auth/send-otp" \
  -H "Content-Type: application/json" \
  -H "Origin: $FRONTEND" \
  --data '{"email":"test@example.com"}'
```

Expect the same CORS headers in the response.

4) **Browser DevTools**:
- In the Network tab, both OPTIONS and POST/XHR responses must include `Access-Control-Allow-Origin` and `Access-Control-Allow-Credentials`
- If credentials/cookies are used, server must not use `*` for `Access-Control-Allow-Origin`

### Common CORS Issues & Solutions

1. **"No 'Access-Control-Allow-Origin' header is present"**
   - **MULTIPLE SERVERS**: Check if multiple Node.js servers are running (`ps aux | grep node`)
   - **WRONG PATHS**: Verify CORS_ORIGINS environment variable has correct paths
   - **RATE LIMITERS**: Ensure rate limiters are disabled or include CORS headers
   - **SERVER RESTART**: Restart backend after CORS configuration changes

2. **"Access-Control-Allow-Origin" header has a value that is not equal to the supplied origin**
   - Check `CORS_ORIGINS` environment variable has correct URLs
   - Verify frontend URL matches allowed origins exactly
   - Check for trailing slashes in URLs

3. **403 Forbidden with CORS errors**
   - **RATE LIMITERS**: Comment out rate limiters temporarily to isolate CORS issues
   - **MULTIPLE SERVERS**: Kill all Node processes and restart (`pkill -f node`)
   - **SERVER RESTART**: Always restart backend after middleware changes

### Troubleshooting

- Mismatch origin: Ensure the exact origin (scheme + host + port) is listed in `CORS_ORIGINS`
- Missing credentials: Frontend must send `withCredentials: true`; backend must set `credentials: true`
- Preflight blocked: Ensure OPTIONS is handled (`expressApp.options("*", cors(corsOptions))`)
- Proxy/CDN: Intermediate proxies may strip headers—verify at the edge (e.g., Nginx) to forward CORS headers
- Third‑party cookies: Some browsers block third‑party cookies; host frontend and backend under consistent domains/subdomains where possible

### Rollout checklist (Test/Staging)

- [ ] Set `CORS_ORIGINS` to the environment’s frontends (comma-separated)
- [ ] Set `VITE_REACT_APP_API_BASE_URL` to the environment backend `/api/`
- [ ] Restart backend; redeploy frontend
- [ ] Verify preflight (OPTIONS) and POST CORS headers via curl
- [ ] Verify browser XHR includes cookies and succeeds
