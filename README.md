# Flarekit

一个可直接部署到 Cloudflare Workers 的电商模板站：前台销售（商品目录、搜索/排序/分页、商品评价、购物车、PayPal 结算、用户中心）+ 后台管理（仪表盘、商品、分类、订单、评价、优惠券、页面、汇率设置），支持中英双语与多币种。

技术栈：TanStack Start、React 19、Vite+（oxlint/oxfmt/Vitest）、Tailwind CSS v4、shadcn UI SDK、Void（D1 + R2 + Drizzle）、Better Auth、PayPal。

## 快速开始

```bash
pnpm install

# 本地环境变量（.env，已在 .gitignore 中）
cat > .env <<'EOF'
BETTER_AUTH_SECRET=请用随机字符串（至少 32 位）
# 可选：PayPal 沙箱/正式凭据，未配置时结算会提示未启用
PAYPAL_CLIENT_ID=
PAYPAL_CLIENT_SECRET=
PAYPAL_API_BASE=https://api-m.sandbox.paypal.com
# 可选：PayPal webhook ID（用于接收支付完成/退款回调）
PAYPAL_WEBHOOK_ID=
# 可选：Resend 发信（下单确认、验证/重置密码），未配置时打印到控制台
RESEND_API_KEY=
EMAIL_FROM=
EOF

# 重置本地 D1、执行迁移并写入示例分类/商品
pnpm exec void db seed

pnpm dev        # http://localhost:5959
```

### 创建管理员

1. 打开 `/login`，切换到注册（Sign up）创建账号。
2. 在本地数据库里把该账号设为管理员：

```bash
pnpm exec void db execute "UPDATE user SET role='admin' WHERE email='you@example.com'"
```

之后访问 `/admin` 进入后台。配置了 `ADMIN_HOST` 时，后台只在 `https://<ADMIN_HOST>/admin` 打开。

## 环境变量

| 变量                                        | 必填 | 说明                                                                                                                                                                             |
| ------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`                        | 是   | Better Auth 会话签名密钥                                                                                                                                                         |
| `PAYPAL_CLIENT_ID` / `PAYPAL_CLIENT_SECRET` | 否   | PayPal API 凭据；未配置时结算不可用                                                                                                                                              |
| `PAYPAL_API_BASE`                           | 否   | 默认沙箱 `https://api-m.sandbox.paypal.com`，正式环境改为 `https://api-m.paypal.com`                                                                                             |
| `PAYPAL_WEBHOOK_ID`                         | 否   | PayPal webhook 校验 ID，用于接收支付/退款回调                                                                                                                                    |
| `RESEND_API_KEY` / `EMAIL_FROM`             | 否   | 配置后发送下单确认、邮箱验证与重置密码邮件                                                                                                                                       |
| `ADMIN_HOST`                                | 否   | 把后台放到独立主机名（如 `admin.example.com`，须与请求的 Host 头完全一致）。设置后商店域名下的 `/admin` 返回 404，后台接口拒绝其他主机名的请求，管理员会话 cookie 也不会发到商店 |

## 脚本

| 命令                                | 说明                                       |
| ----------------------------------- | ------------------------------------------ |
| `pnpm dev`                          | 本地开发（端口 5959）                      |
| `pnpm build`                        | 生产构建                                   |
| `pnpm preview`                      | 预览构建结果                               |
| `pnpm check`                        | 格式 + Lint 检查（Vite+）                  |
| `pnpm fmt`                          | 格式化                                     |
| `pnpm test`                         | 单元测试（Vitest）                         |
| `pnpm exec tsc --noEmit`            | 类型检查                                   |
| `pnpm exec void db generate`        | 从 `db/schema.ts` 生成迁移                 |
| `pnpm exec void db migrate`         | 应用迁移                                   |
| `pnpm exec void db seed`            | 重置本地库并写种子数据                     |
| `pnpm exec void db execute "<sql>"` | 对本地库执行 SQL（加 `--remote` 操作线上） |

## 目录结构

```
db/
  schema.ts         Drizzle 表结构（商品、SKU、订单、优惠券、页面、设置、评价、地址、Better Auth）
  seed.ts           示例分类与商品
  migrations/       生成的 SQL 迁移
docs/
  missing-features.md  功能缺失清单（后续迭代参考）
  ui-design-system.md  UI 审计、设计规范与改版说明
src/
  start.ts          全局请求中间件（CSRF、安全响应头）
  lib/              业务逻辑与 server functions（catalog、cart、checkout、coupon、prefs、uploads、admin-*）
  components/       通用组件与后台表单
  routes/
    _shop/          前台：首页、商品列表/详情、购物车、结算、内容页
    account/        用户中心：资料、头像、改密、邮箱验证、注销、地址簿、订单
    admin/          后台：仪表盘、商品、分类、订单、评价、优惠券、页面、设置
    login.tsx       登录/注册
    forgot-password.tsx / reset-password.tsx  找回密码
    robots[.]txt.ts / sitemap[.]xml.ts   SEO
    api/            认证、PayPal webhook、上传文件读取
  styles.css        Tailwind 与主题变量
```

## 设计系统

界面令牌、间距/字体/图标规范与本次改版说明见 [docs/ui-design-system.md](docs/ui-design-system.md)。

## 功能概览

- 前台：分类与商品列表（搜索、排序、分页）、商品详情（多 SKU/库存、评价、相关商品）、购物车（cookie，服务端计价）、PayPal 结算、用户订单列表与详情（含物流单号）。
- 账户：注册登录、找回/重置密码、头像、修改密码、邮箱验证、地址簿、删除账户。
- 后台：仪表盘（订单/收入/客户/低库存）、商品增删改查（图片上传到 R2、SKU/上架/推荐）、分类管理、订单搜索/筛选/状态流转/退款/CSV 导出、商品评价审核、优惠券（百分比/固定金额、门槛、有效期、次数限制）、页面内容（双语，发布后出现在页脚）、汇率维护。
- 多币种：商品价格以 USD cents 存储，按设置页汇率换算显示；头部可切换货币。
- 多语言：中/英切换，商店页文案与商品名称/分类/页面随语言变化；后台保持英文。
- 邮件：可选通过 Resend 发送下单确认、邮箱验证、重置密码；未配置时输出到服务端日志。
- 安全与 SEO：CSRF 校验、安全响应头、认证限流、robots.txt、sitemap.xml、OG 元信息。

## 已知限制

见 [docs/missing-features.md](docs/missing-features.md)；当前仍待完善的主要有：PayPal 沙箱端到端验证、后台双语、订单全量加载、富文本页面、e2e 测试与线上部署流程。

## 部署

项目使用 Void 管理 D1/R2，Worker 兼容日期在 `void.config.ts` 中配置。

```bash
pnpm exec void deploy
```

首次部署前需配置线上环境变量（`BETTER_AUTH_SECRET`、PayPal 凭据等）并执行远程迁移：

```bash
pnpm exec void db migrate --remote
```

### 后台使用独立域名（推荐）

不设置 `ADMIN_HOST` 时，后台和商店共用一个域名。上线后建议分开：

1. 域名已托管在 Cloudflare 时，在 `void.config.ts` 里给同一个 Worker 加上后台主机名：

   ```ts
   cloudflare: { routes: [{ pattern: 'admin.example.com', custom_domain: true }] },
   ```

2. 给 Worker 设置环境变量 `ADMIN_HOST=admin.example.com`，重新部署。

之后商店页头的后台链接会指向新地址，后台主机名不再向已登录用户展示商店页面（需要的话可单独套一层 Cloudflare Access）。本地想先体验，用 `ADMIN_HOST=admin.localhost:5959 pnpm dev` 启动后打开 `http://admin.localhost:5959/admin`（Chrome 支持 `*.localhost`）。
