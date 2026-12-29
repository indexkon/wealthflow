# WealthFlow · Personal Financial Analysis PWA

可部署至 GitHub Pages 并作为 iOS / Android 原生 PWA 使用的个人财富管理应用，按 **Flow / Asset / Bond** 三大核心模块构建。

## 隐私与安全设计
- **零个人数据仓库**：公开代码库中不含任何真实账户余额、持仓明细、家人姓名、表格 ID、API Token 或明文密钥。
- **每台新设备首次访问校验**：内置加盐 20,000 轮迭代 SHA-256 设备访问锁屏；每台新设备首次打开必须通过访问密钥校验，校验通过后在当前设备持久运行（支持随时手动「锁定本设备」）。
- **私有云端双向同步**：数据仅存储于您自己的私有 Google Sheet（Apps Script Web App + 自定义 `SYNC_TOKEN`），支持 HTML ↔ Google Sheet 双向同步。
- **IBKR 接口直连联动**：Flow 中的 `IBKR` 结余与 Asset 中的 `债券组合净市值 / 股票组合` 直接通过 IBKR Flex Web Service（只读 API）实时联动，不读取 Google Sheet 旧值，并自动双向写回 Google Sheet。

## 部署到 GitHub Pages
仓库已内置 `.nojekyll` 与 `.github/workflows/pages.yml`：
1. 推送代码到 GitHub 仓库的 `main` 分支；
2. 在仓库 **Settings → Pages → Build and deployment** 中选择 **GitHub Actions**；
3. 自动发布后即可获得 HTTPS 专属地址，在 iPhone Safari（分享 → 添加到主屏幕）或 Android Chrome（安装应用）中作为原生 App 使用。
