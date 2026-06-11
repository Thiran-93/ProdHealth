# GitHub setup — ProdHealth

**Account:** [Thiran-93](https://github.com/Thiran-93)  
**Repository:** https://github.com/Thiran-93/ProdHealth (private)

Use **git only** in the terminal — no GitHub CLI (`gh`) required. Create repos in the browser at github.com.

## Current local state

- Branch: `main`
- Remote `origin` → `https://github.com/Thiran-93/ProdHealth.git`
- `.env` is **gitignored** — never commit credentials
- `StageHealth/` is **excluded** (separate repo at `Desktop\StageHealth`)

## Step 1 — Create empty private repo (browser)

1. Open https://github.com/new
2. **Owner:** Thiran-93
3. **Repository name:** `ProdHealth`
4. **Visibility:** Private
5. Leave **README**, **.gitignore**, and **license** unchecked (local project already has them)
6. Click **Create repository**
7. On the empty-repo page, skip the `gh` quick-setup — use the commands below instead

## Step 2 — Push from your machine

```powershell
cd c:\Users\Thiranr\Desktop\ProdHealth
git branch -M main
git remote add origin https://github.com/Thiran-93/ProdHealth.git
git push -u origin main
```

If `origin` already exists:

```powershell
git remote set-url origin https://github.com/Thiran-93/ProdHealth.git
git push -u origin main
```

GitHub will prompt for sign-in (browser or personal access token).

### Personal access token (if password auth fails)

1. GitHub → Settings → Developer settings → Personal access tokens
2. Create a token with `repo` scope
3. Use the token as the password when `git push` asks

## Clone on another machine

```powershell
git clone https://github.com/Thiran-93/ProdHealth.git
cd ProdHealth
copy .env.example .env
# Edit .env with SC_RAII_USER / SC_RAII_PASS
npm install
npm run install:browsers
```

## Related repo

Stage (separate project): https://github.com/Thiran-93/StageHealth
