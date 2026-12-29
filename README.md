# Flarekit

一个可直接部署到 Cloudflare Workers 的电商模板站：前台销售（商品目录、购物车、PayPal 结算、用户中心）+ 后台管理（商品、订单、优惠券、页面、汇率设置），支持中英双语与多币种。

技术栈：TanStack Start、React 19、Vite+（oxlint/oxfmt/Vitest）、Tailwind CSS v4、shadcn UI SDK、Void（D1 + Drizzle）、Better Auth、PayPal。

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
# 可选：Resend 发信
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

之后访问 `/admin` 进入后台。

## 环境变量

| 变量                                        | 必填 | 说明                                                                                 |
| ------------------------------------------- | ---- | ------------------------------------------------------------------------------------ |
| `BETTER_AUTH_SECRET`                        | 是   | Better Auth 会话签名密钥                                                             |
| `PAYPAL_CLIENT_ID` / `PAYPAL_CLIENT_SECRET` | 否   | PayPal API 凭据；未配置时结算不可用                                                  |
| `PAYPAL_API_BASE`                           | 否   | 默认沙箱 `https://api-m.sandbox.paypal.com`，正式环境改为 `https://api-m.paypal.com` |
| `RESEND_API_KEY` / `EMAIL_FROM`             | 否   | 配置后发送下单确认邮件                                                               |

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
  schema.ts         Drizzle 表结构（商品、SKU、订单、优惠券、页面、设置、Better Auth）
  seed.ts           示例分类与商品
  migrations/       生成的 SQL 迁移
src/
  lib/              业务逻辑与 server functions（catalog、cart、checkout、coupon、prefs、admin-*）
  components/       通用组件与后台表单
  routes/
    _shop/          前台：首页、商品列表/详情、购物车、结算、内容页、账户/订单
    admin/          后台：商品、订单、优惠券、页面、设置
    login.tsx       登录/注册
  styles.css        Tailwind 与主题变量
```

## 功能概览

- 前台：分类与商品列表、商品详情（多 SKU/库存）、购物车（cookie，服务端计价）、PayPal 结算、用户订单列表与详情。
- 后台：商品增删改查（图片/SKU/上架/推荐）、订单状态流转、优惠券（百分比/固定金额、门槛、有效期）、页面内容（双语，发布后出现在页脚）、汇率维护。
- 多币种：商品价格以 USD cents 存储，按设置页汇率换算显示；头部可切换货币。
- 多语言：中/英切换，商店页文案与商品名称/分类/页面随语言变化；后台保持英文。
- 邮件：可选通过 Resend 发送下单确认。

## 部署

项目使用 Void 管理 D1/R2，Worker 兼容日期在 `void.config.ts` 中配置。

```bash
pnpm exec void deploy
```

首次部署前需配置线上环境变量（`BETTER_AUTH_SECRET`、PayPal 凭据等）并执行远程迁移：

```bash
pnpm exec void db migrate --remote
```
