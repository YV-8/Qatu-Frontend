# Qatu Frontend

Single-page application (SPA) for the Qatu marketplace, built with **vanilla JavaScript** and **Vite**, following the **MVVM** architecture.

The platform has three user profiles: **buyer**, **seller**, and **admin**. A buyer can request to become a seller, and an admin approves or rejects the request.

---

## 1. Software Requirements

To make sure the Front End runs correctly, ensure you have the following software installed on your machine:

* **Node.js**: Version `20.0.0` or higher.
* **npm**: Package manager bundled with Node.js.
* **Git**: For cloning and version controlling the repository.

---

## 2. Steps to Run the Front End Successfully

Follow this step-by-step procedure to prepare your environment and launch the application in under 15 minutes:

### Step 1: Clone the repository
```bash
git clone <repository-url>
cd qatu-frontend
```
### Step 2: Install dependencies
```
npm install
```
### Step 3: Configure the local environment file
```
cp .env.example .env.development
```

Open `.env.development`, fill in the values (see the variables table below), and run:

### Step 4: Start the development server
```bash
npm run dev
```

The app runs at `http://localhost:5173`. If you see the text `Qatu - ambiente: local`, everything is working.

## Environment variables

Each environment has its own file in the project root. **Only `.env.example` is committed to Git**; the others are listed in `.gitignore`.

| File | Environment | Used by |
|---|---|---|
| `.env.example` | Template without real values | Copied to create the others |
| `.env.development` | Local | `npm run dev` |
| `.env.staging` | Staging | `npm run build:staging` |
| `.env.production` | Production | `npm run build:production` |

To create them:

```bash
cp .env.example .env.development
cp .env.example .env.staging
cp .env.example .env.production
```

| Variable | Description | Example |
|---|---|---|
| `VITE_APP_ENV` | Environment name (`local`, `staging`, `production`) | `local` |
| `VITE_APP_NAME` | Application name | `Qatu` |
| `VITE_API_BASE_URL` | Backend base URL | `http://localhost:3000/api/v1` |
| `VITE_SUPABASE_URL` | Supabase project URL | `https://xxxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Supabase public (anon) key | `eyJ...` |
| `VITE_ENABLE_DEBUG_LOGS` | Console logs (`false` in production) | `true` |

**Note:** Supabase values are found under *Project Settings → API*. Staging and production values are shared by the team through a private channel, never through Git.

## Security

- Everything in a frontend is visible in the browser, so only variables that are public by design belong here.
- **Never** add the `service_role` key, database credentials, or third-party secrets to this project.
- Vite only exposes variables prefixed with `VITE_`.
- `src/config/env.js` is the only file that reads environment variables; the rest of the code imports `env` from it.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the dev server using `.env.development` |
| `npm run validate-env -- <staging\|production>` | Checks that all required variables are set |
| `npm run build:staging` | Validates and builds using `.env.staging` |
| `npm run build:production` | Validates and builds using `.env.production` |
| `npm run preview` | Serves the contents of `dist/` locally |

If a variable is missing, the build stops and tells you which one.

## Project structure

```
qatu-frontend/
├── .env.example
├── .gitignore
├── README.md
├── index.html
├── package.json
├── vite.config.js
├── public/                  # static files (favicon, fixed images)
├── docs/adr/                # architecture decision records
├── scripts/
│   └── validate-env.js      # fails the build if a variable is missing
└── src/
    ├── main.js              # entry point
    ├── config/env.js        # only place that reads import.meta.env
    ├── core/
    │   ├── router.js        # SPA routing and role-based guards
    │   ├── observable.js    # View <-> ViewModel binding
    │   └── http-client.js   # fetch wrapper with per-environment base URL
    ├── models/              # entities (Product, User, SellerRequest)
    ├── services/            # API and Supabase access
    ├── viewmodels/          # state and commands for each screen
    ├── views/
    │   ├── buyer/
    │   ├── seller/
    │   └── admin/
    └── styles/main.css      # design tokens and base styles
```

## MVVM architecture

| Layer | Folder | Responsibility | Must not |
|---|---|---|---|
| Model | `models/` | Entities and business rules | Touch the DOM |
| View | `views/` | Render HTML and capture events | Contain business logic |
| ViewModel | `viewmodels/` | State and commands of a screen | Touch the DOM or call `fetch` |
| Services | `services/` | Talk to the backend and Supabase | Know about views |
| Core | `core/` | Router, observable, and HTTP client | Contain Qatu-specific logic |

Flow: **View → ViewModel → Service → backend**. The response updates the ViewModel state, and the View re-renders because it is subscribed to the ViewModel through `observable.js`.

Routes are protected by role (`buyer`, `seller`, `admin`) in `core/router.js`. This is a UX measure only: real authorization is enforced by the backend.

## Styles

`src/styles/main.css` defines the design tokens (black, white, green, and light blue colors; typography; spacing). Always use `var(--...)` instead of hard-coded values.

## Workflow

- Branches: `feature/*` → `develop` → `main`.
- Commit format: `type(scope): description`, for example `feat(config): add env loader`.
- Types used: `feat`, `fix`, `chore`, `docs`, `style`, `refactor`.

## Docker & GitLab Container Registry

The project includes a multi-stage [`Dockerfile`](Dockerfile) that compiles the application with `node:22-alpine` and serves the production static bundle (`dist/`) with `nginx:alpine`.

### 1. Build the Docker image locally
```bash
docker build -t qatu-frontend:latest .
```

You can also override build-time environment variables with `--build-arg`:
```bash
docker build \
  --build-arg VITE_APP_ENV=production \
  --build-arg VITE_API_BASE_URL=http://localhost:5217/api/v1 \
  -t qatu-frontend:latest .
```

### 2. Run the container locally
```bash
docker run -d --name qatu-frontend -p 8080:80 qatu-frontend:latest
```
Open `http://localhost:8080` in your browser. To stop and remove the container:
```bash
docker rm -f qatu-frontend
```

### 3. Push the image to the GitLab Container Registry
> **Note:** Docker image repository paths must be all lowercase. Ensure you have a GitLab Personal Access Token with `read_registry` and `write_registry` scopes.

```bash
# 1. Log in to the GitLab Container Registry
docker login registry.gitlab.com

# 2. Tag the image with the lowercase GitLab registry path
docker tag qatu-frontend:latest registry.gitlab.com/jala-university1/cohort-5/es.cssd-245.ga.t2.26.m2/sb/capstone/group-b/qatu_frontend:latest

# 3. Push the image to the registry
docker push registry.gitlab.com/jala-university1/cohort-5/es.cssd-245.ga.t2.26.m2/sb/capstone/group-b/qatu_frontend:latest
```

## Docker Compose + Nginx SSL (Local HTTPS)

To serve the frontend over HTTPS on your LAN through an Nginx reverse proxy (`lb` service on port `443`) connected to the frontend container (`web` service on internal port `80`) inside the dedicated `front-end` network, use [`docker-compose.yml`](docker-compose.yml) and [`nginx/nginx.conf`](nginx/nginx.conf).

> **Note on certificates:** Local self-signed certificates (`nginx/certs/*.crt` and `nginx/certs/*.key`) are excluded by `.gitignore` and `.dockerignore`, so every developer must generate their own pair locally before starting Docker Compose.

### 1. Generate a self-signed SSL certificate (each teammate on their own machine)

From the `qatu_frontend` root directory, find your local network IP and generate the certificate in `nginx/certs/`:

```bash
# 1. Check your local network IP (use the first LAN IP, e.g. 192.168.1.8)
hostname -I

# 2. Export DOMAIN using that LAN IP (replace if hostname -I prints multiple IPs)
export DOMAIN=$(hostname -I | awk '{print $1}')
echo "Using DOMAIN=$DOMAIN"

# 3. Ensure the certs folder exists
mkdir -p nginx/certs

# 4. Generate server.key and server.crt with Subject Alternative Name (IP + localhost)
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout nginx/certs/server.key \
  -out nginx/certs/server.crt \
  -subj "/C=BO/ST=Cochabamba/L=Cochabamba/O=Qatu/OU=Frontend/CN=$DOMAIN" \
  -addext "subjectAltName = IP:$DOMAIN,DNS:localhost"
```

*(Optional)* If you want `server_name` in [`nginx/nginx.conf`](nginx/nginx.conf) to explicitly match your teammate's IP, update `server_name <YOUR_IP> localhost;`.

### 2. Start the frontend stack with Docker Compose

Make sure `.env.development` (or your `.env` file) is filled out, then run:

```bash
docker compose --env-file .env.development up --build -d
```

- `web` builds [`Dockerfile`](Dockerfile) using the `VITE_*` variables from `--env-file` (no secrets or Google Client ID hardcoded in `Dockerfile`) and serves static files on port `80` inside the `front-end` network.
- `lb` runs `nginx:alpine` on port `443`, mounting `./nginx/nginx.conf` and `./nginx/certs` as read-only bind mounts and proxying traffic to `http://web:80`.

### 3. Verify and test HTTPS

```bash
# Verify containers are Up and port 443 is published by lb
docker compose --env-file .env.development ps

# Verify both web and lb belong to the "front-end" network
docker network inspect front-end

# Test TLS handshake + reverse proxy using your LAN IP and localhost
curl -kIv https://$DOMAIN
curl -kIv https://localhost
```

In your browser, open `https://<YOUR_LAN_IP>` or `https://localhost`. Because the certificate is self-signed, Chrome/Firefox will display a *"Not secure"* / *"Your connection is not private"* warning—click **Advanced → Proceed** to load the page.

> **Backend API note:** If you want real API requests (`/api/v1/...`) to succeed when browsing from `https://<YOUR_LAN_IP>` or `https://localhost`, the backend must also be running and allow that HTTPS origin in `Cors:AllowedOrigins` (otherwise the browser blocks API calls with a CORS error). For everyday full-stack development, run `npm run dev` on `http://localhost:5173`.

### 4. Stop the Compose stack

```bash
docker compose down
```

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `Falta la variable de entorno: ...` | Fill in that key in your `.env.development` |
| `Faltan variables para "staging"` | Fill in `.env.staging` |
| `Missing script` | You are outside the project folder; `cd` into `qatu-frontend` |
| Blank page | Check the browser console and make sure `index.html` has `<div id="app">` |
| `bind source path does not exist: .../nginx/certs` | Generate `server.crt` and `server.key` first (see Step 1 above) |
| Browser warns *"Not secure"* / *"Proceed to ..."* on `https://` | Expected for self-signed certificates not issued by a public CA |
| `blocked by CORS policy` when opening `https://<IP>` | Backend `Cors:AllowedOrigins` only allows `http://localhost:5173` / `127.0.0.1:5173` by default |