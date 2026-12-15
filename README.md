<p align="center">
  <img src="https://raw.githubusercontent.com/zhaomaota97/focus-infra/main/docs/assets/banner-ecosystem.png" alt="focus-word" width="100%" />
</p>

# focus-word

<p align="center">
  <b>单词学习 H5 客户端 + 自托管本地后端</b><br/>
  <sub>React 19 · TypeScript · Vite · Python HTTP Gateway · PostgreSQL 17 / SQLite</sub>
</p>

<p align="center">
  <a href="https://github.com/zhaomaota97/focus-word/commits/main"><img alt="last commit" src="https://img.shields.io/github/last-commit/zhaomaota97/focus-word?color=3da639" /></a>
  <img alt="stack" src="https://img.shields.io/badge/stack-TypeScript-1f3a5f" />
  <img alt="license" src="https://img.shields.io/badge/license-MIT-3da639" />
  <a href="https://github.com/zhaomaota97/focus-infra/blob/main/docs/ECOSYSTEM.md"><img alt="ecosystem" src="https://img.shields.io/badge/eco-Focus%20Suite-6f42c1" /></a>
  <a href="https://github.com/zhaomaota97/focus-word/stargazers"><img alt="stars" src="https://img.shields.io/github/stars/zhaomaota97/focus-word?style=social" /></a>
</p>

> **本仓库是 [Focus 生态](https://github.com/zhaomaota97/focus-infra/blob/main/docs/ECOSYSTEM.md) 里的实验项目**：
> 与账号中心、部署流水线等平台服务共享同一套工程约定，但**没有强依赖**，可以独立运行。

---

## ✨ 特性

| 能力 | 说明 |
|---|---|
| 纯 H5 应用 | React 19 + React Router + TanStack Query + Zustand，可直接嵌 WebView，也可当桌面浏览器应用 |
| 双后端模式 | **本地模式**（Python 网关 + SQLite，零依赖起跑）与**PostgreSQL 模式**（更接近线上数据形态） |
| 账号与会话 | 本地账号种子脚本，登录态走前端 store；账号设置、学习计划等页面齐全 |
| 词库与复习 | 词条、词书、复习队列、学习统计等页面与状态管理 |
| 资源校验工具链 | 构建后校验产物、资源完整性、冷启动冒烟（`verify:build` / `verify:resources` / `verify:smoke`） |
| 编码工具 | `tools/bay4_codec.py` + `vendor/bay4-1.0.0.js`：与既有数据格式互通 |
| 一键本地起服 | `npm start` = 构建 SPA + 启动 Python 本地服务器 |

---

## 🧭 生态位

```mermaid
flowchart LR
    U["浏览器 / WebView"] --> S["<b>focus-word</b><br/>SPA + 本地网关"]
    S --> L["本地 SQLite"]
    S --> P[("PostgreSQL 17<br/>可选")]
    S -. 复用工程约定 .-> I["focus-infra<br/>部署 / CI"]
    S -. 可选接入 .-> A["focus-auth<br/>统一账号"]
```

| 仓库 | 职责 | 与本仓库的关系 |
|---|---|---|
| [focus-auth](https://github.com/zhaomaota97/focus-auth) | 统一账号（Logto + 短信桥） | 可选接入：可替换本地账号 |
| [focus-db](https://github.com/zhaomaota97/focus-db) | 共享 PostgreSQL | 无直接依赖（自带本地库） |
| [focus-infra](https://github.com/zhaomaota97/focus-infra) | Traefik 边缘 + 可复用部署流水线 | 复用其构建/部署约定 |
| [focus-updates](https://github.com/zhaomaota97/focus-updates) | 自建 OTA 更新服务 | 无直接依赖 |
| [focus-llm](https://github.com/zhaomaota97/focus-llm) | 统一 LLM 网关 + 积分计费 | 无直接依赖 |
| [caixin-app](https://github.com/zhaomaota97/caixin-app) | 看财新 App 阅读器 | 无直接依赖 |
| [caixin-web](https://github.com/zhaomaota97/caixin-web) | 看财新 Web 阅读器 + API | 无直接依赖 |
| [recall-api](https://github.com/zhaomaota97/recall-api) | Recall 后端 | 无直接依赖 |
| [recall-web](https://github.com/zhaomaota97/recall-web) | Recall 网页端 | 无直接依赖 |
| [recall-app](https://github.com/zhaomaota97/recall-app) | Recall App | 无直接依赖 |
| [voucherledger](https://github.com/zhaomaota97/voucherledger) | 账账包（代账工作台） | 无直接依赖 |
| [focus-website](https://github.com/zhaomaota97/focus-website) | 官网 / 导航 / 下载页 | 无直接依赖 |

> 完整架构图与四条主线（账号 / 部署 / 分发 / AI）见 [ECOSYSTEM.md](https://github.com/zhaomaota97/focus-infra/blob/main/docs/ECOSYSTEM.md)。

---

## 🏗 架构

```mermaid
flowchart TB
    subgraph Browser["浏览器 / WebView"]
        SPA["spa/<br/>React 19 + TS + Vite"]
        STORE["Zustand store<br/>会话 / 学习状态"]
        QUERY["TanStack Query<br/>数据缓存"]
        SPA --> STORE
        SPA --> QUERY
    end

    subgraph Gateway["本地网关（Python）"]
        SRV["run_local_server.py"]
        SHAN["shanbay_server.py<br/>HTTP 接口"]
        COMPAT["postgres_compat.py<br/>兼容层"]
        SRV --> SHAN
        SHAN --> COMPAT
    end

    subgraph Data["数据层"]
        SQLITE[("SQLite 本地库")]
        PG[("PostgreSQL 17")]
    end

    QUERY -->|HTTP| SRV
    COMPAT --> SQLITE
    COMPAT -. 可选 .-> PG
```

- SPA 只依赖相对路径接口，网关地址在 `spa/vite.config.ts` 的代理里配置
- 本地模式默认 SQLite，零外部依赖；`postgres:start` 可拉起本地 PG 集群切换到 PG 模式
- 兼容层负责把旧数据格式（`bay4` 编码）与当前模型对齐

---

## 🧰 技术栈

| 层 | 选型 |
|---|---|
| 前端 | React 19 · TypeScript · Vite · React Router · TanStack Query · Zustand |
| 样式 | 原生 CSS（按页面分包：`add-word.css`、`account-flow.css`…）+ 局部 Tailwind |
| 网关 | Python 3（`http.server` 扩展）+ `psycopg` |
| 数据 | SQLite（默认） / PostgreSQL 17（可选） |
| 工具 | Node 脚本（构建校验、资源同步）+ Python 脚本（编码、集群管理） |

---

## 📁 目录结构

```
focus-word/
├── spa/                 # 前端应用（Vite 根）
│   ├── src/             # 页面、组件、store、hooks
│   ├── public/          # 静态资源（构建时同步）
│   ├── index.html
│   ├── tsconfig.json
│   └── vite.config.ts   # dev 代理 → 本地网关
├── tools/               # 本地后端与工具链
│   ├── run_local_server.py    # 启动入口（静态托管 + API 代理）
│   ├── shanbay_server.py      # HTTP 接口实现
│   ├── postgres_cluster.py    # 本地 PG 集群 start/stop/status
│   ├── postgres_compat.py     # 数据兼容层
│   ├── seed_local_account.py  # 种子账号
│   ├── bay4_codec.py          # 旧格式编解码（配合 vendor/bay4-1.0.0.js）
│   └── verify-*.mjs           # 构建/资源/冒烟校验
├── vendor/              # 第三方运行时（bay4、lottie）
├── config/              # postgres.example.json 等示例配置
├── docs/                # ARCHITECTURE / SETUP / RESOURCES
└── package.json
```

---

## 🚀 快速开始

```bash
# 1) 安装依赖
npm ci

# 2) 开发模式（前端热更新；网关需另起）
npm run dev                       # Vite → http://localhost:5173
npm run serve:local               # Python 本地网关

# 3) 生产构建 + 本地跑一遍
npm start                         # = npm run build && npm run serve:local

# 4) 质量校验
npm run spa:typecheck
npm run verify:build
npm run verify:resources
npm run verify:smoke
```

### 可选：PostgreSQL 模式

```bash
cp config/postgres.example.json config/postgres.json   # 填连接信息
npm run postgres:start
npm run postgres:status
npm run serve:local
```

---

## ⚙️ 环境变量与配置

| 名称 | 位置 | 必填 | 说明 |
|---|---|---|---|
| `DATABASE_URL` | 网关环境变量 | 否 | 不给则用本地 SQLite |
| `PG_*` | `config/postgres.json` | 否 | 本地 PostgreSQL 集群连接参数 |
| 前端接口前缀 | `spa/vite.config.ts` 代理 | 是 | 开发期把 `/api` 代理到本地网关 |
| 构建产物目录 | `spa:build` + `tools/sync-spa-public.mjs` | 是 | 构建后同步 public 资源 |

> 生产部署请把配置放在部署机（不入库），仓库里只保留 `config/postgres.example.json`。

---

## 🔌 本地接口

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/health` | 网关健康检查 |
| GET | `/api/words` | 词条列表（分页/筛选） |
| POST | `/api/words` | 新增词条 |
| GET | `/api/review/queue` | 取复习队列 |
| POST | `/api/review/result` | 提交一次复习结果 |
| GET/POST | `/api/account/*` | 账号信息与设置 |

> 具体字段以 `tools/shanbay_server.py` 的路由实现为准；本地模式与 PG 模式共用同一套路由。

---

## 📦 构建与发布

```bash
npm run build          # typecheck + vite build + 资源同步
npm run verify:build   # 产物完整性
```

- 产物在 `spa/dist`，由 `run_local_server.py` 静态托管
- 如需上公网，建议套用 [focus-infra](https://github.com/zhaomaota97/focus-infra) 的可复用流水线（`type: static`，构建命令 `npm ci && npm run build`，`dist_dir: spa/dist`）

---

## 🩺 排障

<details>
<summary><b>前端 404 / 接口 502</b></summary>

先确认本地网关是否起来（`npm run serve:local`），再看 `spa/vite.config.ts` 的代理前缀是否与网关路由一致。
</details>

<details>
<summary><b>`verify:smoke` 失败</b></summary>

冷启动冒烟需要先 `npm run build`；若之前用 PG 模式跑过，清掉本地 SQLite 再试一次，排除脏数据。
</details>

<details>
<summary><b>PG 模式连不上</b></summary>

`npm run postgres:status` 看集群是否真的起来；`config/postgres.json` 若从示例复制，注意端口与数据目录不要和系统已有实例冲突。
</details>

<details>
<summary><b>资源校验报缺文件</b></summary>

`tools/verify-resources.mjs` 会对比 `spa/public` 与 `vendor/`；执行 `npm run spa:build`（内含 `sync-spa-public.mjs`）重新同步。
</details>

---

## 🗺 路线图

- [ ] 统一账号接入（可选切换 focus-auth 的 OIDC 登录）
- [ ] 复习算法可配置（当前内置固定调度）
- [ ] 打包成可嵌入 WebView 的单文件产物

---

## ⚖️ 许可与声明

仅供个人学习研究使用，不提供商业使用许可或任何担保。第三方运行时位于 `vendor/`，其授权随各自项目。
