# Deploying **Soul Space** to Vercel with MongoDB Atlas

“Soul Space” is a simple loneliness app for **youth + elderly**: rough-local people, forums, and pen/email pals. Demo only.

One Vercel project using Services:

- `/` → React frontend (`react-starter/`)
- `/api/*` → FastAPI backend (`python-starter/`)

Config: `vercel.json` at repo root.

## 1. Create the Atlas database

1. Sign in at <https://cloud.mongodb.com>; create a project → **Free (M0)** cluster.
2. Region near your Vercel region (e.g. AWS `eu-west-1`/`us-east-1`).
3. **Database Access** → add user; role `Read and write to any database`. Save password.
4. **Network Access** → `0.0.0.0/0` for demo (tighten later).
5. **Connect → Drivers → Python**; copy `mongodb+srv://...`. Add DB name before `?`:
```
mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/hackathon?retryWrites=true&w=majority
```

## 2. Seed demo data (optional, runs on your laptop, not Vercel)

No real people/emails/locations. Demo-only password is not a real secret.

```bash
# needs MONGODB_URI + DB_NAME in python-starter/.env or shell
python python-starter/scripts/seed_nearby.py
```

Creates ~8 demo users, ~4 forums, sample posts, 1 pal, 1 pending request. Idempotent.

## 3. Import repo into Vercel

1. Push branch to GitHub.
2. **Add New → Project → Import Git Repository**.
3. Import at **repo root**; leave Root Directory empty. `vercel.json` owns build. Preset **Other**.

## 4. Environment variables

Vercel → **Settings → Environment Variables**, add for **Production, Preview, Development**:

```
MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/hackathon?retryWrites=true&w=majority
DB_NAME=hackathon
MONGODB_MAX_POOL_SIZE=5
JWT_SECRET=<random-32+>
CORS_ORIGINS=http://localhost:3000
```

Don't commit Atlas URI / `JWT_SECRET`. `.env` is untracked.

## 5. Deploy & check

`/`, `/nearby`, `/forums`, `/api/health`, `/api/users/nearby`, `/api/docs`, `/api/demo`.

## Local development

```bash
docker compose up -d
cd python-starter
cp .env.example .env
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cd src && uvicorn fastapiproject.main:app --reload --port 8080

# other terminal
cd react-starter && npm install && npm start
```

`npm start` proxies `/api` → `http://localhost:8080`.

## Safeguarding

Demo only. No real safeguarding, age verification, moderation. No in-app chat. No exact location stored. Contact revealed only on mutual accept + opt-in.
