(function () {
  "use strict";

  // =========================================================================
  // Disable Mobile Pinch-Zoom & Double-Tap Zoom (Native App Feel)
  // =========================================================================
  ["gesturestart", "gesturechange", "gestureend"].forEach((evt) => {
    document.addEventListener(evt, (e) => e.preventDefault(), { passive: false });
  });
  document.addEventListener("touchmove", (e) => {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  }, { passive: false });
  let lastTouchEndTime = 0;
  document.addEventListener("touchend", (e) => {
    const now = Date.now();
    if (now - lastTouchEndTime <= 280) {
      const tag = e.target && e.target.tagName;
      if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
        e.preventDefault();
      }
    }
    lastTouchEndTime = now;
  }, { passive: false });

  // =========================================================================
  // Application State, Demo Mode, View-Position Persistence & PWA Install
  // =========================================================================
  const VIEW_STATE_KEY = "wealthflow_last_view_v1";
  const DEMO_MODE_KEY = "wealthflow_demo_mode_v1";
  let demoMode = (() => {
    try { return localStorage.getItem(DEMO_MODE_KEY) === "1"; } catch { return false; }
  })();

  function generateDemoState(preferredCurrency = "HKD") {
    const rand = (min, max) => min + Math.random() * (max - min);
    const randRound = (min, max, step = 100) => Math.round(rand(min, max) / step) * step;
    const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

    const now = new Date();
    const curYear = now.getFullYear();
    const prevYear = curYear - 1;
    const curYearStr = String(curYear);
    const prevYearStr = String(prevYear);
    const allMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const curMonthCount = Math.max(1, Math.min(12, now.getMonth() + 1));
    const curYearMonths = allMonths.slice(0, curMonthCount);
    const lastIdx = curYearMonths.length - 1;
    const asOfDate = `${curYear}${String(now.getMonth() + 1).padStart(2, "0")}${String(Math.max(1, now.getDate() - 1)).padStart(2, "0")}`;

    const fx = {
      USDHKD: round2(7.78 + Math.random() * 0.06),
      USDEUR: round2(0.91 + Math.random() * 0.04),
      CNHHKD: round2(1.07 + Math.random() * 0.04),
      updatedAt: new Date().toLocaleString("zh-CN", { hour12: false }),
      source: "Demo FX"
    };

    // Synthetic IBKR Bonds across two demo accounts (U000DEMO1 Individual / U000DEMO2 Joint)
    const bondSpecs = [
      { account: "individual", accountId: "U000DEMO1", name: "AAPL Corp 4.65 Feb23'46", issuer: "苹果", country: "美国", sector: "科技", rating: "AAA", couponRate: 4.65, maturity: "2046-02-23", payMonths: [2, 8], payDay: 23, baseK: 60 },
      { account: "individual", accountId: "U000DEMO1", name: "MSFT Corp 4.25 Feb06'47", issuer: "微软", country: "美国", sector: "科技", rating: "AAA", couponRate: 4.25, maturity: "2047-02-06", payMonths: [2, 8], payDay: 6, baseK: 50 },
      { account: "individual", accountId: "U000DEMO1", name: "JPM Corp 5.299 Jul24'29", issuer: "摩根大通", country: "美国", sector: "银行", rating: "A1", couponRate: 5.299, maturity: "2029-07-24", payMonths: [1, 7], payDay: 24, baseK: 70 },
      { account: "individual", accountId: "U000DEMO1", name: "BAC Corp 5.518 Oct25'35", issuer: "美国银行", country: "美国", sector: "银行", rating: "A1", couponRate: 5.518, maturity: "2035-10-25", payMonths: [4, 10], payDay: 25, baseK: 60 },
      { account: "joint", accountId: "U000DEMO2", name: "GS Corp 5.561 Nov19'45", issuer: "高盛", country: "美国", sector: "投行", rating: "A2", couponRate: 5.561, maturity: "2045-11-19", payMonths: [5, 11], payDay: 19, baseK: 60 },
      { account: "joint", accountId: "U000DEMO2", name: "MS Corp 5.597 Mar24'51", issuer: "摩根士丹利", country: "美国", sector: "投行", rating: "A1", couponRate: 5.597, maturity: "2051-03-24", payMonths: [3, 9], payDay: 24, baseK: 70 },
      { account: "joint", accountId: "U000DEMO2", name: "C Corp 6.125 Mar05'38", issuer: "花旗", country: "美国", sector: "银行", rating: "A3", couponRate: 6.125, maturity: "2038-03-05", payMonths: [3, 9], payDay: 5, baseK: 50 },
      { account: "joint", accountId: "U000DEMO2", name: "HSBC Corp 6.00 Jan14'42", issuer: "汇丰", country: "英国", sector: "银行", rating: "A3", couponRate: 6.0, maturity: "2042-01-14", payMonths: [1, 7], payDay: 14, baseK: 50 }
    ];

    const demoBonds = bondSpecs.map((sp, i) => {
      const lot1K = randRound(sp.baseK - 15, sp.baseK + 10, 10);
      const lot2K = randRound(10, 30, 10);
      const unitsK = lot1K + lot2K;
      const p1 = round2(rand(95.5, 103.5));
      const p2 = round2(rand(93.0, 101.5));
      const markPrice = round2(rand(94.0, 104.0));
      const c1 = round2(lot1K * p1 * 10);
      const c2 = round2(lot2K * p2 * 10);
      const mv1 = round2(lot1K * markPrice * 10);
      const mv2 = round2(lot2K * markPrice * 10);
      const costUsd = round2(c1 + c2);
      const mvUsd = round2(mv1 + mv2);
      const pnlUsd = round2(mvUsd - costUsd);
      const buyPrice = round2(costUsd / (unitsK * 10));
      const accrued = round2(unitsK * 1000 * (sp.couponRate / 100) * rand(0.08, 0.42));
      return {
        id: `demo_b_${i + 1}`,
        account: sp.account,
        accountId: sp.accountId,
        name: sp.name,
        issuer: sp.issuer,
        country: sp.country,
        sector: sp.sector,
        rating: sp.rating,
        couponRate: sp.couponRate,
        maturity: sp.maturity,
        unitsK,
        buyPrice,
        markPrice,
        marketValue: mvUsd,
        ibkrCostBasisUsd: costUsd,
        ibkrPnlUsd: pnlUsd,
        accruedInterestUsd: accrued,
        isin: `US000DEMO00${i + 1}`,
        ibkrAsOf: asOfDate,
        payMonths: sp.payMonths,
        payDay: sp.payDay,
        lots: [
          {
            openDateTime: `${curYear}-0${Math.min(9, (i % 6) + 2)}-14;10:25:00`,
            unitsK: lot2K,
            costBasisPrice: p2,
            costBasisMoneyUsd: c2,
            markPrice,
            marketValueUsd: mv2,
            unrealizedPnlUsd: round2(mv2 - c2),
            accruedInterestUsd: round2(accrued * (lot2K / unitsK))
          },
          {
            openDateTime: `${prevYear}-0${Math.min(9, (i % 7) + 2)}-08;14:10:00`,
            unitsK: lot1K,
            costBasisPrice: p1,
            costBasisMoneyUsd: c1,
            markPrice,
            marketValueUsd: mv1,
            unrealizedPnlUsd: round2(mv1 - c1),
            accruedInterestUsd: round2(accrued * (lot1K / unitsK))
          }
        ]
      };
    });

    const sumByAcct = (acctId, field) => round2(demoBonds.filter((b) => b.accountId === acctId).reduce((s, b) => s + (Number(b[field]) || 0), 0));
    const cash1 = round2(rand(1200, 6500));
    const cash2 = round2(rand(800, 4800));
    const bond1 = sumByAcct("U000DEMO1", "marketValue");
    const bond2 = sumByAcct("U000DEMO2", "marketValue");
    const accr1 = sumByAcct("U000DEMO1", "accruedInterestUsd");
    const accr2 = sumByAcct("U000DEMO2", "accruedInterestUsd");
    const nav1 = round2(bond1 + accr1 + cash1);
    const nav2 = round2(bond2 + accr2 + cash2);
    const totalNavUsd = round2(nav1 + nav2);
    const totalBondUsd = round2(bond1 + bond2);
    const totalBondPnlUsd = round2(demoBonds.reduce((s, b) => s + b.ibkrPnlUsd, 0));

    const bankAccounts = [
      { id: "hsbc", name: "HSBC", category: "bank" },
      { id: "mox", name: "MOX", category: "bank" },
      { id: "sc", name: "渣打", category: "bank" },
      { id: "hsb", name: "恒生", category: "bank" },
      { id: "boc", name: "中银", category: "bank" },
      { id: "ibkr", name: "IBKR", category: "broker" },
      { id: "futu", name: "富途", category: "broker" },
      { id: "webull", name: "微牛", category: "broker" }
    ];
    const creditCards = [
      { id: "cc_hsbc", name: "匯豐" },
      { id: "cc_sc", name: "渣打" },
      { id: "cc_hsb", name: "恒生" },
      { id: "cc_boc", name: "中銀" },
      { id: "cc_mox", name: "MOX" },
      { id: "cc_ae", name: "AE" }
    ];

    function buildYearData(monthsArr, baseScale, isCurrentYr) {
      const balances = {};
      const balanceFormulas = {};
      const cardBills = {};
      const cardFormulas = {};
      const cardSubItems = {};
      const comments = monthsArr.map(() => "");

      let hsbcRun = randRound(140000 * baseScale, 240000 * baseScale, 1000);
      let scRun = randRound(65000 * baseScale, 145000 * baseScale, 1000);
      let hsbRun = randRound(28000 * baseScale, 68000 * baseScale, 500);
      let bocRun = randRound(15000 * baseScale, 42000 * baseScale, 500);
      let moxRun = randRound(8000 * baseScale, 24000 * baseScale, 200);
      let futuRun = randRound(45000 * baseScale, 110000 * baseScale, 1000);
      let webullRun = randRound(18000 * baseScale, 52000 * baseScale, 500);
      let ibkrUsdRun = round2(totalNavUsd * (isCurrentYr ? 0.84 : 0.65));

      bankAccounts.forEach((a) => { balances[a.id] = []; });
      creditCards.forEach((c) => { cardBills[c.id] = []; });

      monthsArr.forEach((_, idx) => {
        const isLastCur = isCurrentYr && idx === monthsArr.length - 1;
        hsbcRun = Math.max(40000, hsbcRun + randRound(-22000, 34000, 500));
        scRun = Math.max(15000, scRun + randRound(-15000, 22000, 500));
        hsbRun = Math.max(5000, hsbRun + randRound(-8000, 11000, 200));
        bocRun = Math.max(3000, bocRun + randRound(-5000, 8000, 200));
        moxRun = Math.max(1500, moxRun + randRound(-4000, 6000, 100));
        futuRun = Math.max(10000, futuRun + randRound(-12000, 18000, 500));
        webullRun = Math.max(5000, webullRun + randRound(-6000, 9000, 200));
        ibkrUsdRun = isLastCur ? totalNavUsd : round2(ibkrUsdRun * rand(0.99, 1.035));

        balances.hsbc.push(hsbcRun);
        balances.mox.push(moxRun);
        balances.sc.push(scRun);
        balances.hsb.push(hsbRun);
        balances.boc.push(bocRun);
        balances.ibkr.push(round2(ibkrUsdRun * fx.USDHKD));
        balanceFormulas[`ibkr:${idx}`] = `${ibkrUsdRun}*USDHKD`;
        balances.futu.push(futuRun);
        balances.webull.push(webullRun);

        // Credit Cards
        const hsbcRed = randRound(3200, 9800, 50);
        const hsbcVs = randRound(1800, 6400, 50);
        cardBills.cc_hsbc.push(hsbcRed + hsbcVs);
        cardFormulas[`cc_hsbc:${idx}`] = `${hsbcRed}+${hsbcVs}`;
        if (isLastCur) {
          cardSubItems[`cc_hsbc:${idx}`] = [
            { name: "Red卡", amount: hsbcRed, origAmount: hsbcRed, currency: "HKD" },
            { name: "Visa Signature", amount: hsbcVs, origAmount: hsbcVs, currency: "HKD" }
          ];
        }
        const scA = randRound(2100, 7200, 50);
        const scB = randRound(800, 3400, 50);
        cardBills.cc_sc.push(scA + scB);
        cardFormulas[`cc_sc:${idx}`] = `${scA}+${scB}`;
        if (isLastCur) {
          cardSubItems[`cc_sc:${idx}`] = [
            { name: "Cathay", amount: scA, origAmount: scA, currency: "HKD" },
            { name: "Simply Cash", amount: scB, origAmount: scB, currency: "HKD" }
          ];
        }
        cardBills.cc_hsb.push(randRound(1200, 6800, 50));
        cardBills.cc_boc.push(randRound(900, 4500, 50));
        cardBills.cc_mox.push(randRound(0, 3600, 50));
        cardBills.cc_ae.push(idx % 3 === 0 ? randRound(1500, 9500, 50) : 0);
      });

      if (monthsArr.length >= 2) comments[1] = "年终奖金入账 · 分批配置美债";
      if (monthsArr.length >= 6) comments[5] = "年度保费缴费 · 暑期家庭旅行";
      if (monthsArr.length >= 10) comments[9] = "季度债券派息再投资";
      if (isCurrentYr) comments[monthsArr.length - 1] = "演示数据 · 各项金额均为随机生成";

      return { months: monthsArr, bankAccounts, creditCards, balances, balanceFormulas, cardBills, cardFormulas, cardSubItems, comments };
    }

    const curYrObj = buildYearData(curYearMonths, 1.0, true);
    const prevYrObj = buildYearData(allMonths, 0.85, false);
    const demoBankSumHkd = curYrObj.bankAccounts.filter((a) => a.category === "bank").reduce((s, a) => s + (curYrObj.balances[a.id][lastIdx] || 0), 0);
    const demoBrokerSumHkd = curYrObj.bankAccounts.filter((a) => a.category === "broker" && a.id !== "ibkr").reduce((s, a) => s + (curYrObj.balances[a.id][lastIdx] || 0), 0);

    const demoYearlySummary = [
      { year: String(curYear - 4), col1: randRound(120000, 260000, 10000), col2: randRound(80000, 180000, 10000), cash: randRound(60000, 150000, 10000) },
      { year: String(curYear - 3), col1: randRound(160000, 320000, 10000), col2: randRound(150000, 300000, 10000), cash: randRound(90000, 220000, 10000) },
      { year: String(curYear - 2), col1: randRound(100000, 250000, 10000), col2: randRound(280000, 480000, 10000), cash: randRound(120000, 280000, 10000) },
      { year: String(curYear - 1), col1: randRound(180000, 360000, 10000), col2: randRound(350000, 620000, 10000), cash: randRound(150000, 320000, 10000) },
      { year: curYearStr, col1: randRound(200000, 380000, 10000), col2: randRound(420000, 680000, 10000), cash: randRound(180000, 350000, 10000) }
    ];

    const demoInflows = [
      { id: "demo_inf_1", date: `${curYearStr}.${String(curMonthCount).padStart(2, "0")}`, source: "成员 B", group: "col2", amountHkd: randRound(180000, 320000, 5000), note: "演示示例 · 家庭资金划转" },
      { id: "demo_inf_2", date: `${curYearStr}.${String(Math.max(1, curMonthCount - 2)).padStart(2, "0")}`, source: "成员 A", group: "col1", amountHkd: randRound(150000, 280000, 5000), note: "演示示例 · 年度配置" },
      { id: "demo_inf_3", date: `${curYearStr}.${String(Math.max(1, curMonthCount - 5)).padStart(2, "0")}`, source: "CASH", group: "cash", amountHkd: randRound(80000, 160000, 5000), note: "现金结余转入" },
      { id: "demo_inf_4", date: `${prevYearStr}.11`, source: "成员 B", group: "col2", amountHkd: randRound(220000, 380000, 5000), note: "演示示例" },
      { id: "demo_inf_5", date: `${prevYearStr}.06`, source: "成员 A", group: "col1", amountHkd: randRound(140000, 260000, 5000), note: "演示示例" }
    ];

    return {
      __isDemo: true,
      version: 2,
      updatedAt: new Date().toISOString(),
      fx,
      settings: {
        displayCurrency: preferredCurrency || "HKD",
        includeBabyAssets: false,
        hideZeroFlowAccounts: false
      },
      flow: {
        yearsOrder: [curYearStr, prevYearStr],
        years: { [curYearStr]: curYrObj, [prevYearStr]: prevYrObj },
        cardTemplates: {}
      },
      asset: {
        inflowLabels: { col1: "成员 A", col2: "成员 B", cash: "现金" },
        holdings: [
          { id: "stock_usd", name: "股票组合", group: "core", currency: "USD", amount: round2(demoBrokerSumHkd / fx.USDHKD), note: "演示联动 Flow 券商" },
          { id: "liquid_hkd", name: "流动资金", group: "core", currency: "HKD", amount: round2(demoBankSumHkd), note: "演示联动 Flow 银行" },
          { id: "sunlife", name: "Sunlife 永明保险", group: "insurance", currency: "USD", amount: randRound(18000, 32000, 500), note: "已缴保单现金价值" },
          { id: "aia_life", name: "AIA 储蓄保单", group: "insurance", currency: "USD", amount: randRound(12000, 26000, 500), note: "已缴保单现金价值" },
          { id: "mpf", name: "MPF 强积金", group: "insurance", currency: "HKD", amount: randRound(65000, 140000, 1000), note: "强积金结余" },
          { id: "baby_hkd", name: "宝宝教育金 HKD", group: "baby", currency: "HKD", amount: randRound(80000, 180000, 5000), note: "演示账户" },
          { id: "baby_usd", name: "宝宝教育金 USD", group: "baby", currency: "USD", amount: randRound(35000, 75000, 1000), note: "演示账户" }
        ],
        yearlyInflowSummary: demoYearlySummary,
        inflows: demoInflows
      },
      bonds: demoBonds,
      ibkrAccountTypeMap: { U000DEMO1: "individual", U000DEMO2: "joint" },
      ibkrLastReport: {
        asOfDate,
        syncedAt: new Date().toLocaleTimeString("zh-CN", { hour12: false }),
        accounts: ["U000DEMO1", "U000DEMO2"],
        accountNavs: [
          {
            accountId: "U000DEMO1",
            accountTypeHint: "individual",
            reportDate: asOfDate,
            currency: "USD",
            navSource: "NAV in Base",
            origNav: nav1,
            navUsd: nav1,
            cashUsd: cash1,
            bondUsd: bond1,
            stockUsd: 0,
            interestAccrualsUsd: accr1,
            dividendAccrualsUsd: 0,
            otherUsd: 0,
            totalLongUsd: nav1,
            totalShortUsd: 0,
            unexplainedDiffUsd: 0,
            positionsCount: 4,
            xmlSections: ["EquitySummaryInBase", "OpenPositions"],
            missingTotalAttr: false
          },
          {
            accountId: "U000DEMO2",
            accountTypeHint: "joint",
            reportDate: asOfDate,
            currency: "USD",
            navSource: "NAV in Base",
            origNav: nav2,
            navUsd: nav2,
            cashUsd: cash2,
            bondUsd: bond2,
            stockUsd: 0,
            interestAccrualsUsd: accr2,
            dividendAccrualsUsd: 0,
            otherUsd: 0,
            totalLongUsd: nav2,
            totalShortUsd: 0,
            unexplainedDiffUsd: 0,
            positionsCount: 4,
            xmlSections: ["EquitySummaryInBase", "OpenPositions"],
            missingTotalAttr: false
          }
        ],
        matchedCount: demoBonds.length,
        totalBondUsd,
        totalStockUsd: 0,
        totalCashUsd: round2(cash1 + cash2),
        totalInterestAccrualsUsd: round2(accr1 + accr2),
        totalDividendAccrualsUsd: 0,
        totalOtherUsd: 0,
        totalBondPnlUsd,
        totalNavUsd,
        flowTargets: [{ year: curYearStr, monthIdx: lastIdx }],
        unmatched: []
      }
    };
  }

  let state = demoMode ? generateDemoState("HKD") : CloudEngine.loadLocalData();
  let realStateSnapshot = (!demoMode && !CloudEngine.isDemoPayload(state)) ? structuredClone(state) : null;
  let demoSessionToken = 0;
  let deferredPwaPrompt = null;

  async function refreshRealDataFromCloud({ silent = true, allowSheetWriteBack = true } = {}) {
    const myToken = demoSessionToken;
    if (demoMode || CloudEngine.isDemoPayload(state)) return;

    let cfg = CloudEngine.loadConfig();
    if (cfg.provider === "google_sheets" && cfg.gsEndpoint && cfg.gsToken && cfg.ibkrToken && cfg.ibkrQueryIds && !cfg.ibkrServerManaged) {
      try {
        await CloudEngine.saveIbkrConfigToServer(cfg);
        if (demoMode || myToken !== demoSessionToken) return;
        cfg = CloudEngine.loadConfig();
      } catch {}
    }

    let cloudBlockedByDemo = false;
    let cloudPulledReal = false;
    if (cfg.enabled && CloudEngine.isConfigured(cfg)) {
      try {
        const remote = await CloudEngine.pullFromCloud(cfg, "smart");
        if (demoMode || myToken !== demoSessionToken) return;
        if (remote && CloudEngine.isDemoPayload(remote)) {
          cloudBlockedByDemo = true;
          showToast("检测到云端含旧版演示残留数据，请先在 Google Sheet 还原历史版本（12/30 10:34）后再拉取", "error");
        } else if (remote && remote.updatedAt && (!state.updatedAt || remote.updatedAt > state.updatedAt || (!state.bonds.length && remote.bonds && remote.bonds.length))) {
          const applied = applyRemoteStatePreservingIbkr(remote);
          if (applied) {
            cloudPulledReal = true;
            showToast("已从云端自动同步真实财务数据", "success");
          }
        }
      } catch {
        // Reflected in cloud status pill
      }
    }

    if (demoMode || myToken !== demoSessionToken || CloudEngine.isDemoPayload(state)) return;

    // Never auto-write blank baseline back over cloud if cloud has unrecovered demo payload
    const isBlankBaseline = state.updatedAt === "2026-01-01T00:00:00.000Z" && (!state.bonds || state.bonds.length === 0);
    const shouldWriteBack = Boolean(allowSheetWriteBack && !cloudBlockedByDemo && (!isBlankBaseline || cloudPulledReal));

    if (isIbkrConfigured() && !cloudBlockedByDemo) {
      await syncIbkrLive({ silent, writeBackToSheet: shouldWriteBack });
    }
  }

  function setDemoMode(enabled, { regenerate = false } = {}) {
    const wasDemo = demoMode;
    const keepCurr = (state && state.settings && state.settings.displayCurrency) || "HKD";
    demoSessionToken += 1;
    CloudEngine.cancelPendingAutoSync();

    // Snapshot & persist real state BEFORE switching into Demo Mode
    if (enabled && !wasDemo && state && !CloudEngine.isDemoPayload(state)) {
      realStateSnapshot = structuredClone(state);
      CloudEngine.saveLocalData(realStateSnapshot);
    }

    demoMode = Boolean(enabled);
    try {
      if (demoMode) localStorage.setItem(DEMO_MODE_KEY, "1");
      else localStorage.removeItem(DEMO_MODE_KEY);
    } catch {}

    if (demoMode) {
      state = generateDemoState(keepCurr);
      ui.flowYear = state.flow.yearsOrder[0];
      ui.flowMonthIdx = Math.max(0, state.flow.years[ui.flowYear].months.length - 1);
      ui.assetInflowYearFilter = "ALL";
      renderAll();
      showToast(regenerate ? "已换一组随机演示数据" : "已开启演示 Demo 模式（真实数据已安全隔离）", "success");
    } else {
      const localReal = CloudEngine.loadLocalData();
      if (realStateSnapshot && !CloudEngine.isDemoPayload(realStateSnapshot)) {
        state = structuredClone(realStateSnapshot);
      } else {
        state = localReal;
      }
      clampFlowMonthIdx();
      ui.assetInflowYearFilter = "ALL";
      renderAll();
      showToast("已关闭演示模式，恢复真实个人数据", "success");
      // Also pull latest real data from cloud in case the page booted in Demo Mode or updated elsewhere
      refreshRealDataFromCloud({ silent: true, allowSheetWriteBack: false });
    }
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPwaPrompt = e;
  });

  function loadSavedViewState() {
    try {
      const raw = localStorage.getItem(VIEW_STATE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  const savedView = loadSavedViewState();
  const ui = {
    activeTab: ["flow", "asset", "bond"].includes(savedView.activeTab) ? savedView.activeTab : "flow",
    flowYear: savedView.flowYear || state.flow.yearsOrder[0] || "2026",
    flowMonthIdx: Number.isInteger(savedView.flowMonthIdx) ? savedView.flowMonthIdx : 11,
    flowChartMode: savedView.flowChartMode === "card" ? "card" : "cash",
    flowViewMode: savedView.flowViewMode === "matrix" ? "matrix" : "detail",
    showAllYearComments: Boolean(savedView.showAllYearComments),
    assetInflowYearFilter: savedView.assetInflowYearFilter || "ALL",
    assetInflowView: savedView.assetInflowView === "yearly" ? "yearly" : "log",
    bondAccountFilter: ["all", "individual", "joint"].includes(savedView.bondAccountFilter) ? savedView.bondAccountFilter : "all",
    bondSubView: ["both", "payouts", "holdings"].includes(savedView.bondSubView) ? savedView.bondSubView : "both",
    bondSort: ["account", "maturity", "coupon", "mv"].includes(savedView.bondSort) ? savedView.bondSort : "account",
    mobilePreview: false,
    scrollByTab: (savedView.scrollByTab && typeof savedView.scrollByTab === "object")
      ? { flow: Number(savedView.scrollByTab.flow) || 0, asset: Number(savedView.scrollByTab.asset) || 0, bond: Number(savedView.scrollByTab.bond) || 0 }
      : { flow: 0, asset: 0, bond: 0 }
  };

  function getCurrentScrollY() {
    if (document.body.classList.contains("mobile-preview")) {
      const mainEl = document.querySelector(".main-content");
      return mainEl ? Math.round(mainEl.scrollTop) : 0;
    }
    return Math.round(window.scrollY || document.documentElement.scrollTop || 0);
  }

  function applyScrollY(y, instant = true) {
    const top = Math.max(0, Number(y) || 0);
    if (document.body.classList.contains("mobile-preview")) {
      const mainEl = document.querySelector(".main-content");
      if (mainEl) mainEl.scrollTo({ top, behavior: instant ? "auto" : "smooth" });
    } else {
      window.scrollTo({ top, behavior: instant ? "auto" : "smooth" });
    }
  }

  function saveViewState() {
    try {
      const payload = {
        activeTab: ui.activeTab,
        flowYear: ui.flowYear,
        flowMonthIdx: ui.flowMonthIdx,
        flowChartMode: ui.flowChartMode,
        flowViewMode: ui.flowViewMode,
        showAllYearComments: ui.showAllYearComments,
        assetInflowYearFilter: ui.assetInflowYearFilter,
        assetInflowView: ui.assetInflowView,
        bondAccountFilter: ui.bondAccountFilter,
        bondSubView: ui.bondSubView,
        bondSort: ui.bondSort,
        scrollByTab: ui.scrollByTab
      };
      localStorage.setItem(VIEW_STATE_KEY, JSON.stringify(payload));
    } catch {}
  }

  // Ensure initial flowMonthIdx points to a valid month in flowYear
  function clampFlowMonthIdx() {
    const yr = state.flow.years[ui.flowYear];
    if (!yr) {
      ui.flowYear = state.flow.yearsOrder[0];
    }
    const cur = state.flow.years[ui.flowYear];
    if (cur && (ui.flowMonthIdx < 0 || ui.flowMonthIdx >= cur.months.length)) {
      ui.flowMonthIdx = Math.max(0, cur.months.length - 1);
    }
  }
  clampFlowMonthIdx();

  // =========================================================================
  // Math, Currency & Formatting Helpers
  // =========================================================================
  function getFx() {
    return state.fx || { USDHKD: 7.839065, USDEUR: 0.93665, CNHHKD: 1.174276 };
  }

  function toHkd(amount, fromCurrency) {
    const v = Number(amount) || 0;
    const fx = getFx();
    if (fromCurrency === "HKD") return v;
    if (fromCurrency === "USD") return v * fx.USDHKD;
    if (fromCurrency === "EUR") return (v / fx.USDEUR) * fx.USDHKD;
    if (fromCurrency === "CNH" || fromCurrency === "CNY") return v * fx.CNHHKD;
    return v;
  }

  function fromHkd(hkdAmount, toCurrency) {
    const v = Number(hkdAmount) || 0;
    const fx = getFx();
    if (toCurrency === "HKD") return v;
    if (toCurrency === "USD") return v / fx.USDHKD;
    if (toCurrency === "EUR") return (v / fx.USDHKD) * fx.USDEUR;
    if (toCurrency === "CNH" || toCurrency === "CNY") return v / fx.CNHHKD;
    return v;
  }

  function convertCurrency(amount, fromCurr, toCurr) {
    if (fromCurr === toCurr) return Number(amount) || 0;
    return fromHkd(toHkd(amount, fromCurr), toCurr);
  }

  function currencySymbol(curr) {
    return { HKD: "HK$", USD: "$", EUR: "€", CNH: "¥" }[curr] || "";
  }

  function currencyOptionsHtml(selected = "HKD") {
    return ["HKD", "USD", "EUR", "CNH"]
      .map((c) => `<option value="${c}" ${c === selected ? "selected" : ""}>${c}</option>`)
      .join("");
  }

  function fmtTriVal(amount, curr) {
    const n = Number(amount) || 0;
    const abs = Math.abs(n);
    const dec = abs === 0 ? 0 : (abs >= 10000 ? 0 : 2);
    return fmtMoney(n, curr, dec);
  }

  function detectFormulaCurrency(formula) {
    const f = String(formula || "").trim();
    if (!f) return null;
    const patterns = [
      { curr: "EUR", re: /^(.*)\*USDHKD\/USDEUR$/i },
      { curr: "USD", re: /^(.*)\*USDHKD$/i },
      { curr: "CNH", re: /^(.*)\*CNHHKD$/i }
    ];
    for (const p of patterns) {
      const m = f.match(p.re);
      if (!m) continue;
      let inner = m[1].trim();
      if (/USDHKD|USDEUR|CNHHKD/i.test(inner)) continue;
      if (inner.startsWith("(") && inner.endsWith(")")) {
        let depth = 0;
        let wrapsAll = true;
        for (let i = 0; i < inner.length; i++) {
          if (inner[i] === "(") depth++;
          else if (inner[i] === ")") depth--;
          if (depth === 0 && i < inner.length - 1) {
            wrapsAll = false;
            break;
          }
        }
        if (wrapsAll) inner = inner.slice(1, -1).trim();
      }
      return { currency: p.curr, expr: inner };
    }
    return null;
  }

  function buildHkdFormula(res, inputCurr) {
    if (!res || !res.ok || res.value === 0) return "";
    if (inputCurr === "HKD") return res.formula || "";
    const base = res.formula ? `(${res.formula})` : String(res.value);
    if (inputCurr === "USD") return `${base}*USDHKD`;
    if (inputCurr === "EUR") return `${base}*USDHKD/USDEUR`;
    if (inputCurr === "CNH") return `${base}*CNHHKD`;
    return res.formula || "";
  }

  function renderTriCurrencyBar(el, rawExpr, inputCurr, opts = {}) {
    if (!el) return { ok: true, value: 0, hkd: 0, usd: 0, eur: 0, formula: "" };
    const res = evalAmountExpr(rawExpr);
    if (!res.ok) {
      el.innerHTML = `<div class="tri-fx-error">${escapeHtml(res.error)}</div>`;
      return { ok: false, error: res.error };
    }
    const hkd = toHkd(res.value, inputCurr);
    const usd = fromHkd(hkd, "USD");
    const eur = fromHkd(hkd, "EUR");
    const items = [
      { code: "HKD", val: hkd },
      { code: "USD", val: usd },
      { code: "EUR", val: eur }
    ];
    const formulaText = res.formula
      ? `算式: ${res.formula} = ${currencySymbol(inputCurr)}${fmtPlain(res.value, Math.abs(res.value) >= 10000 ? 0 : 2)}`
      : (inputCurr === "CNH" && res.value !== 0 ? `输入: ¥${fmtPlain(res.value, Math.abs(res.value) >= 10000 ? 0 : 2)} CNH` : "");
    const extraNote = opts.extraNote ? String(opts.extraNote) : "";

    el.innerHTML = `
      <div class="tri-fx-grid ${opts.compact ? "compact" : ""}">
        ${items.map((it) => `
          <div class="tri-fx-item ${it.code === inputCurr ? "active" : ""}">
            <span class="tri-fx-code">${it.code}</span>
            <span class="tri-fx-val">${fmtTriVal(it.val, it.code)}</span>
          </div>
        `).join("")}
      </div>
      ${(formulaText || extraNote) ? `
        <div class="tri-fx-meta">
          ${formulaText ? `<span>${escapeHtml(formulaText)}</span>` : ""}
          ${extraNote ? `<span>${escapeHtml(extraNote)}</span>` : ""}
        </div>
      ` : ""}
    `;
    return { ok: true, value: res.value, hkd, usd, eur, formula: res.formula };
  }

  function isIbkrAccount(acct) {
    if (!acct) return false;
    return acct.id === "ibkr" || String(acct.name || "").toUpperCase().includes("IBKR");
  }

  function findIbkrAccount(yrObj) {
    if (!yrObj || !Array.isArray(yrObj.bankAccounts)) return null;
    return yrObj.bankAccounts.find((a) => isIbkrAccount(a)) || null;
  }

  function getCalendarFlowTarget() {
    const now = new Date();
    const yStr = String(now.getFullYear());
    const yr = state.flow && state.flow.years && state.flow.years[yStr];
    if (!yr || !Array.isArray(yr.months)) return null;
    const stdMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const targetName = stdMonths[now.getMonth()];
    const idx = yr.months.findIndex((m) => String(m || "").trim().toLowerCase().startsWith(targetName.toLowerCase()));
    return idx >= 0 ? { year: yStr, monthIdx: idx } : null;
  }

  function getDefaultLiveIbkrTargets() {
    const targets = [];
    const seen = new Set();
    const pushTarget = (year, monthIdx) => {
      const yStr = String(year);
      const yr = state.flow && state.flow.years && state.flow.years[yStr];
      if (!yr || !Array.isArray(yr.months) || monthIdx < 0 || monthIdx >= yr.months.length) return;
      const key = `${yStr}:${monthIdx}`;
      if (seen.has(key)) return;
      seen.add(key);
      targets.push({ year: yStr, monthIdx });
    };

    const cal = getCalendarFlowTarget();
    if (cal) pushTarget(cal.year, cal.monthIdx);

    const latestYrKey = state.flow && state.flow.yearsOrder && state.flow.yearsOrder[0];
    const latestYr = latestYrKey ? state.flow.years[latestYrKey] : null;
    if (latestYr && latestYr.months.length) {
      const lastIdx = latestYr.months.length - 1;
      if (!cal || (ui.flowYear === latestYrKey && ui.flowMonthIdx === lastIdx)) {
        pushTarget(latestYrKey, lastIdx);
      }
    }
    return targets;
  }

  function parseFlowMonthNum(label) {
    const s = String(label || "").trim().toLowerCase();
    const names = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    for (let i = 0; i < names.length; i++) {
      if (s.startsWith(names[i])) return i + 1;
    }
    const m = s.match(/^(\d{1,2})\s*月?$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n >= 1 && n <= 12) return n;
    }
    return 0;
  }

  function isPastFlowMonth(yrKey, yrObj, mIdx) {
    const yNum = parseInt(yrKey, 10);
    if (!Number.isFinite(yNum)) return false;
    const now = new Date();
    const curY = now.getFullYear();
    const curM = now.getMonth() + 1; // 1..12
    if (yNum < curY) return true;
    if (yNum > curY) return false;
    const mLabel = yrObj && Array.isArray(yrObj.months) ? yrObj.months[mIdx] : "";
    const mNum = parseFlowMonthNum(mLabel);
    if (mNum > 0) return mNum < curM;
    return false;
  }

  function formatIbkrDateShort(asOfDate) {
    const s = String(asOfDate || "").replace(/[^0-9]/g, "");
    if (s.length >= 8) return `${s.slice(4, 6)}/${s.slice(6, 8)}`;
    return String(asOfDate || "");
  }

  function fmtMoney(amount, currency = state.settings.displayCurrency, decimals = 0) {
    const n = Number(amount) || 0;
    const sign = n < 0 ? "-" : "";
    const abs = Math.abs(n);
    const formatted = abs.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
    return `${sign}${currencySymbol(currency)}${formatted}`;
  }

  function fmtCompact(amount, currency = state.settings.displayCurrency) {
    const n = Number(amount) || 0;
    const sign = n < 0 ? "-" : "";
    const abs = Math.abs(n);
    const sym = currencySymbol(currency);
    if (abs >= 1e6) return `${sign}${sym}${(abs / 1e6).toFixed(2)}M`;
    if (abs >= 1e4) return `${sign}${sym}${(abs / 1e3).toFixed(1)}K`;
    return `${sign}${sym}${abs.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  }

  function fmtPlain(amount, decimals = 0) {
    return (Number(amount) || 0).toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /**
   * Safe arithmetic expression parser:
   * - Supports comma-separated auto-sum: "100,200,300" / "100，200" / "11444,1500,5251" -> "100+200+300"
   * - Supports arithmetic & FX variables: "6704+5150", "(1047913+89253)*USDHKD", "50000*7.8"
   */
  function evalAmountExpr(rawInput) {
    const raw = String(rawInput == null ? "" : rawInput).trim();
    if (!raw) return { ok: true, value: 0, formula: "" };
    const fx = getFx();
    // Convert English/Chinese commas and enumeration commas into '+' for auto-summing
    let cleaned = raw
      .replace(/^=/, "")
      .replace(/[,，、]+/g, "+")
      .replace(/\s*\+\s*/g, "+")
      .replace(/\+{2,}/g, "+")
      .replace(/^\+|\+$/g, "")
      .trim();
    if (!cleaned) return { ok: true, value: 0, formula: "" };

    const isFormula = /[+\-*/()]|USDHKD|USDEUR|CNHHKD/i.test(cleaned);
    let expr = cleaned
      .replace(/USDHKD/gi, String(fx.USDHKD))
      .replace(/USDEUR/gi, String(fx.USDEUR))
      .replace(/CNHHKD/gi, String(fx.CNHHKD));

    if (!/^[0-9+\-*/().\s]+$/.test(expr)) {
      return { ok: false, error: "仅支持数字、逗号求和与四则运算 (, + - * /)" };
    }
    try {
      const val = Function(`"use strict"; return (${expr});`)();
      if (typeof val !== "number" || !isFinite(val)) {
        return { ok: false, error: "计算结果无效" };
      }
      return {
        ok: true,
        value: Math.round(val * 100) / 100,
        formula: isFormula ? cleaned : ""
      };
    } catch {
      return { ok: false, error: "表达式语法有误" };
    }
  }

  /**
   * Semi-annual Yield-to-Maturity (matches Excel/Sheets =YIELD(TODAY(), mat, coupon, price, 100, 2))
   */
  function calcBondYTM(bond) {
    const price = Number(bond.buyPrice) || 100;
    const coupon = (Number(bond.couponRate) || 0) / 100;
    const now = new Date();
    const mat = new Date(bond.maturity);
    const years = Math.max(0.25, (mat - now) / (365.25 * 24 * 3600 * 1000));
    const n = Math.max(1, Math.round(years * 2));
    const c = (coupon * 100) / 2;

    let low = 0.0001;
    let high = 0.30;
    for (let i = 0; i < 60; i++) {
      const mid = (low + high) / 2;
      const r = mid / 2;
      let pv = 0;
      for (let t = 1; t <= n; t++) {
        pv += c / Math.pow(1 + r, t);
      }
      pv += 100 / Math.pow(1 + r, n);
      if (pv > price) low = mid;
      else high = mid;
    }
    return ((low + high) / 2) * 100;
  }

  function bondCostUsd(b) {
    if (b.ibkrCostBasisUsd != null && Number(b.ibkrCostBasisUsd) > 0) {
      return Number(b.ibkrCostBasisUsd);
    }
    return (Number(b.unitsK) || 0) * (Number(b.buyPrice) || 0) * 10;
  }

  function bondEffectivePnlUsd(b) {
    if (b.ibkrPnlUsd != null && Number.isFinite(Number(b.ibkrPnlUsd))) {
      return Number(b.ibkrPnlUsd);
    }
    return (Number(b.marketValue) || 0) - bondCostUsd(b);
  }

  const BOND_ISSUER_MAP = {
    AAPL: { issuer: "苹果", country: "美国", sector: "科技" },
    JPM: { issuer: "摩根大通", country: "美国", sector: "银行" },
    BAC: { issuer: "美国银行", country: "美国", sector: "银行" },
    C: { issuer: "花旗", country: "美国", sector: "银行" },
    GS: { issuer: "高盛", country: "美国", sector: "投行" },
    MS: { issuer: "摩根士丹利", country: "美国", sector: "投行" },
    HSBC: { issuer: "汇丰", country: "英国", sector: "银行" },
    WFC: { issuer: "富国银行", country: "美国", sector: "银行" },
    MSFT: { issuer: "微软", country: "美国", sector: "科技" },
    GOOGL: { issuer: "谷歌", country: "美国", sector: "科技" },
    GOOG: { issuer: "谷歌", country: "美国", sector: "科技" },
    AMZN: { issuer: "亚马逊", country: "美国", sector: "科技" },
    META: { issuer: "Meta", country: "美国", sector: "科技" },
    NVDA: { issuer: "英伟达", country: "美国", sector: "科技" },
    ORCL: { issuer: "甲骨文", country: "美国", sector: "科技" },
    BRK: { issuer: "伯克希尔", country: "美国", sector: "金融" },
    BLK: { issuer: "贝莱德", country: "美国", sector: "资管" },
    SCHW: { issuer: "嘉信理财", country: "美国", sector: "金融" },
    USB: { issuer: "美国合众银行", country: "美国", sector: "银行" },
    BARC: { issuer: "巴克莱", country: "英国", sector: "银行" },
    BCS: { issuer: "巴克莱", country: "英国", sector: "银行" },
    UBS: { issuer: "瑞银", country: "瑞士", sector: "银行" },
    BNP: { issuer: "法巴银行", country: "法国", sector: "银行" },
    T: { issuer: "美国国债", country: "美国", sector: "主权债" },
    UST: { issuer: "美国国债", country: "美国", sector: "主权债" },
    "US-T": { issuer: "美国国债", country: "美国", sector: "主权债" }
  };

  function parseIbkrMaturityIso(rawMat, desc) {
    const clean = String(rawMat || "").replace(/[^0-9]/g, "");
    if (clean.length === 8) {
      return `${clean.slice(0, 4)}-${clean.slice(4, 6)}-${clean.slice(6, 8)}`;
    }
    const dStr = String(desc || "");
    const mSlash = dStr.match(/(\d{2})\/(\d{2})\/(\d{2,4})/);
    if (mSlash) {
      const mm = mSlash[1];
      const dd = mSlash[2];
      const yy = mSlash[3].length === 2 ? `20${mSlash[3]}` : mSlash[3];
      return `${yy}-${mm}-${dd}`;
    }
    const mMonth = dStr.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s*(\d{1,2})['\s,]+(\d{2,4})/i);
    if (mMonth) {
      const mIdx = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"].indexOf(mMonth[1].toLowerCase()) + 1;
      const dd = String(mMonth[2]).padStart(2, "0");
      const yy = mMonth[3].length === 2 ? `20${mMonth[3]}` : mMonth[3];
      return `${yy}-${String(mIdx).padStart(2, "0")}-${dd}`;
    }
    return "2040-01-01";
  }

  function parseIbkrCouponPct(rawCoupon, desc) {
    const cNum = Number(rawCoupon);
    if (Number.isFinite(cNum) && cNum > 0) {
      return cNum < 1 ? Math.round(cNum * 100000) / 1000 : Math.round(cNum * 1000) / 1000;
    }
    const norm = normalizeIbkrBondText(desc || "");
    const m = norm.match(/(?:^|\s)(\d{1,2}(?:\.\d+)?)(?:\s|%|$)/);
    if (m) {
      const v = Number(m[1]);
      if (v > 0 && v < 25) return Math.round(v * 1000) / 1000;
    }
    return 0;
  }

  function deriveSemiAnnualSchedule(maturityIso) {
    const m = parseInt(String(maturityIso || "").slice(5, 7), 10);
    const d = parseInt(String(maturityIso || "").slice(8, 10), 10);
    const validM = (m >= 1 && m <= 12) ? m : 6;
    const otherM = validM > 6 ? validM - 6 : validM + 6;
    return {
      payMonths: [Math.min(validM, otherM), Math.max(validM, otherM)],
      payDay: (d >= 1 && d <= 31) ? d : 15
    };
  }

  function formatIbkrDateTime(raw) {
    const s = String(raw || "").trim();
    if (!s) return "—";
    const [datePart, timePart] = s.split(/[;,\sT]+/);
    const digits = (datePart || "").replace(/[^0-9]/g, "");
    let formattedDate = datePart || s;
    if (digits.length === 8) {
      formattedDate = `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
    }
    if (timePart) {
      const tDigits = timePart.replace(/[^0-9]/g, "");
      if (tDigits.length >= 4) {
        return `${formattedDate} ${tDigits.slice(0, 2)}:${tDigits.slice(2, 4)}`;
      }
    }
    return formattedDate;
  }

  function formatUnitsK(qRaw) {
    const q = Math.abs(Number(qRaw) || 0);
    const k = q >= 1000 ? (q / 1000) : q;
    return Math.round(k * 1000) / 1000;
  }

  function parseInflowDateKey(dateStr) {
    const parts = String(dateStr || "").trim().split(/[^0-9]+/).filter(Boolean).map(Number);
    const y = parts[0] || 0;
    const m = parts[1] || 0;
    const d = parts[2] || 0;
    return y * 10000 + m * 100 + d;
  }

  function sortInflowsDesc(list) {
    if (!Array.isArray(list)) return [];
    list.sort((a, b) => {
      const diff = parseInflowDateKey(b.date) - parseInflowDateKey(a.date);
      if (diff !== 0) return diff;
      return String(b.id || "").localeCompare(String(a.id || ""));
    });
    return list;
  }

  function buildBondFromIbkrPos(pos, prev, acctType, asOfDate) {
    const unitsK = formatUnitsK(pos.quantity);
    const costUsd = Math.round((Number(pos.costBasisUsd) || 0) * 100) / 100;
    const mvUsd = Math.round((Number(pos.marketValueUsd) || 0) * 100) / 100;
    const pnlVal = Number.isFinite(Number(pos.unrealizedPnlUsd))
      ? Math.round(Number(pos.unrealizedPnlUsd) * 100) / 100
      : Math.round((mvUsd - costUsd) * 100) / 100;
    const buyPrice = Number(pos.costBasisPrice) > 0
      ? Math.round(Number(pos.costBasisPrice) * 10000) / 10000
      : (unitsK > 0 && costUsd > 0 ? Math.round((costUsd / (unitsK * 10)) * 10000) / 10000 : (prev ? prev.buyPrice : 100));
    const desc = String(pos.description || pos.symbol || "").trim();
    const ticker = (desc.split(/\s+/)[0] || String(pos.symbol || "").split(/\s+/)[0] || "").toUpperCase();
    const mapped = BOND_ISSUER_MAP[ticker] || null;
    const maturity = parseIbkrMaturityIso(pos.maturity || pos.expiry, desc) || (prev && prev.maturity) || "2040-01-01";
    const parsedCoupon = parseIbkrCouponPct(pos.coupon, desc);
    const couponRate = parsedCoupon > 0 ? parsedCoupon : (prev ? Number(prev.couponRate) || 0 : 0);
    const derivedSched = deriveSemiAnnualSchedule(maturity);
    const lots = (Array.isArray(pos.lots) ? pos.lots : []).map((lot) => ({
      openDateTime: lot.openDateTime || lot.holdingPeriodDateTime || "",
      unitsK: formatUnitsK(lot.quantity),
      costBasisPrice: Math.round((Number(lot.costBasisPrice) || 0) * 10000) / 10000,
      costBasisMoneyUsd: Math.round((Number(lot.costBasisMoneyUsd) || 0) * 100) / 100,
      markPrice: Math.round((Number(lot.markPrice) || 0) * 10000) / 10000,
      marketValueUsd: Math.round((Number(lot.marketValueUsd) || 0) * 100) / 100,
      unrealizedPnlUsd: Math.round((Number(lot.unrealizedPnlUsd) || 0) * 100) / 100,
      accruedInterestUsd: Math.round((Number(lot.accruedInterestUsd) || 0) * 100) / 100
    }));

    return {
      id: (prev && prev.id) || `ibkr_${pos.accountId || "acct"}_${pos.conid || pos.isin || pos.cusip || Date.now()}`,
      account: acctType || (prev && prev.account) || "individual",
      accountId: pos.accountId || (prev && prev.accountId) || "",
      name: (prev && prev.name) || desc || pos.symbol || "IBKR Bond",
      ibkrSymbol: pos.symbol || "",
      ibkrDescription: desc,
      issuer: (prev && prev.issuer) || (mapped && mapped.issuer) || pos.issuer || ticker || "债券",
      country: (prev && prev.country) || (mapped && mapped.country) || pos.issuerCountryCode || "美国",
      sector: (prev && prev.sector) || (mapped && mapped.sector) || pos.subCategory || "公司债",
      rating: (prev && prev.rating) || "IBKR",
      couponRate,
      maturity,
      unitsK,
      buyPrice,
      markPrice: Math.round((Number(pos.markPrice) || 0) * 10000) / 10000,
      marketValue: mvUsd,
      ibkrCostBasisUsd: costUsd,
      ibkrPnlUsd: pnlVal,
      accruedInterestUsd: Math.round((Number(pos.accruedInterestUsd) || 0) * 100) / 100,
      percentOfNav: Math.round((Number(pos.percentOfNAV) || 0) * 100) / 100,
      openDateTime: pos.openDateTime || "",
      conid: pos.conid || (prev && prev.conid) || "",
      isin: pos.isin || (prev && prev.isin) || "",
      cusip: pos.cusip || (prev && prev.cusip) || "",
      ibkrAsOf: asOfDate || "",
      payMonths: (prev && Array.isArray(prev.payMonths) && prev.payMonths.length) ? prev.payMonths : derivedSched.payMonths,
      payDay: (prev && prev.payDay) ? prev.payDay : derivedSched.payDay,
      lots
    };
  }

  /**
   * Normalize IBKR bond description (e.g., "C 6 7/8 03/05/38" -> "c 6.875 03/05/38")
   * and accurately match against portfolio bonds including 1-2 letter tickers (C, GS, MS).
   */
  function normalizeIbkrBondText(text) {
    return String(text || "")
      .replace(/(\d+)\s+(\d+)\/(\d+)/g, (_, whole, num, den) => {
        const d = Number(den);
        if (!d) return `${whole}`;
        return String(Number(whole) + Number(num) / d);
      })
      .toLowerCase();
  }

  function matchIbkrBondPos(pos, bondsList) {
    // 1. Exact ISIN / CUSIP match if previously recorded
    if (pos.isin) {
      const byIsin = bondsList.find((b) => b.isin && b.isin.toUpperCase() === pos.isin.toUpperCase());
      if (byIsin) return byIsin;
    }
    if (pos.cusip) {
      const byCusip = bondsList.find((b) => b.cusip && b.cusip.toUpperCase() === pos.cusip.toUpperCase());
      if (byCusip) return byCusip;
    }

    const norm = normalizeIbkrBondText(`${pos.symbol || ""} ${pos.description || ""} ${pos.expiry || ""}`);
    const nums = (norm.match(/\d+(?:\.\d+)?/g) || []).map(Number);

    let best = null;
    let bestScore = 0;

    bondsList.forEach((b) => {
      const ticker = (b.name.split(/\s+/)[0] || "").toLowerCase();
      if (!ticker) return;
      const tickerRegex = new RegExp(`(^|[^a-z0-9])${ticker.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`, "i");
      if (!tickerRegex.test(norm)) return;

      let score = 2; // Issuer ticker matched (works for C, GS, MS, JPM, BAC, AAPL, HSBC)
      const matYear4 = (b.maturity || "").slice(0, 4);
      const matYear2 = matYear4.slice(2, 4);
      if (matYear4 && (norm.includes(matYear4) || new RegExp(`([/'\\-\\s]|20)${matYear2}([^0-9]|$)`).test(norm))) {
        score += 3;
      }

      const coupon = Number(b.couponRate) || 0;
      if (coupon > 0 && nums.some((n) => Math.abs(n - coupon) < 0.02)) {
        score += 4;
      }

      // Face value sanity bonus (IBKR reports face value as e.g. 100000 or 100)
      const q = Math.abs(Number(pos.quantity) || 0);
      const unitsK = Number(b.unitsK) || 0;
      if (unitsK > 0 && (Math.abs(q - unitsK * 1000) < 10 || Math.abs(q - unitsK) < 0.5)) {
        score += 2;
      }

      if (score >= 5 && score > bestScore) {
        bestScore = score;
        best = b;
      }
    });

    return best;
  }

  function bondAnnualCouponUsd(b) {
    return (Number(b.unitsK) || 0) * 1000 * ((Number(b.couponRate) || 0) / 100);
  }

  function bondCurrentYieldPct(b) {
    const cost = bondCostUsd(b);
    return cost > 0 ? (bondAnnualCouponUsd(b) / cost) * 100 : 0;
  }

  // =========================================================================
  // Persistence & Toast
  // =========================================================================
  function getAssetFlowLinkedTotals() {
    const cal = getCalendarFlowTarget();
    let yearKey = cal ? cal.year : (state.flow && state.flow.yearsOrder && state.flow.yearsOrder[0]);
    let yr = yearKey && state.flow && state.flow.years ? state.flow.years[yearKey] : null;
    let mIdx = cal ? cal.monthIdx : (yr && yr.months ? yr.months.length - 1 : -1);
    if (!yr || mIdx < 0 || mIdx >= yr.months.length) {
      return { yearKey: "", monthLabel: "", bankSumHkd: 0, bankActiveCount: 0, bankList: [], brokerSumHkd: 0, brokerUsd: 0, brokerList: [] };
    }
    const monthLabel = yr.months[mIdx] || "";
    const bankList = [];
    const brokerList = [];
    let bankSumHkd = 0;
    let brokerSumHkd = 0;

    (yr.bankAccounts || []).forEach((a) => {
      const val = Number((yr.balances && yr.balances[a.id] && yr.balances[a.id][mIdx]) || 0);
      if (a.category === "broker") {
        // Exclude IBKR from Stock Portfolio so IBKR Bond Net MV is not double-counted in Asset total
        if (!isIbkrAccount(a)) {
          brokerSumHkd += val;
          if (val !== 0) brokerList.push({ name: a.name, amountHkd: val });
        }
      } else {
        bankSumHkd += val;
        if (val !== 0) bankList.push({ name: a.name, amountHkd: val });
      }
    });

    const round2 = (n) => Math.round(n * 100) / 100;
    return {
      yearKey,
      monthLabel,
      bankSumHkd: round2(bankSumHkd),
      bankActiveCount: bankList.length,
      bankList,
      brokerSumHkd: round2(brokerSumHkd),
      brokerUsd: round2(fromHkd(brokerSumHkd, "USD")),
      brokerList
    };
  }

  function syncFlowDerivedAssetHoldings() {
    if (!state || !state.asset || !Array.isArray(state.asset.holdings)) return;
    const linked = getAssetFlowLinkedTotals();
    if (!linked.yearKey) return;
    const stk = state.asset.holdings.find((h) => h.id === "stock_usd");
    if (stk) {
      stk.currency = "USD";
      stk.amount = linked.brokerUsd;
      stk.note = `自动联动 Flow (${linked.yearKey} ${linked.monthLabel}) 非IBKR券商合计`;
    }
    const liq = state.asset.holdings.find((h) => h.id === "liquid_hkd");
    if (liq) {
      liq.currency = "HKD";
      liq.amount = linked.bankSumHkd;
      liq.note = `自动联动 Flow (${linked.yearKey} ${linked.monthLabel}) 全部银行结余`;
    }
  }

  function commitState(toastMsg) {
    syncFlowDerivedAssetHoldings();
    if (state.asset && Array.isArray(state.asset.inflows)) sortInflowsDesc(state.asset.inflows);
    // In Demo Mode: NEVER write to real localStorage or push to cloud!
    if (!demoMode && !CloudEngine.isDemoPayload(state)) {
      realStateSnapshot = structuredClone(state);
      CloudEngine.saveLocalData(state);
      CloudEngine.scheduleAutoSync(state);
    }
    renderAll();
    if (toastMsg) showToast(demoMode ? `[演示] ${toastMsg}` : toastMsg, "success");
  }

  function isIbkrConfigured() {
    if (demoMode) return true;
    const cfg = CloudEngine.loadConfig();
    return Boolean(cfg.gsEndpoint && (cfg.ibkrServerManaged || (cfg.ibkrToken && cfg.ibkrQueryIds)));
  }

  /**
   * Merge remote Google Sheet state while strictly preserving IBKR-direct live values
   * (Full Bond holdings & lots, Flow IBKR synced month(s), IBKR report)
   * so Bond & IBKR data come directly from IBKR API instead of Google Sheet.
   */
  function applyRemoteStatePreservingIbkr(remote) {
    if (demoMode || CloudEngine.isDemoPayload(state)) return false;
    if (!remote || !remote.flow || !remote.asset || !remote.bonds) return false;
    if (CloudEngine.isDemoPayload(remote)) {
      showToast("云端当前数据含旧版演示残留，请先在 Google Sheet 还原历史版本（12/30 10:34）后再拉取", "error");
      return false;
    }
    const keepIbkr = isIbkrConfigured() && Boolean(state.ibkrLastReport);
    const prevIbkrBonds = (keepIbkr && Array.isArray(state.bonds) && state.bonds.some((b) => b.ibkrAsOf))
      ? structuredClone(state.bonds)
      : null;
    const prevAccountTypeMap = state.ibkrAccountTypeMap ? structuredClone(state.ibkrAccountTypeMap) : null;
    const prevReport = keepIbkr ? state.ibkrLastReport : null;

    // Snapshot all Flow IBKR cells previously synced directly from IBKR
    const preservedFlowCells = [];
    if (keepIbkr && state.flow && state.flow.years) {
      const candidateTargets = (prevReport && Array.isArray(prevReport.flowTargets) && prevReport.flowTargets.length)
        ? prevReport.flowTargets
        : getDefaultLiveIbkrTargets();
      candidateTargets.forEach((t) => {
        const yObj = state.flow.years[t.year];
        if (!yObj || isPastFlowMonth(t.year, yObj, t.monthIdx)) return;
        const acct = findIbkrAccount(yObj);
        if (!acct || !yObj.balances || !yObj.balances[acct.id]) return;
        const val = yObj.balances[acct.id][t.monthIdx];
        const form = yObj.balanceFormulas ? yObj.balanceFormulas[`${acct.id}:${t.monthIdx}`] : null;
        if (val != null && Number(val) > 0) {
          preservedFlowCells.push({ year: t.year, monthIdx: t.monthIdx, acctId: acct.id, val, formula: form });
        }
      });
    }

    state = remote;

    if (keepIbkr) {
      if (prevIbkrBonds) state.bonds = prevIbkrBonds;
      if (prevAccountTypeMap) state.ibkrAccountTypeMap = prevAccountTypeMap;
      preservedFlowCells.forEach((cell) => {
        const yObj = state.flow.years && state.flow.years[cell.year];
        const acct = findIbkrAccount(yObj);
        if (!yObj || !acct || !yObj.balances || !yObj.balances[acct.id]) return;
        if (cell.monthIdx >= 0 && cell.monthIdx < yObj.months.length) {
          yObj.balances[acct.id][cell.monthIdx] = cell.val;
          if (cell.formula) {
            yObj.balanceFormulas = yObj.balanceFormulas || {};
            yObj.balanceFormulas[`${acct.id}:${cell.monthIdx}`] = cell.formula;
          }
        }
      });
      if (prevReport) state.ibkrLastReport = prevReport;
    }

    if (state.asset && Array.isArray(state.asset.inflows)) sortInflowsDesc(state.asset.inflows);
    syncFlowDerivedAssetHoldings();
    realStateSnapshot = structuredClone(state);
    CloudEngine.saveLocalData(state);
    clampFlowMonthIdx();
    renderAll();
    return true;
  }

  let ibkrSyncInFlight = false;

  /**
   * Direct live linkage to IBKR Flex API:
   * Rebuilds Bond portfolio & purchase lots directly from IBKR (no Excel dependency),
   * updates Flow IBKR Total NAV directly from IBKR, and writes fresh snapshot to cloud.
   */
  async function syncIbkrLive({ silent = false, writeBackToSheet = true, targetYear = null, targetMonthIdx = null } = {}) {
    const runToken = demoSessionToken;
    // In Demo Mode: simulate live IBKR refresh safely in memory (zero network or real-data writes)
    if (demoMode) {
      if (targetYear != null && targetMonthIdx != null) {
        const tYrObj = state.flow && state.flow.years && state.flow.years[String(targetYear)];
        if (isPastFlowMonth(targetYear, tYrObj, Number(targetMonthIdx))) {
          if (!silent) showToast("历史月份不支持实时拉取 IBKR 净值，请前往 Google Sheet 修改", "");
          return null;
        }
      }
      if (ibkrSyncInFlight) return null;
      ibkrSyncInFlight = true;
      renderAll();
      try {
        await new Promise((r) => setTimeout(r, 420));
        if (!demoMode || runToken !== demoSessionToken) return null;
        const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
        state.bonds.forEach((b) => {
          const drift = 1 + (Math.random() - 0.48) * 0.004;
          b.markPrice = round2((Number(b.markPrice) || 100) * drift);
          b.marketValue = round2(b.unitsK * b.markPrice * 10);
          b.ibkrPnlUsd = round2(b.marketValue - bondCostUsd(b));
          (b.lots || []).forEach((lot) => {
            lot.markPrice = b.markPrice;
            lot.marketValueUsd = round2(lot.unitsK * b.markPrice * 10);
            lot.unrealizedPnlUsd = round2(lot.marketValueUsd - lot.costBasisMoneyUsd);
          });
        });
        if (state.ibkrLastReport && Array.isArray(state.ibkrLastReport.accountNavs)) {
          state.ibkrLastReport.accountNavs.forEach((a) => {
            a.bondUsd = round2(state.bonds.filter((b) => b.accountId === a.accountId).reduce((s, b) => s + b.marketValue, 0));
            a.navUsd = round2(a.bondUsd + a.cashUsd + a.interestAccrualsUsd);
            a.origNav = a.navUsd;
            a.totalLongUsd = a.navUsd;
          });
          state.ibkrLastReport.totalBondUsd = round2(state.bonds.reduce((s, b) => s + b.marketValue, 0));
          state.ibkrLastReport.totalBondPnlUsd = round2(state.bonds.reduce((s, b) => s + b.ibkrPnlUsd, 0));
          state.ibkrLastReport.totalNavUsd = round2(state.ibkrLastReport.accountNavs.reduce((s, a) => s + a.navUsd, 0));
          state.ibkrLastReport.syncedAt = new Date().toLocaleTimeString("zh-CN", { hour12: false });
          const navUsd = state.ibkrLastReport.totalNavUsd;
          const tY = targetYear != null ? String(targetYear) : state.flow.yearsOrder[0];
          const yObj = state.flow.years[tY];
          const tIdx = targetMonthIdx != null ? Number(targetMonthIdx) : (yObj ? yObj.months.length - 1 : -1);
          if (yObj && tIdx >= 0 && yObj.balances && yObj.balances.ibkr && !isPastFlowMonth(tY, yObj, tIdx)) {
            yObj.balances.ibkr[tIdx] = round2(navUsd * getFx().USDHKD);
            yObj.balanceFormulas[`ibkr:${tIdx}`] = `${navUsd}*USDHKD`;
          }
        }
        if (!silent) showToast(`[演示] 已模拟刷新 IBKR 总净值 $${fmtPlain(state.ibkrLastReport.totalNavUsd, 0)}`, "success");
        return { ok: true, totalNavUsd: state.ibkrLastReport ? state.ibkrLastReport.totalNavUsd : 0 };
      } finally {
        ibkrSyncInFlight = false;
        renderAll();
      }
    }

    if (CloudEngine.isDemoPayload(state)) return null;
    const cfg = CloudEngine.loadConfig();
    if (!isIbkrConfigured()) {
      if (!silent) {
        showToast("请先在「云端 → IBKR 持仓同步」填写或云端托管 IBKR 凭证", "error");
        openCloudModal();
      }
      return null;
    }
    if (targetYear != null && targetMonthIdx != null) {
      const tYrObj = state.flow && state.flow.years && state.flow.years[String(targetYear)];
      if (isPastFlowMonth(targetYear, tYrObj, Number(targetMonthIdx))) {
        if (!silent) showToast("历史月份不支持实时拉取 IBKR 净值，请前往 Google Sheet 修改", "");
        return null;
      }
    }
    if (ibkrSyncInFlight) return null;
    ibkrSyncInFlight = true;
    renderAll();

    try {
      const res = await CloudEngine.syncIbkrFlex(cfg);
      // Critical async race-condition guard: if user entered Demo Mode while Flex API was in-flight, ABORT cleanly!
      if (demoMode || runToken !== demoSessionToken || CloudEngine.isDemoPayload(state)) {
        return null;
      }
      const ibkrBondPositions = (res.positions || []).filter((p) => p.assetCategory === "BOND" && (Number(p.marketValueUsd) > 0 || Math.abs(Number(p.quantity) || 0) > 0));

      // Infer & persist IBKR accountId -> individual/joint mapping automatically (zero hardcoded account IDs)
      state.ibkrAccountTypeMap = state.ibkrAccountTypeMap || {};
      (res.accountNavs || []).forEach((a) => {
        if (a.accountId && (a.accountTypeHint === "individual" || a.accountTypeHint === "joint")) {
          state.ibkrAccountTypeMap[a.accountId] = a.accountTypeHint;
        }
      });
      ibkrBondPositions.forEach((pos) => {
        if (!pos.accountId || state.ibkrAccountTypeMap[pos.accountId]) return;
        const hit = matchIbkrBondPos(pos, state.bonds || []);
        if (hit && (hit.account === "individual" || hit.account === "joint")) {
          state.ibkrAccountTypeMap[pos.accountId] = hit.account;
        }
      });

      let matchedBonds = 0;
      let totalBondPnlUsd = 0;
      const unmatched = [];

      if (ibkrBondPositions.length > 0) {
        const nextBonds = [];
        const usedPrevIds = new Set();

        ibkrBondPositions.forEach((pos) => {
          const candidates = (state.bonds || []).filter((b) => !usedPrevIds.has(b.id));
          const prev = matchIbkrBondPos(pos, candidates) || matchIbkrBondPos(pos, state.bonds || []);
          if (prev) usedPrevIds.add(prev.id);
          const acctType = state.ibkrAccountTypeMap[pos.accountId] || (prev && prev.account) || "individual";
          const built = buildBondFromIbkrPos(pos, prev, acctType, res.asOfDate || "");
          totalBondPnlUsd += Number(built.ibkrPnlUsd) || 0;
          matchedBonds += 1;
          nextBonds.push(built);
        });

        state.bonds = nextBonds;
      }

      // Normalize per-account NAV breakdown (auto-convert non-USD account base currencies to USD safely)
      const rawAccountNavs = Array.isArray(res.accountNavs) ? res.accountNavs : [];
      const normalizedAccountNavs = rawAccountNavs.map((a) => {
        const curr = (a.currency && a.currency !== "BASE_SUMMARY") ? String(a.currency).toUpperCase() : "USD";
        const toUsdVal = (v) => Math.round(convertCurrency(Number(v) || 0, curr, "USD") * 100) / 100;
        return {
          accountId: a.accountId || "",
          accountTypeHint: a.accountTypeHint || state.ibkrAccountTypeMap[a.accountId] || "",
          reportDate: a.reportDate || res.asOfDate || "",
          currency: curr,
          navSource: a.navSource || "NAV in Base",
          origNav: Number(a.navUsd) || 0,
          navUsd: toUsdVal(a.navUsd),
          cashUsd: toUsdVal(a.cashUsd),
          bondUsd: toUsdVal(a.bondUsd),
          stockUsd: toUsdVal(a.stockUsd),
          interestAccrualsUsd: toUsdVal(a.interestAccrualsUsd),
          dividendAccrualsUsd: toUsdVal(a.dividendAccrualsUsd),
          otherUsd: toUsdVal(a.otherUsd),
          totalLongUsd: toUsdVal(a.totalLongUsd),
          totalShortUsd: toUsdVal(a.totalShortUsd),
          unexplainedDiffUsd: toUsdVal(a.unexplainedDiffUsd),
          positionsCount: Number(a.positionsCount) || 0,
          xmlSections: Array.isArray(a.xmlSections) ? a.xmlSections : [],
          missingTotalAttr: Boolean(a.missingTotalAttr)
        };
      });

      const hasPerAcct = normalizedAccountNavs.length > 0;
      const sumAcct = (k) => Math.round(normalizedAccountNavs.reduce((s, a) => s + (Number(a[k]) || 0), 0) * 100) / 100;

      const totalCashUsd = hasPerAcct ? sumAcct("cashUsd") : (Number(res.totalCashUsd) || 0);
      const totalStockUsd = hasPerAcct ? sumAcct("stockUsd") : (Number(res.totalStockUsd) || 0);
      const totalBondNavUsd = hasPerAcct ? sumAcct("bondUsd") : (Number(res.totalBondUsd) || 0);
      const totalInterestUsd = hasPerAcct ? sumAcct("interestAccrualsUsd") : (Number(res.totalInterestAccrualsUsd) || 0);
      const totalDividendUsd = hasPerAcct ? sumAcct("dividendAccrualsUsd") : (Number(res.totalDividendAccrualsUsd) || 0);
      const totalOtherUsd = hasPerAcct ? sumAcct("otherUsd") : (Number(res.totalOtherUsd) || 0);

      // Keep Asset Stock Portfolio & Liquid Cash auto-synced from Flow (not overwritten by IBKR 0 stock)
      syncFlowDerivedAssetHoldings();

      // Flow: update target month(s) IBKR balance directly from live IBKR Total NAV
      const effectiveNavUsd = hasPerAcct && sumAcct("navUsd") > 0
        ? sumAcct("navUsd")
        : (Number(res.totalNavUsd) > 0
          ? Number(res.totalNavUsd)
          : (totalBondNavUsd + totalStockUsd + totalCashUsd + totalInterestUsd + totalDividendUsd + totalOtherUsd));

      const appliedTargets = [];
      if (effectiveNavUsd > 0) {
        const roundedNav = Math.round(effectiveNavUsd * 100) / 100;
        const navHkd = Math.round(roundedNav * getFx().USDHKD * 100) / 100;
        const targets = [];

        if (targetYear != null && targetMonthIdx != null) {
          targets.push({ year: String(targetYear), monthIdx: Number(targetMonthIdx) });
        } else {
          getDefaultLiveIbkrTargets().forEach((t) => targets.push(t));
        }

        targets.forEach((t) => {
          const yObj = state.flow.years && state.flow.years[t.year];
          const ibkrAcct = findIbkrAccount(yObj);
          if (!yObj || !ibkrAcct || t.monthIdx < 0 || t.monthIdx >= yObj.months.length) return;
          if (isPastFlowMonth(t.year, yObj, t.monthIdx)) return;
          if (!yObj.balances[ibkrAcct.id]) yObj.balances[ibkrAcct.id] = new Array(yObj.months.length).fill(0);
          yObj.balances[ibkrAcct.id][t.monthIdx] = navHkd;
          yObj.balanceFormulas = yObj.balanceFormulas || {};
          yObj.balanceFormulas[`${ibkrAcct.id}:${t.monthIdx}`] = `${roundedNav}*USDHKD`;
          appliedTargets.push({ year: t.year, monthIdx: t.monthIdx, monthLabel: yObj.months[t.monthIdx] });
        });
      }

      const prevTargets = (state.ibkrLastReport && Array.isArray(state.ibkrLastReport.flowTargets))
        ? state.ibkrLastReport.flowTargets
        : [];
      const mergedTargetsMap = new Map();
      [...prevTargets, ...appliedTargets].forEach((t) => {
        if (t && t.year != null && t.monthIdx != null) {
          mergedTargetsMap.set(`${t.year}:${t.monthIdx}`, { year: String(t.year), monthIdx: Number(t.monthIdx) });
        }
      });

      state.ibkrLastReport = {
        asOfDate: res.asOfDate || new Date().toISOString().slice(0, 10),
        syncedAt: new Date().toLocaleTimeString("zh-CN", { hour12: false }),
        accounts: res.accounts || [],
        accountNavs: normalizedAccountNavs,
        matchedCount: matchedBonds,
        totalBondUsd: Math.round((res.totalBondUsd || totalBondNavUsd) * 100) / 100,
        totalStockUsd: Math.round(totalStockUsd * 100) / 100,
        totalCashUsd: Math.round(totalCashUsd * 100) / 100,
        totalInterestAccrualsUsd: Math.round(totalInterestUsd * 100) / 100,
        totalDividendAccrualsUsd: Math.round(totalDividendUsd * 100) / 100,
        totalOtherUsd: Math.round(totalOtherUsd * 100) / 100,
        totalBondPnlUsd: Math.round(totalBondPnlUsd * 100) / 100,
        totalNavUsd: Math.round(effectiveNavUsd * 100) / 100,
        flowTargets: Array.from(mergedTargetsMap.values()),
        unmatched
      };

      if (demoMode || runToken !== demoSessionToken || CloudEngine.isDemoPayload(state)) {
        return null;
      }

      realStateSnapshot = structuredClone(state);
      CloudEngine.saveLocalData(state);
      renderAll();

      const targetLabel = appliedTargets.length
        ? appliedTargets.map((t) => `${t.year} ${t.monthLabel}`).join("/")
        : "";
      const navSummary = `总净值 $${fmtPlain(effectiveNavUsd, 0)} (≈ HK$${fmtPlain(toHkd(effectiveNavUsd, "USD"), 0)})`;

      // Bidirectionally write fresh IBKR data back to Google Sheet
      if (writeBackToSheet && cfg.enabled && CloudEngine.isConfigured(cfg) && !demoMode && runToken === demoSessionToken && !CloudEngine.isDemoPayload(state)) {
        try {
          await CloudEngine.pushToCloud(state, cfg);
          if (!silent) showToast(`IBKR 实时同步完成 · ${navSummary}${targetLabel ? ` → ${targetLabel}` : ""}`, "success");
        } catch (writeErr) {
          if (!silent) showToast(`IBKR 已更新，但写回表格失败: ${writeErr.message}`, "error");
        }
      } else if (!silent) {
        showToast(`IBKR 实时同步完成 · ${navSummary}${targetLabel ? ` → ${targetLabel}` : ""}`, "success");
      }
      return res;
    } catch (err) {
      if (!silent) showToast(`IBKR 同步失败: ${err.message}`, "error");
      return null;
    } finally {
      ibkrSyncInFlight = false;
      renderAll();
    }
  }

  function showToast(msg, type = "") {
    const wrap = document.getElementById("toastContainer");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 2400);
  }

  // =========================================================================
  // Universal Modal Helpers
  // =========================================================================
  const modalBackdrop = document.getElementById("modalBackdrop");
  const modalCard = document.getElementById("modalCard");
  const modalTitle = document.getElementById("modalTitle");
  const modalBody = document.getElementById("modalBody");
  const modalFooter = document.getElementById("modalFooter");

  function openModal({ title, bodyHtml, footerHtml, wide = false, onMount }) {
    modalTitle.textContent = title;
    modalBody.innerHTML = bodyHtml;
    modalFooter.innerHTML = footerHtml || "";
    modalCard.classList.toggle("wide", wide);
    modalBackdrop.classList.add("open");
    if (onMount) onMount();
  }

  function closeModal() {
    modalBackdrop.classList.remove("open");
  }

  document.getElementById("modalCloseBtn").addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalBackdrop.classList.contains("open")) closeModal();
  });

  // =========================================================================
  // MODULE 1: FLOW RENDERER & ACTIONS
  // =========================================================================
  function getFlowMonthCashTotal(yrObj, mIdx) {
    return yrObj.bankAccounts.reduce((sum, acct) => {
      const arr = yrObj.balances[acct.id] || [];
      return sum + (Number(arr[mIdx]) || 0);
    }, 0);
  }

  function getFlowMonthCardTotal(yrObj, mIdx) {
    return yrObj.creditCards.reduce((sum, cc) => {
      const arr = yrObj.cardBills[cc.id] || [];
      return sum + (Number(arr[mIdx]) || 0);
    }, 0);
  }

  function buildFlowChartSvg(yrObj, mode, selectedIdx, dispCurr) {
    const months = yrObj.months;
    const values = months.map((_, i) => {
      const rawHkd = mode === "cash" ? getFlowMonthCashTotal(yrObj, i) : getFlowMonthCardTotal(yrObj, i);
      return fromHkd(rawHkd, dispCurr);
    });
    const maxVal = Math.max(...values, 1);
    const minVal = mode === "cash" ? Math.min(...values.filter((v) => v > 0), 0) : 0;

    const W = 720;
    const H = 190;
    const padL = 16;
    const padR = 16;
    const padT = 26;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const step = months.length > 0 ? plotW / months.length : plotW;

    if (mode === "cash") {
      const range = Math.max(maxVal - minVal * 0.85, 1);
      const base = minVal * 0.85;
      const pts = values.map((v, i) => {
        const x = padL + step * i + step / 2;
        const y = padT + plotH - ((v - base) / range) * plotH;
        return { x, y, v, i };
      });
      const linePath = pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
      const areaPath = pts.length
        ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
        : "";

      return `
        <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="月度现金结余趋势">
          <defs>
            <linearGradient id="cashAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#2563eb" stop-opacity="0.24"/>
              <stop offset="100%" stop-color="#2563eb" stop-opacity="0.01"/>
            </linearGradient>
          </defs>
          <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#e2e8f0" stroke-width="1"/>
          <line x1="${padL}" y1="${padT + plotH / 2}" x2="${W - padR}" y2="${padT + plotH / 2}" stroke="#f1f5f9" stroke-dasharray="4 4"/>
          ${areaPath ? `<path d="${areaPath}" fill="url(#cashAreaGrad)"/>` : ""}
          ${linePath ? `<path d="${linePath}" fill="none" stroke="#1d4ed8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
          ${pts.map((p) => {
            const isSel = p.i === selectedIdx;
            const hasCmt = Boolean((yrObj.comments[p.i] || "").trim());
            return `
              <g class="chart-bar-group" data-select-month="${p.i}">
                <rect x="${(p.x - step / 2).toFixed(1)}" y="${padT}" width="${step.toFixed(1)}" height="${plotH + padB}" fill="transparent"/>
                ${isSel ? `<line x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${p.x.toFixed(1)}" y2="${padT + plotH}" stroke="#2563eb" stroke-dasharray="3 3" stroke-opacity="0.5"/>` : ""}
                <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isSel ? 6 : 4}" fill="${isSel ? "#0f172a" : "#ffffff"}" stroke="${isSel ? "#2563eb" : "#1d4ed8"}" stroke-width="${isSel ? 3 : 2.2}"/>
                ${isSel ? `<text x="${p.x.toFixed(1)}" y="${Math.max(14, p.y - 11).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">${fmtCompact(p.v, dispCurr)}</text>` : ""}
                <text x="${p.x.toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="11" font-weight="${isSel ? "700" : "500"}" fill="${isSel ? "#0f172a" : "#64748b"}">${escapeHtml(months[p.i])}</text>
                ${hasCmt ? `<circle cx="${(p.x + 14).toFixed(1)}" cy="${H - 16}" r="2.6" fill="#d97706"/>` : ""}
              </g>
            `;
          }).join("")}
        </svg>
      `;
    } else {
      const avg = values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
      const avgY = padT + plotH - (avg / maxVal) * plotH;
      const barW = Math.min(32, Math.max(14, step * 0.56));
      return `
        <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="月度信用卡账单">
          <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#e2e8f0" stroke-width="1"/>
          <line x1="${padL}" y1="${avgY.toFixed(1)}" x2="${W - padR}" y2="${avgY.toFixed(1)}" stroke="#f43f5e" stroke-dasharray="4 4" stroke-opacity="0.5"/>
          <text x="${W - padR}" y="12" text-anchor="end" font-size="10.5" font-weight="600" fill="#e11d48">虚线月均 ${fmtCompact(avg, dispCurr)}</text>
          ${values.map((v, i) => {
            const isSel = i === selectedIdx;
            const h = Math.max(2, (v / maxVal) * plotH);
            const x = padL + step * i + (step - barW) / 2;
            const y = padT + plotH - h;
            const hasCmt = Boolean((yrObj.comments[i] || "").trim());
            return `
              <g class="chart-bar-group" data-select-month="${i}">
                <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="6" fill="${isSel ? "#be123c" : "#fda4af"}"/>
                <text x="${(x + barW / 2).toFixed(1)}" y="${Math.max(13, y - 5).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="${isSel ? "700" : "500"}" fill="${isSel ? "#9f1239" : "#64748b"}">${v > 0 ? fmtCompact(v, dispCurr).replace(/^[^0-9-]+/, "") : ""}</text>
                <text x="${(x + barW / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="11" font-weight="${isSel ? "700" : "500"}" fill="${isSel ? "#0f172a" : "#64748b"}">${escapeHtml(months[i])}</text>
                ${hasCmt ? `<circle cx="${(x + barW / 2 + 14).toFixed(1)}" cy="${H - 16}" r="2.6" fill="#d97706"/>` : ""}
              </g>
            `;
          }).join("")}
        </svg>
      `;
    }
  }

  function renderFlow() {
    clampFlowMonthIdx();
    saveViewState();
    const container = document.getElementById("panel-flow");
    const dispCurr = state.settings.displayCurrency;
    const yrKey = ui.flowYear;
    const yr = state.flow.years[yrKey];
    const mIdx = ui.flowMonthIdx;
    const monthLabel = yr.months[mIdx] || "";

    const curCashHkd = getFlowMonthCashTotal(yr, mIdx);
    const prevCashHkd = mIdx > 0 ? getFlowMonthCashTotal(yr, mIdx - 1) : null;
    const cashDiffHkd = prevCashHkd !== null ? curCashHkd - prevCashHkd : null;
    const cashDiffPct = prevCashHkd && prevCashHkd > 0 ? (cashDiffHkd / prevCashHkd) * 100 : null;

    const curCardHkd = getFlowMonthCardTotal(yr, mIdx);
    const prevCardHkd = mIdx > 0 ? getFlowMonthCardTotal(yr, mIdx - 1) : null;
    const cardDiffHkd = prevCardHkd !== null ? curCardHkd - prevCardHkd : null;

    const yearTotalCardHkd = yr.months.reduce((s, _, i) => s + getFlowMonthCardTotal(yr, i), 0);
    const activeAccountsCount = yr.bankAccounts.filter((a) => (Number((yr.balances[a.id] || [])[mIdx]) || 0) > 0).length;
    const currentComment = (yr.comments[mIdx] || "").trim();

    const commentsSummary = yr.months
      .map((m, idx) => ({ m, idx, text: (yr.comments[idx] || "").trim() }))
      .filter((x) => x.text);

    const hideZero = Boolean(state.settings.hideZeroFlowAccounts);
    const isPastMonth = isPastFlowMonth(yrKey, yr, mIdx);
    const calTarget = getCalendarFlowTarget();
    const isLiveFlowMonth = !isPastMonth && (
      (calTarget && calTarget.year === yrKey && calTarget.monthIdx === mIdx)
      || (yrKey === state.flow.yearsOrder[0] && mIdx === yr.months.length - 1)
    );
    const syncedIbkrSet = new Set(
      ((state.ibkrLastReport && state.ibkrLastReport.flowTargets) || []).map((t) => `${t.year}:${t.monthIdx}`)
    );
    const isSyncedIbkrCell = !isPastMonth && (isLiveFlowMonth || syncedIbkrSet.has(`${yrKey}:${mIdx}`));
    const visibleBankAccts = yr.bankAccounts.filter((a) =>
      !hideZero || (Number((yr.balances[a.id] || [])[mIdx]) || 0) !== 0 || (isIbkrAccount(a) && isLiveFlowMonth)
    );
    // Display newest month on the far left (while keeping chronological indices internally for MoM & trend chart)
    const monthsNewestFirst = yr.months.map((m, idx) => ({ m, idx })).reverse();

    container.innerHTML = `
      <!-- Year Selector Toolbar -->
      <div class="toolbar-row">
        <div class="pill-strip">
          ${state.flow.yearsOrder.map((y) => `
            <button class="pill ${y === yrKey ? "active" : ""}" data-flow-year="${escapeHtml(y)}">${escapeHtml(y)}</button>
          `).join("")}
          <button class="pill add-pill" id="addYearBtn">+ 年份</button>
        </div>

        <div class="seg-control">
          <button class="seg-btn ${ui.flowViewMode === "detail" ? "active" : ""}" data-flow-view="detail">卡片</button>
          <button class="seg-btn ${ui.flowViewMode === "matrix" ? "active" : ""}" data-flow-view="matrix">表格</button>
        </div>
      </div>

      <!-- Flow Hero Card -->
      <div class="hero-card">
        <div class="hero-top">
          <div>
            <div class="hero-label">
              <span>${escapeHtml(yrKey)} ${escapeHtml(monthLabel)} · 现金总额</span>
            </div>
            <div class="hero-value num">${fmtMoney(fromHkd(curCashHkd, dispCurr), dispCurr, 0)}</div>
            <div class="hero-subline">
              ${cashDiffHkd !== null ? `
                <span class="delta-badge ${cashDiffHkd >= 0 ? "up" : "down"} num">
                  ${cashDiffHkd >= 0 ? "▲" : "▼"} ${fmtMoney(fromHkd(Math.abs(cashDiffHkd), dispCurr), dispCurr, 0)}
                  ${cashDiffPct !== null ? ` (${cashDiffPct >= 0 ? "+" : ""}${cashDiffPct.toFixed(1)}%)` : ""}
                </span>
                <span>vs ${escapeHtml(yr.months[mIdx - 1])}</span>
              ` : `<span class="delta-badge neutral">首月</span>`}
            </div>
          </div>
          <button class="btn btn-sm" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.2);" id="flowQuickAddMonthBtn">+ 月份</button>
        </div>

        <div class="hero-metrics">
          <div class="hero-metric-item">
            <div class="hero-metric-label">本月信用卡</div>
            <div class="hero-metric-val num">${fmtMoney(fromHkd(curCardHkd, dispCurr), dispCurr, 0)}</div>
          </div>
          <div class="hero-metric-item">
            <div class="hero-metric-label">全年信用卡</div>
            <div class="hero-metric-val num">${fmtMoney(fromHkd(yearTotalCardHkd, dispCurr), dispCurr, 0)}</div>
          </div>
          <div class="hero-metric-item">
            <div class="hero-metric-label">活跃账户</div>
            <div class="hero-metric-val num">${activeAccountsCount} / ${yr.bankAccounts.length}</div>
          </div>
        </div>
      </div>

      <!-- Interactive Trend Chart -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">${escapeHtml(yrKey)} ${ui.flowChartMode === "cash" ? "结余走势" : "信用卡支出"}</div>
          <div class="seg-control">
            <button class="seg-btn ${ui.flowChartMode === "cash" ? "active" : ""}" data-flow-chart="cash">现金</button>
            <button class="seg-btn ${ui.flowChartMode === "card" ? "active" : ""}" data-flow-chart="card">信用卡</button>
          </div>
        </div>
        <div class="chart-box">
          ${buildFlowChartSvg(yr, ui.flowChartMode, mIdx, dispCurr)}
        </div>
      </div>

      ${ui.flowViewMode === "detail" ? `
        <!-- Month Selector Strip (Grid on Mobile = Zero Horizontal Scroll) -->
        <div class="toolbar-row" style="margin-bottom:12px;">
          <div class="pill-strip month-strip" style="flex:1;">
            <button class="pill add-pill month-pill" id="addMonthPillBtn">+ 月</button>
            ${monthsNewestFirst.map(({ m, idx }) => `
              <button class="pill month-pill ${idx === mIdx ? "active" : ""}" data-select-month="${idx}">
                <span>${escapeHtml(m)}</span>
                ${(yr.comments[idx] || "").trim() ? `<span class="comment-dot" title="有备注"></span>` : ""}
              </button>
            `).join("")}
          </div>
        </div>

        <!-- Monthly Comment Banner -->
        <div class="comment-banner ${currentComment ? "" : "empty"}">
          <div style="flex:1;min-width:0;">
            <div style="font-size:11px;font-weight:700;color:${currentComment ? "#b45309" : "#64748b"};margin-bottom:2px;">
              ${escapeHtml(monthLabel)} 备注
            </div>
            <div class="comment-text">${currentComment ? escapeHtml(currentComment) : "暂无备注"}</div>
          </div>
          <div style="display:flex;gap:6px;flex-shrink:0;">
            <button class="btn btn-sm btn-ghost" id="editMonthCommentBtn">${currentComment ? "编辑" : "+ 备注"}</button>
            ${commentsSummary.length ? `<button class="btn btn-sm btn-ghost" id="toggleAllCommentsBtn">全年(${commentsSummary.length})</button>` : ""}
          </div>
        </div>

        ${ui.showAllYearComments && commentsSummary.length ? `
          <div class="card" style="background:#fffdf7;border-color:rgba(217,119,6,0.2);">
            <div class="card-header" style="margin-bottom:8px;">
              <div class="card-title" style="font-size:13.5px;">${escapeHtml(yrKey)} 全年 Comment 备忘汇总</div>
              <button class="btn btn-sm btn-ghost" id="closeAllCommentsBtn">收起</button>
            </div>
            <div class="ledger-list">
              ${commentsSummary.map((item) => `
                <div class="ledger-row" data-select-month="${item.idx}" style="background:#fff;">
                  <div class="ledger-left">
                    <span class="tag tag-joint">${escapeHtml(item.m)}</span>
                    <div style="font-size:13px;color:var(--ink);white-space:pre-wrap;">${escapeHtml(item.text)}</div>
                  </div>
                  <span style="font-size:11px;color:var(--accent);font-weight:600;">跳转</span>
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}

        ${isPastMonth ? `
          <div class="past-lock-banner">
            <span>历史月份 (${escapeHtml(yrKey)} ${escapeHtml(monthLabel)}) 已锁定只读 · 如需更改金额请前往 Google Sheet</span>
          </div>
        ` : ""}

        <!-- Bank & Credit Card Two-Column Split -->
        <div class="split-layout">
          <!-- Bank & Brokerage Balances -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">账户结余${isPastMonth ? ` <span class="tag tag-rating">只读</span>` : ""}</div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                ${!isPastMonth ? `<button class="btn btn-sm btn-ghost" id="flowSyncIbkrBtn" ${ibkrSyncInFlight ? "disabled" : ""}>${ibkrSyncInFlight ? "同步中" : "同步IBKR"}</button>` : ""}
                <label class="switch-label" style="color:var(--ink-muted);">
                  <input type="checkbox" class="switch-input" id="hideZeroAccountsToggle" ${hideZero ? "checked" : ""}/>
                  <span>隐藏0</span>
                </label>
                <button class="btn btn-sm btn-ghost" id="addBankAcctBtn">+ 账户</button>
              </div>
            </div>

            <div class="ledger-list">
              ${visibleBankAccts.map((acct) => {
                const valHkd = Number((yr.balances[acct.id] || [])[mIdx]) || 0;
                const prevHkd = mIdx > 0 ? (Number((yr.balances[acct.id] || [])[mIdx - 1]) || 0) : null;
                const diffHkd = prevHkd !== null ? valHkd - prevHkd : null;
                const share = curCashHkd > 0 ? (valHkd / curCashHkd) * 100 : 0;
                const formula = (yr.balanceFormulas || {})[`${acct.id}:${mIdx}`] || "";
                const isIbkrRow = isIbkrAccount(acct);
                const ibkrRep = state.ibkrLastReport;
                const acctNavTip = (ibkrRep && Array.isArray(ibkrRep.accountNavs) && ibkrRep.accountNavs.length)
                  ? ibkrRep.accountNavs.map((a) => `${a.accountId}: $${fmtPlain(a.navUsd, 0)}`).join(" | ")
                  : "";
                const ibkrLiveCaption = (isIbkrRow && isSyncedIbkrCell && ibkrRep && ibkrRep.totalNavUsd > 0)
                  ? `总净值 $${fmtPlain(ibkrRep.totalNavUsd, 0)}${ibkrRep.asOfDate ? ` · ${formatIbkrDateShort(ibkrRep.asOfDate)}` : ""}`
                  : "";

                return `
                  <div class="ledger-row ${valHkd === 0 ? "zero-row" : ""} ${isPastMonth ? "locked-row" : ""}" data-edit-balance="${acct.id}">
                    <div class="ledger-left">
                      ${BankIcons.renderHtml(acct.name, acct.id, acct.category === "broker" ? "broker" : "bank")}
                      <div style="min-width:0;flex:1;">
                        <div class="ledger-name">
                          <span>${escapeHtml(acct.name)}</span>
                          ${isIbkrRow && !isPastMonth ? `
                            <button type="button" class="inline-sync-btn ${ibkrSyncInFlight ? "spinning" : ""}" data-flow-ibkr-sync title="${acctNavTip ? `${acctNavTip} · ` : ""}点击拉取 IBKR 实时总净值到 ${escapeHtml(yrKey)} ${escapeHtml(monthLabel)}" ${ibkrSyncInFlight ? "disabled" : ""}>
                              <span class="sync-glyph">↻</span>
                              <span>${ibkrSyncInFlight ? "拉取中" : "实时净值"}</span>
                            </button>
                            ${ibkrRep ? `<button type="button" class="inline-detail-btn" data-open-ibkr-breakdown title="查看 IBKR 净值构成明细">明细</button>` : ""}
                          ` : ""}
                          ${formula && !(isIbkrRow && ibkrLiveCaption) ? `<span class="tag tag-formula">=${escapeHtml(formula)}</span>` : ""}
                        </div>
                        ${ibkrLiveCaption ? `<div class="ibkr-nav-meta num" title="${escapeHtml(acctNavTip)}">${escapeHtml(ibkrLiveCaption)}</div>` : ""}
                        ${valHkd > 0 ? `
                          <div class="share-bar"><div class="share-bar-fill" style="width:${Math.min(100, Math.max(2, share)).toFixed(1)}%"></div></div>
                        ` : (!ibkrLiveCaption ? `<div class="ledger-meta">—</div>` : "")}
                      </div>
                    </div>
                    <div class="ledger-right">
                      <div class="ledger-amount num">${fmtMoney(fromHkd(valHkd, dispCurr), dispCurr, 0)}</div>
                      ${diffHkd !== null && diffHkd !== 0 ? `
                        <div class="ledger-delta num ${diffHkd > 0 ? "up" : "down"}">
                          ${diffHkd > 0 ? "+" : ""}${fmtMoney(fromHkd(diffHkd, dispCurr), dispCurr, 0)}
                        </div>
                      ` : `<div class="ledger-delta flat">${valHkd > 0 ? `${share.toFixed(1)}%` : "—"}</div>`}
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>

          <!-- Credit Card Statements -->
          <div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">信用卡账单${isPastMonth ? ` <span class="tag tag-rating">只读</span>` : ""}</div>
                <div class="card-subtitle">
                  合计 <strong class="num" style="color:var(--rose);">${fmtMoney(fromHkd(curCardHkd, dispCurr), dispCurr, 0)}</strong>
                </div>
              </div>
              <button class="btn btn-sm btn-ghost" id="addCardAcctBtn">+ 卡片</button>
            </div>

            <div class="ledger-list">
              ${yr.creditCards.map((cc) => {
                const valHkd = Number((yr.cardBills[cc.id] || [])[mIdx]) || 0;
                const prevHkd = mIdx > 0 ? (Number((yr.cardBills[cc.id] || [])[mIdx - 1]) || 0) : null;
                const diffHkd = prevHkd !== null ? valHkd - prevHkd : null;
                const share = curCardHkd > 0 ? (valHkd / curCardHkd) * 100 : 0;
                const key = `${cc.id}:${mIdx}`;
                const formula = (yr.cardFormulas || {})[key] || "";
                const subItems = (yr.cardSubItems || {})[key] || [];

                return `
                  <div class="ledger-row ${valHkd === 0 ? "zero-row" : ""} ${isPastMonth ? "locked-row" : ""}" data-edit-card="${cc.id}">
                    <div class="ledger-left">
                      ${BankIcons.renderHtml(cc.name, cc.id, "card")}
                      <div style="min-width:0;flex:1;">
                        <div class="ledger-name">
                          <span>${escapeHtml(cc.name)}</span>
                          ${!subItems.length && formula ? `<span class="tag tag-formula">=${escapeHtml(formula)}</span>` : ""}
                        </div>
                        ${subItems.length ? `
                          <div class="subcard-chips num">
                            ${subItems.map((sc) => {
                              const dispAmt = (sc.currency && sc.currency !== "HKD" && sc.origAmount != null)
                                ? `${currencySymbol(sc.currency)}${fmtPlain(sc.origAmount, 0)}`
                                : fmtPlain(sc.amount, 0);
                              return `<span class="subcard-chip">${escapeHtml(sc.name)} ${dispAmt}</span>`;
                            }).join("")}
                          </div>
                        ` : ""}
                        ${valHkd > 0 ? `
                          <div class="share-bar"><div class="share-bar-fill card-fill" style="width:${Math.min(100, Math.max(2, share)).toFixed(1)}%"></div></div>
                        ` : `<div class="ledger-meta">无账单</div>`}
                      </div>
                    </div>
                    <div class="ledger-right">
                      <div class="ledger-amount num ${valHkd > 0 ? "negative" : ""}">${fmtMoney(fromHkd(valHkd, dispCurr), dispCurr, 0)}</div>
                      ${diffHkd !== null && diffHkd !== 0 ? `
                        <div class="ledger-delta num ${diffHkd > 0 ? "down" : "up"}">
                          ${diffHkd > 0 ? "+" : ""}${fmtMoney(fromHkd(diffHkd, dispCurr), dispCurr, 0)}
                        </div>
                      ` : `<div class="ledger-delta flat">${valHkd > 0 ? `${share.toFixed(1)}%` : "—"}</div>`}
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        </div>
      ` : `
        <!-- Full Year Spreadsheet Matrix Mode (Newest Month on Left) -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">${escapeHtml(yrKey)} 全年现金流与信用卡全景矩阵 (最新月份居左 · HKD)</div>
              <div class="card-subtitle">当月及之后月份可直接点击修改；已过去的历史月份已锁定只读，请在 Google Sheet 中修改</div>
            </div>
            <div style="display:flex;gap:6px;">
              <button class="btn btn-sm btn-ghost" id="matrixAddMonthBtn">+ 添加月份</button>
              <button class="btn btn-sm btn-ghost" id="matrixAddBankBtn">+ 添加账户</button>
            </div>
          </div>
          <div class="matrix-wrap">
            <table class="matrix-table num">
              <thead>
                <tr>
                  <th>项目 / 账户</th>
                  ${monthsNewestFirst.map(({ m, idx }) => `<th>${escapeHtml(m)}${isPastFlowMonth(yrKey, yr, idx) ? " 🔒" : ""}</th>`).join("")}
                </tr>
              </thead>
              <tbody>
                <tr class="section-row"><td colspan="${yr.months.length + 1}">现金与券商账户结余</td></tr>
                ${yr.bankAccounts.map((acct) => `
                  <tr>
                    <td>${escapeHtml(acct.name)}</td>
                    ${monthsNewestFirst.map(({ idx }) => {
                      const v = Number((yr.balances[acct.id] || [])[idx]) || 0;
                      const locked = isPastFlowMonth(yrKey, yr, idx);
                      return `<td class="${locked ? "matrix-cell-locked" : "matrix-cell"}" data-matrix-balance="${acct.id}:${idx}">${v ? fmtPlain(v, 0) : "—"}</td>`;
                    }).join("")}
                  </tr>
                `).join("")}
                <tr class="total-row">
                  <td>现金总额</td>
                  ${monthsNewestFirst.map(({ idx }) => `<td>${fmtPlain(getFlowMonthCashTotal(yr, idx), 0)}</td>`).join("")}
                </tr>
                <tr>
                  <td style="color:#b45309;">Comment</td>
                  ${monthsNewestFirst.map(({ idx }) => {
                    const c = (yr.comments[idx] || "").trim();
                    return `<td class="matrix-cell has-comment" data-matrix-comment="${idx}" title="${escapeHtml(c)}">${c ? escapeHtml(c.replace(/\n/g, " / ")) : "＋"}</td>`;
                  }).join("")}
                </tr>
                <tr class="section-row"><td colspan="${yr.months.length + 1}" style="background:#fff1f2;color:#be123c;">信用卡结单金额</td></tr>
                <tr class="total-row">
                  <td style="color:#be123c;">信用卡合计</td>
                  ${monthsNewestFirst.map(({ idx }) => `<td style="color:#be123c;">${fmtPlain(getFlowMonthCardTotal(yr, idx), 0)}</td>`).join("")}
                </tr>
                ${yr.creditCards.map((cc) => `
                  <tr>
                    <td>${escapeHtml(cc.name)}</td>
                    ${monthsNewestFirst.map(({ idx }) => {
                      const v = Number((yr.cardBills[cc.id] || [])[idx]) || 0;
                      const locked = isPastFlowMonth(yrKey, yr, idx);
                      return `<td class="${locked ? "matrix-cell-locked" : "matrix-cell"}" data-matrix-card="${cc.id}:${idx}">${v ? fmtPlain(v, 0) : "—"}</td>`;
                    }).join("")}
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `}
    `;

    // Bind Flow Events
    container.querySelectorAll("[data-flow-year]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.flowYear = btn.dataset.flowYear;
        ui.flowMonthIdx = state.flow.years[ui.flowYear].months.length - 1;
        renderFlow();
      });
    });

    container.querySelectorAll("[data-flow-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.flowViewMode = btn.dataset.flowView;
        renderFlow();
      });
    });

    container.querySelectorAll("[data-flow-chart]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.flowChartMode = btn.dataset.flowChart;
        renderFlow();
      });
    });

    container.querySelectorAll("[data-select-month]").forEach((el) => {
      el.addEventListener("click", () => {
        ui.flowMonthIdx = Number(el.dataset.selectMonth);
        renderFlow();
      });
    });

    const addYearBtn = document.getElementById("addYearBtn");
    if (addYearBtn) addYearBtn.addEventListener("click", openAddYearModal);

    ["flowQuickAddMonthBtn", "addMonthPillBtn", "matrixAddMonthBtn"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", openAddMonthModal);
    });

    const editCmtBtn = document.getElementById("editMonthCommentBtn");
    if (editCmtBtn) editCmtBtn.addEventListener("click", () => openEditCommentModal(ui.flowMonthIdx));

    const toggleCmtBtn = document.getElementById("toggleAllCommentsBtn");
    if (toggleCmtBtn) toggleCmtBtn.addEventListener("click", () => {
      ui.showAllYearComments = !ui.showAllYearComments;
      renderFlow();
    });
    const closeCmtBtn = document.getElementById("closeAllCommentsBtn");
    if (closeCmtBtn) closeCmtBtn.addEventListener("click", () => {
      ui.showAllYearComments = false;
      renderFlow();
    });

    const hideZeroToggle = document.getElementById("hideZeroAccountsToggle");
    if (hideZeroToggle) {
      hideZeroToggle.addEventListener("change", (e) => {
        state.settings.hideZeroFlowAccounts = e.target.checked;
        commitState();
      });
    }

    ["addBankAcctBtn", "matrixAddBankBtn"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", () => openAddFlowAccountModal("bank"));
    });
    const flowSyncIbkrBtn = document.getElementById("flowSyncIbkrBtn");
    if (flowSyncIbkrBtn) {
      flowSyncIbkrBtn.addEventListener("click", () =>
        syncIbkrLive({ silent: false, writeBackToSheet: true, targetYear: ui.flowYear, targetMonthIdx: ui.flowMonthIdx })
      );
    }
    container.querySelectorAll("[data-flow-ibkr-sync]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        syncIbkrLive({ silent: false, writeBackToSheet: true, targetYear: ui.flowYear, targetMonthIdx: ui.flowMonthIdx });
      });
    });
    container.querySelectorAll("[data-open-ibkr-breakdown]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        openIbkrBreakdownModal();
      });
    });
    const addCardBtn = document.getElementById("addCardAcctBtn");
    if (addCardBtn) addCardBtn.addEventListener("click", () => openAddFlowAccountModal("card"));

    container.querySelectorAll("[data-edit-balance]").forEach((row) => {
      row.addEventListener("click", () => openEditFlowAmountModal("bank", row.dataset.editBalance, ui.flowMonthIdx));
    });
    container.querySelectorAll("[data-edit-card]").forEach((row) => {
      row.addEventListener("click", () => openEditFlowAmountModal("card", row.dataset.editCard, ui.flowMonthIdx));
    });
    container.querySelectorAll("[data-matrix-balance]").forEach((cell) => {
      cell.addEventListener("click", () => {
        const [acctId, idx] = cell.dataset.matrixBalance.split(":");
        openEditFlowAmountModal("bank", acctId, Number(idx));
      });
    });
    container.querySelectorAll("[data-matrix-card]").forEach((cell) => {
      cell.addEventListener("click", () => {
        const [ccId, idx] = cell.dataset.matrixCard.split(":");
        openEditFlowAmountModal("card", ccId, Number(idx));
      });
    });
    container.querySelectorAll("[data-matrix-comment]").forEach((cell) => {
      cell.addEventListener("click", () => openEditCommentModal(Number(cell.dataset.matrixComment)));
    });
  }

  // ---- Flow Modals ----
  function openEditFlowAmountModal(kind, id, mIdx) {
    const yr = state.flow.years[ui.flowYear];
    const monthLabel = yr.months[mIdx];
    if (isPastFlowMonth(ui.flowYear, yr, mIdx)) {
      showToast(`${ui.flowYear} ${monthLabel} 为历史月份，请在 Google Sheet 中修改`, "");
      return;
    }
    const isBank = kind === "bank";
    const item = isBank
      ? yr.bankAccounts.find((a) => a.id === id)
      : yr.creditCards.find((c) => c.id === id);
    if (!item) return;

    const cellKey = `${id}:${mIdx}`;
    const currentVal = Number((isBank ? yr.balances[id] : yr.cardBills[id])[mIdx]) || 0;
    const formulaMap = isBank ? (yr.balanceFormulas || {}) : (yr.cardFormulas || {});
    const currentFormula = formulaMap[cellKey] || "";
    const detected = detectFormulaCurrency(currentFormula);
    const initialCurr = detected ? detected.currency : "HKD";
    const initialInput = detected ? detected.expr : (currentFormula || (currentVal ? String(currentVal) : ""));
    const isIbkrRow = isBank && isIbkrAccount(item);

    // Sub-card breakdown state (for Credit Cards only; preserves existing months untouched unless user adds sub-cards)
    let subItems = (!isBank && yr.cardSubItems && Array.isArray(yr.cardSubItems[cellKey]))
      ? structuredClone(yr.cardSubItems[cellKey]).map((sc) => ({
          name: sc.name || "",
          currency: sc.currency || "HKD",
          amount: Number(sc.amount) || 0,
          origAmount: sc.origAmount != null ? Number(sc.origAmount) : (Number(sc.amount) || 0),
          rawAmount: sc.origAmount != null ? String(sc.origAmount) : (sc.amount ? String(sc.amount) : "")
        }))
      : [];

    const savedTpl = (state.flow.cardTemplates && state.flow.cardTemplates[id]) || [];
    const defaultSuggestions = !isBank ? BankIcons.getCardSuggestions(item.name, id) : [];
    const allCardChips = Array.from(new Set([...savedTpl, ...defaultSuggestions]));

    openModal({
      title: `${ui.flowYear} ${monthLabel} · ${item.name} (${isBank ? "结余" : "账单"})`,
      bodyHtml: `
        <div class="form-group">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;">
            <label class="form-label" style="margin-bottom:0;">输入金额（选币种 · 逗号自动求和）</label>
            ${isIbkrRow && isIbkrConfigured() ? `<button type="button" class="inline-sync-btn" id="modalPullIbkrNavBtn">↻ 拉取 IBKR 总净值</button>` : ""}
          </div>
          <div class="amt-currency-row" id="flowAmtRow">
            <select class="amt-curr-select" id="flowAmtCurr" aria-label="选择货币">
              ${currencyOptionsHtml(initialCurr)}
            </select>
            <input type="text" class="amt-value-input num" id="flowAmtInput" value="${escapeHtml(initialInput)}" placeholder="如 100,200 或 11444+1500" autofocus />
          </div>
          <div class="tri-fx-wrap num" id="flowTriFx"></div>
        </div>

        ${!isBank ? `
          <div class="subcard-box">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
              <div>
                <div style="font-size:12.5px;font-weight:700;color:var(--ink);">分卡明细 (可选 · 支持分卡选币种)</div>
                <div style="font-size:11px;color:var(--ink-muted);">各子卡自动换算并求和带入总金额</div>
              </div>
              <button type="button" class="btn btn-sm btn-ghost" id="addCustomSubCardBtn">+ 子卡</button>
            </div>
            <div id="subCardsList"></div>
            <div class="quick-chips" id="quickCardChips">
              ${allCardChips.map((name) => `<button type="button" class="quick-chip" data-add-chip="${escapeHtml(name)}">+ ${escapeHtml(name)}</button>`).join("")}
            </div>
          </div>
        ` : ""}
      `,
      footerHtml: `
        <button class="btn btn-danger" id="flowClearAmtBtn" style="margin-right:auto;">清零</button>
        <button class="btn btn-ghost" id="flowCancelBtn">取消</button>
        <button class="btn btn-primary" id="flowSaveAmtBtn">保存修改</button>
      `,
      onMount: () => {
        const input = document.getElementById("flowAmtInput");
        const currSel = document.getElementById("flowAmtCurr");
        const amtRow = document.getElementById("flowAmtRow");
        const triWrap = document.getElementById("flowTriFx");
        let lastManualInput = initialInput;
        let lastManualCurr = initialCurr;

        function updatePreview() {
          renderTriCurrencyBar(triWrap, input.value, currSel.value);
        }

        function syncTotalFromSubCards() {
          if (isBank) return;
          if (!subItems.length) {
            input.readOnly = false;
            currSel.disabled = false;
            amtRow.classList.remove("is-readonly");
            currSel.value = lastManualCurr;
            input.value = lastManualInput;
            updatePreview();
            return;
          }
          const parts = [];
          subItems.forEach((sc, idx) => {
            const c = sc.currency || "HKD";
            const parsed = evalAmountExpr(sc.rawAmount != null ? sc.rawAmount : sc.origAmount);
            const origVal = parsed.ok ? parsed.value : 0;
            const hkdVal = Math.round(toHkd(origVal, c) * 100) / 100;
            sc.origAmount = origVal;
            sc.amount = hkdVal;
            const hintEl = document.querySelector(`[data-sub-hint="${idx}"]`);
            if (hintEl) {
              if (origVal > 0 && c !== "HKD") {
                hintEl.textContent = `≈ HK$${fmtPlain(hkdVal, 2)} · US$${fmtPlain(fromHkd(hkdVal, "USD"), 2)} · €${fmtPlain(fromHkd(hkdVal, "EUR"), 2)}`;
                hintEl.style.display = "block";
              } else {
                hintEl.textContent = "";
                hintEl.style.display = "none";
              }
            }
            if (origVal > 0) {
              const partExpr = buildHkdFormula(parsed, c) || String(hkdVal);
              parts.push(partExpr);
            }
          });
          currSel.value = "HKD";
          currSel.disabled = true;
          input.value = parts.length ? parts.join("+") : "0";
          input.readOnly = true;
          amtRow.classList.add("is-readonly");
          updatePreview();
        }

        function renderSubCards() {
          if (isBank) return;
          const listEl = document.getElementById("subCardsList");
          if (!listEl) return;
          if (!subItems.length) {
            listEl.innerHTML = `<div style="font-size:11.5px;color:var(--ink-faint);padding:2px 0 4px;">点击下方快捷卡名即可拆分添加：</div>`;
          } else {
            listEl.innerHTML = subItems.map((sc, idx) => `
              <div class="subcard-row">
                <input type="text" class="form-input" data-sub-name="${idx}" value="${escapeHtml(sc.name)}" placeholder="子卡名称" />
                <div class="amt-currency-row subcard-amt-wrap">
                  <select class="amt-curr-select" data-sub-curr="${idx}" aria-label="子卡币种">
                    ${currencyOptionsHtml(sc.currency || "HKD")}
                  </select>
                  <input type="text" class="amt-value-input num" data-sub-amt="${idx}" value="${escapeHtml(sc.rawAmount != null ? sc.rawAmount : (sc.origAmount || ""))}" placeholder="金额 (逗号求和)" />
                </div>
                <button type="button" class="icon-btn" data-sub-del="${idx}" title="移除该子卡" style="width:32px;height:32px;color:var(--rose);">×</button>
                <div class="subcard-conv-hint num" data-sub-hint="${idx}" style="display:none;"></div>
              </div>
            `).join("");

            listEl.querySelectorAll("[data-sub-name]").forEach((el) => {
              el.addEventListener("input", () => {
                subItems[Number(el.dataset.subName)].name = el.value;
              });
            });
            listEl.querySelectorAll("[data-sub-curr]").forEach((el) => {
              el.addEventListener("change", () => {
                subItems[Number(el.dataset.subCurr)].currency = el.value;
                syncTotalFromSubCards();
              });
            });
            listEl.querySelectorAll("[data-sub-amt]").forEach((el) => {
              el.addEventListener("input", () => {
                subItems[Number(el.dataset.subAmt)].rawAmount = el.value;
                syncTotalFromSubCards();
              });
            });
            listEl.querySelectorAll("[data-sub-del]").forEach((btn) => {
              btn.addEventListener("click", () => {
                subItems.splice(Number(btn.dataset.subDel), 1);
                renderSubCards();
                syncTotalFromSubCards();
              });
            });
          }
        }

        const pullIbkrBtn = document.getElementById("modalPullIbkrNavBtn");
        if (pullIbkrBtn) {
          pullIbkrBtn.addEventListener("click", async () => {
            pullIbkrBtn.disabled = true;
            pullIbkrBtn.textContent = "拉取中...";
            const res = await syncIbkrLive({ silent: true, writeBackToSheet: false, targetYear: ui.flowYear, targetMonthIdx: mIdx });
            pullIbkrBtn.disabled = false;
            pullIbkrBtn.textContent = "↻ 拉取 IBKR 总净值";
            if (res && Number(res.totalNavUsd) > 0) {
              currSel.value = "USD";
              input.value = String(Math.round(Number(res.totalNavUsd) * 100) / 100);
              lastManualCurr = "USD";
              lastManualInput = input.value;
              updatePreview();
              showToast(`已填入 IBKR 实时总净值 $${fmtPlain(res.totalNavUsd, 2)}`, "success");
            } else {
              showToast("未能拉取到 IBKR 总净值，请检查 IBKR 配置", "error");
            }
          });
        }

        if (!isBank) {
          renderSubCards();
          if (subItems.length) syncTotalFromSubCards();

          document.getElementById("addCustomSubCardBtn").addEventListener("click", () => {
            subItems.push({ name: "", currency: "HKD", amount: 0, origAmount: 0, rawAmount: "" });
            renderSubCards();
            syncTotalFromSubCards();
            const inputs = document.querySelectorAll("[data-sub-name]");
            if (inputs.length) inputs[inputs.length - 1].focus();
          });

          document.querySelectorAll("[data-add-chip]").forEach((chip) => {
            chip.addEventListener("click", () => {
              const cardName = chip.dataset.addChip;
              subItems.push({ name: cardName, currency: "HKD", amount: 0, origAmount: 0, rawAmount: "" });
              renderSubCards();
              syncTotalFromSubCards();
              const amtInputs = document.querySelectorAll("[data-sub-amt]");
              if (amtInputs.length) amtInputs[amtInputs.length - 1].focus();
            });
          });
        }

        if (!subItems.length) {
          input.focus();
          input.select();
        }
        updatePreview();
        input.addEventListener("input", () => {
          if (!subItems.length) lastManualInput = input.value;
          updatePreview();
        });
        currSel.addEventListener("change", () => {
          if (!subItems.length) lastManualCurr = currSel.value;
          updatePreview();
        });

        function save() {
          if (!isBank && subItems.length) syncTotalFromSubCards();
          const res = evalAmountExpr(input.value);
          if (!res.ok) {
            showToast(res.error, "error");
            return;
          }
          const chosenCurr = currSel.value;
          const hkdValue = Math.round(toHkd(res.value, chosenCurr) * 100) / 100;
          const formulaToStore = buildHkdFormula(res, chosenCurr);

          if (isBank) {
            if (!yr.balances[id]) yr.balances[id] = new Array(yr.months.length).fill(0);
            yr.balances[id][mIdx] = hkdValue;
            yr.balanceFormulas = yr.balanceFormulas || {};
            if (formulaToStore) yr.balanceFormulas[cellKey] = formulaToStore;
            else delete yr.balanceFormulas[cellKey];
          } else {
            if (!yr.cardBills[id]) yr.cardBills[id] = new Array(yr.months.length).fill(0);
            yr.cardBills[id][mIdx] = hkdValue;
            yr.cardFormulas = yr.cardFormulas || {};
            if (formulaToStore) yr.cardFormulas[cellKey] = formulaToStore;
            else delete yr.cardFormulas[cellKey];

            yr.cardSubItems = yr.cardSubItems || {};
            const validSubs = subItems
              .map((sc) => ({
                name: (sc.name || "子卡").trim() || "子卡",
                amount: Number(sc.amount) || 0,
                origAmount: Number(sc.origAmount) || 0,
                currency: sc.currency || "HKD"
              }))
              .filter((sc) => sc.amount > 0 || sc.name !== "子卡");

            if (validSubs.length) {
              yr.cardSubItems[cellKey] = validSubs;
              state.flow.cardTemplates = state.flow.cardTemplates || {};
              const existingTpl = state.flow.cardTemplates[id] || [];
              state.flow.cardTemplates[id] = Array.from(new Set([...existingTpl, ...validSubs.map((s) => s.name)]));
            } else {
              delete yr.cardSubItems[cellKey];
            }
          }
          closeModal();
          commitState(`已更新 ${item.name} (${monthLabel}) 为 HK$${fmtPlain(hkdValue, 0)}`);
        }

        input.addEventListener("keydown", (e) => { if (e.key === "Enter") save(); });
        document.getElementById("flowSaveAmtBtn").addEventListener("click", save);
        document.getElementById("flowCancelBtn").addEventListener("click", closeModal);
        document.getElementById("flowClearAmtBtn").addEventListener("click", () => {
          subItems = [];
          if (!isBank) {
            renderSubCards();
            syncTotalFromSubCards();
          }
          currSel.value = "HKD";
          input.value = "0";
          save();
        });
      }
    });
  }

  function openEditCommentModal(mIdx) {
    const yr = state.flow.years[ui.flowYear];
    const monthLabel = yr.months[mIdx];
    const existing = yr.comments[mIdx] || "";
    openModal({
      title: `${ui.flowYear} ${monthLabel} · 月度 Comment 备注`,
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">大额收支 / 异常变动说明</label>
          <textarea class="form-textarea" id="monthCommentInput" placeholder="例如：交租12万、10万美金入账、保险15万...">${escapeHtml(existing)}</textarea>
          <div class="form-hint">支持换行记录多条重要资金事件，保存后会在月份栏显示橙色标记点。</div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-ghost" id="cmtCancelBtn">取消</button>
        <button class="btn btn-primary" id="cmtSaveBtn">保存 Comment</button>
      `,
      onMount: () => {
        const ta = document.getElementById("monthCommentInput");
        ta.focus();
        document.getElementById("cmtCancelBtn").addEventListener("click", closeModal);
        document.getElementById("cmtSaveBtn").addEventListener("click", () => {
          yr.comments[mIdx] = ta.value.trim();
          closeModal();
          commitState(`已保存 ${ui.flowYear} ${monthLabel} 备注`);
        });
      }
    });
  }

  function openAddYearModal() {
    const maxYear = Math.max(...state.flow.yearsOrder.map((y) => parseInt(y, 10) || 2026));
    const suggested = String(maxYear + 1);
    openModal({
      title: "添加新的年份",
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">年份名称</label>
          <input type="text" class="form-input num" id="newYearInput" value="${suggested}" placeholder="例如: 2027" />
        </div>
        <div class="form-group">
          <label class="form-label">月份初始化方式</label>
          <select class="form-select" id="newYearMonthsMode">
            <option value="single">仅创建 Jan（后续逐月添加）</option>
            <option value="full12" selected>一次性创建 Jan – Dec 全年 12 个月</option>
          </select>
        </div>
        <div class="form-group">
          <label class="switch-label">
            <input type="checkbox" class="switch-input" id="copyLatestBalancesCheck" checked />
            <span>首月继承当前年份 (${escapeHtml(ui.flowYear)}) 最新月份的银行账户结余作为期初值</span>
          </label>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-ghost" id="yrCancelBtn">取消</button>
        <button class="btn btn-primary" id="yrSaveBtn">创建年份</button>
      `,
      onMount: () => {
        document.getElementById("yrCancelBtn").addEventListener("click", closeModal);
        document.getElementById("yrSaveBtn").addEventListener("click", () => {
          const yName = document.getElementById("newYearInput").value.trim();
          if (!yName) return showToast("请输入年份", "error");
          if (state.flow.years[yName]) return showToast(`${yName} 年已存在`, "error");

          const srcYr = state.flow.years[ui.flowYear];
          const full12 = document.getElementById("newYearMonthsMode").value === "full12";
          const copyBal = document.getElementById("copyLatestBalancesCheck").checked;
          const months = full12
            ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
            : ["Jan"];

          const balances = {};
          const srcLastIdx = srcYr.months.length - 1;
          srcYr.bankAccounts.forEach((a) => {
            balances[a.id] = new Array(months.length).fill(0);
            if (copyBal) {
              balances[a.id][0] = Number((srcYr.balances[a.id] || [])[srcLastIdx]) || 0;
            }
          });
          const cardBills = {};
          srcYr.creditCards.forEach((c) => {
            cardBills[c.id] = new Array(months.length).fill(0);
          });

          state.flow.years[yName] = {
            months,
            bankAccounts: structuredClone(srcYr.bankAccounts),
            creditCards: structuredClone(srcYr.creditCards),
            balances,
            balanceFormulas: {},
            cardBills,
            cardFormulas: {},
            comments: new Array(months.length).fill("")
          };
          state.flow.yearsOrder.unshift(yName);
          ui.flowYear = yName;
          ui.flowMonthIdx = 0;
          closeModal();
          commitState(`已新增 ${yName} 年账本`);
        });
      }
    });
  }

  function openAddMonthModal() {
    const yr = state.flow.years[ui.flowYear];
    const standard = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const nextStd = standard.find((m) => !yr.months.includes(m)) || `M${yr.months.length + 1}`;
    openModal({
      title: `为 ${ui.flowYear} 年添加新月份`,
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">月份名称</label>
          <input type="text" class="form-input" id="newMonthName" value="${escapeHtml(nextStd)}" placeholder="例如: Jan / Feb / 13月年终" />
        </div>
        <div class="form-group">
          <label class="switch-label">
            <input type="checkbox" class="switch-input" id="copyPrevMonthBal" checked />
            <span>自动带入上一期 (${escapeHtml(yr.months[yr.months.length - 1] || "")}) 各银行账户结余方便微调</span>
          </label>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-ghost" id="mCancelBtn">取消</button>
        <button class="btn btn-primary" id="mSaveBtn">添加月份</button>
      `,
      onMount: () => {
        document.getElementById("mCancelBtn").addEventListener("click", closeModal);
        document.getElementById("mSaveBtn").addEventListener("click", () => {
          const mName = document.getElementById("newMonthName").value.trim();
          if (!mName) return showToast("请输入月份名称", "error");
          const copyPrev = document.getElementById("copyPrevMonthBal").checked;
          const prevIdx = yr.months.length - 1;

          yr.months.push(mName);
          yr.comments.push("");
          yr.bankAccounts.forEach((a) => {
            if (!yr.balances[a.id]) yr.balances[a.id] = [];
            const prevVal = copyPrev && prevIdx >= 0 ? (Number(yr.balances[a.id][prevIdx]) || 0) : 0;
            yr.balances[a.id].push(prevVal);
          });
          yr.creditCards.forEach((c) => {
            if (!yr.cardBills[c.id]) yr.cardBills[c.id] = [];
            yr.cardBills[c.id].push(0);
          });
          ui.flowMonthIdx = yr.months.length - 1;
          closeModal();
          commitState(`已在 ${ui.flowYear} 年添加 ${mName}`);
        });
      }
    });
  }

  function openAddFlowAccountModal(kind) {
    const isBank = kind === "bank";
    openModal({
      title: isBank ? `添加银行 / 券商账户 (${ui.flowYear})` : `添加信用卡 (${ui.flowYear})`,
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">账户名称</label>
          <input type="text" class="form-input" id="newFlowAcctName" placeholder="${isBank ? "例如: ZA Bank / 东亚 / Schwab" : "例如: Citi / DBS / 东亚卡"}" />
        </div>
        ${isBank ? `
          <div class="form-group">
            <label class="form-label">账户类型</label>
            <select class="form-select" id="newFlowAcctCat">
              <option value="bank">银行账户</option>
              <option value="broker">券商账户</option>
            </select>
          </div>
        ` : ""}
      `,
      footerHtml: `
        <button class="btn btn-ghost" id="faCancelBtn">取消</button>
        <button class="btn btn-primary" id="faSaveBtn">添加</button>
      `,
      onMount: () => {
        const inp = document.getElementById("newFlowAcctName");
        inp.focus();
        document.getElementById("faCancelBtn").addEventListener("click", closeModal);
        document.getElementById("faSaveBtn").addEventListener("click", () => {
          const name = inp.value.trim();
          if (!name) return showToast("请输入账户名称", "error");
          const yr = state.flow.years[ui.flowYear];
          const id = `${kind}_${Date.now()}`;
          if (isBank) {
            const category = document.getElementById("newFlowAcctCat").value;
            yr.bankAccounts.push({ id, name, category });
            yr.balances[id] = new Array(yr.months.length).fill(0);
          } else {
            yr.creditCards.push({ id, name });
            yr.cardBills[id] = new Array(yr.months.length).fill(0);
          }
          closeModal();
          commitState(`已添加${isBank ? "账户" : "信用卡"}: ${name}`);
        });
      }
    });
  }

  // =========================================================================
  // MODULE 2: ASSET RENDERER & ACTIONS
  // =========================================================================
  function computeAssetTotals() {
    const totalBondMvUsd = state.bonds.reduce((s, b) => s + (Number(b.marketValue) || 0), 0);
    const totalBondCostUsd = state.bonds.reduce((s, b) => s + bondCostUsd(b), 0);
    const bondMvHkd = toHkd(totalBondMvUsd, "USD");
    const bondFluctUsd = state.bonds.reduce((s, b) => s + bondEffectivePnlUsd(b), 0);

    // Live auto-linked totals from Flow (Stock = non-IBKR brokers sum; Liquid Cash = all banks sum)
    const flowLinked = getAssetFlowLinkedTotals();
    const customCoreHkd = state.asset.holdings
      .filter((h) => h.group === "core" && h.id !== "stock_usd" && h.id !== "liquid_hkd")
      .reduce((s, h) => s + toHkd(h.amount, h.currency), 0);
    const coreOthersHkd = flowLinked.brokerSumHkd + flowLinked.bankSumHkd + customCoreHkd;

    const insuranceHkd = state.asset.holdings
      .filter((h) => h.group === "insurance")
      .reduce((s, h) => s + toHkd(h.amount, h.currency), 0);
    const babyHkd = state.asset.holdings
      .filter((h) => h.group === "baby")
      .reduce((s, h) => s + toHkd(h.amount, h.currency), 0);

    const personalTotalHkd = bondMvHkd + coreOthersHkd + insuranceHkd;
    const grandTotalHkd = state.settings.includeBabyAssets ? personalTotalHkd + babyHkd : personalTotalHkd;

    return {
      bondMvUsd: totalBondMvUsd,
      bondCostUsd: totalBondCostUsd,
      bondMvHkd,
      bondFluctUsd,
      flowLinked,
      coreOthersHkd,
      insuranceHkd,
      babyHkd,
      personalTotalHkd,
      grandTotalHkd
    };
  }

  function buildDonutSvg(segments) {
    const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0) || 1;
    const r = 58;
    const cx = 78;
    const cy = 78;
    const circ = 2 * Math.PI * r;
    let offset = 0;

    return `
      <svg viewBox="0 0 156 156" width="156" height="156">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#f1f5f9" stroke-width="20"/>
        ${segments.filter((s) => s.value > 0).map((seg) => {
          const frac = seg.value / total;
          const dash = Math.max(0, frac * circ - 2);
          const el = `
            <circle
              cx="${cx}" cy="${cy}" r="${r}"
              fill="none"
              stroke="${seg.color}"
              stroke-width="20"
              stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}"
              stroke-dashoffset="${(-offset).toFixed(2)}"
              transform="rotate(-90 ${cx} ${cy})"
            />
          `;
          offset += frac * circ;
          return el;
        }).join("")}
      </svg>
    `;
  }

  function getInflowLabels() {
    if (demoMode) return { col1: "成员 A", col2: "成员 B", cash: "现金" };
    const custom = state.asset && state.asset.inflowLabels;
    const raw1 = custom && custom.col1 ? String(custom.col1).trim() : "";
    const raw2 = custom && custom.col2 ? String(custom.col2).trim() : "";
    return {
      col1: (!raw1 || raw1 === "来源 A" || raw1 === "来源A") ? "杜蔚青" : raw1,
      col2: (!raw2 || raw2 === "来源 B" || raw2 === "来源B") ? "张际国" : raw2,
      cash: (custom && custom.cash) || "现金"
    };
  }

  function getRowCol1(r) { return Number(r.col1 != null ? r.col1 : r.duweiqing) || 0; }
  function getRowCol2(r) { return Number(r.col2 != null ? r.col2 : r.zhangjiguo) || 0; }

  function buildYearlyInflowSvg(summary, dispCurr) {
    const W = 640;
    const H = 185;
    const padL = 16;
    const padR = 16;
    const padT = 26;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const totals = summary.map((r) => getRowCol1(r) + getRowCol2(r) + (Number(r.cash) || 0));
    const maxVal = Math.max(...totals, 1);
    const step = plotW / Math.max(1, summary.length);
    const barW = Math.min(44, step * 0.52);

    return `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="历年家庭赠予">
        <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#e2e8f0"/>
        ${summary.map((row, idx) => {
          const total = totals[idx];
          const x = padL + idx * step + (step - barW) / 2;
          let curY = padT + plotH;
          const parts = [
            { val: getRowCol2(row), color: "#2563eb" },
            { val: getRowCol1(row), color: "#d97706" },
            { val: Number(row.cash) || 0, color: "#10b981" }
          ];
          const rects = parts.map((p) => {
            if (!p.val) return "";
            const h = (p.val / maxVal) * plotH;
            curY -= h;
            return `<rect x="${x.toFixed(1)}" y="${curY.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${p.color}"/>`;
          }).join("");

          return `
            <g>
              ${rects}
              <text x="${(x + barW / 2).toFixed(1)}" y="${Math.max(14, curY - 6).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f172a">${fmtCompact(fromHkd(total, dispCurr), dispCurr)}</text>
              <text x="${(x + barW / 2).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#475569">${escapeHtml(row.year)}</text>
            </g>
          `;
        }).join("")}
      </svg>
    `;
  }

  function renderAsset() {
    saveViewState();
    const container = document.getElementById("panel-asset");
    const dispCurr = state.settings.displayCurrency;
    const t = computeAssetTotals();
    const fl = t.flowLinked;

    const segments = [
      { label: "债券组合净值", value: t.bondMvHkd, color: "#1e3a8a" },
      { label: "流动资金与股票", value: t.coreOthersHkd, color: "#0ea5e9" },
      { label: "保险与 MPF", value: t.insuranceHkd, color: "#10b981" }
    ];
    if (state.settings.includeBabyAssets) {
      segments.push({ label: "宝宝资产账户", value: t.babyHkd, color: "#f59e0b" });
    }

    const inflowLabels = getInflowLabels();
    const totalHistoricalInflowHkd = state.asset.yearlyInflowSummary.reduce(
      (s, r) => s + getRowCol1(r) + getRowCol2(r) + (Number(r.cash) || 0), 0
    );

    // Always keep 家庭赠予 sorted newest-first chronologically
    sortInflowsDesc(state.asset.inflows);
    const inflowYears = Array.from(new Set(state.asset.inflows.map((x) => (x.date || "").slice(0, 4)).filter(Boolean))).sort().reverse();
    const filteredInflows = ui.assetInflowYearFilter === "ALL"
      ? state.asset.inflows
      : state.asset.inflows.filter((x) => (x.date || "").startsWith(ui.assetInflowYearFilter));
    const filteredInflowSumHkd = filteredInflows.reduce((s, x) => s + (Number(x.amountHkd) || 0), 0);

    const customCoreItems = state.asset.holdings.filter((h) => h.group === "core" && h.id !== "stock_usd" && h.id !== "liquid_hkd");
    const insItems = state.asset.holdings.filter((h) => h.group === "insurance");
    const babyItems = state.asset.holdings.filter((h) => h.group === "baby");

    const brokerDetailText = fl.brokerList.length
      ? `${fl.yearKey} ${fl.monthLabel} · ${fl.brokerList.map((b) => `${b.name} HK$${fmtPlain(b.amountHkd, 0)}`).join(" + ")}`
      : `${fl.yearKey} ${fl.monthLabel} · Flow 非IBKR券商自动加总`;
    const bankDetailText = fl.bankList.length
      ? `${fl.yearKey} ${fl.monthLabel} · ${fl.bankActiveCount} 家银行余额自动加总`
      : `${fl.yearKey} ${fl.monthLabel} · Flow 银行余额自动加总`;

    container.innerHTML = `
      <!-- Asset Total Scale Hero -->
      <div class="hero-card asset-hero">
        <div class="hero-top">
          <div>
            <div class="hero-label">资产总规模${state.settings.includeBabyAssets ? " · 含宝宝" : ""}</div>
            <div class="hero-value num">${fmtMoney(fromHkd(t.grandTotalHkd, dispCurr), dispCurr, 0)}</div>
            <div class="hero-subline num">
              <span>HK$${fmtPlain(t.grandTotalHkd, 0)}</span>
              <span>·</span>
              <span>US$${fmtPlain(fromHkd(t.grandTotalHkd, "USD"), 0)}</span>
              <span>·</span>
              <span>€${fmtPlain(fromHkd(t.grandTotalHkd, "EUR"), 0)}</span>
            </div>
          </div>

          <label class="switch-label" style="color:rgba(255,255,255,0.9);background:rgba(255,255,255,0.12);padding:5px 9px;border-radius:999px;">
            <input type="checkbox" class="switch-input" id="includeBabyToggle" ${state.settings.includeBabyAssets ? "checked" : ""}/>
            <span>含宝宝</span>
          </label>
        </div>

        <div class="hero-metrics">
          <div class="hero-metric-item">
            <div class="hero-metric-label">债券净值</div>
            <div class="hero-metric-val num">${fmtMoney(fromHkd(t.bondMvHkd, dispCurr), dispCurr, 0)}</div>
          </div>
          <div class="hero-metric-item">
            <div class="hero-metric-label">债券盈亏</div>
            <div class="hero-metric-val num" style="color:${t.bondFluctUsd >= 0 ? "#6ee7b7" : "#fda4af"};">
              ${t.bondFluctUsd >= 0 ? "+" : ""}${fmtMoney(convertCurrency(t.bondFluctUsd, "USD", dispCurr), dispCurr, 0)}
            </div>
          </div>
          <div class="hero-metric-item">
            <div class="hero-metric-label">家庭赠予</div>
            <div class="hero-metric-val num">${fmtMoney(fromHkd(totalHistoricalInflowHkd, dispCurr), dispCurr, 0)}</div>
          </div>
        </div>
      </div>

      <!-- Allocation & Holdings Split -->
      <div class="split-layout">
        <!-- Left: Allocation Donut + Asset Items -->
        <div>
          <div class="card">
            <div class="card-header">
              <div class="card-title">资产分布</div>
              <button class="btn btn-sm btn-ghost" id="addAssetHoldingBtn">+ 资产</button>
            </div>

            <div class="donut-layout">
              <div class="donut-svg-wrap">
                ${buildDonutSvg(segments)}
                <div class="donut-center">
                  <div style="font-size:10px;color:var(--ink-muted);font-weight:600;">总规模</div>
                  <div class="num" style="font-size:14px;font-weight:800;color:var(--ink);">${fmtCompact(fromHkd(t.grandTotalHkd, dispCurr), dispCurr)}</div>
                </div>
              </div>
              <div class="donut-legend">
                ${segments.map((seg) => {
                  const pct = t.grandTotalHkd > 0 ? (seg.value / t.grandTotalHkd) * 100 : 0;
                  return `
                    <div class="legend-item">
                      <div class="legend-left">
                        <span class="legend-swatch" style="background:${seg.color};"></span>
                        <span>${escapeHtml(seg.label)}</span>
                      </div>
                      <div class="num" style="font-weight:700;">
                        ${fmtMoney(fromHkd(seg.value, dispCurr), dispCurr, 0)}
                        <span style="color:var(--ink-muted);font-weight:500;font-size:11px;margin-left:4px;">${pct.toFixed(1)}%</span>
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          </div>

          <!-- Core & Insurance Asset Ledger -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">资产明细</div>
              <button class="btn btn-sm btn-ghost" id="assetSyncIbkrBtn" ${ibkrSyncInFlight ? "disabled" : ""}>${ibkrSyncInFlight ? "同步中" : "同步IBKR"}</button>
            </div>

            <div class="ledger-list">
              <!-- Linked Bond Net Value Row (IBKR Direct) -->
              <div class="ledger-row" id="jumpToBondFromAsset" style="background:#eff6ff;border-color:rgba(37,99,235,0.16);">
                <div class="ledger-left">
                  ${BankIcons.renderHtml("IBKR", "ibkr", "broker")}
                  <div style="min-width:0;">
                    <div class="ledger-name">
                      <span>债券组合 (${state.bonds.length})</span>
                      <span class="tag tag-ibkr-live">IBKR直连</span>
                    </div>
                    <div class="ledger-meta num">成本 $${fmtPlain(t.bondCostUsd, 0)} · 盈亏 ${t.bondFluctUsd >= 0 ? "+" : ""}$${fmtPlain(t.bondFluctUsd, 0)}</div>
                  </div>
                </div>
                <div class="ledger-right">
                  <div class="ledger-amount num">${fmtMoney(fromHkd(t.bondMvHkd, dispCurr), dispCurr, 0)}</div>
                  <div class="ledger-delta flat num">US$${fmtPlain(t.bondMvUsd, 0)}</div>
                </div>
              </div>

              <!-- Auto-Linked Stock Portfolio (Flow Non-IBKR Brokers Sum) -->
              <div class="ledger-row" data-jump-flow-asset="broker" style="background:#f8fafc;border-color:rgba(15,23,42,0.08);">
                <div class="ledger-left">
                  <div class="acct-avatar broker">股</div>
                  <div style="min-width:0;">
                    <div class="ledger-name">
                      <span>股票组合</span>
                      <span class="tag tag-flow-live">Flow券商</span>
                    </div>
                    <div class="ledger-meta num">${escapeHtml(brokerDetailText)}</div>
                  </div>
                </div>
                <div class="ledger-right">
                  <div class="ledger-amount num">${fmtMoney(fromHkd(fl.brokerSumHkd, dispCurr), dispCurr, 0)}</div>
                  <div class="ledger-delta flat num">${dispCurr !== "USD" ? `US$${fmtPlain(fl.brokerUsd, 0)}` : `HK$${fmtPlain(fl.brokerSumHkd, 0)}`}</div>
                </div>
              </div>

              <!-- Auto-Linked Liquid Cash (Flow All Banks Sum) -->
              <div class="ledger-row" data-jump-flow-asset="bank" style="background:#f8fafc;border-color:rgba(15,23,42,0.08);">
                <div class="ledger-left">
                  <div class="acct-avatar bank">现</div>
                  <div style="min-width:0;">
                    <div class="ledger-name">
                      <span>流动资金</span>
                      <span class="tag tag-flow-live">Flow银行</span>
                    </div>
                    <div class="ledger-meta num">${escapeHtml(bankDetailText)}</div>
                  </div>
                </div>
                <div class="ledger-right">
                  <div class="ledger-amount num">${fmtMoney(fromHkd(fl.bankSumHkd, dispCurr), dispCurr, 0)}</div>
                  <div class="ledger-delta flat num">${dispCurr !== "HKD" ? `HK$${fmtPlain(fl.bankSumHkd, 0)}` : `US$${fmtPlain(fromHkd(fl.bankSumHkd, "USD"), 0)}`}</div>
                </div>
              </div>

              ${[...customCoreItems, ...insItems].map((h) => {
                const hkdVal = toHkd(h.amount, h.currency);
                return `
                  <div class="ledger-row" data-edit-holding="${h.id}">
                    <div class="ledger-left">
                      <div class="acct-avatar ${h.group === "insurance" ? "inflow" : "bank"}">${h.group === "insurance" ? "保" : "资"}</div>
                      <div style="min-width:0;">
                        <div class="ledger-name">
                          <span>${escapeHtml(h.name)}</span>
                          <span class="tag tag-rating">${escapeHtml(h.currency)}</span>
                        </div>
                        ${h.note ? `<div class="ledger-meta">${escapeHtml(h.note)}</div>` : ""}
                      </div>
                    </div>
                    <div class="ledger-right">
                      <div class="ledger-amount num">${fmtMoney(fromHkd(hkdVal, dispCurr), dispCurr, 0)}</div>
                      <div class="ledger-delta flat num">${h.currency !== dispCurr ? fmtMoney(h.amount, h.currency, 0) : ""}</div>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>

            <!-- Baby Sub-portfolio -->
            <div style="margin-top:14px;padding-top:12px;border-top:1px dashed var(--border-strong);">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                <span style="font-size:12.5px;font-weight:700;color:var(--gold);">宝宝资产 · ${fmtMoney(fromHkd(t.babyHkd, dispCurr), dispCurr, 0)}</span>
                <span class="tag tag-joint">${state.settings.includeBabyAssets ? "已计入" : "独立"}</span>
              </div>
              <div class="ledger-list">
                ${babyItems.map((h) => {
                  const hkdVal = toHkd(h.amount, h.currency);
                  return `
                    <div class="ledger-row" data-edit-holding="${h.id}">
                      <div class="ledger-left">
                        <div class="acct-avatar asset">宝</div>
                        <div style="min-width:0;">
                          <div class="ledger-name">
                            <span>${escapeHtml(h.name)}</span>
                            <span class="tag tag-rating">${escapeHtml(h.currency)}</span>
                          </div>
                          ${h.note ? `<div class="ledger-meta">${escapeHtml(h.note)}</div>` : ""}
                        </div>
                      </div>
                      <div class="ledger-right">
                        <div class="ledger-amount num">${fmtMoney(fromHkd(hkdVal, dispCurr), dispCurr, 0)}</div>
                        <div class="ledger-delta flat num">${h.currency !== dispCurr ? fmtMoney(h.amount, h.currency, 0) : ""}</div>
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          </div>
        </div>

        <!-- Right: Family Gifts (家庭赠予) -->
        <div>
          <div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">家庭赠予</div>
                <div class="card-subtitle">累计 ${fmtMoney(fromHkd(totalHistoricalInflowHkd, dispCurr), dispCurr, 0)}</div>
              </div>
              <button class="btn btn-sm btn-primary" id="addInflowBtn">+ 记录</button>
            </div>

            <!-- Yearly Stacked Bar Chart -->
            <div class="chart-box" style="margin-bottom:10px;">
              ${buildYearlyInflowSvg(state.asset.yearlyInflowSummary, dispCurr)}
            </div>
            <div style="display:flex;gap:14px;justify-content:center;font-size:11.5px;color:var(--ink-secondary);margin-bottom:14px;">
              <span><span class="legend-swatch" style="display:inline-block;background:#2563eb;margin-right:4px;"></span>${escapeHtml(inflowLabels.col2)}</span>
              <span><span class="legend-swatch" style="display:inline-block;background:#d97706;margin-right:4px;"></span>${escapeHtml(inflowLabels.col1)}</span>
              <span><span class="legend-swatch" style="display:inline-block;background:#10b981;margin-right:4px;"></span>${escapeHtml(inflowLabels.cash)}</span>
            </div>

            <div class="toolbar-row" style="margin-bottom:10px;">
              <div class="seg-control">
                <button class="seg-btn ${ui.assetInflowView === "log" ? "active" : ""}" data-inflow-view="log">明细 (${state.asset.inflows.length})</button>
                <button class="seg-btn ${ui.assetInflowView === "yearly" ? "active" : ""}" data-inflow-view="yearly">年度汇总</button>
              </div>
            </div>

            ${ui.assetInflowView === "log" ? `
              <div class="pill-strip" style="margin-bottom:10px;">
                <button class="pill btn-sm ${ui.assetInflowYearFilter === "ALL" ? "active" : ""}" data-inflow-yr="ALL">全部</button>
                ${inflowYears.map((y) => `
                  <button class="pill btn-sm ${ui.assetInflowYearFilter === y ? "active" : ""}" data-inflow-yr="${y}">${y}</button>
                `).join("")}
              </div>
              <div style="font-size:12px;color:var(--ink-muted);margin-bottom:8px;">
                筛选合计 <strong class="num" style="color:var(--emerald);">${fmtMoney(fromHkd(filteredInflowSumHkd, dispCurr), dispCurr, 0)}</strong>
              </div>
              <div class="ledger-list">
                ${filteredInflows.map((inf) => `
                  <div class="ledger-row" data-edit-inflow="${inf.id}">
                    <div class="ledger-left">
                      <div class="acct-avatar inflow">赠</div>
                      <div style="min-width:0;">
                        <div class="ledger-name">
                          <span>${escapeHtml(inf.source)}</span>
                          <span class="tag tag-source">${escapeHtml(inf.date)}</span>
                        </div>
                        ${inf.note ? `<div class="ledger-meta">${escapeHtml(inf.note)}</div>` : ""}
                      </div>
                    </div>
                    <div class="ledger-right">
                      <div class="ledger-amount positive num">+${fmtMoney(fromHkd(inf.amountHkd, dispCurr), dispCurr, 0)}</div>
                      <div class="ledger-delta flat num">${dispCurr !== "HKD" ? `HK$${fmtPlain(inf.amountHkd, 0)}` : `US$${fmtPlain(fromHkd(inf.amountHkd, "USD"), 0)}`}</div>
                    </div>
                  </div>
                `).join("")}
              </div>
            ` : `
              <div class="matrix-wrap compact-mobile-table">
                <table class="matrix-table num">
                  <thead>
                    <tr>
                      <th>年</th>
                      <th>${escapeHtml(inflowLabels.col1)}</th>
                      <th>${escapeHtml(inflowLabels.col2)}</th>
                      <th>${escapeHtml(inflowLabels.cash)}</th>
                      <th>合计</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${state.asset.yearlyInflowSummary.map((row, idx) => {
                      const c1 = getRowCol1(row);
                      const c2 = getRowCol2(row);
                      const rowSum = c1 + c2 + (Number(row.cash) || 0);
                      const isMob = window.innerWidth <= 560;
                      const fCell = (v) => !v ? "—" : (isMob ? fmtCompact(v, "HKD").replace("HK$", "") : fmtPlain(v, 0));
                      return `
                        <tr class="matrix-cell" data-edit-yr-inflow="${idx}">
                          <td>${escapeHtml(row.year)}</td>
                          <td>${fCell(c1)}</td>
                          <td>${fCell(c2)}</td>
                          <td>${fCell(row.cash)}</td>
                          <td style="font-weight:700;color:var(--emerald);">${fCell(rowSum)}</td>
                        </tr>
                      `;
                    }).join("")}
                    <tr class="total-row">
                      <td>总计</td>
                      <td>${window.innerWidth <= 560 ? fmtCompact(state.asset.yearlyInflowSummary.reduce((s, r) => s + getRowCol1(r), 0), "HKD").replace("HK$", "") : fmtPlain(state.asset.yearlyInflowSummary.reduce((s, r) => s + getRowCol1(r), 0), 0)}</td>
                      <td>${window.innerWidth <= 560 ? fmtCompact(state.asset.yearlyInflowSummary.reduce((s, r) => s + getRowCol2(r), 0), "HKD").replace("HK$", "") : fmtPlain(state.asset.yearlyInflowSummary.reduce((s, r) => s + getRowCol2(r), 0), 0)}</td>
                      <td>${window.innerWidth <= 560 ? fmtCompact(state.asset.yearlyInflowSummary.reduce((s, r) => s + (Number(r.cash) || 0), 0), "HKD").replace("HK$", "") : fmtPlain(state.asset.yearlyInflowSummary.reduce((s, r) => s + (Number(r.cash) || 0), 0), 0)}</td>
                      <td style="color:var(--emerald);">${window.innerWidth <= 560 ? fmtCompact(totalHistoricalInflowHkd, "HKD").replace("HK$", "") : fmtPlain(totalHistoricalInflowHkd, 0)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    // Bind Asset Events
    document.getElementById("includeBabyToggle").addEventListener("change", (e) => {
      state.settings.includeBabyAssets = e.target.checked;
      commitState();
    });

    document.getElementById("jumpToBondFromAsset").addEventListener("click", () => switchTab("bond"));
    container.querySelectorAll("[data-jump-flow-asset]").forEach((el) => {
      el.addEventListener("click", () => {
        if (fl.yearKey && state.flow.years[fl.yearKey]) {
          ui.flowYear = fl.yearKey;
          const idx = state.flow.years[fl.yearKey].months.indexOf(fl.monthLabel);
          if (idx >= 0) ui.flowMonthIdx = idx;
        }
        switchTab("flow");
      });
    });
    document.getElementById("addAssetHoldingBtn").addEventListener("click", () => openHoldingModal(null));
    document.getElementById("addInflowBtn").addEventListener("click", () => openInflowModal(null));
    const assetSyncIbkrBtn = document.getElementById("assetSyncIbkrBtn");
    if (assetSyncIbkrBtn) assetSyncIbkrBtn.addEventListener("click", () => syncIbkrLive({ silent: false, writeBackToSheet: true }));

    container.querySelectorAll("[data-edit-holding]").forEach((el) => {
      el.addEventListener("click", () => {
        const h = state.asset.holdings.find((x) => x.id === el.dataset.editHolding);
        if (h) openHoldingModal(h);
      });
    });

    container.querySelectorAll("[data-inflow-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.assetInflowView = btn.dataset.inflowView;
        renderAsset();
      });
    });

    container.querySelectorAll("[data-inflow-yr]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.assetInflowYearFilter = btn.dataset.inflowYr;
        renderAsset();
      });
    });

    container.querySelectorAll("[data-edit-inflow]").forEach((el) => {
      el.addEventListener("click", () => {
        const inf = state.asset.inflows.find((x) => x.id === el.dataset.editInflow);
        if (inf) openInflowModal(inf);
      });
    });

    container.querySelectorAll("[data-edit-yr-inflow]").forEach((row) => {
      row.addEventListener("click", () => openEditYearlySummaryModal(Number(row.dataset.editYrInflow)));
    });
  }

  // ---- Asset Modals ----
  function openHoldingModal(holding) {
    const isNew = !holding;
    const h = holding || { id: `asset_${Date.now()}`, name: "", group: "core", currency: "HKD", amount: 0, note: "" };
    openModal({
      title: isNew ? "新增资产项" : `编辑资产 · ${h.name}`,
      bodyHtml: `
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">资产名称</label>
            <input type="text" class="form-input" id="hName" value="${escapeHtml(h.name)}" placeholder="如：股票、定期、基金" />
          </div>
          <div class="form-group">
            <label class="form-label">所属分类</label>
            <select class="form-select" id="hGroup">
              <option value="core" ${h.group === "core" ? "selected" : ""}>核心投资与现金</option>
              <option value="insurance" ${h.group === "insurance" ? "selected" : ""}>保险与强积金</option>
              <option value="baby" ${h.group === "baby" ? "selected" : ""}>宝宝资产账户</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">金额（选币种 · 逗号自动求和）</label>
          <div class="amt-currency-row">
            <select class="amt-curr-select" id="hCurr" aria-label="选择货币">
              ${currencyOptionsHtml(h.currency || "HKD")}
            </select>
            <input type="text" class="amt-value-input num" id="hAmount" value="${h.amount}" placeholder="支持 100,200 或公式" />
          </div>
          <div class="tri-fx-wrap num" id="hTriFx"></div>
        </div>
        <div class="form-group">
          <label class="form-label">备注</label>
          <input type="text" class="form-input" id="hNote" value="${escapeHtml(h.note || "")}" placeholder="可选说明" />
        </div>
      `,
      footerHtml: `
        ${!isNew ? `<button class="btn btn-danger" id="hDelBtn" style="margin-right:auto;">删除</button>` : ""}
        <button class="btn btn-ghost" id="hCancelBtn">取消</button>
        <button class="btn btn-primary" id="hSaveBtn">保存</button>
      `,
      onMount: () => {
        const amtEl = document.getElementById("hAmount");
        const currEl = document.getElementById("hCurr");
        const triEl = document.getElementById("hTriFx");
        const refreshTri = () => renderTriCurrencyBar(triEl, amtEl.value, currEl.value);
        amtEl.addEventListener("input", refreshTri);
        currEl.addEventListener("change", refreshTri);
        refreshTri();

        document.getElementById("hCancelBtn").addEventListener("click", closeModal);
        if (!isNew) {
          document.getElementById("hDelBtn").addEventListener("click", () => {
            state.asset.holdings = state.asset.holdings.filter((x) => x.id !== h.id);
            closeModal();
            commitState(`已删除资产项: ${h.name}`);
          });
        }
        document.getElementById("hSaveBtn").addEventListener("click", () => {
          const name = document.getElementById("hName").value.trim();
          const res = evalAmountExpr(amtEl.value);
          if (!name) return showToast("请输入资产名称", "error");
          if (!res.ok) return showToast(res.error, "error");
          h.name = name;
          h.group = document.getElementById("hGroup").value;
          h.currency = currEl.value;
          h.amount = res.value;
          h.note = document.getElementById("hNote").value.trim();
          if (isNew) state.asset.holdings.push(h);
          closeModal();
          commitState(`已保存资产: ${h.name}`);
        });
      }
    });
  }

  function openInflowModal(inflow) {
    const isNew = !inflow;
    const now = new Date();
    const defaultDate = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, "0")}`;
    const labels = getInflowLabels();
    const existingSources = Array.from(new Set([...(state.asset.inflows || []).map((x) => x.source).filter(Boolean), "CASH"]));
    const inf = inflow || { id: `inf_${Date.now()}`, date: defaultDate, source: existingSources[0] || "CASH", group: "col2", amountHkd: 0, note: "" };
    const normGroup = (inf.group === "zhangjiguo" || inf.group === "col2") ? "col2" : (inf.group === "duweiqing" || inf.group === "col1") ? "col1" : "cash";

    openModal({
      title: isNew ? "记录家庭赠予" : `编辑家庭赠予 · ${inf.date}`,
      bodyHtml: `
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">入账日期 (YYYY.MM)</label>
            <input type="text" class="form-input num" id="infDate" value="${escapeHtml(inf.date)}" placeholder="2026.12" />
          </div>
          <div class="form-group">
            <label class="form-label">资金来源</label>
            <input type="text" class="form-input" id="infSource" value="${escapeHtml(inf.source)}" list="sourceSuggestions" />
            <datalist id="sourceSuggestions">
              ${existingSources.map((s) => `<option value="${escapeHtml(s)}"></option>`).join("")}
            </datalist>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">入账金额（选币种 · 自动换算三币）</label>
          <div class="amt-currency-row">
            <select class="amt-curr-select" id="infCurr" aria-label="选择货币">
              ${currencyOptionsHtml("HKD")}
            </select>
            <input type="text" class="amt-value-input num" id="infAmount" value="${inf.amountHkd || ""}" placeholder="如 390000 或 50000" />
          </div>
          <div class="tri-fx-wrap num" id="infTriFx"></div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">年度汇总归类</label>
            <select class="form-select" id="infGroup">
              <option value="col2" ${normGroup === "col2" ? "selected" : ""}>${escapeHtml(labels.col2)}</option>
              <option value="col1" ${normGroup === "col1" ? "selected" : ""}>${escapeHtml(labels.col1)}</option>
              <option value="cash" ${normGroup === "cash" ? "selected" : ""}>${escapeHtml(labels.cash)}</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">备注说明</label>
            <input type="text" class="form-input" id="infNote" value="${escapeHtml(inf.note || "")}" placeholder="可选备注" />
          </div>
        </div>
        ${isNew ? `
          <div class="form-group">
            <label class="switch-label">
              <input type="checkbox" class="switch-input" id="infSyncYearly" checked />
              <span>同步累加到年度来源汇总</span>
            </label>
          </div>
        ` : ""}
      `,
      footerHtml: `
        ${!isNew ? `<button class="btn btn-danger" id="infDelBtn" style="margin-right:auto;">删除</button>` : ""}
        <button class="btn btn-ghost" id="infCancelBtn">取消</button>
        <button class="btn btn-primary" id="infSaveBtn">保存记录</button>
      `,
      onMount: () => {
        const amtEl = document.getElementById("infAmount");
        const currEl = document.getElementById("infCurr");
        const triEl = document.getElementById("infTriFx");
        const refreshTri = () => renderTriCurrencyBar(triEl, amtEl.value, currEl.value);
        amtEl.addEventListener("input", refreshTri);
        currEl.addEventListener("change", refreshTri);
        refreshTri();

        document.getElementById("infCancelBtn").addEventListener("click", closeModal);
        if (!isNew) {
          document.getElementById("infDelBtn").addEventListener("click", () => {
            state.asset.inflows = state.asset.inflows.filter((x) => x.id !== inf.id);
            closeModal();
            commitState("已删除该笔家庭赠予记录");
          });
        }
        document.getElementById("infSaveBtn").addEventListener("click", () => {
          const date = document.getElementById("infDate").value.trim();
          const source = document.getElementById("infSource").value.trim();
          const res = evalAmountExpr(amtEl.value);
          const chosenCurr = currEl.value;
          const group = document.getElementById("infGroup").value;
          const note = document.getElementById("infNote").value.trim();
          if (!date || !source) return showToast("请填写日期与来源", "error");
          if (!res.ok || res.value <= 0) return showToast("请输入有效的正数金额", "error");

          const hkdAmount = Math.round(toHkd(res.value, chosenCurr) * 100) / 100;
          inf.date = date;
          inf.source = source;
          inf.group = group;
          inf.amountHkd = hkdAmount;
          const autoNote = chosenCurr !== "HKD"
            ? `${currencySymbol(chosenCurr)}${fmtPlain(res.value, 0)} ${chosenCurr}`
            : (res.formula || "");
          inf.note = note || autoNote;

          if (isNew) {
            state.asset.inflows.unshift(inf);
            if (document.getElementById("infSyncYearly").checked) {
              const yrStr = date.slice(0, 4);
              let yrRow = state.asset.yearlyInflowSummary.find((r) => r.year === yrStr);
              if (!yrRow) {
                yrRow = { year: yrStr, col1: 0, col2: 0, cash: 0 };
                state.asset.yearlyInflowSummary.push(yrRow);
                state.asset.yearlyInflowSummary.sort((a, b) => a.year.localeCompare(b.year));
              }
              if (group === "col1") {
                yrRow.col1 = getRowCol1(yrRow) + hkdAmount;
              } else if (group === "col2") {
                yrRow.col2 = getRowCol2(yrRow) + hkdAmount;
              } else {
                yrRow.cash = (Number(yrRow.cash) || 0) + hkdAmount;
              }
            }
          }
          sortInflowsDesc(state.asset.inflows);
          closeModal();
          commitState(`已记录家庭赠予 +HK$${fmtPlain(hkdAmount, 0)}`);
        });
      }
    });
  }

  function openEditYearlySummaryModal(idx) {
    const row = state.asset.yearlyInflowSummary[idx];
    if (!row) return;
    const labels = getInflowLabels();
    openModal({
      title: `编辑 ${row.year} 年家庭赠予汇总`,
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">${escapeHtml(labels.col1)}</label>
          <div class="amt-currency-row">
            <select class="amt-curr-select" id="ysCol1Curr">${currencyOptionsHtml("HKD")}</select>
            <input type="text" class="amt-value-input num" id="ysCol1" value="${getRowCol1(row)}" />
          </div>
          <div class="tri-fx-wrap num" id="ysCol1Tri"></div>
        </div>
        <div class="form-group">
          <label class="form-label">${escapeHtml(labels.col2)}</label>
          <div class="amt-currency-row">
            <select class="amt-curr-select" id="ysCol2Curr">${currencyOptionsHtml("HKD")}</select>
            <input type="text" class="amt-value-input num" id="ysCol2" value="${getRowCol2(row)}" />
          </div>
          <div class="tri-fx-wrap num" id="ysCol2Tri"></div>
        </div>
        <div class="form-group">
          <label class="form-label">${escapeHtml(labels.cash)}</label>
          <div class="amt-currency-row">
            <select class="amt-curr-select" id="ysCashCurr">${currencyOptionsHtml("HKD")}</select>
            <input type="text" class="amt-value-input num" id="ysCash" value="${row.cash || 0}" />
          </div>
          <div class="tri-fx-wrap num" id="ysCashTri"></div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-ghost" id="ysCancel">取消</button>
        <button class="btn btn-primary" id="ysSave">保存</button>
      `,
      onMount: () => {
        const fields = [
          { inp: "ysCol1", curr: "ysCol1Curr", tri: "ysCol1Tri" },
          { inp: "ysCol2", curr: "ysCol2Curr", tri: "ysCol2Tri" },
          { inp: "ysCash", curr: "ysCashCurr", tri: "ysCashTri" }
        ];
        fields.forEach((f) => {
          const iEl = document.getElementById(f.inp);
          const cEl = document.getElementById(f.curr);
          const tEl = document.getElementById(f.tri);
          const refresh = () => renderTriCurrencyBar(tEl, iEl.value, cEl.value, { compact: true });
          iEl.addEventListener("input", refresh);
          cEl.addEventListener("change", refresh);
          refresh();
        });

        document.getElementById("ysCancel").addEventListener("click", closeModal);
        document.getElementById("ysSave").addEventListener("click", () => {
          const d = evalAmountExpr(document.getElementById("ysCol1").value);
          const z = evalAmountExpr(document.getElementById("ysCol2").value);
          const c = evalAmountExpr(document.getElementById("ysCash").value);
          if (!d.ok || !z.ok || !c.ok) return showToast("请输入有效数字或公式", "error");
          row.col1 = Math.round(toHkd(d.value, document.getElementById("ysCol1Curr").value) * 100) / 100;
          row.col2 = Math.round(toHkd(z.value, document.getElementById("ysCol2Curr").value) * 100) / 100;
          row.cash = Math.round(toHkd(c.value, document.getElementById("ysCashCurr").value) * 100) / 100;
          delete row.duweiqing;
          delete row.zhangjiguo;
          closeModal();
          commitState(`已更新 ${row.year} 年度来源汇总`);
        });
      }
    });
  }

  // =========================================================================
  // MODULE 3: BOND RENDERER & ACTIONS
  // =========================================================================
  function computeMonthlyCouponSchedule(bondsList) {
    const months = Array.from({ length: 12 }, (_, idx) => ({
      month: idx + 1,
      events: [],
      totalUsd: 0
    }));

    bondsList.forEach((b) => {
      const semiUsd = bondAnnualCouponUsd(b) / Math.max(1, (b.payMonths || []).length);
      (b.payMonths || []).forEach((m) => {
        const mObj = months[m - 1];
        if (!mObj) return;
        mObj.events.push({
          bondId: b.id,
          day: b.payDay || 1,
          issuer: b.issuer,
          name: b.name,
          account: b.account,
          maturityYear: (b.maturity || "").slice(0, 4),
          amountUsd: semiUsd
        });
        mObj.totalUsd += semiUsd;
      });
    });

    months.forEach((m) => m.events.sort((a, b) => a.day - b.day));
    return months;
  }

  function findNextUpcomingPayout(schedule) {
    const now = new Date();
    const curY = now.getFullYear();
    const todayStart = new Date(curY, now.getMonth(), now.getDate()).getTime();
    let best = null;

    [curY, curY + 1].forEach((yr) => {
      schedule.forEach((m) => {
        m.events.forEach((ev) => {
          const dt = new Date(yr, m.month - 1, ev.day);
          const diffDays = Math.round((dt.getTime() - todayStart) / (24 * 3600 * 1000));
          if (diffDays >= 0 && (!best || diffDays < best.diffDays)) {
            best = { ...ev, month: m.month, year: yr, diffDays };
          }
        });
      });
    });
    return best;
  }

  function buildCouponChartSvg(schedule, dispCurr) {
    const vals = schedule.map((m) => convertCurrency(m.totalUsd, "USD", dispCurr));
    const maxVal = Math.max(...vals, 1);
    const avg = vals.reduce((a, b) => a + b, 0) / 12;
    const curMonth = new Date().getMonth() + 1;

    const W = 720;
    const H = 195;
    const padL = 14;
    const padR = 14;
    const padT = 26;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const step = plotW / 12;
    const barW = Math.min(34, step * 0.56);
    const avgY = padT + plotH - (avg / maxVal) * plotH;

    return `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="每月债券派息柱状图">
        <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#e2e8f0"/>
        <line x1="${padL}" y1="${avgY.toFixed(1)}" x2="${W - padR}" y2="${avgY.toFixed(1)}" stroke="#b45309" stroke-dasharray="4 4" stroke-opacity="0.55"/>
        <text x="${W - padR}" y="12" text-anchor="end" font-size="10.5" font-weight="700" fill="#b45309">虚线月均 ${fmtMoney(avg, dispCurr, 0)}</text>
        ${vals.map((v, idx) => {
          const m = idx + 1;
          const isCur = m === curMonth;
          const h = Math.max(3, (v / maxVal) * plotH);
          const x = padL + idx * step + (step - barW) / 2;
          const y = padT + plotH - h;
          return `
            <g>
              <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="6" fill="${isCur ? "#d97706" : "#1e293b"}" opacity="${isCur ? "1" : "0.86"}"/>
              <text x="${(x + barW / 2).toFixed(1)}" y="${Math.max(14, y - 5).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="${isCur ? "700" : "600"}" fill="${isCur ? "#b45309" : "#475569"}">${v > 0 ? fmtCompact(v, dispCurr).replace(/^[^0-9-]+/, "") : ""}</text>
              <text x="${(x + barW / 2).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="11" font-weight="${isCur ? "800" : "500"}" fill="${isCur ? "#b45309" : "#64748b"}">${m}月</text>
            </g>
          `;
        }).join("")}
      </svg>
    `;
  }

  function renderBond() {
    saveViewState();
    const container = document.getElementById("panel-bond");
    const dispCurr = state.settings.displayCurrency;
    const allBonds = state.bonds;

    const indBonds = allBonds.filter((b) => b.account === "individual");
    const jntBonds = allBonds.filter((b) => b.account === "joint");

    function summarize(list) {
      const unitsK = list.reduce((s, b) => s + (Number(b.unitsK) || 0), 0);
      const costUsd = list.reduce((s, b) => s + bondCostUsd(b), 0);
      const mvUsd = list.reduce((s, b) => s + (Number(b.marketValue) || 0), 0);
      const pnlUsd = list.reduce((s, b) => s + bondEffectivePnlUsd(b), 0);
      const annualUsd = list.reduce((s, b) => s + bondAnnualCouponUsd(b), 0);
      const weightedYtm = costUsd > 0
        ? list.reduce((s, b) => s + calcBondYTM(b) * bondCostUsd(b), 0) / costUsd
        : 0;
      const ibkrSyncedCount = list.filter((b) => b.ibkrPnlUsd != null).length;
      return {
        count: list.length,
        unitsK,
        costUsd,
        mvUsd,
        pnlUsd,
        annualUsd,
        ibkrSyncedCount,
        currentYield: costUsd > 0 ? (annualUsd / costUsd) * 100 : 0,
        weightedYtm
      };
    }

    const sumAll = summarize(allBonds);
    const sumInd = summarize(indBonds);
    const sumJnt = summarize(jntBonds);

    const activeBondsRaw = ui.bondAccountFilter === "individual"
      ? indBonds
      : ui.bondAccountFilter === "joint"
        ? jntBonds
        : allBonds;

    const activeSummary = ui.bondAccountFilter === "individual"
      ? sumInd
      : ui.bondAccountFilter === "joint"
        ? sumJnt
        : sumAll;

    const sortedBonds = [...activeBondsRaw].sort((a, b) => {
      if (ui.bondSort === "maturity") return (a.maturity || "").localeCompare(b.maturity || "");
      if (ui.bondSort === "coupon") return bondAnnualCouponUsd(b) - bondAnnualCouponUsd(a);
      if (ui.bondSort === "mv") return (b.marketValue || 0) - (a.marketValue || 0);
      if (a.account !== b.account) return a.account === "individual" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    const schedule = computeMonthlyCouponSchedule(activeBondsRaw);
    const nextPayout = findNextUpcomingPayout(schedule);
    const curMonth = new Date().getMonth() + 1;
    const indPct = sumAll.mvUsd > 0 ? (sumInd.mvUsd / sumAll.mvUsd) * 100 : 50;
    const jntPct = 100 - indPct;

    container.innerHTML = `
      <!-- Bond Hero Card -->
      <div class="hero-card bond-hero">
        <div class="hero-top">
          <div>
            <div class="hero-label">
              债券总市值 · ${ui.bondAccountFilter === "all" ? "全部" : ui.bondAccountFilter === "individual" ? "Individual" : "Joint"}
            </div>
            <div class="hero-value num">${fmtMoney(convertCurrency(activeSummary.mvUsd, "USD", dispCurr), dispCurr, 0)}</div>
            <div class="hero-subline num">
              <span>面值 ${activeSummary.unitsK}K</span>
              <span>·</span>
              <span>成本 $${fmtPlain(activeSummary.costUsd, 0)}</span>
              <span class="delta-badge ${activeSummary.pnlUsd >= 0 ? "up" : "down"}">
                ${activeSummary.pnlUsd >= 0 ? "+" : ""}$${fmtPlain(activeSummary.pnlUsd, 0)}
              </span>
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
            <button class="btn btn-sm" style="background:rgba(251,191,36,0.22);color:#fef3c7;border-color:rgba(251,191,36,0.38);" id="bondSyncIbkrBtn" ${ibkrSyncInFlight ? "disabled" : ""}>${ibkrSyncInFlight ? "同步中..." : "↻ 同步IBKR"}</button>
          </div>
        </div>

        <div class="hero-metrics">
          <div class="hero-metric-item">
            <div class="hero-metric-label">年化派息</div>
            <div class="hero-metric-val num" style="color:#fcd34d;">${fmtMoney(convertCurrency(activeSummary.annualUsd, "USD", dispCurr), dispCurr, 0)}</div>
          </div>
          <div class="hero-metric-item">
            <div class="hero-metric-label">月均派息</div>
            <div class="hero-metric-val num">${fmtMoney(convertCurrency(activeSummary.annualUsd / 12, "USD", dispCurr), dispCurr, 0)}</div>
          </div>
          <div class="hero-metric-item">
            <div class="hero-metric-label">派息率 / YTM</div>
            <div class="hero-metric-val num">${activeSummary.currentYield.toFixed(2)}% / ${activeSummary.weightedYtm.toFixed(2)}%</div>
          </div>
        </div>
      </div>

      <!-- Account Split (Individual vs Joint) -->
      <div class="acct-split-grid">
        <div class="acct-split-card ${ui.bondAccountFilter === "all" ? "active" : ""}" data-bond-filter="all">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;margin-bottom:4px;">
            <span style="font-size:11.5px;font-weight:700;color:var(--ink);">全部</span>
            <span class="tag tag-rating">${sumAll.count}支</span>
          </div>
          <div class="num split-amt" style="font-size:17px;font-weight:800;color:var(--ink);">${window.innerWidth <= 560 ? fmtCompact(convertCurrency(sumAll.mvUsd, "USD", dispCurr), dispCurr) : fmtMoney(convertCurrency(sumAll.mvUsd, "USD", dispCurr), dispCurr, 0)}</div>
          <div class="num split-meta" style="font-size:11px;color:var(--ink-muted);margin-top:2px;">年息 $${fmtPlain(sumAll.annualUsd, 0)}</div>
        </div>

        <div class="acct-split-card ind ${ui.bondAccountFilter === "individual" ? "active" : ""}" data-bond-filter="individual">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;margin-bottom:4px;">
            <span style="font-size:11.5px;font-weight:700;color:#1d4ed8;">Individual</span>
            <span class="tag tag-individual">${indPct.toFixed(0)}%</span>
          </div>
          <div class="num split-amt" style="font-size:17px;font-weight:800;color:var(--ink);">${window.innerWidth <= 560 ? fmtCompact(convertCurrency(sumInd.mvUsd, "USD", dispCurr), dispCurr) : fmtMoney(convertCurrency(sumInd.mvUsd, "USD", dispCurr), dispCurr, 0)}</div>
          <div class="num split-meta" style="font-size:11px;color:var(--ink-muted);margin-top:2px;">${sumInd.count}支 · $${fmtPlain(sumInd.annualUsd, 0)}</div>
        </div>

        <div class="acct-split-card jnt ${ui.bondAccountFilter === "joint" ? "active" : ""}" data-bond-filter="joint">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;margin-bottom:4px;">
            <span style="font-size:11.5px;font-weight:700;color:#b45309;">Joint</span>
            <span class="tag tag-joint">${jntPct.toFixed(0)}%</span>
          </div>
          <div class="num split-amt" style="font-size:17px;font-weight:800;color:var(--ink);">${window.innerWidth <= 560 ? fmtCompact(convertCurrency(sumJnt.mvUsd, "USD", dispCurr), dispCurr) : fmtMoney(convertCurrency(sumJnt.mvUsd, "USD", dispCurr), dispCurr, 0)}</div>
          <div class="num split-meta" style="font-size:11px;color:var(--ink-muted);margin-top:2px;">${sumJnt.count}支 · $${fmtPlain(sumJnt.annualUsd, 0)}</div>
        </div>
      </div>

      <div class="split-bar-track" title="Individual ${indPct.toFixed(1)}% vs Joint ${jntPct.toFixed(1)}%">
        <div class="split-bar-ind" style="width:${indPct.toFixed(1)}%"></div>
        <div class="split-bar-jnt" style="width:${jntPct.toFixed(1)}%"></div>
      </div>

      ${nextPayout ? `
        <div class="next-payout-banner">
          <div>
            <div style="font-size:11px;font-weight:700;color:#047857;">下次派息 · ${nextPayout.diffDays === 0 ? "今日" : `${nextPayout.diffDays} 天后`}</div>
            <div style="font-size:13px;font-weight:700;color:#064e3b;margin-top:2px;">
              ${nextPayout.month}/${nextPayout.day} · ${escapeHtml(nextPayout.issuer)}
            </div>
          </div>
          <div class="num" style="text-align:right;">
            <div style="font-size:15.5px;font-weight:800;color:#047857;">+${fmtMoney(convertCurrency(nextPayout.amountUsd, "USD", dispCurr), dispCurr, 2)}</div>
            <div style="font-size:11px;color:#065f46;">US$${fmtPlain(nextPayout.amountUsd, 2)}</div>
          </div>
        </div>
      ` : ""}

      <!-- Monthly Coupon Chart Card -->
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">月度派息</div>
            <div class="card-subtitle">全年 <strong class="num">${fmtMoney(convertCurrency(activeSummary.annualUsd, "USD", dispCurr), dispCurr, 0)}</strong></div>
          </div>
          <div class="seg-control">
            <button class="seg-btn ${ui.bondSubView === "both" ? "active" : ""}" data-bond-sub="both">全部</button>
            <button class="seg-btn ${ui.bondSubView === "payouts" ? "active" : ""}" data-bond-sub="payouts">派息</button>
            <button class="seg-btn ${ui.bondSubView === "holdings" ? "active" : ""}" data-bond-sub="holdings">持仓</button>
          </div>
        </div>
        <div class="chart-box">
          ${buildCouponChartSvg(schedule, dispCurr)}
        </div>
      </div>

      <div class="${ui.bondSubView === "both" ? "split-layout" : ""}">
        ${ui.bondSubView !== "holdings" ? `
          <!-- Monthly Coupon Schedule List -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">派息日历</div>
              <span class="tag tag-joint num">$${fmtPlain(activeSummary.annualUsd, 0)}/年</span>
            </div>

            <div>
              ${schedule.map((m) => `
                <div class="coupon-row ${m.month === curMonth ? "current-month" : ""}">
                  <div class="coupon-month-badge num">
                    <span>${m.month}月</span>
                  </div>
                  <div class="coupon-events">
                    ${m.events.length ? m.events.map((ev) => `
                      <div class="coupon-event-item">
                        <span style="font-weight:700;color:var(--ink);">${m.month}/${ev.day}</span>
                        <span>${escapeHtml(ev.issuer)}</span>
                        <span class="tag ${ev.account === "individual" ? "tag-individual" : "tag-joint"}">${ev.account === "individual" ? "Ind" : "Joint"}</span>
                        <span class="num" style="color:var(--ink-muted);">$${fmtPlain(ev.amountUsd, 0)}</span>
                      </div>
                    `).join("") : `<div class="coupon-event-item" style="color:var(--ink-faint);">无派息</div>`}
                  </div>
                  <div class="ledger-right num">
                    <div style="font-size:13.5px;font-weight:700;color:var(--ink);">${fmtMoney(convertCurrency(m.totalUsd, "USD", dispCurr), dispCurr, 0)}</div>
                    <div style="font-size:10.5px;color:var(--ink-muted);">$${fmtPlain(m.totalUsd, 0)}</div>
                  </div>
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}

        ${ui.bondSubView !== "payouts" ? `
          <!-- Bond Holdings List -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">持仓明细 (${sortedBonds.length})</div>
              <select class="form-select" id="bondSortSelect" style="width:auto;padding:5px 10px;font-size:12px;">
                <option value="account" ${ui.bondSort === "account" ? "selected" : ""}>按账户</option>
                <option value="maturity" ${ui.bondSort === "maturity" ? "selected" : ""}>按到期</option>
                <option value="coupon" ${ui.bondSort === "coupon" ? "selected" : ""}>按年息</option>
                <option value="mv" ${ui.bondSort === "mv" ? "selected" : ""}>按市值</option>
              </select>
            </div>

            <div>
              ${sortedBonds.map((b) => {
                const cost = bondCostUsd(b);
                const annual = bondAnnualCouponUsd(b);
                const cy = bondCurrentYieldPct(b);
                const ytm = calcBondYTM(b);
                const pnl = bondEffectivePnlUsd(b);
                const isIbkrPnl = b.ibkrPnlUsd != null && Number.isFinite(Number(b.ibkrPnlUsd));
                const ratingClass = b.rating === "AAA" ? "aaa" : "";

                return `
                  <div class="bond-card" data-view-bond="${b.id}">
                    <div class="bond-card-top">
                      <div>
                        <div class="bond-name">${escapeHtml(b.name)}</div>
                        <div class="bond-sub">
                          <span>${escapeHtml(b.issuer)} · ${escapeHtml(b.country)} · ${escapeHtml(b.sector)}</span>
                          <span class="tag tag-rating ${ratingClass}">${escapeHtml(b.rating)}</span>
                          <span class="tag ${b.account === "individual" ? "tag-individual" : "tag-joint"}">${b.account}</span>
                          ${Array.isArray(b.lots) && b.lots.length ? `<span class="tag tag-flow-live">${b.lots.length}笔买入</span>` : ""}
                          ${isIbkrPnl ? `<span class="tag tag-rating" title="IBKR Flex 日终估值 ${escapeHtml(b.ibkrAsOf || "")}">IBKR ${escapeHtml(formatIbkrDateShort(b.ibkrAsOf) || "直连")}</span>` : ""}
                        </div>
                      </div>
                      <div class="ledger-right num">
                        <div style="font-size:14.5px;font-weight:800;color:var(--ink);">${fmtMoney(convertCurrency(b.marketValue, "USD", dispCurr), dispCurr, 0)}</div>
                        <div style="font-size:11px;font-weight:600;color:${pnl >= 0 ? "var(--emerald)" : "var(--rose)"};">
                          ${pnl >= 0 ? "+" : ""}$${fmtPlain(pnl, 0)} ${isIbkrPnl ? "IBKR盈亏" : "浮盈亏"}
                        </div>
                      </div>
                    </div>

                    <div class="bond-metrics num">
                      <div>
                        <div class="bond-m-label">面值 / 成本价</div>
                        <div class="bond-m-val">${b.unitsK}K @ ${Number(b.buyPrice).toFixed(2)}</div>
                      </div>
                      <div>
                        <div class="bond-m-label">票息 / YTM</div>
                        <div class="bond-m-val">${Number(b.couponRate).toFixed(2)}% / ${ytm.toFixed(2)}%</div>
                      </div>
                      <div>
                        <div class="bond-m-label">年息 (派息率)</div>
                        <div class="bond-m-val" style="color:var(--gold);">$${fmtPlain(annual, 0)} (${cy.toFixed(2)}%)</div>
                      </div>
                      <div>
                        <div class="bond-m-label">派息月 / 到期</div>
                        <div class="bond-m-val">${(b.payMonths || []).join(",")}月 · ${(b.maturity || "").slice(0, 7)}</div>
                      </div>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        ` : ""}
      </div>
    `;

    // Bind Bond Events
    container.querySelectorAll("[data-bond-filter]").forEach((card) => {
      card.addEventListener("click", () => {
        ui.bondAccountFilter = card.dataset.bondFilter;
        renderBond();
      });
    });

    container.querySelectorAll("[data-bond-sub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.bondSubView = btn.dataset.bondSub;
        renderBond();
      });
    });

    const sortSel = document.getElementById("bondSortSelect");
    if (sortSel) {
      sortSel.addEventListener("change", (e) => {
        ui.bondSort = e.target.value;
        renderBond();
      });
    }

    const bondSyncIbkrBtn = document.getElementById("bondSyncIbkrBtn");
    if (bondSyncIbkrBtn) bondSyncIbkrBtn.addEventListener("click", () => syncIbkrLive({ silent: false, writeBackToSheet: true }));
    container.querySelectorAll("[data-view-bond]").forEach((el) => {
      el.addEventListener("click", () => {
        const b = state.bonds.find((x) => x.id === el.dataset.viewBond);
        if (b) openBondDetailModal(b);
      });
    });
  }

  // ---- Read-Only Bond Detail & IBKR Purchase Lots Modal ----
  function openBondDetailModal(bond) {
    const b = bond;
    if (!b) return;
    const cost = bondCostUsd(b);
    const mv = Number(b.marketValue) || 0;
    const pnl = bondEffectivePnlUsd(b);
    const pnlPct = cost > 0 ? (pnl / cost) * 100 : 0;
    const annual = bondAnnualCouponUsd(b);
    const cy = bondCurrentYieldPct(b);
    const ytm = calcBondYTM(b);
    const lots = Array.isArray(b.lots) ? b.lots : [];
    const accrued = Number(b.accruedInterestUsd) || 0;
    const markPrice = Number(b.markPrice) || (b.unitsK > 0 ? (mv / (b.unitsK * 10)) : 0);

    openModal({
      title: `${b.name}`,
      wide: true,
      bodyHtml: `
        <div class="ibkr-bd-hero num">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span style="font-size:12.5px;font-weight:700;color:#fff;">${escapeHtml(b.issuer)}</span>
              <span class="tag ${b.account === "individual" ? "tag-individual" : "tag-joint"}">${escapeHtml(b.account)}${b.accountId ? ` · ${escapeHtml(b.accountId)}` : ""}</span>
              ${b.rating && b.rating !== "IBKR" ? `<span class="tag tag-rating">${escapeHtml(b.rating)}</span>` : ""}
            </div>
            <span style="font-size:11px;color:rgba(255,255,255,0.7);">IBKR 直连 · ${escapeHtml(b.ibkrAsOf || "实时")}</span>
          </div>
          <div class="ibkr-bd-total-grid">
            <div class="ibkr-bd-stat">
              <div class="ibkr-bd-stat-lbl">市值 USD</div>
              <div class="ibkr-bd-stat-val">$${fmtPlain(mv, 2)}</div>
            </div>
            <div class="ibkr-bd-stat">
              <div class="ibkr-bd-stat-lbl">折合 HKD</div>
              <div class="ibkr-bd-stat-val">HK$${fmtPlain(toHkd(mv, "USD"), 0)}</div>
            </div>
            <div class="ibkr-bd-stat">
              <div class="ibkr-bd-stat-lbl">IBKR 盈亏</div>
              <div class="ibkr-bd-stat-val" style="color:${pnl >= 0 ? "#6ee7b7" : "#fda4af"};">${pnl >= 0 ? "+" : ""}$${fmtPlain(pnl, 2)} (${pnlPct >= 0 ? "+" : ""}${pnlPct.toFixed(2)}%)</div>
            </div>
          </div>
        </div>

        <div class="ibkr-bd-comp-grid num">
          <div class="ibkr-bd-comp">
            <div class="ibkr-bd-comp-lbl">总面值 / 成本价</div>
            <div class="ibkr-bd-comp-val">${b.unitsK}K @ ${Number(b.buyPrice).toFixed(2)}</div>
          </div>
          <div class="ibkr-bd-comp">
            <div class="ibkr-bd-comp-lbl">买入总成本</div>
            <div class="ibkr-bd-comp-val">$${fmtPlain(cost, 2)}</div>
          </div>
          <div class="ibkr-bd-comp">
            <div class="ibkr-bd-comp-lbl">当前净价 / 应计息</div>
            <div class="ibkr-bd-comp-val">${markPrice ? markPrice.toFixed(2) : "—"} / $${fmtPlain(accrued, 0)}</div>
          </div>
          <div class="ibkr-bd-comp">
            <div class="ibkr-bd-comp-lbl">票息 / 预估 YTM</div>
            <div class="ibkr-bd-comp-val">${Number(b.couponRate).toFixed(3)}% / ${ytm.toFixed(2)}%</div>
          </div>
          <div class="ibkr-bd-comp">
            <div class="ibkr-bd-comp-lbl">每年派息 (派息率)</div>
            <div class="ibkr-bd-comp-val" style="color:var(--gold);">$${fmtPlain(annual, 0)} (${cy.toFixed(2)}%)</div>
          </div>
          <div class="ibkr-bd-comp">
            <div class="ibkr-bd-comp-lbl">派息日 / 到期日</div>
            <div class="ibkr-bd-comp-val">${(b.payMonths || []).join(",")}月${b.payDay || 15}日 · ${escapeHtml(b.maturity || "—")}</div>
          </div>
        </div>

        ${(b.isin || b.cusip) ? `
          <div style="font-size:11px;color:var(--ink-muted);margin:-6px 0 12px;" class="num">
            ${b.isin ? `ISIN: ${escapeHtml(b.isin)}` : ""}${b.isin && b.cusip ? " · " : ""}${b.cusip ? `CUSIP: ${escapeHtml(b.cusip)}` : ""}
          </div>
        ` : ""}

        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <span style="font-size:12.5px;font-weight:700;color:var(--ink);">历次买入明细${lots.length ? `（共 ${lots.length} 笔）` : ""}</span>
          <span class="tag tag-ibkr-live">只读 · IBKR直连</span>
        </div>

        ${lots.length ? `
          <div class="bond-lot-list num">
            ${lots.map((lot, idx) => {
              const lotPnl = Number(lot.unrealizedPnlUsd) || 0;
              const lotPnlPct = lot.costBasisMoneyUsd > 0 ? (lotPnl / lot.costBasisMoneyUsd) * 100 : 0;
              return `
                <div class="bond-lot-card">
                  <div class="bond-lot-top">
                    <div style="display:flex;align-items:center;gap:6px;">
                      <span class="tag tag-rating">#${lots.length - idx}</span>
                      <strong style="font-size:13px;color:var(--ink);">${escapeHtml(formatIbkrDateTime(lot.openDateTime))}</strong>
                    </div>
                    <span class="tag tag-individual">面值 ${lot.unitsK}K</span>
                  </div>
                  <div class="bond-lot-grid">
                    <div>
                      <div class="bond-lot-cell-lbl">买入金额 (成本)</div>
                      <div class="bond-lot-cell-val">$${fmtPlain(lot.costBasisMoneyUsd, 2)}</div>
                    </div>
                    <div>
                      <div class="bond-lot-cell-lbl">成本净价</div>
                      <div class="bond-lot-cell-val">${Number(lot.costBasisPrice).toFixed(3)}</div>
                    </div>
                    <div>
                      <div class="bond-lot-cell-lbl">当前市值</div>
                      <div class="bond-lot-cell-val">$${fmtPlain(lot.marketValueUsd, 2)}</div>
                    </div>
                    <div>
                      <div class="bond-lot-cell-lbl">该笔盈亏</div>
                      <div class="bond-lot-cell-val" style="color:${lotPnl >= 0 ? "var(--emerald)" : "var(--rose)"};">
                        ${lotPnl >= 0 ? "+" : ""}$${fmtPlain(lotPnl, 0)} (${lotPnlPct >= 0 ? "+" : ""}${lotPnlPct.toFixed(1)}%)
                      </div>
                    </div>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        ` : `
          <div class="bond-lot-card num" style="margin-bottom:10px;">
            <div class="bond-lot-top">
              <strong style="font-size:13px;color:var(--ink);">汇总持仓${b.openDateTime ? ` · 首次建仓 ${escapeHtml(formatIbkrDateTime(b.openDateTime))}` : ""}</strong>
              <span class="tag tag-individual">面值 ${b.unitsK}K</span>
            </div>
            <div class="bond-lot-grid">
              <div>
                <div class="bond-lot-cell-lbl">买入总成本</div>
                <div class="bond-lot-cell-val">$${fmtPlain(cost, 2)}</div>
              </div>
              <div>
                <div class="bond-lot-cell-lbl">平均成本价</div>
                <div class="bond-lot-cell-val">${Number(b.buyPrice).toFixed(3)}</div>
              </div>
              <div>
                <div class="bond-lot-cell-lbl">当前市值</div>
                <div class="bond-lot-cell-val">$${fmtPlain(mv, 2)}</div>
              </div>
              <div>
                <div class="bond-lot-cell-lbl">官方盈亏</div>
                <div class="bond-lot-cell-val" style="color:${pnl >= 0 ? "var(--emerald)" : "var(--rose)"};">${pnl >= 0 ? "+" : ""}$${fmtPlain(pnl, 2)}</div>
              </div>
            </div>
          </div>
          <div class="ibkr-bd-alert" style="margin-bottom:0;">
            <strong>开启逐笔买入明细：</strong>当前 IBKR Flex 仅返回了汇总行（Summary）。在 IBKR Client Portal 编辑您的 Flex 查询 → 点开 <strong>Open Positions</strong> → 同时勾选 <strong>Summary</strong> 和 <strong>Lots</strong>（勾选 <code>Open Date/Time</code>、<code>Cost Basis Price</code>、<code>Cost Basis Money</code>），并更新最新 <code>apps-script-cloud-sync.gs</code> 后点下方「同步 IBKR」，即可展示每一笔购买的时间、金额与成本价。
          </div>
        `}
      `,
      footerHtml: `
        <button class="btn btn-ghost" id="bdCloseBtn">关闭</button>
        <button class="btn btn-primary" id="bdSyncIbkrBtn" ${ibkrSyncInFlight ? "disabled" : ""}>${ibkrSyncInFlight ? "同步中..." : "↻ 同步最新 IBKR"}</button>
      `,
      onMount: () => {
        document.getElementById("bdCloseBtn").addEventListener("click", closeModal);
        document.getElementById("bdSyncIbkrBtn").addEventListener("click", async () => {
          const btn = document.getElementById("bdSyncIbkrBtn");
          btn.disabled = true;
          btn.textContent = "同步中...";
          await syncIbkrLive({ silent: false, writeBackToSheet: true });
          const refreshed = state.bonds.find((x) =>
            (b.isin && x.isin === b.isin && x.accountId === b.accountId) ||
            (b.conid && x.conid === b.conid && x.accountId === b.accountId) ||
            x.id === b.id
          );
          if (refreshed) openBondDetailModal(refreshed);
          else closeModal();
        });
      }
    });
  }

  // =========================================================================
  // IBKR NAV COMPONENT BREAKDOWN MODAL
  // =========================================================================
  function openIbkrBreakdownModal() {
    const rep = state.ibkrLastReport;
    if (!rep) {
      showToast("尚无 IBKR 同步记录，请先同步一次", "");
      return;
    }
    const navUsd = Number(rep.totalNavUsd) || 0;
    const accts = Array.isArray(rep.accountNavs) ? rep.accountNavs : [];
    const hasDetailed = accts.length > 0;
    const bondUsd = Number(rep.totalBondUsd) || 0;
    const stockUsd = Number(rep.totalStockUsd) || 0;
    const cashUsd = Number(rep.totalCashUsd) || 0;
    const interestUsd = Number(rep.totalInterestAccrualsUsd) || 0;
    const divUsd = Number(rep.totalDividendAccrualsUsd) || 0;
    const otherUsd = Number(rep.totalOtherUsd) || 0;
    const sumComp = bondUsd + stockUsd + cashUsd + interestUsd + divUsd + otherUsd;
    const residualUsd = Math.round((navUsd - sumComp) * 100) / 100;
    const hasMissingTotal = accts.some((a) => a.missingTotalAttr);
    const hasFallback = accts.some((a) => a.navSource !== "NAV in Base");

    openModal({
      title: "IBKR 净值构成明细",
      wide: true,
      bodyHtml: `
        <div class="ibkr-bd-hero num">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span style="font-size:11.5px;color:rgba(255,255,255,0.72);font-weight:600;">IBKR 官方日终总净值 (NAV)</span>
            <span style="font-size:11px;color:rgba(255,255,255,0.72);">截至 ${escapeHtml(rep.asOfDate || "—")} · 同步于 ${escapeHtml(rep.syncedAt || "—")}</span>
          </div>
          <div class="ibkr-bd-total-grid">
            <div class="ibkr-bd-stat">
              <div class="ibkr-bd-stat-lbl">USD 美元</div>
              <div class="ibkr-bd-stat-val">$${fmtPlain(navUsd, 2)}</div>
            </div>
            <div class="ibkr-bd-stat">
              <div class="ibkr-bd-stat-lbl">HKD 港币</div>
              <div class="ibkr-bd-stat-val">HK$${fmtPlain(toHkd(navUsd, "USD"), 0)}</div>
            </div>
            <div class="ibkr-bd-stat">
              <div class="ibkr-bd-stat-lbl">EUR 欧元</div>
              <div class="ibkr-bd-stat-val">€${fmtPlain(convertCurrency(navUsd, "USD", "EUR"), 0)}</div>
            </div>
          </div>
        </div>

        ${!hasDetailed ? `
          <div class="ibkr-bd-alert">
            <strong>需要更新 Google Apps Script 部署：</strong>当前云端脚本尚未返回分账户构成明细（<code>accountNavs</code> 为空）。请将最新 <code>apps-script-cloud-sync.gs</code> 覆盖到 Apps Script 并点「部署 → 管理部署 → 新版本」，再点击下方「重新拉取 IBKR」即可显示每个账户的现金、债券、股票、应计利息等逐项拆解。
          </div>
        ` : ""}

        ${hasMissingTotal ? `
          <div class="ibkr-bd-alert">
            <strong>Flex 模板缺选 Total 字段：</strong>检测到 XML 中已包含 <code>Net Asset Value (NAV) in Base</code>，但未勾选 <code>Total</code>（或 <code>Cash / Bond / Stock / Interest Accruals</code>）子字段，建议在 IBKR Flex 模板中编辑该模块并勾选 <strong>Select All</strong>。
          </div>
        ` : hasFallback ? `
          <div class="ibkr-bd-alert">
            <strong>部分账户使用回退估算：</strong>若与 IBKR 客户端不符，请确认 Flex Query 中的 <code>Net Asset Value (NAV) in Base</code> 已勾选 <strong>Select All</strong> 且同时包含所有账户（${escapeHtml((rep.accounts || []).join("、"))}）。
          </div>
        ` : ""}

        <div style="font-size:12px;font-weight:700;color:var(--ink-secondary);margin-bottom:7px;">总体构成汇总（USD · ${rep.accounts ? rep.accounts.length : 0} 个账户）</div>
        <div class="ibkr-bd-comp-grid num">
          <div class="ibkr-bd-comp">
            <div class="ibkr-bd-comp-lbl">债券市值 (${rep.matchedCount || 0}支)</div>
            <div class="ibkr-bd-comp-val">$${fmtPlain(bondUsd, 2)}</div>
          </div>
          <div class="ibkr-bd-comp">
            <div class="ibkr-bd-comp-lbl">股票 / ETF</div>
            <div class="ibkr-bd-comp-val">$${fmtPlain(stockUsd, 2)}</div>
          </div>
          <div class="ibkr-bd-comp">
            <div class="ibkr-bd-comp-lbl">现金结余</div>
            <div class="ibkr-bd-comp-val" style="color:${cashUsd < 0 ? "var(--rose)" : "var(--ink)"};">$${fmtPlain(cashUsd, 2)}</div>
          </div>
          <div class="ibkr-bd-comp">
            <div class="ibkr-bd-comp-lbl">应计利息</div>
            <div class="ibkr-bd-comp-val">$${fmtPlain(interestUsd, 2)}</div>
          </div>
          <div class="ibkr-bd-comp">
            <div class="ibkr-bd-comp-lbl">股息 / 其他资产</div>
            <div class="ibkr-bd-comp-val">$${fmtPlain(divUsd + otherUsd, 2)}</div>
          </div>
          <div class="ibkr-bd-comp">
            <div class="ibkr-bd-comp-lbl">${Math.abs(residualUsd) > 1 ? "未拆解差额" : "核对状态"}</div>
            <div class="ibkr-bd-comp-val" style="color:${Math.abs(residualUsd) > 1 ? "var(--gold)" : "var(--emerald)"};">
              ${Math.abs(residualUsd) > 1 ? `${residualUsd > 0 ? "+" : ""}$${fmtPlain(residualUsd, 2)}` : "✓ 勾稽一致"}
            </div>
          </div>
        </div>

        ${hasDetailed ? `
          <div style="font-size:12px;font-weight:700;color:var(--ink-secondary);margin-bottom:7px;">分账户明细（可直接与 IBKR 客户端逐账户核对）</div>
          ${accts.map((a) => `
            <div class="ibkr-acct-card num">
              <div class="ibkr-acct-head">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <strong style="font-size:13.5px;color:var(--ink);">${escapeHtml(a.accountId)}</strong>
                  <span class="tag tag-individual">${escapeHtml(a.navSource)}</span>
                  <span class="tag tag-rating">${escapeHtml(a.currency)}${a.reportDate ? ` · ${escapeHtml(formatIbkrDateShort(a.reportDate))}` : ""}</span>
                </div>
                <strong style="font-size:14.5px;color:var(--ink);">$${fmtPlain(a.navUsd, 2)}</strong>
              </div>
              <div class="ibkr-acct-grid">
                <div class="ibkr-acct-cell">
                  <div class="ibkr-bd-comp-lbl">债券</div>
                  <div style="font-size:12px;font-weight:700;">$${fmtPlain(a.bondUsd, 2)}</div>
                </div>
                <div class="ibkr-acct-cell">
                  <div class="ibkr-bd-comp-lbl">股票</div>
                  <div style="font-size:12px;font-weight:700;">$${fmtPlain(a.stockUsd, 2)}</div>
                </div>
                <div class="ibkr-acct-cell">
                  <div class="ibkr-bd-comp-lbl">现金</div>
                  <div style="font-size:12px;font-weight:700;color:${a.cashUsd < 0 ? "var(--rose)" : "var(--ink)"};">$${fmtPlain(a.cashUsd, 2)}</div>
                </div>
                <div class="ibkr-acct-cell">
                  <div class="ibkr-bd-comp-lbl">应计利息</div>
                  <div style="font-size:12px;font-weight:700;">$${fmtPlain(a.interestAccrualsUsd, 2)}</div>
                </div>
                <div class="ibkr-acct-cell">
                  <div class="ibkr-bd-comp-lbl">股息/其他</div>
                  <div style="font-size:12px;font-weight:700;">$${fmtPlain((Number(a.dividendAccrualsUsd) || 0) + (Number(a.otherUsd) || 0), 2)}</div>
                </div>
                <div class="ibkr-acct-cell">
                  <div class="ibkr-bd-comp-lbl">${a.totalShortUsd < 0 ? "负债/空头" : "差额核对"}</div>
                  <div style="font-size:12px;font-weight:700;color:${a.totalShortUsd < 0 ? "var(--rose)" : (Math.abs(a.unexplainedDiffUsd) > 1 ? "var(--gold)" : "var(--emerald)")};">
                    ${a.totalShortUsd < 0 ? `$${fmtPlain(a.totalShortUsd, 2)}` : (Math.abs(a.unexplainedDiffUsd) > 1 ? `$${fmtPlain(a.unexplainedDiffUsd, 2)}` : "✓ 一致")}
                  </div>
                </div>
              </div>
              ${a.currency !== "USD" ? `<div style="margin-top:6px;font-size:11px;color:var(--ink-muted);">原账户基础币种 ${escapeHtml(a.currency)} ${fmtPlain(a.origNav, 2)}，已按当前汇率折算为 USD。</div>` : ""}
              ${Array.isArray(a.xmlSections) && a.xmlSections.length ? `<div style="margin-top:5px;font-size:10.5px;color:var(--ink-faint);">XML 模块：${escapeHtml(a.xmlSections.join(" · "))}</div>` : ""}
            </div>
          `).join("")}
        ` : ""}

        <div class="form-hint" style="margin-top:6px;">
          提示：IBKR Flex 接口返回上一交易日收盘日终估值（T-1），与客户端盘中实时净值可能存在日内债价、汇率与当日新增应计利息点差。
        </div>
      `,
      footerHtml: `
        <button class="btn btn-ghost" id="ibkrBdCloseBtn">关闭</button>
        <button class="btn btn-primary" id="ibkrBdRefreshBtn" ${ibkrSyncInFlight ? "disabled" : ""}>${ibkrSyncInFlight ? "拉取中..." : "↻ 立即重新拉取 IBKR"}</button>
      `,
      onMount: () => {
        document.getElementById("ibkrBdCloseBtn").addEventListener("click", closeModal);
        document.getElementById("ibkrBdRefreshBtn").addEventListener("click", async () => {
          const btn = document.getElementById("ibkrBdRefreshBtn");
          btn.disabled = true;
          btn.textContent = "拉取中...";
          await syncIbkrLive({ silent: false, writeBackToSheet: true, targetYear: ui.flowYear, targetMonthIdx: ui.flowMonthIdx });
          openIbkrBreakdownModal();
        });
      }
    });
  }

  // =========================================================================
  // CLOUD STORAGE & LIVE FX MODAL
  // =========================================================================
  function updateCloudStatusPill(info = CloudEngine.getStatus()) {
    const pill = document.getElementById("cloudStatusBtn");
    const txt = document.getElementById("cloudStatusText");
    pill.className = "cloud-pill";
    if (demoMode) {
      pill.classList.add("demo");
      txt.textContent = "演示 Demo";
      return;
    }
    if (info.status === "syncing") {
      pill.classList.add("syncing");
      txt.textContent = "同步中";
    } else if (info.status === "synced") {
      pill.classList.add("synced");
      txt.textContent = "已同步";
    } else if (info.status === "error") {
      pill.classList.add("error");
      txt.textContent = "同步异常";
    } else {
      pill.classList.add("local");
      txt.textContent = "云端";
    }
  }

  CloudEngine.subscribe(updateCloudStatusPill);

  function openCloudModal() {
    let cfg = CloudEngine.loadConfig();

    function renderCloudModalContent() {
      const st = CloudEngine.getStatus();
      const logs = CloudEngine.getLogs();

      const providerFields = {
        google_sheets: `
          <div class="form-group">
            <label class="form-label">Google Apps Script Web App URL（双向直连 Financial Analysis 表格）</label>
            <input type="url" class="form-input" id="cfgGsEndpoint" value="${escapeHtml(cfg.gsEndpoint)}" placeholder="https://script.google.com/macros/s/AKfycb.../exec" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">私有访问密钥 (SYNC_TOKEN)</label>
              <input type="password" class="form-input" id="cfgGsToken" value="${escapeHtml(cfg.gsToken)}" placeholder="与 Apps Script 中保持一致" />
            </div>
            <div class="form-group" style="display:flex;align-items:flex-end;">
              <label class="switch-label" style="margin-bottom:8px;">
                <input type="checkbox" class="switch-input" id="cfgGsSyncTabs" ${cfg.gsSyncReadableSheets ? "checked" : ""}/>
                <span>双向写回原表格 (2026 / Asset / Bond)</span>
              </label>
            </div>
          </div>
          <div class="form-hint" style="margin-top:-6px;margin-bottom:12px;">
            双向同步说明：升级 Apps Script 到最新 <code>apps-script-cloud-sync.gs (v2)</code> 并选择「管理部署 → 新版本」后，HTML 修改会实时写回真实工作表，在 Google Sheet 手动改数后点下方「从原表格拉取」或刷新即可同步回来。
          </div>
        `,
        supabase: `
          <div class="form-group">
            <label class="form-label">Supabase Project URL</label>
            <input type="url" class="form-input" id="cfgSbUrl" value="${escapeHtml(cfg.sbUrl)}" placeholder="https://xxxxxxxx.supabase.co" />
          </div>
          <div class="form-group">
            <label class="form-label">Supabase Anon / Publishable Key</label>
            <input type="password" class="form-input" id="cfgSbKey" value="${escapeHtml(cfg.sbAnonKey)}" placeholder="eyJhbGciOi..." />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">数据表名 (Table)</label>
              <input type="text" class="form-input" id="cfgSbTable" value="${escapeHtml(cfg.sbTable)}" />
            </div>
            <div class="form-group">
              <label class="form-label">记录主键 ID</label>
              <input type="text" class="form-input" id="cfgSbRowId" value="${escapeHtml(cfg.sbRowId)}" />
            </div>
          </div>
          <details style="margin-bottom:14px;">
            <summary style="cursor:pointer;font-size:12px;font-weight:700;color:var(--accent);margin-bottom:8px;">查看建表 SQL 语句</summary>
            <div style="display:flex;justify-content:flex-end;margin-bottom:6px;">
              <button class="btn btn-sm btn-ghost" id="copySbSqlBtn" type="button">复制 SQL</button>
            </div>
            <div class="code-block">${escapeHtml(CloudEngine.SUPABASE_SQL_SNIPPET)}</div>
          </details>
        `,
        firebase: `
          <div class="form-group">
            <label class="form-label">Firebase Realtime Database URL</label>
            <input type="url" class="form-input" id="cfgFbUrl" value="${escapeHtml(cfg.fbUrl)}" placeholder="https://your-project-default-rtdb.asia-southeast1.firebasedatabase.app" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">存储路径</label>
              <input type="text" class="form-input" id="cfgFbPath" value="${escapeHtml(cfg.fbPath)}" />
            </div>
            <div class="form-group">
              <label class="form-label">Auth Token (可选)</label>
              <input type="password" class="form-input" id="cfgFbAuth" value="${escapeHtml(cfg.fbAuth)}" placeholder="可选认证令牌" />
            </div>
          </div>
        `,
        github_gist: `
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Private Gist ID</label>
              <input type="text" class="form-input" id="cfgGistId" value="${escapeHtml(cfg.gistId)}" placeholder="例如: 8a9b7c..." />
            </div>
            <div class="form-group">
              <label class="form-label">GitHub Personal Access Token (gist 权限)</label>
              <input type="password" class="form-input" id="cfgGistToken" value="${escapeHtml(cfg.gistToken)}" placeholder="ghp_..." />
            </div>
          </div>
        `
      };

      openModal({
        title: demoMode ? "演示模式与同步控制" : "云端联网储存与实时同步",
        wide: true,
        bodyHtml: `
          <!-- Demo Mode Privacy Switch -->
          <div class="demo-modal-card">
            <div style="min-width:0;flex:1;">
              <div style="font-size:13px;font-weight:800;color:#4c1d95;">
                演示 Demo 模式${demoMode ? " · 已开启" : ""}
              </div>
              <div style="font-size:11.5px;color:#5b21b6;margin-top:2px;">
                ${demoMode
                  ? "当前展示随机虚拟资产数据，真实账目、云端地址与密钥均已隐私隔离且不写入云端。"
                  : "开启后写入静态随机数据，隐藏个人真实资产、姓名与账户号，方便向他人展示。"}
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
              ${demoMode ? `<button class="btn btn-sm btn-ghost" id="regenDemoDataBtn" type="button">换一组数据</button>` : ""}
              <label class="switch-label" style="color:#4c1d95;font-weight:700;">
                <input type="checkbox" class="switch-input" id="demoModeToggle" ${demoMode ? "checked" : ""}/>
                <span>${demoMode ? "已开启" : "关闭"}</span>
              </label>
            </div>
          </div>

          ${demoMode ? `
            <div class="demo-privacy-shield">
              <div style="font-weight:700;color:var(--ink);margin-bottom:4px;">隐私保护生效中</div>
              <div>演示模式下已自动隐藏您的 Google Apps Script 地址、SYNC_TOKEN、IBKR 凭证、真实同步日志与云端读写操作，确保对外展示时不会泄露任何个人财务信息。</div>
              <div style="margin-top:10px;">
                <button class="btn btn-sm btn-primary" id="exitDemoFromModalBtn" type="button">关闭演示，恢复真实数据</button>
              </div>
            </div>
          ` : `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-radius:12px;background:var(--surface-subtle);border:1px solid var(--border);margin-bottom:14px;flex-wrap:wrap;">
            <div>
              <div style="font-size:13px;font-weight:700;color:var(--ink);">
                当前状态：${st.status === "synced" ? "已连接云端并同步" : st.status === "error" ? `同步失败 (${escapeHtml(st.lastError)})` : "本地离线缓存模式"}
              </div>
              <div style="font-size:11.5px;color:var(--ink-muted);">
                实时汇率：USD/HKD ${getFx().USDHKD.toFixed(4)} · USD/EUR ${getFx().USDEUR.toFixed(4)} · ${escapeHtml(getFx().updatedAt || "")}
              </div>
            </div>
            <button class="btn btn-sm btn-ghost" id="refreshLiveFxBtn" type="button">刷新联网实时汇率</button>
          </div>

          <div class="form-label">选择私有云端储存后端（财务隐私数据仅存您自己的云端账户）</div>
          <div class="provider-grid">
            ${[
              { id: "google_sheets", title: "Google Sheets 直连", badge: "推荐", desc: "直接存入您现有的 Financial Analysis 表格" },
              { id: "supabase", title: "Supabase 数据库", badge: "Postgres", desc: "REST API 实时读写云端 JSONB 记录" },
              { id: "firebase", title: "Firebase RTDB", badge: "Google", desc: "轻量级实时云端 JSON 数据库" },
              { id: "github_gist", title: "GitHub Private Gist", badge: "极简", desc: "私有 Gist 版本化云端加密备份" }
            ].map((p) => `
              <button type="button" class="provider-card ${cfg.provider === p.id ? "active" : ""}" data-pick-provider="${p.id}">
                <div class="provider-card-title">
                  <span>${p.title}</span>
                  <span class="tag ${p.id === "google_sheets" ? "tag-individual" : "tag-rating"}">${p.badge}</span>
                </div>
                <div class="provider-card-desc">${p.desc}</div>
              </button>
            `).join("")}
          </div>

          ${providerFields[cfg.provider] || ""}

          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap;">
            <label class="switch-label">
              <input type="checkbox" class="switch-input" id="cfgEnabled" ${cfg.enabled ? "checked" : ""}/>
              <span>启用云端联网储存</span>
            </label>
            <label class="switch-label">
              <input type="checkbox" class="switch-input" id="cfgAutoSync" ${cfg.autoSync ? "checked" : ""}/>
              <span>每次编辑后自动同步云端</span>
            </label>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;">
            <button class="btn btn-accent" id="cloudPushBtn" type="button">上传至云端 (双向写回)</button>
            <button class="btn btn-ghost" id="cloudPullBtn" type="button">拉取云端</button>
            ${cfg.provider === "google_sheets" ? `<button class="btn btn-ghost" id="cloudPullSheetBtn" type="button" title="直接读取 Google Sheet 2026/2025/Asset/Bond 真实工作表合并到 HTML">从原表格拉取最新</button>` : ""}
          </div>

          <!-- IBKR Flex Read-Only Portfolio Sync -->
          <details style="margin-bottom:14px;padding:10px 12px;border-radius:12px;background:var(--surface-subtle);border:1px solid var(--border);">
            <summary style="cursor:pointer;font-size:12.5px;font-weight:700;color:var(--ink);">IBKR 持仓同步 (Flex Web Service 只读直连)${cfg.ibkrServerManaged ? " · 已云端托管" : ""}</summary>
            <div style="margin-top:10px;">
              ${cfg.ibkrServerManaged ? `
                <div style="padding:8px 10px;border-radius:8px;background:var(--emerald-soft);color:#065f46;font-size:11.5px;font-weight:600;margin-bottom:10px;">
                  ✓ IBKR Flex Token 与 Query ID 已安全托管在您的私有 Google Apps Script 云端（不存公开代码库），任意新设备仅需输入 1 个 SYNC_TOKEN 即可自动连接。如需更换 Token，在下方填入后点击「保存设置」即可覆盖更新。
                </div>
              ` : `
                <div class="form-hint" style="margin-top:0;margin-bottom:10px;">
                  填入后点击「保存设置」或「一键拉取」，会自动安全托管到您的私有 Apps Script 云端属性中，后续新设备无需再填。
                </div>
              `}
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">IBKR Flex Token${cfg.ibkrServerManaged && !cfg.ibkrToken ? "（已云端托管，留空保持不变）" : ""}</label>
                  <input type="password" class="form-input" id="cfgIbkrToken" value="${escapeHtml(cfg.ibkrToken || "")}" placeholder="${cfg.ibkrServerManaged ? "已云端安全托管（如需更新再填）" : "24位数字 Token"}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Flex Query ID（多账户用逗号分隔）</label>
                  <input type="text" class="form-input num" id="cfgIbkrQueryIds" value="${escapeHtml(cfg.ibkrQueryIds || "")}" placeholder="${cfg.ibkrServerManaged ? "已云端安全托管（如需更新再填）" : "例如: 1029384,1029385"}" />
                </div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <button class="btn btn-sm btn-primary" id="syncIbkrNowBtn" type="button">一键拉取 IBKR 持仓并更新市值</button>
                ${state.ibkrLastReport ? `<button class="btn btn-sm btn-ghost" id="cloudOpenIbkrBdBtn" type="button">查看净值构成明细</button>` : ""}
              </div>
              ${state.ibkrLastReport ? `
                <div style="margin-top:10px;padding:8px 10px;border-radius:8px;background:#fff;border:1px solid var(--border);font-size:11.5px;">
                  <div style="font-weight:700;color:var(--ink);margin-bottom:4px;">
                    最近同步：${escapeHtml(state.ibkrLastReport.asOfDate)} · 账户 [${escapeHtml((state.ibkrLastReport.accounts || []).join(", "))}] · 匹配债券 ${state.ibkrLastReport.matchedCount} / ${state.bonds.length} 支
                  </div>
                  <div class="num" style="color:var(--ink-secondary);">
                    总净值 $${fmtPlain(state.ibkrLastReport.totalNavUsd, 2)} · 债券 $${fmtPlain(state.ibkrLastReport.totalBondUsd, 2)} · 股票 $${fmtPlain(state.ibkrLastReport.totalStockUsd || 0, 2)} · 现金 $${fmtPlain(state.ibkrLastReport.totalCashUsd || 0, 2)} · 应计利息 $${fmtPlain(state.ibkrLastReport.totalInterestAccrualsUsd || 0, 2)}
                  </div>
                  ${Array.isArray(state.ibkrLastReport.accountNavs) && state.ibkrLastReport.accountNavs.length ? `
                    <div class="num" style="margin-top:3px;color:var(--ink-muted);">
                      分账户：${state.ibkrLastReport.accountNavs.map((a) => `${escapeHtml(a.accountId)} $${fmtPlain(a.navUsd, 0)} (${escapeHtml(a.navSource)})`).join(" · ")}
                    </div>
                  ` : ""}
                  ${state.ibkrLastReport.unmatched && state.ibkrLastReport.unmatched.length ? `
                    <div style="margin-top:4px;color:var(--gold);">
                      未匹配债券 (${state.ibkrLastReport.unmatched.length})：${escapeHtml(state.ibkrLastReport.unmatched.join("；"))}
                    </div>
                  ` : `<div style="margin-top:3px;color:var(--emerald);">全部 IBKR 债券持仓已成功匹配（Flex 为前一日收盘官方估值，盘中实时价会有少量点差）。</div>`}
                </div>
              ` : ""}
            </div>
          </details>

          <!-- Native Mobile App (PWA) Install Guide -->
          <div style="padding:10px 12px;border-radius:12px;background:var(--accent-soft);border:1px solid rgba(37,99,235,0.16);margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <div style="min-width:0;flex:1;">
              <div style="font-size:12.5px;font-weight:700;color:#1e3a8a;">添加到手机主屏幕（原生 App 体验）</div>
              <div style="font-size:11px;color:#1e40af;margin-top:2px;">
                iPhone：Safari 打开网址 → 底部「分享」→「添加到主屏幕」；Android：Chrome 右上角「安装应用」。支持离线缓存与全屏沉浸式使用。
              </div>
            </div>
            ${deferredPwaPrompt ? `<button class="btn btn-sm btn-accent" id="installPwaBtn" type="button">立即安装 App</button>` : ""}
          </div>

          <div style="padding-top:12px;border-top:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <span style="font-size:12px;font-weight:700;color:var(--ink-secondary);">安全锁定与备份</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn btn-sm btn-ghost" id="lockDeviceBtn" type="button">锁定本设备</button>
              <button class="btn btn-sm btn-ghost" id="exportJsonBtn" type="button">导出 JSON</button>
              <label class="btn btn-sm btn-ghost" style="cursor:pointer;">
                导入 JSON
                <input type="file" id="importJsonInput" accept=".json" style="display:none;"/>
              </label>
              <button class="btn btn-sm btn-danger" id="resetSheetDataBtn" type="button">清空本地缓存</button>
            </div>
          </div>

          ${logs.length ? `
            <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);">
              <div style="font-size:11.5px;font-weight:700;color:var(--ink-muted);margin-bottom:6px;">最近同步日志</div>
              <div style="max-height:110px;overflow-y:auto;font-size:11.5px;display:flex;flex-direction:column;gap:4px;">
                ${logs.slice(0, 8).map((l) => `
                  <div style="color:${l.type === "err" ? "var(--rose)" : "var(--ink-secondary)"};">
                    <span class="num" style="color:var(--ink-faint);margin-right:6px;">[${escapeHtml(l.time)}]</span>
                    ${escapeHtml(l.message)}
                  </div>
                `).join("")}
              </div>
            </div>
          ` : ""}
          `}
        `,
        footerHtml: demoMode ? `
          <button class="btn btn-primary" id="cloudCloseBtn">完成</button>
        ` : `
          <button class="btn btn-ghost" id="cloudCloseBtn">关闭</button>
          <button class="btn btn-primary" id="cloudSaveOnlyBtn">保存设置</button>
        `,
        onMount: () => {
          const demoToggle = document.getElementById("demoModeToggle");
          if (demoToggle) {
            demoToggle.addEventListener("change", (e) => {
              setDemoMode(e.target.checked);
              renderCloudModalContent();
            });
          }
          const regenBtn = document.getElementById("regenDemoDataBtn");
          if (regenBtn) {
            regenBtn.addEventListener("click", () => {
              setDemoMode(true, { regenerate: true });
              renderCloudModalContent();
            });
          }
          const exitDemoBtn = document.getElementById("exitDemoFromModalBtn");
          if (exitDemoBtn) {
            exitDemoBtn.addEventListener("click", () => {
              setDemoMode(false);
              closeModal();
            });
          }
          if (demoMode) {
            document.getElementById("cloudCloseBtn").addEventListener("click", closeModal);
            return;
          }

          function readFormIntoCfg() {
            cfg.enabled = document.getElementById("cfgEnabled").checked;
            cfg.autoSync = document.getElementById("cfgAutoSync").checked;
            if (cfg.provider === "google_sheets") {
              cfg.gsEndpoint = document.getElementById("cfgGsEndpoint").value.trim();
              cfg.gsToken = document.getElementById("cfgGsToken").value.trim();
              cfg.gsSyncReadableSheets = document.getElementById("cfgGsSyncTabs").checked;
            } else if (cfg.provider === "supabase") {
              cfg.sbUrl = document.getElementById("cfgSbUrl").value.trim();
              cfg.sbAnonKey = document.getElementById("cfgSbKey").value.trim();
              cfg.sbTable = document.getElementById("cfgSbTable").value.trim() || "financial_snapshots";
              cfg.sbRowId = document.getElementById("cfgSbRowId").value.trim() || "primary_portfolio";
            } else if (cfg.provider === "firebase") {
              cfg.fbUrl = document.getElementById("cfgFbUrl").value.trim();
              cfg.fbPath = document.getElementById("cfgFbPath").value.trim() || "financial_analysis";
              cfg.fbAuth = document.getElementById("cfgFbAuth").value.trim();
            } else if (cfg.provider === "github_gist") {
              cfg.gistId = document.getElementById("cfgGistId").value.trim();
              cfg.gistToken = document.getElementById("cfgGistToken").value.trim();
            }
            const ibTok = document.getElementById("cfgIbkrToken");
            const ibQid = document.getElementById("cfgIbkrQueryIds");
            if (ibTok) cfg.ibkrToken = ibTok.value.trim();
            if (ibQid) cfg.ibkrQueryIds = ibQid.value.trim();
            return CloudEngine.saveConfig(cfg);
          }

          document.querySelectorAll("[data-pick-provider]").forEach((btn) => {
            btn.addEventListener("click", () => {
              readFormIntoCfg();
              cfg.provider = btn.dataset.pickProvider;
              CloudEngine.saveConfig(cfg);
              renderCloudModalContent();
            });
          });

          const copyGs = document.getElementById("copyGsCodeBtn");
          if (copyGs) copyGs.addEventListener("click", () => {
            navigator.clipboard.writeText(CloudEngine.APPS_SCRIPT_SNIPPET)
              .then(() => showToast("已复制 Apps Script 代码", "success"))
              .catch(() => showToast("请手动选中代码复制", "error"));
          });

          const copySql = document.getElementById("copySbSqlBtn");
          if (copySql) copySql.addEventListener("click", () => {
            navigator.clipboard.writeText(CloudEngine.SUPABASE_SQL_SNIPPET)
              .then(() => showToast("已复制 Supabase SQL", "success"))
              .catch(() => showToast("请手动选中复制", "error"));
          });

          document.getElementById("refreshLiveFxBtn").addEventListener("click", async () => {
            try {
              const btn = document.getElementById("refreshLiveFxBtn");
              btn.textContent = "更新中...";
              btn.disabled = true;
              const liveFx = await CloudEngine.fetchLiveFxRates();
              state.fx = liveFx;
              commitState(`汇率已更新: USD/HKD ${liveFx.USDHKD.toFixed(4)}`);
              renderCloudModalContent();
            } catch (err) {
              showToast(`汇率更新失败: ${err.message}`, "error");
              renderCloudModalContent();
            }
          });

          document.getElementById("cloudPushBtn").addEventListener("click", async () => {
            cfg.enabled = true;
            document.getElementById("cfgEnabled").checked = true;
            const saved = readFormIntoCfg();
            try {
              await CloudEngine.pushToCloud(state, saved);
              showToast("已成功同步至云端！", "success");
              renderCloudModalContent();
            } catch (err) {
              showToast(err.message, "error");
              renderCloudModalContent();
            }
          });

          document.getElementById("cloudPullBtn").addEventListener("click", async () => {
            const saved = readFormIntoCfg();
            try {
              const remote = await CloudEngine.pullFromCloud(saved, "smart");
              if (remote && remote.flow && remote.asset && remote.bonds) {
                const applied = applyRemoteStatePreservingIbkr(remote);
                if (applied) showToast("已拉取云端数据（IBKR 实时项保持接口直连）", "success");
              } else {
                showToast("云端尚无数据，可先点击上传初始化", "");
              }
              renderCloudModalContent();
            } catch (err) {
              showToast(err.message, "error");
              renderCloudModalContent();
            }
          });

          const pullSheetBtn = document.getElementById("cloudPullSheetBtn");
          if (pullSheetBtn) {
            pullSheetBtn.addEventListener("click", async () => {
              const saved = readFormIntoCfg();
              try {
                const remote = await CloudEngine.pullFromCloud(saved, "from_sheet");
                if (remote && remote.flow && remote.asset && remote.bonds) {
                  const applied = applyRemoteStatePreservingIbkr(remote);
                  if (applied) {
                    showToast("已从 Google Sheet 合并非 IBKR 账目，IBKR 将直连接口刷新", "success");
                    if (isIbkrConfigured()) {
                      await syncIbkrLive({ silent: true, writeBackToSheet: false });
                    }
                  }
                }
                renderCloudModalContent();
              } catch (err) {
                showToast(err.message, "error");
                renderCloudModalContent();
              }
            });
          }

          const syncIbkrBtn = document.getElementById("syncIbkrNowBtn");
          if (syncIbkrBtn) {
            syncIbkrBtn.addEventListener("click", async () => {
              readFormIntoCfg();
              syncIbkrBtn.disabled = true;
              syncIbkrBtn.textContent = "正在连接 IBKR Flex...";
              await syncIbkrLive({ silent: false, writeBackToSheet: true });
              renderCloudModalContent();
            });
          }
          const openBdBtn = document.getElementById("cloudOpenIbkrBdBtn");
          if (openBdBtn) {
            openBdBtn.addEventListener("click", openIbkrBreakdownModal);
          }

          const lockBtn = document.getElementById("lockDeviceBtn");
          if (lockBtn) {
            lockBtn.addEventListener("click", () => {
              if (confirm("锁定后下次打开本设备需重新输入访问密钥，确定锁定吗？")) {
                WealthAuth.lockDevice();
              }
            });
          }

          const installBtn = document.getElementById("installPwaBtn");
          if (installBtn && deferredPwaPrompt) {
            installBtn.addEventListener("click", async () => {
              deferredPwaPrompt.prompt();
              await deferredPwaPrompt.userChoice;
              deferredPwaPrompt = null;
              renderCloudModalContent();
            });
          }

          document.getElementById("exportJsonBtn").addEventListener("click", () => {
            const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `financial-analysis-backup-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
            showToast("已导出 JSON 备份文件", "success");
          });

          document.getElementById("importJsonInput").addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              try {
                const parsed = JSON.parse(reader.result);
                if (!parsed.flow || !parsed.asset || !parsed.bonds) {
                  throw new Error("备份文件结构无效");
                }
                state = parsed;
                commitState("已成功导入 JSON 数据");
                closeModal();
              } catch (err) {
                showToast(`导入失败: ${err.message}`, "error");
              }
            };
            reader.readAsText(file);
          });

          document.getElementById("resetSheetDataBtn").addEventListener("click", () => {
            if (!confirm("确定重置为最初从 Google Sheet 导入的基准数据吗？未同步的本地修改将被覆盖。")) return;
            state = CloudEngine.resetLocalData();
            ui.flowYear = state.flow.yearsOrder[0];
            ui.flowMonthIdx = state.flow.years[ui.flowYear].months.length - 1;
            renderAll();
            showToast("已恢复原表格初始数据", "success");
            closeModal();
          });

          document.getElementById("cloudCloseBtn").addEventListener("click", closeModal);
          document.getElementById("cloudSaveOnlyBtn").addEventListener("click", async () => {
            const saved = readFormIntoCfg();
            if (saved.provider === "google_sheets" && saved.gsEndpoint && saved.gsToken && saved.ibkrToken && saved.ibkrQueryIds) {
              try {
                await CloudEngine.saveIbkrConfigToServer(saved);
                closeModal();
                showToast("云端设置已保存，IBKR 凭证已托管至私有云端", "success");
                return;
              } catch {
                // Fallback to local save toast if Apps Script hasn't been upgraded yet
              }
            }
            closeModal();
            showToast("云端储存设置已保存", "success");
          });
        }
      });
    }

    renderCloudModalContent();
  }

  // =========================================================================
  // Global Shell Wiring & Render Orchestration
  // =========================================================================
  function switchTab(tab, opts = {}) {
    const { restoreScroll = false, instant = false } = opts;
    if (!restoreScroll) {
      ui.scrollByTab[ui.activeTab] = getCurrentScrollY();
    }
    ui.activeTab = ["flow", "asset", "bond"].includes(tab) ? tab : "flow";
    document.querySelectorAll(".tab-panel").forEach((el) => el.classList.remove("active"));
    const panel = document.getElementById(`panel-${ui.activeTab}`);
    if (panel) panel.classList.add("active");
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === ui.activeTab);
    });
    const targetY = restoreScroll ? (ui.scrollByTab[ui.activeTab] || 0) : (ui.scrollByTab[ui.activeTab] || 0);
    requestAnimationFrame(() => applyScrollY(targetY, instant || restoreScroll));
    saveViewState();
  }

  function renderHeader() {
    const fx = getFx();
    document.getElementById("fxRateCaption").textContent =
      `USD/HKD ${fx.USDHKD.toFixed(4)}`;
    document.querySelectorAll(".currency-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.currency === state.settings.displayCurrency);
    });
    updateCloudStatusPill();
  }

  function renderNewDeviceBanner() {
    const el = document.getElementById("newDeviceBanner");
    if (!el) return;
    if (demoMode) {
      el.innerHTML = `
        <div class="demo-top-banner">
          <div style="font-size:12px;font-weight:700;color:#5b21b6;">
            演示 Demo 模式 · 虚拟随机数据（不写入云端）
          </div>
          <div style="display:flex;gap:6px;flex-shrink:0;">
            <button class="btn btn-sm btn-ghost" id="bannerRegenDemoBtn" type="button">随机换数</button>
            <button class="btn btn-sm btn-primary" id="bannerExitDemoBtn" type="button">退出演示</button>
          </div>
        </div>
      `;
      const rg = document.getElementById("bannerRegenDemoBtn");
      if (rg) rg.addEventListener("click", () => setDemoMode(true, { regenerate: true }));
      const ex = document.getElementById("bannerExitDemoBtn");
      if (ex) ex.addEventListener("click", () => setDemoMode(false));
      return;
    }
    const cfg = CloudEngine.loadConfig();
    const isEmptyPortfolio = (!state.bonds || state.bonds.length === 0) && !CloudEngine.isConfigured(cfg);
    if (!isEmptyPortfolio) {
      el.innerHTML = "";
      return;
    }
    el.innerHTML = `
      <div class="new-device-banner">
        <div>
          <div style="font-size:13px;font-weight:700;color:#1e3a8a;">新设备已通过密钥校验 · 请连接您的私有云端数据</div>
          <div style="font-size:11.5px;color:#1e40af;margin-top:2px;">为保护隐私，代码库不含个人财务数据。填入您的 Google Apps Script 链接、SYNC_TOKEN 及 IBKR 密钥即可一键恢复全部实时账目。</div>
        </div>
        <button class="btn btn-sm btn-accent" id="bannerConnectCloudBtn">立即配置云端连接</button>
      </div>
    `;
    const btn = document.getElementById("bannerConnectCloudBtn");
    if (btn) btn.addEventListener("click", openCloudModal);
  }

  let hasRestoredInitialScroll = false;

  function renderAll() {
    const keepY = hasRestoredInitialScroll ? getCurrentScrollY() : (ui.scrollByTab[ui.activeTab] || 0);
    renderHeader();
    renderNewDeviceBanner();
    renderFlow();
    renderAsset();
    renderBond();
    saveViewState();
    if (keepY > 0) {
      requestAnimationFrame(() => applyScrollY(keepY, true));
    }
  }

  function bootApp() {
    // Bottom nav clicks
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // Currency switcher
    document.querySelectorAll(".currency-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.settings.displayCurrency = btn.dataset.currency;
        commitState();
      });
    });

    // Cloud status button
    document.getElementById("cloudStatusBtn").addEventListener("click", openCloudModal);

    // Mobile preview toggle
    document.getElementById("mobilePreviewToggle").addEventListener("click", () => {
      ui.mobilePreview = !ui.mobilePreview;
      document.body.classList.toggle("mobile-preview", ui.mobilePreview);
      document.getElementById("mobilePreviewToggle").classList.toggle("active", ui.mobilePreview);
    });

    // Track scroll position continuously so reopening always lands exactly where user left off
    let scrollSaveTimer = null;
    function recordScroll() {
      if (!hasRestoredInitialScroll) return;
      ui.scrollByTab[ui.activeTab] = getCurrentScrollY();
      clearTimeout(scrollSaveTimer);
      scrollSaveTimer = setTimeout(saveViewState, 100);
    }
    window.addEventListener("scroll", recordScroll, { passive: true });
    const mainScrollEl = document.querySelector(".main-content");
    if (mainScrollEl) mainScrollEl.addEventListener("scroll", recordScroll, { passive: true });
    const persistNow = () => {
      ui.scrollByTab[ui.activeTab] = getCurrentScrollY();
      saveViewState();
    };
    window.addEventListener("pagehide", persistNow);
    window.addEventListener("beforeunload", persistNow);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") persistNow();
    });

    // Re-render responsive compact labels smoothly on orientation/viewport change
    let resizeTimer = null;
    let lastWasMob = window.innerWidth <= 560;
    window.addEventListener("resize", () => {
      const nowMob = window.innerWidth <= 560;
      if (nowMob !== lastWasMob) {
        lastWasMob = nowMob;
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(renderAll, 150);
      }
    });

    // Initial render & restore exact last tab + scroll position
    renderAll();
    switchTab(ui.activeTab, { restoreScroll: true, instant: true });
    setTimeout(() => {
      applyScrollY(ui.scrollByTab[ui.activeTab] || 0, true);
      hasRestoredInitialScroll = true;
    }, 60);

    // Startup sync: 0) online SYNC_TOKEN revocation & IBKR托管 check, 1) auto-upload local IBKR creds to Apps Script, 2) pull cloud state, 3) auto-refresh IBKR
    (async function initCloudAndIbkrOnBoot() {
      const bootToken = demoSessionToken;
      const authCheck = await WealthAuth.revalidateTokenOnline();
      if (authCheck && authCheck.revoked) return;
      if (demoMode || bootToken !== demoSessionToken) return; // Never overwrite Demo view or touch cloud while Demo Mode is active
      await refreshRealDataFromCloud({ silent: true, allowSheetWriteBack: true });
    })();
  }

  // Gate entire app behind one-time per-device access token verification
  WealthAuth.ensureUnlocked(bootApp);
})();
