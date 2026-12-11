# MERN Stack Task Board (Render + Vercel Ready)

A clean, beginner-friendly **MERN (MongoDB, Express, React, Node.js)** full-stack web application structured as a monorepo with separate `backend/` (deployed to **Render**) and `frontend/` (deployed to **Vercel**).

---

## Project Structure

```text
Simple-WebApp/
├── backend/                 # Express + Mongoose API (Deploy to Render)
│   ├── models/Task.js       # MongoDB Task schema
│   ├── routes/taskRoutes.js # REST CRUD endpoints (/api/tasks)
│   ├── server.js            # Express app, CORS, health check, DB connection
│   ├── package.json
│   └── .env.example
├── frontend/                # React + Vite SPA (Deploy to Vercel)
│   ├── src/
│   │   ├── api.js           # Fetch wrapper using VITE_API_URL
│   │   ├── App.jsx          # Main UI + health status indicator
│   │   ├── App.css
│   │   └── main.jsx
│   ├── vercel.json          # Vercel build & SPA routing configuration
│   ├── vite.config.js
│   ├── package.json
│   └── .env.example
├── render.yaml              # Optional Render Blueprint (IaC)
├── .gitignore
└── README.md
```

---

## 1. Running Locally (Before Deployment)

### Backend
```bash
cd backend
cp .env.example .env
# Edit .env and paste your MongoDB Atlas MONGO_URI
npm install
npm run dev
```
Backend runs on `http://localhost:5000`. Test `http://localhost:5000/api/health`.

### Frontend
```bash
cd frontend
cp .env.example .env
# VITE_API_URL defaults to http://localhost:5000
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

---

## 2. Step-by-Step Deployment Guide (For Students)

### Step A: Prepare MongoDB Atlas (Database)
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a **Database User** (username + password) under *Database Access*.
3. Under *Network Access*, click **Add IP Address** → **Allow Access from Anywhere** (`0.0.0.0/0`).
   - *Why?* Render free-tier servers use dynamic IP addresses, so restricting to your laptop's IP will block Render from connecting.
4. Click **Connect** → **Drivers** → copy the connection string (`MONGO_URI`) and replace `<password>` with your database user's password.

### Step B: Push Code to GitHub
Push this entire `Simple-WebApp` repository to GitHub (make sure `.env` is **not** committed—our `.gitignore` already excludes it).

### Step C: Deploy Backend on Render
1. Log in to [Render](https://render.com) → **New +** → **Web Service**.
2. Connect your GitHub repository.
3. Configure these settings:
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
4. Add **Environment Variables**:
   - `MONGO_URI` = your MongoDB Atlas connection string
   - `FRONTEND_URL` = `http://localhost:5173` *(temporarily, until Vercel gives you a live URL in Step D)*
   - *(Note: Do **not** hardcode `PORT`—Render injects `PORT` automatically and `server.js` reads `process.env.PORT || 5000`.)*
5. Click **Create Web Service**. Once live, copy your backend URL (e.g. `https://mern-task-backend.onrender.com`) and test `https://your-backend.onrender.com/api/health`.

> **Tip:** The root `render.yaml` file lets Render auto-detect these exact settings if you deploy via **New + → Blueprint**.

### Step D: Deploy Frontend on Vercel
1. Log in to [Vercel](https://vercel.com) → **Add New...** → **Project**.
2. Import the **same** GitHub repository.
3. **Important:** Set **Root Directory** to `frontend`.
   - Vercel will automatically read `frontend/vercel.json`.
4. Open **Environment Variables** and add:
   - **Name:** `VITE_API_URL`
   - **Value:** `https://your-backend.onrender.com` *(your Render URL from Step C, no trailing slash needed)*
5. Click **Deploy**.
6. Once deployed, copy your Vercel URL (e.g. `https://simple-webapp.vercel.app`).

### Step E: Connect CORS (Final Crucial Step)
1. Go back to your **Render Dashboard** → your backend service → **Environment**.
2. Update `FRONTEND_URL` to your live Vercel URL:
   - Example: `https://simple-webapp.vercel.app`
   - *(Tip: You can comma-separate multiple URLs, e.g. `https://simple-webapp.vercel.app,http://localhost:5173`)*
3. Save changes (Render will automatically restart the backend).
4. Open your Vercel URL—the status badge should turn green (`API: ok • DB: connected`)!

---

## 3. Understanding `frontend/vercel.json` (Explained for Students)

Here is our `frontend/vercel.json`:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

### Line-by-Line Breakdown
- **`$schema`**: Points to Vercel's official JSON schema so editors like VS Code give autocomplete and catch typos in `vercel.json`.
- **`framework`**: Tells Vercel this project uses `vite`, applying Vite-optimized build defaults.
- **`buildCommand`**: Command Vercel runs to compile React JSX/CSS into static production files (`npm run build` runs `vite build`).
- **`outputDirectory`**: Folder created by `vite build` containing the compiled `index.html` and bundled JS/CSS (`dist`). Vercel serves static files from this folder.
- **`rewrites`**: The most important rule for React Single-Page Applications (SPAs)!
  - **What problem does it solve?** In a React app (especially when using client-side routes like `/tasks/123` or `/about`), only one physical HTML file (`index.html`) exists on the server. If a user visits or refreshes `/about`, Vercel normally looks for a physical `dist/about.html` file and returns a **404 Not Found** error.
  - **What does `"source": "/(.*)"` → `"destination": "/index.html"` do?** It tells Vercel's CDN: *"For any URL path that doesn't match a static asset, serve `/index.html` silently (without changing the URL in the browser bar), and let React handle the route."*

---

## 4. Common Student Mistakes to Watch Out For
1. **CORS Errors:** `FRONTEND_URL` on Render doesn't match the Vercel URL, or has a trailing `/` (our `server.js` strips trailing slashes automatically to help prevent this).
2. **Missing `VITE_` Prefix:** In Vite, browser-accessible env vars **must** start with `VITE_` (`VITE_API_URL`), otherwise `import.meta.env` returns `undefined`.
3. **Forgetting `Root Directory`:** Selecting the repo root instead of `backend` on Render or `frontend` on Vercel causes `package.json` not found errors.
4. **Render Free Tier Cold Start:** Render's free tier spins down after 15 minutes of inactivity, so the first request after sleep takes ~30–50 seconds.
