/**
 * WealthFlow Zero-PII Clean Schema Template (Safe for Public GitHub Pages Hosting)
 * -------------------------------------------------------------------------
 * For privacy, NO personal balances, family names, bond quantities, or API tokens
 * are stored in this repository. Once unlocked on a new device, connect your private
 * Google Sheets Apps Script + IBKR Flex in「云端储存」to load your live cloud portfolio.
 */
window.INITIAL_FINANCIAL_DATA = {
  version: 3,
  updatedAt: "2026-01-01T00:00:00.000Z",
  fx: {
    USDHKD: 7.80,
    USDEUR: 0.92,
    CNHHKD: 1.10,
    updatedAt: "默认参考汇率（点击刷新联网汇率）",
    source: "Default Baseline"
  },
  settings: {
    displayCurrency: "HKD",
    includeBabyAssets: false,
    hideZeroFlowAccounts: false
  },
  flow: {
    yearsOrder: ["2026"],
    cardTemplates: {},
    years: {
      "2026": {
        months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
        bankAccounts: [
          { id: "hsbc", name: "HSBC", category: "bank" },
          { id: "mox", name: "MOX", category: "bank" },
          { id: "sc", name: "渣打", category: "bank" },
          { id: "hsb", name: "恒生", category: "bank" },
          { id: "boc", name: "中银", category: "bank" },
          { id: "citi", name: "花旗", category: "bank" },
          { id: "ibkr", name: "IBKR", category: "broker" },
          { id: "longbridge", name: "长桥", category: "broker" },
          { id: "futu", name: "富途", category: "broker" },
          { id: "huatai", name: "华泰", category: "broker" },
          { id: "webull", name: "微牛", category: "broker" },
          { id: "valuable", name: "华盛", category: "broker" }
        ],
        creditCards: [
          { id: "ae", name: "AE" },
          { id: "hsbc_cc", name: "匯豐" },
          { id: "boc_cc", name: "中銀" },
          { id: "sc_cc", name: "渣打" },
          { id: "mox_cc", name: "MOX" },
          { id: "hsb_cc", name: "恒生" }
        ],
        balances: {
          hsbc:       [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          mox:        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          sc:         [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          hsb:        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          boc:        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          citi:       [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          ibkr:       [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          longbridge: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          futu:       [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          huatai:     [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          webull:     [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          valuable:   [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
        },
        balanceFormulas: {},
        cardBills: {
          ae:      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          hsbc_cc: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          boc_cc:  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          sc_cc:   [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          mox_cc:  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          hsb_cc:  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
        },
        cardFormulas: {},
        cardSubItems: {},
        comments: ["", "", "", "", "", "", "", "", "", "", "", ""]
      }
    }
  },
  asset: {
    holdings: [
      { id: "stock_usd", name: "股票组合", group: "core", currency: "USD", amount: 0, note: "IBKR 直连同步" },
      { id: "liquid_hkd", name: "流动资金", group: "core", currency: "HKD", amount: 0, note: "活期及可随时动用现金" },
      { id: "sunlife", name: "Sunlife 永明保险", group: "insurance", currency: "USD", amount: 0, note: "" },
      { id: "boc_life", name: "中银人寿", group: "insurance", currency: "USD", amount: 0, note: "" },
      { id: "mpf", name: "MPF 强积金", group: "insurance", currency: "HKD", amount: 0, note: "" },
      { id: "baby_cnh", name: "宝宝 CNH", group: "baby", currency: "CNH", amount: 0, note: "" },
      { id: "baby_hkd", name: "宝宝 HKD", group: "baby", currency: "HKD", amount: 0, note: "" },
      { id: "baby_usd", name: "宝宝 USD", group: "baby", currency: "USD", amount: 0, note: "" }
    ],
    yearlyInflowSummary: [
      { year: "2026", duweiqing: 0, zhangjiguo: 0, cash: 0 }
    ],
    inflows: []
  },
  bonds: []
};
