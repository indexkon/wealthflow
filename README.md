# WealthFlow · Personal Financial Analysis PWA

部署于 GitHub Pages、支持 iOS / Android 原生 PWA 的个人财富管理应用，按 **Flow / Asset / Bond** 三大核心模块构建。

## 隐私与安全设计
- **零个人数据、零硬编码密钥**：公开代码库中不含任何真实余额、持仓明细、姓名、表格 ID、API Token 或密码哈希。
- **与 Apps Script 统一动态密钥 (`SYNC_TOKEN`)**：每台新设备首次打开需填入您的 Google Apps Script Web App 地址与 `SYNC_TOKEN` 完成实时云端校验；校验通过后一次解锁并自动连接云端储存，后续在本设备直接运行。
- **线上同步改密**：随时在 Google Apps Script 修改 `SYNC_TOKEN` 并发布新版本，无需修改或重新部署 GitHub，新设备即刻生效，旧设备下次联网时自动触发重新校验。
- **IBKR 接口直连联动**：Flow 的 `IBKR` 结余与 Asset 的 `债券组合净市值 / 股票组合` 直接通过 IBKR Flex Web Service（只读 API）联动更新，不读取 Google Sheet 旧值，并自动双向写回 Google Sheet。
