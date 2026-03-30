# Realsee Overlay MVP

基于 Realsee 开放平台 + Cloudflare 生态的 3D 空间增强层（类似 MPskin）。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + TypeScript + Vite |
| 3D 渲染 | @realsee/five (Three.js-based) |
| 后端 | Cloudflare Workers + Hono |
| 数据库 | Cloudflare D1 (SQLite) |
| 存储 | Cloudflare R2 |
| 缓存 | Cloudflare KV |
| 部署 | Cloudflare Pages + Workers |

## 功能清单

- [x] 多语言切换（i18next，8种语言）
- [x] 高级标签（info/popup/video/audio/link/html）
- [x] 多媒体菜单
- [x] 品牌化（Logo/颜色/字体）
- [x] 入口弹窗
- [x] 楼层/Scan Point 管理
- [x] Minimap（户型图 + 位置指示）
- [x] Highlight Reels
- [x] 密码保护
- [x] 用户管理 + 多租户
- [x] White-label
- [x] 数据统计 + 热力图
- [x] Tag 导入/导出 CSV

## 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/YOUR_USERNAME/realsee-overlay-mvp.git
cd realsee-overlay-mvp
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置 Cloudflare

```bash
# 登录 Cloudflare
npx wrangler login

# 创建 D1 数据库
wrangler d1 create realsee-overlay
# 将返回的 database_id 填入 wrangler.toml

# 创建 KV 命名空间
wrangler kv:namespace create REALSEE_OVERLAY
# 将返回的 id 填入 wrangler.toml

# 创建 R2 bucket
wrangler r2 bucket create realsee-overlay-media
```

### 4. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env，填入 Realsee AK/SK
```

### 5. 初始化数据库

```bash
npm run db:push
```

### 6. 启动开发服务器

```bash
npm run dev
```

访问 `http://localhost:5173/admin` 开始使用。

## 部署

### 前端（Cloudflare Pages）

```bash
npm run deploy
```

### 后端（Cloudflare Workers）

```bash
npx wrangler deploy
```

## 项目结构

```
realsee-overlay-mvp/
├── src/
│   ├── components/          # React 组件
│   │   ├── menu/           # 菜单面板
│   │   ├── tags/           # 标签弹窗
│   │   └── minimap/        # 小地图
│   ├── pages/
│   │   ├── admin/          # 管理后台
│   │   └── viewer/         # 访客视图
│   ├── lib/                # 工具函数
│   ├── types/              # TypeScript 类型
│   ├── styles/             # 全局样式
│   ├── locales/            # i18n 翻译文件
│   └── i18n.ts             # i18next 配置
├── server/
│   └── src/
│       ├── routes/         # API 路由
│       ├── middleware/     # 中间件
│       ├── schema.ts      # Drizzle Schema
│       └── index.ts        # Workers 入口
├── data/
│   └── schema.sql         # D1 数据库 Schema
└── wrangler.toml           # Cloudflare Workers 配置
```

## 配置 Realsee API

1. 注册 [Realsee 开放平台](https://open-platform.realsee.com)
2. 获取 Access Key 和 Secret Key
3. 在管理后台 Settings 中填入凭证
4. 添加 Realsee Space ID 即可同步数据

## 许可证

MIT
