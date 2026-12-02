# shr.fs.kg — 小链接 · 大世界

> SHORT LINKS · BIG WORLD

`shr.fs.kg` 是一个**品牌落地页**。它不再提供短链接生成、服务导航或入口转发，只保留品牌展示与理念表达。

站点是纯静态页面：**不生成、不存储、不追踪任何链接数据**，也没有后端、数据库或 Serverless / Edge Functions。

---

## 站点定位

原来的两个短链接服务（Cloudflare Workers）已全部移除，`/sl`、`/sr` 转发规则也已从 `vercel.json` 中删除。新版站点只做三件事：

- 展示 `shr.fs.kg` 域名与「小链接 · 大世界」品牌
- 讲述对简洁、速度、可靠的理解
- 提供一个可复制的域名展示卡片（纯前端剪贴板，无网络请求）

页面从上到下分为四个部分：

| 区块 | 内容 |
| --- | --- |
| 首屏 | 品牌标题、简介、主行动按钮、域名卡片 |
| 关于 | 域名理念文字 + 「长 / 短」概念对比示意 |
| 理念 | 简洁即力量、快一点再快一点、安静地可靠 |
| 结语 | 品牌口号收尾，支持回到顶部 |

> 「长 / 短」对比仅为概念示意，不代表任何可用的短链生成服务。

---

## 技术栈

- Vite 5 + React 18 + TypeScript（纯静态构建，无 SSR、无后端）
- 无 UI 框架依赖，样式为单文件 CSS（`src/styles.css`）
- CSS 变量支持浅色 / 深色 / 跟随系统三种主题，切换状态存于 `localStorage`
- 品牌主色 `#e5392e`，深色主题下调整为 `#ff6a58`
- 完整 SEO：`meta` 描述 / 关键词 / OG / Twitter Card / JSON-LD
- 响应式布局，适配桌面与移动端；支持跳转链接、`aria-live` 状态提示与 `prefers-reduced-motion`

## 目录结构

```
index.html            入口 HTML（SEO / OG / JSON-LD / favicon / 主题预加载）
public/               favicon.svg、robots.txt、sitemap.xml
src/
  App.tsx             页面结构（首屏 / 关于 / 理念 / 结语 / 页脚）
  data/site.ts        站点信息、导航、理念文案
  hooks/              主题切换、剪贴板复制
  components/         主题切换按钮、图标
  styles.css          全站样式（含响应式与深浅主题）
vercel.json           Vercel 静态部署配置
```

## 构建命令与输出目录

```bash
npm install
npm run dev        # 本地开发 http://localhost:5173
npm run typecheck  # tsc --noEmit
npm run build      # tsc --noEmit && vite build
npm run preview    # 预览 dist 产物
```

- 构建命令：`npm run build`
- 输出目录：**`dist`**（Vercel `outputDirectory: dist`）
- 安装命令：`npm install`（`.npmrc` 中 `production=false`，确保构建依赖被安装）

页面只有单页，无客户端路由，不需要 SPA 回退或 rewrite 配置。

---

## Vercel 部署

### 方式一：Git 导入（推荐）

1. 本目录已并入 `portal-hub` 仓库（远端 `https://github.com/lukuochiang/portal-hub.git`），
   推送：`git push origin main`（若默认分支不是 `main`，用 `git branch --show-current` 确认后替换）。
2. 打开 Vercel → **Add New → Project → Import Git Repository**，选择 `lukuochiang/portal-hub`。
3. Framework Preset 会自动识别为 **Vite**；如需手动设置：

   | 配置项 | 值 |
   | --- | --- |
   | Framework Preset | Vite |
   | Root Directory | `shr` |
   | Build Command | `npm run build` |
   | Output Directory | `dist` |
   | Install Command | `npm install` |

4. 环境变量：**无需任何环境变量**。
5. 点击 **Deploy**。后续每次 `git push` 会自动触发构建部署（Production 部署对应 `main` 分支）。

### 方式二：Vercel CLI

在本目录（`portal-hub/shr`）下执行：

```bash
npm i -g vercel
vercel login
vercel link          # 关联到 Vercel 项目（首次）
vercel --prod        # 构建并部署到生产环境
```

`vercel --prod` 会先在本地执行 `npm run build`，再上传 `dist`。

> 由于本目录是 `portal-hub` 仓库的子目录，请确认 Vercel 项目的 **Root Directory** 为 `shr`，
> 否则会把整个仓库当作项目根目录而找不到 `package.json`。

---

## 绑定自定义域名 shr.fs.kg

1. Vercel 项目页 → **Settings → Domains** → 输入 `shr.fs.kg` → **Add**。
2. Vercel 会针对该域名给出**它实际要求的 DNS 记录**（域名注册商/解析商不同，要求可能不同）。
   **必须以 Vercel 控制台当前显示的记录为准**，常见为以下两种之一：

   - **A 记录**（适用于 `fs.kg` 解析商支持根域名 A 记录时）：
     `shr.fs.kg` → Vercel 给出的 IPv4 地址（控制台会直接显示并支持一键复制）
   - **CNAME 记录**（适用于解析商支持 ALIAS / ANAME / CNAME Flattening 时）：
     `shr.fs.kg` → `cname.vercel-dns.com`（以控制台显示值为准）

3. 建议同时添加 `www.shr.fs.kg` 并在 Vercel 中将其设为重定向到 `shr.fs.kg`（可选）。
4. 添加后在 Vercel 控制台确认该域名状态为 **Valid Configuration**，且 SSL 证书为 **Valid**。
   Vercel 会自动签发并续期证书，无需手动上传。

### DNS 生效验证

```bash
# 查看解析是否已指向 Vercel（以控制台给出的目标值为准）
dig shr.fs.kg A +short
dig shr.fs.kg CNAME +short

# 查看 HTTPS 与响应头
curl -I https://shr.fs.kg/
curl -s https://shr.fs.kg/ | grep -o '<title>.*</title>'
```

判定标准：

1. `dig` 返回的地址与 Vercel 控制台要求的值一致；
2. `curl -I https://shr.fs.kg/` 返回 `HTTP/2 200` 且带 `server: Vercel`；
3. 浏览器访问无证书告警，页面标题为 `小链接 · 大世界 — shr.fs.kg`。

DNS 全球生效通常需要几分钟到 48 小时；Vercel 控制台的域名状态变为 Valid 即表示校验通过。

---

## 部署后验证清单

| 项目 | 预期结果 |
| --- | --- |
| 页面标题 | `小链接 · 大世界 — shr.fs.kg` |
| favicon | `/favicon.svg` 返回 200，浏览器标签显示品牌图标 |
| `/robots.txt`、`/sitemap.xml` | 均返回 200 |
| 首屏 | 显示品牌标题、简介与域名卡片；无任何服务入口或长链接输入框 |
| 复制域名 | 点击后提示「域名已复制到剪贴板」 |
| 主题切换 | 浅色 / 深色 / 跟随系统三种状态循环，刷新后保持 |
| 移动端 | 断点 900px / 720px / 420px：导航自适应、理念卡片单列、按钮铺满 |
| 无障碍 | 支持键盘 Tab 导航、跳转链接、「跳到主要内容」、`aria-live` 状态提示 |
| 网络请求 | 除自身静态资源外，无 XHR / Fetch 请求（可在 DevTools Network 面板确认） |

---

## 回滚方法

1. **推荐（即时）**：Vercel 项目 → **Deployments** → 选中上一个正常部署 → **Promote to Production**。
   无需重新构建，数秒内生效。
2. **代码回滚**：`git revert <commit>` 或 `git reset --hard <commit>` 后 `git push`，
   触发新的生产部署。
3. **摘除域名（极端情况）**：Settings → Domains → Remove `shr.fs.kg`，
   并在解析商处删除对应记录。
