# ProdHealth — Glaukos SCRAII Production API Health

**Environment:** `https://www.scraii.com`  
**Client:** Glaukos

## Projects in this folder

| Folder | Environment | URL |
|--------|-------------|-----|
| **`.`** (this root) | Production | `https://www.scraii.com` |
| **`StageHealth/`** (folder link → `Desktop\StageHealth`) | Stage | `https://stage.scraii.com` |

## Run production

```bash
cd c:\Users\Thiranr\Desktop\ProdHealth
npm run test:all
```

## Run stage

```bash
cd c:\Users\Thiranr\Desktop\StageHealth
npm run test:all
```

### VS Code — see StageHealth under ProdHealth

`ProdHealth/StageHealth` is a **folder link** to `Desktop\StageHealth` (same files). Refresh the explorer if you don’t see it yet.

To see **ApiTesting → ProdHealth → StageHealth** as three top-level folders, open **`Glaukos-Health.code-workspace`** (File → Open Workspace from File).

See `docs/FRAMEWORK_GUIDE.md` (prod) and `../StageHealth/README.md` (stage) for full documentation.
