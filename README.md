# Realsee Overlay

基于 **Realsee 开放平台** + **Cloudflare** 的 3D 空间增强层多租户 SaaS。

---

## 架构

```
realsee-overlay/
├── apps/
│   ├── web/              # 前端 (React + Vite)
│   │   ├── src/
│   │   │   ├── pages/       # Landing / Dashboard / 编辑器 / Viewer
│   │   │   ├── components/  # Menu / Tags / Minimap
│   │   │   ├── locales/    # i18n (8种语言)
│   │   │   └── lib/         # API 客户端
│   │   └── wrangler.toml    # Cloudflare Pages
│   │
│   └── api/              # 后端 (Cloudflare Workers + Hono)
│       ├── src/
│       │   ├── index.ts      # 入口
│       │   ├── schema.ts    # Drizzle Schema
│       │   ├── middleware/  # tenantAuth
│       │   ├── lib/         # 租户工具
│       │   └── routes/      # API 路由 (spaces/tags/menu/...)
│       └── wrangler.toml    # Cloudflare Workers
│
├── packages/shared/      # 共享类型
├── data/schema.sql      # D1 数据库 Schema
```

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + Vite + React Router |
| 3D | @realsee/five |
| 后端 | Cloudflare Workers + Hono |
| 数据库 | Cloudflare D1 |
| 存储 | Cloudflare R2 |
| 部署 | Cloudflare Pages + Workers |

---

## 套餐

| 套餐 | 空间数 | 用户数 | 存储 | 特性 |
|------|--------|--------|------|------|
| Free | 3 | 1 | 1 GB | 基础增强层 |
| Pro | 50 | 10 | 50 GB | 统计/密码/白标 |
| Enterprise | 无限制 | 无限制 | 500 GB | 全特性 |

---

## 部署

```bash
# 1. 安装依赖
npm install

# 2. 配置 Cloudflare
npx wrangler login
wrangler d1 create realsee-overlay
wrangler r2 bucket create realsee-overlay-media
wrangler kv:namespace create REALSEE_OVERLAY

# 编辑 apps/api/wrangler.toml 填入 database_id

# 3. 初始化数据库
npm run db:push

# 4. 部署
npm run deploy

# 访问
https://yourdomain.com/admin
```

---

## 开发

```bash
npm run dev:web    # 前端 localhost:5173
npm run dev:api   # API localhost:8787
```

---

## 公开访问

```
查看空间: /view/{tenantSlug}/{spaceId}
```
