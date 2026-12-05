# DevFind-AI-Powered-Developer-Resource-Finder
> DevFind collects programming resources like code editors, compilers, debugging and AI tools in one place. Its AI chatbot understands natural queries, suggests relevant websites with brief summaries and direct links, helping developers easily find organized learning resources.

## Local development

Use Node.js 24 and npm. Install each app from its own folder with `npm ci`.

Set up the development database as described below, then start Express in one terminal.

```sh
cd backend
npm run dev
```

Start Vite in another terminal from the repository root.

```sh
cd frontend
npm run dev
```

Open the local URL printed by Vite. The directory loads its resources through Vite's same-origin `/api` proxy. Express uses port 3000 by default. If you change `PORT`, point Vite's `DEVFIND_API_ORIGIN` at the matching local API URL.

In each folder, run `npm run build`, `npm run lint`, and `npm test`. The frontend build outputs `frontend/dist/`. The backend build generates Prisma Client, and `npm start` starts Express.

### Development database

Set `DATABASE_URL` to the pooled development Neon URL and `DIRECT_URL` to the direct URL. The backend commands load `backend/.env` when present. Variables already set in the process environment take precedence. Use the names in `backend/.env.example` and keep actual values outside Git.

Run these commands from `backend/`.

```sh
npm run build
npm run db:check
npm run db:migrate
```

The connection check runs a read-only query. Prisma uses `DIRECT_URL` to apply the catalog schema and initial data migrations. Each migration runs once per database, so repeating this setup preserves later catalog edits.

### AI assistant

Set `GROQ_API_KEY` in the backend environment to enable AI responses. `GROQ_MODEL` defaults to `openai/gpt-oss-20b`. If the provider is unavailable, the chat shows keyword matches from the catalog. Chat context lasts while the chat page is open.


### Web search

DevFind v1 offers **Search the web** in chat when the catalog has no suitable match. Set `TAVILY_API_KEY` in the backend environment to enable it. Each click runs one Tavily Basic Search and shows up to five external results with source domains and direct links. Web results stay in the active chat. An administrator can add a useful result through the existing catalog dashboard to make it available for catalog recommendations and comparisons.

On Render, set the key in the backend service’s Environment settings and redeploy. If Tavily is unavailable or its quota runs out, the web search action displays an error and catalog chat remains available.

### Admin access

After applying the admin migration, set a random `ADMIN_JWT_SECRET` of at least 32 bytes in the backend environment. For production, set `ADMIN_ORIGIN` to the frontend's HTTPS origin, without a trailing slash.

Create the first administrator from `backend/`. Enter the email and password privately when prompted.

```sh
read -rp 'Admin email: ' devfind_admin_email
read -rsp 'Admin password: ' devfind_admin_password
printf '\n'
ADMIN_EMAIL="$devfind_admin_email" ADMIN_PASSWORD="$devfind_admin_password" npm run admin:create
unset devfind_admin_email devfind_admin_password
```

Open `/admin` in the frontend. Existing administrators can sign in and manage resources and categories.
