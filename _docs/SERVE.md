# Serving Built Versions

This document explains how to serve the built (production) versions of the application after running `pnpm run build`.

## Prerequisites

1. **Ensure environment variables are set:**
   - Backend: `backend/.env`
   - Frontend: `frontend/.env`
   - Lambda: `lambdas/process-data/.env`

2. **Build the application first:**
   ```bash
   pnpm run build
   ```

## Serve Commands

### Serve All Services

Serve all three services (backend, frontend, and lambda) concurrently:

```bash
pnpm run serve
```

**Access URLs:**
- **Backend API**: `http://localhost:5000` (or port specified in `backend/.env` - defaults to 3000 if not set)
- **Frontend**: `http://localhost:4173`
- **Lambda Service**: `http://localhost:5001` (or port specified in `lambdas/process-data/.env`)

### Serve Individual Services

#### Backend Only
```bash
pnpm run serve:backend
```
- **URL**: `http://localhost:5000` (uses `PORT` from `backend/.env` - defaults to 3000 if not set)
- **API Docs**: `http://localhost:5000/api-docs` (or your configured port)

#### Frontend Only
```bash
pnpm run serve:frontend
```
- **URL**: `http://localhost:4173` (default Vite preview port)
- **Note**: Frontend will need backend API running separately for full functionality

#### Lambda Service Only
```bash
pnpm run serve:lambda
```
- **URL**: `http://localhost:5001` (default, configurable via `PORT` in `lambdas/process-data/.env`)

## Port Configuration

### Backend Port
Set in `backend/.env`:
```env
PORT=5000
HOST=localhost
```
**Note**: The port value comes from the `PORT` environment variable in `backend/.env`. If not set, it defaults to `3000`. In development, this is typically set to `5000` (as configured in your `.env` file).

### Frontend Port
Default is `4173`. To change, modify `frontend/package.json`:
```json
"serve": "vite preview --port YOUR_PORT --host"
```

### Lambda Port
Set in `lambdas/process-data/.env`:
```env
PORT=5001
```

## Workflow

### Development Workflow
```bash
# Start development servers with hot reload
pnpm run dev:all
```

### Production Build & Serve Workflow
```bash
# 1. Build all services
pnpm run build

# 2. Serve all built versions
pnpm run serve

# Or serve individually:
pnpm run serve:backend
pnpm run serve:frontend
pnpm run serve:lambda
```

### Testing Production Build Locally
```bash
# Build and serve in one command (for testing)
pnpm run build-serve:test
```

## Notes

- **Backend**: Requires PostgreSQL and MongoDB connections configured in `.env`
- **Frontend**: Requires backend API to be running for API calls
- **Lambda**: Requires PostgreSQL connection configured in `.env`
- All services must have their respective `.env` files configured before serving
- The `serve` commands run the built versions from `dist/` folders, not the source code
- For development with hot reload, use `pnpm run dev:all` instead

## Troubleshooting

### Port Already in Use
If a port is already in use, you can:x
1. Kill existing processes: `pnpm run kill-port`
2. Change the port in the respective `.env` file
3. For frontend, modify the port in `package.json` serve script

### Build Not Found
If you get errors about missing `dist/` folders:
1. Ensure you've run `pnpm run build` first
2. Check that build completed successfully
3. Verify `dist/` folders exist in each workspace

### Environment Variables Missing
Ensure all `.env` files are present:
```bash
pnpm run set:env
```
Then configure them with appropriate values for your environment.
