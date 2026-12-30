/**
 * WealthFlow · Financial Analysis 双向云端同步 + IBKR Flex 持仓同步后端 (v2)
 * =========================================================================
 * 核心能力：
 * 1. 双向同步 (HTML <-> Google Sheets):
 *    - HTML 修改保存时：写入 _CloudAppState（无损保留子卡分项与偏好）+ 自动同步写回
 *      真实工作表（2026 / 2025 / 新年份、Asset、Bond），保留公式与结构！
 *    - Google Sheet 手动修改时：自动记录修改时间，HTML 刷新或点击「从原表格同步」即可
 *      直接读取 2026/2025/Asset/Bond 最新数值并智能合并到页面！
 * 2. IBKR Flex Web Service 直连（可选，只读安全）：
 *    - 输入 IBKR Flex Token & Query ID，一键拉取 IBKR 债券/股票持仓与账户净值！
 *
 * 升级部署步骤（保留原 URL 不变）：
 * 1. 打开原表格 -> 扩展程序 -> Apps Script -> 替换为本文件全部代码
 * 2. 确认 SYNC_TOKEN 与 HTML 中的密钥一致
 * 3. 点击右上角「部署」->「管理部署」-> 点铅笔编辑 -> 版本选择「新版本」->「部署」
 * 4. （可选）如需自动检测表格手动修改：在左侧「触发器」为 onSheetEdit 添加「编辑时」触发器
 */

const SYNC_TOKEN = "change-me-secret-2026"; // 请修改为您的私有密钥（新设备只需输入这 1 个密钥即可全部激活）
const IBKR_FLEX_TOKEN = "";                 // 可选：填在您私有的 Apps Script 内，或由已配置设备自动托管到 ScriptProperties（绝不提交到 GitHub）
const IBKR_QUERY_IDS = "";                  // 可选：多账户用逗号分隔，例如 "1029384,1029385"
const STATE_SHEET = "_CloudAppState";
const CHUNK_SIZE = 45000;

function getIbkrServerCreds_() {
  const sp = PropertiesService.getScriptProperties();
  const token = String(IBKR_FLEX_TOKEN || sp.getProperty("IBKR_FLEX_TOKEN") || "").trim();
  const queryIds = String(IBKR_QUERY_IDS || sp.getProperty("IBKR_QUERY_IDS") || "").trim();
  const count = queryIds ? queryIds.split(/[,，\s]+/).filter(Boolean).length : 0;
  return { token: token, queryIds: queryIds, configured: Boolean(token && queryIds), queryCount: count };
}

/**
 * 首次开启 IBKR 同步前，在 Apps Script 编辑器顶部选中本函数并点击一次「运行 (Run)」，
 * 按提示完成 Google「连接到外部服务 (script.external_request)」授权弹窗，然后重新部署新版本即可！
 */
function authorizeExternalRequest() {
  const res = UrlFetchApp.fetch("https://ndcdyn.interactivebrokers.com", { muteHttpExceptions: true });
  Logger.log("External request authorized! HTTP status: " + res.getResponseCode());
}

function getOrCreateStateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(STATE_SHEET);
  if (!sh) {
    sh = ss.insertSheet(STATE_SHEET);
    sh.getRange("A1:C1").setValues([["updatedAt", "chunkIndex", "chunkPayload"]]);
    sh.setFrozenRows(1);
  }
  return sh;
}

function verifyToken_(token) {
  if (!SYNC_TOKEN) return true;
  return String(token || "") === String(SYNC_TOKEN);
}

/**
 * Simple onEdit trigger: records timestamp whenever you manually edit real tabs in Google Sheets.
 */
function onEdit(e) {
  try {
    if (!e || !e.range) return;
    const name = e.range.getSheet().getName();
    if (name === STATE_SHEET) return;
    PropertiesService.getDocumentProperties().setProperty("SHEET_LAST_EDIT_ISO", new Date().toISOString());
  } catch (err) {}
}

function onSheetEdit(e) {
  onEdit(e);
}

// =========================================================================
// HTTP GET: Load data (Smart Bidirectional Merge or Force Read from Sheets)
// =========================================================================
function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    if (!verifyToken_(params.token)) {
      return jsonOut_({ ok: false, error: "Invalid sync token (密钥校验失败)" });
    }
    // Lightweight fast token verification endpoint for new device unlock & online revocation check
    if (params.action === "verify") {
      const ibkr = getIbkrServerCreds_();
      return jsonOut_({
        ok: true,
        valid: true,
        ibkrManaged: ibkr.configured,
        ibkrQueryCount: ibkr.queryCount,
        serverTime: new Date().toISOString()
      });
    }
    const mode = params.mode || "smart"; // smart | from_sheet | state_only
    const baseState = readCloudState_();
    const props = PropertiesService.getDocumentProperties();
    const sheetEditedIso = props.getProperty("SHEET_LAST_EDIT_ISO") || "";
    const appSavedIso = (baseState && baseState.updatedAt) || "";

    const shouldMergeSheet =
      mode === "from_sheet" ||
      !baseState ||
      (mode === "smart" && sheetEditedIso && (!appSavedIso || sheetEditedIso > appSavedIso));

    let resultData = baseState;
    let source = "cloud_state";

    if (shouldMergeSheet) {
      resultData = mergeFromReadableSheets_(baseState);
      if (resultData) {
        resultData.updatedAt = sheetEditedIso || new Date().toISOString();
        writeCloudState_(resultData);
        source = "google_sheets_merged";
      }
    }

    return jsonOut_({
      ok: true,
      source: source,
      sheetLastEditAt: sheetEditedIso,
      updatedAt: resultData ? resultData.updatedAt : null,
      data: resultData
    });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

// =========================================================================
// HTTP POST: Save data (Bidirectional Write) OR Sync IBKR Flex
// =========================================================================
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const raw = (e && e.postData && e.postData.contents) || "{}";
    const body = JSON.parse(raw);

    if (!verifyToken_(body.token)) {
      return jsonOut_({ ok: false, error: "Invalid sync token (密钥校验失败)" });
    }

    if (body.action === "save_ibkr_config") {
      const sp = PropertiesService.getScriptProperties();
      const newTok = String(body.ibkrToken || "").trim();
      const newQids = String(body.ibkrQueryIds || "").trim();
      if (newTok) sp.setProperty("IBKR_FLEX_TOKEN", newTok);
      if (newQids) sp.setProperty("IBKR_QUERY_IDS", newQids);
      const ibkr = getIbkrServerCreds_();
      return jsonOut_({ ok: true, ibkrManaged: ibkr.configured, ibkrQueryCount: ibkr.queryCount });
    }

    if (body.action === "sync_ibkr") {
      const serverCreds = getIbkrServerCreds_();
      const providedTok = String(body.ibkrToken || "").trim();
      const providedQids = String(body.ibkrQueryIds || "").trim();
      const effTok = providedTok || serverCreds.token;
      const effQids = providedQids || serverCreds.queryIds;
      // Auto-persist IBKR credentials privately into Apps Script ScriptProperties so future new devices need only SYNC_TOKEN
      if (providedTok && providedQids && !serverCreds.configured) {
        const sp = PropertiesService.getScriptProperties();
        sp.setProperty("IBKR_FLEX_TOKEN", providedTok);
        sp.setProperty("IBKR_QUERY_IDS", providedQids);
      }
      return jsonOut_(syncIbkrFlex_(effTok, effQids));
    }

    if (!body.data) {
      return jsonOut_({ ok: false, error: "Missing data payload" });
    }

    const data = body.data;
    const isDemo = Boolean(
      data && (
        data.__isDemo ||
        (data.fx && data.fx.source === "Demo FX") ||
        (data.ibkrAccountTypeMap && (data.ibkrAccountTypeMap.U000DEMO1 || data.ibkrAccountTypeMap.U000DEMO2)) ||
        (data.asset && Array.isArray(data.asset.inflows) && data.asset.inflows.some(function (x) { return x && String(x.id || "").indexOf("demo_inf_") === 0; }))
      )
    );
    if (isDemo) {
      return jsonOut_({ ok: false, error: "Rejected: Demo mode payload cannot overwrite cloud data" });
    }
    const nowIso = data.updatedAt || new Date().toISOString();
    data.updatedAt = nowIso;

    // 1. Save full lossless JSON state
    const writeMeta = writeCloudState_(data);

    // 2. Sync back to human-readable sheets (2026, 2025, new years, Asset, Bond)
    let syncedTabs = [];
    if (body.syncReadableSheets !== false) {
      syncedTabs = writeToReadableSheets_(data);
    }

    // Record our own save timestamp so it isn't mistaken for an external sheet edit
    const props = PropertiesService.getDocumentProperties();
    props.setProperty("APP_LAST_WRITE_ISO", nowIso);
    props.setProperty("SHEET_LAST_EDIT_ISO", "");

    return jsonOut_({
      ok: true,
      updatedAt: nowIso,
      chunks: writeMeta.chunks,
      bytes: writeMeta.bytes,
      syncedTabs: syncedTabs
    });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}

// =========================================================================
// _CloudAppState Chunk Storage
// =========================================================================
function readCloudState_() {
  const sh = getOrCreateStateSheet_();
  const lastRow = sh.getLastRow();
  if (lastRow < 2) return null;
  const chunks = sh.getRange(2, 3, lastRow - 1, 1).getValues().map(function (r) {
    return String(r[0] || "");
  }).join("");
  return chunks ? JSON.parse(chunks) : null;
}

function writeCloudState_(data) {
  const jsonStr = JSON.stringify(data);
  const sh = getOrCreateStateSheet_();
  sh.clearContents();
  sh.getRange("A1:C1").setValues([["updatedAt", "chunkIndex", "chunkPayload"]]);
  const rows = [];
  let idx = 0;
  for (let i = 0; i < jsonStr.length; i += CHUNK_SIZE) {
    rows.push([idx === 0 ? (data.updatedAt || new Date().toISOString()) : "", idx, jsonStr.slice(i, i + CHUNK_SIZE)]);
    idx += 1;
  }
  if (rows.length) {
    sh.getRange(2, 1, rows.length, 3).setValues(rows);
  }
  return { chunks: rows.length, bytes: jsonStr.length };
}

// =========================================================================
// Bidirectional Direction 1: Write HTML Data -> Real Google Sheet Tabs
// =========================================================================
function colToLetter_(col) {
  let temp = "";
  let letter = "";
  while (col > 0) {
    temp = (col - 1) % 26;
    letter = String.fromCharCode(temp + 65) + letter;
    col = (col - temp - 1) / 26;
  }
  return letter;
}

function formatSheetFormula_(expr) {
  if (!expr) return null;
  let cleaned = String(expr).trim().replace(/^=/, "");
  cleaned = cleaned
    .replace(/USDHKD/gi, 'GOOGLEFINANCE("CURRENCY:USDHKD")')
    .replace(/USDEUR/gi, 'GOOGLEFINANCE("CURRENCY:USDEUR")')
    .replace(/CNHHKD/gi, 'GOOGLEFINANCE("CURRENCY:CNHHKD")');
  return "=" + cleaned;
}

function writeToReadableSheets_(data) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const synced = [];

  // ---- 1. Flow Year Tabs (e.g. 2026, 2025, 2027...) ----
  if (data.flow && data.flow.years) {
    const years = Object.keys(data.flow.years);
    years.forEach(function (yrKey) {
      const yr = data.flow.years[yrKey];
      if (!yr || !yr.months) return;
      let sh = ss.getSheetByName(yrKey);
      if (!sh) {
        sh = ss.insertSheet(yrKey, 0);
      }
      syncFlowYearSheet_(sh, yr);
      synced.push(yrKey);
    });
  }

  // ---- 2. Bond Tab: Driven directly by IBKR Flex API (cached in _CloudAppState, no longer coupled to Excel Bond sheet) ----

  // ---- 3. Asset Tab (Inflows, Yearly Summary, Bond MVs & Holdings) ----
  if (data.asset) {
    const assetSh = ss.getSheetByName("Asset");
    if (assetSh) {
      syncAssetSheet_(assetSh, data.asset, data.bonds || []);
      synced.push("Asset");
    }
  }

  return synced;
}

function syncFlowYearSheet_(sh, yr) {
  const mCount = yr.months.length;
  const rows = [];
  const notesMap = []; // { row, col, note }

  // Row 1: Header
  rows.push([""].concat(yr.months));

  // Bank/Broker rows (row index 2 .. 1+bankAccounts.length)
  const bankStartRow = 2;
  yr.bankAccounts.forEach(function (acct) {
    const row = [acct.name];
    const arr = (yr.balances && yr.balances[acct.id]) || [];
    for (let i = 0; i < mCount; i++) {
      const f = yr.balanceFormulas && yr.balanceFormulas[acct.id + ":" + i];
      const v = Number(arr[i]) || 0;
      if (f) row.push(formatSheetFormula_(f));
      else row.push(v === 0 ? "" : v);
    }
    rows.push(row);
  });
  const bankEndRow = bankStartRow + yr.bankAccounts.length - 1;

  // Total cash row
  const totalRow = ["总额"];
  for (let i = 0; i < mCount; i++) {
    const colL = colToLetter_(i + 2);
    totalRow.push("=SUM(" + colL + bankStartRow + ":" + colL + bankEndRow + ")");
  }
  rows.push(totalRow);

  // Blank spacer
  rows.push(new Array(mCount + 1).fill(""));

  // Comment row
  const cmtRow = ["Comment"];
  for (let i = 0; i < mCount; i++) {
    cmtRow.push((yr.comments && yr.comments[i]) || "");
  }
  rows.push(cmtRow);

  // Blank spacer
  rows.push(new Array(mCount + 1).fill(""));

  // Credit cards header/total row
  const ccStartRow = rows.length + 2; // 1-based row after ccTotalRow
  const ccEndRow = ccStartRow + yr.creditCards.length - 1;
  const ccTotalRow = ["信用卡"];
  for (let i = 0; i < mCount; i++) {
    const colL = colToLetter_(i + 2);
    ccTotalRow.push("=SUM(" + colL + ccStartRow + ":" + colL + ccEndRow + ")");
  }
  rows.push(ccTotalRow);

  // Credit card rows
  yr.creditCards.forEach(function (cc, ccIdx) {
    const row = [cc.name];
    const arr = (yr.cardBills && yr.cardBills[cc.id]) || [];
    for (let i = 0; i < mCount; i++) {
      const key = cc.id + ":" + i;
      const f = yr.cardFormulas && yr.cardFormulas[key];
      const subs = yr.cardSubItems && yr.cardSubItems[key];
      const v = Number(arr[i]) || 0;
      if (f) row.push(formatSheetFormula_(f));
      else row.push(v === 0 ? 0 : v);

      if (subs && subs.length) {
        const noteText = subs.map(function (s) {
          if (s.currency && s.currency !== "HKD" && s.origAmount != null) {
            return s.name + ": " + s.origAmount + " " + s.currency + " (HK$" + s.amount + ")";
          }
          return s.name + ": " + s.amount;
        }).join("\n");
        notesMap.push({ r: ccStartRow + ccIdx, c: i + 2, note: noteText });
      }
    }
    rows.push(row);
  });

  // Clear only the Flow table area (preserve anything far below if present)
  const existingRows = Math.max(sh.getLastRow(), rows.length);
  const existingCols = Math.max(sh.getLastColumn(), mCount + 1);
  if (existingRows > 0 && existingCols > 0) {
    const clearRows = Math.min(existingRows, Math.max(rows.length + 4, 30));
    sh.getRange(1, 1, clearRows, existingCols).clearContent().clearNote();
  }
  sh.getRange(1, 1, rows.length, mCount + 1).setValues(rows);
  notesMap.forEach(function (n) {
    sh.getRange(n.r, n.c).setNote(n.note);
  });
}

function syncBondSheet_(sh, bonds) {
  const vals = sh.getDataRange().getValues();
  // Find where "合计" row currently is so we preserve the payout schedule table below it cleanly
  let totalRowIdx = -1;
  for (let r = 1; r < vals.length; r++) {
    if (String(vals[r][0]).trim() === "合计") {
      totalRowIdx = r + 1; // 1-based
      break;
    }
  }
  const existingBondSlots = totalRowIdx > 2 ? (totalRowIdx - 2) : 0;
  if (totalRowIdx > 0 && bonds.length > existingBondSlots) {
    sh.insertRowsBefore(totalRowIdx, bonds.length - existingBondSlots);
    totalRowIdx += (bonds.length - existingBondSlots);
  } else if (totalRowIdx > 0 && bonds.length < existingBondSlots) {
    sh.deleteRows(2 + bonds.length, existingBondSlots - bonds.length);
    totalRowIdx -= (existingBondSlots - bonds.length);
  }

  const bondRows = bonds.map(function (b, idx) {
    const r = idx + 2;
    return [
      b.name,
      b.issuer,
      b.country || "美国",
      b.sector || "银行",
      b.rating || "A1",
      (Number(b.couponRate) || 0) / 100,
      b.maturity,
      Number(b.unitsK) || 0,
      Number(b.buyPrice) || 100,
      "=H" + r + "*I" + r + "*10",
      "=H" + r + "*1000*F" + r,
      "=YIELD(TODAY(),G" + r + ",F" + r + ",I" + r + ",100,2)",
      b.account || "individual",
      (b.payMonths || []).join(","),
      "=K" + r + "/J" + r
    ];
  });

  if (bondRows.length) {
    sh.getRange(2, 1, bondRows.length, 15).setValues(bondRows);
  }
  if (totalRowIdx > 0) {
    const endR = 1 + bonds.length;
    sh.getRange(totalRowIdx, 8).setFormula("=SUM(H2:H" + endR + ")");
    sh.getRange(totalRowIdx, 10).setFormula("=SUM(J2:J" + endR + ")");
    sh.getRange(totalRowIdx, 11).setFormula("=SUM(K2:K" + endR + ")");
    sh.getRange(totalRowIdx, 12).setFormula("=K" + totalRowIdx + "/J" + totalRowIdx);
  }
}

function syncAssetSheet_(sh, asset, bonds) {
  // 1. Update Yearly Inflow Summary (A2:D7 or dynamic)
  if (asset.yearlyInflowSummary && asset.yearlyInflowSummary.length) {
    const yrRows = asset.yearlyInflowSummary.slice(0, 6).map(function (r) {
      const c1 = r.col1 != null ? r.col1 : r.duweiqing;
      const c2 = r.col2 != null ? r.col2 : r.zhangjiguo;
      return [
        Number(r.year) || r.year,
        c1 || "",
        c2 || "",
        r.cash || ""
      ];
    });
    sh.getRange(2, 1, yrRows.length, 4).setValues(yrRows);
  }

  // 2. Update Large Inflows log (A10:D..., sorted oldest->newest to match original sheet style)
  if (asset.inflows) {
    const ordered = asset.inflows.slice().reverse();
    const maxClear = Math.max(ordered.length + 5, 25);
    sh.getRange(10, 1, maxClear, 4).clearContent();
    if (ordered.length) {
      const infRows = ordered.map(function (inf) {
        return [inf.date, inf.source, "", Number(inf.amountHkd) || 0];
      });
      sh.getRange(10, 1, infRows.length, 4).setValues(infRows);
    }
  }

  // 3. Update named asset rows in col H & I (without touching GOOGLEFINANCE formulas in cols J-L)
  const colH = sh.getRange("G1:I35").getValues();
  const findRowByLabel = function (keyword) {
    for (let i = 0; i < colH.length; i++) {
      if (String(colH[i][1] || "").indexOf(keyword) !== -1) return i + 1;
    }
    return -1;
  };

  // Update bond MV & account rows if matched by bond name
  bonds.forEach(function (b) {
    const cleanTarget = String(b.name || "").trim();
    for (let i = 6; i < 20; i++) {
      const cellName = String(colH[i][1] || "").trim();
      if (cellName && cellName === cleanTarget) {
        sh.getRange(i + 1, 7).setValue(b.account);
        sh.getRange(i + 1, 9).setValue(Number(b.marketValue) || 0);
        break;
      }
    }
  });

  // Update aggregate bond net MV & fluctuation & holdings
  const totalMv = bonds.reduce(function (s, b) { return s + (Number(b.marketValue) || 0); }, 0);
  const totalCost = bonds.reduce(function (s, b) { return s + (Number(b.unitsK) || 0) * (Number(b.buyPrice) || 0) * 10; }, 0);
  const netRow = findRowByLabel("净市值USD");
  if (netRow > 0) sh.getRange(netRow, 9).setValue(Math.round(totalMv * 100) / 100);
  const flRow = findRowByLabel("市值波动USD");
  if (flRow > 0) sh.getRange(flRow, 9).setValue(Math.round((totalMv - totalCost) * 100) / 100);

  const byId = {};
  (asset.holdings || []).forEach(function (h) { byId[h.id] = h; });
  const stockRow = findRowByLabel("股票USD");
  if (stockRow > 0 && byId.stock_usd) sh.getRange(stockRow, 9).setValue(byId.stock_usd.amount);
  const liqRow = findRowByLabel("流動HKD");
  if (liqRow > 0 && byId.liquid_hkd) sh.getRange(liqRow, 9).setValue(byId.liquid_hkd.amount);
  if (byId.mpf) sh.getRange("G3").setValue(byId.mpf.amount);
  if (byId.boc_life) sh.getRange("H2").setValue(byId.boc_life.amount);

  const babyCnhRow = findRowByLabel("宝宝CNH");
  if (babyCnhRow > 0 && byId.baby_cnh) sh.getRange(babyCnhRow, 9).setValue(byId.baby_cnh.amount);
  const babyHkdRow = findRowByLabel("宝宝HKD");
  if (babyHkdRow > 0 && byId.baby_hkd) sh.getRange(babyHkdRow, 9).setValue(byId.baby_hkd.amount);
  const babyUsdRow = findRowByLabel("宝宝USD");
  if (babyUsdRow > 0 && byId.baby_usd) sh.getRange(babyUsdRow, 9).setValue(byId.baby_usd.amount);
}

// =========================================================================
// Bidirectional Direction 2: Read Google Sheet Tabs -> Merge into HTML State
// =========================================================================
function mergeFromReadableSheets_(baseState) {
  if (!baseState) return null;
  const data = JSON.parse(JSON.stringify(baseState));
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // ---- 1. Merge Flow Year Sheets (any 4-digit year tab) ----
  // Preserve IBKR-synced month(s) if IBKR direct API sync has populated them
  const preservedIbkrCells = [];
  if (data.ibkrLastReport && data.flow && data.flow.years) {
    const targets = [];
    if (Array.isArray(data.ibkrLastReport.flowTargets) && data.ibkrLastReport.flowTargets.length) {
      data.ibkrLastReport.flowTargets.forEach(function (t) {
        if (t && t.year != null && t.monthIdx != null) targets.push({ year: String(t.year), monthIdx: Number(t.monthIdx) });
      });
    } else if (data.flow.yearsOrder && data.flow.yearsOrder[0]) {
      const yk = data.flow.yearsOrder[0];
      const yo = data.flow.years[yk];
      if (yo && yo.months && yo.months.length) {
        targets.push({ year: yk, monthIdx: yo.months.length - 1 });
      }
    }
    targets.forEach(function (t) {
      const yrObj = data.flow.years[t.year];
      if (!yrObj || !yrObj.balances) return;
      const ibkrAcct = (yrObj.bankAccounts || []).find(function (a) {
        return a.id === "ibkr" || String(a.name || "").toUpperCase().indexOf("IBKR") !== -1;
      });
      if (!ibkrAcct || !yrObj.balances[ibkrAcct.id] || t.monthIdx < 0 || t.monthIdx >= yrObj.months.length) return;
      const val = yrObj.balances[ibkrAcct.id][t.monthIdx];
      const form = yrObj.balanceFormulas ? yrObj.balanceFormulas[ibkrAcct.id + ":" + t.monthIdx] : null;
      if (val != null && Number(val) > 0) {
        preservedIbkrCells.push({ year: t.year, monthIdx: t.monthIdx, acctId: ibkrAcct.id, val: val, formula: form });
      }
    });
  }

  ss.getSheets().forEach(function (sh) {
    const title = sh.getName().trim();
    if (!/^\d{4}$/.test(title)) return;
    const parsedYr = parseFlowYearSheet_(sh, data.flow.years[title]);
    if (parsedYr) {
      data.flow.years[title] = parsedYr;
      if (data.flow.yearsOrder.indexOf(title) === -1) {
        data.flow.yearsOrder.push(title);
      }
    }
  });
  data.flow.yearsOrder.sort(function (a, b) { return Number(b) - Number(a); });

  preservedIbkrCells.forEach(function (cell) {
    const targetYr = data.flow.years[cell.year];
    if (!targetYr || !targetYr.balances) return;
    const ibkrAcct = (targetYr.bankAccounts || []).find(function (a) {
      return a.id === cell.acctId || a.id === "ibkr" || String(a.name || "").toUpperCase().indexOf("IBKR") !== -1;
    });
    if (!ibkrAcct || !targetYr.balances[ibkrAcct.id]) return;
    if (cell.monthIdx >= 0 && cell.monthIdx < targetYr.months.length) {
      targetYr.balances[ibkrAcct.id][cell.monthIdx] = cell.val;
      if (cell.formula) {
        targetYr.balanceFormulas = targetYr.balanceFormulas || {};
        targetYr.balanceFormulas[ibkrAcct.id + ":" + cell.monthIdx] = cell.formula;
      }
    }
  });

  // ---- 2. Merge Bond & Asset Bond Accounts ----
  const bondSh = ss.getSheetByName("Bond");
  const assetSh = ss.getSheetByName("Asset");
  const assetAcctMap = {};
  const assetMvMap = {};

  if (assetSh) {
    const aVals = assetSh.getDataRange().getValues();
    for (let r = 6; r < Math.min(aVals.length, 25); r++) {
      const acct = String(aVals[r][6] || "").trim().toLowerCase();
      const bName = String(aVals[r][7] || "").trim();
      const mv = Number(aVals[r][8]);
      if ((acct === "individual" || acct === "joint") && bName) {
        assetAcctMap[bName] = acct;
        if (!isNaN(mv) && mv > 0) assetMvMap[bName] = mv;
      }
    }

    // Merge core holdings from Asset sheet
    const setHolding = function (id, val) {
      const num = Number(val);
      if (isNaN(num)) return;
      const found = (data.asset.holdings || []).find(function (h) { return h.id === id; });
      if (found) found.amount = num;
    };
      if (aVals[0]) {
        const sl = (Number(aVals[0][7]) || 0) + (Number(aVals[0][8]) || 0);
        if (sl > 0) setHolding("sunlife", sl);
      }
      if (aVals[1] && Number(aVals[1][7]) > 0) setHolding("boc_life", Number(aVals[1][7]));
      if (aVals[2] && Number(aVals[2][6]) > 0) setHolding("mpf", Number(aVals[2][6]));
      for (let r = 0; r < aVals.length; r++) {
        const lbl = String(aVals[r][7] || "");
        // Only read 股票USD from Sheet if IBKR direct sync has not populated it
        if (lbl.indexOf("股票USD") !== -1 && !data.ibkrLastReport) setHolding("stock_usd", aVals[r][8]);
        if (lbl.indexOf("流動HKD") !== -1) setHolding("liquid_hkd", aVals[r][8]);
        if (lbl.indexOf("宝宝CNH") !== -1) setHolding("baby_cnh", aVals[r][8]);
        if (lbl.indexOf("宝宝HKD") !== -1) setHolding("baby_hkd", aVals[r][8]);
        if (lbl.indexOf("宝宝USD") !== -1) setHolding("baby_usd", aVals[r][8]);
      }

    // Read dynamic inflow column labels from Asset row 1 (B1, C1, D1)
    if (aVals[0]) {
      data.asset.inflowLabels = {
        col1: String(aVals[0][1] || "杜蔚青").trim(),
        col2: String(aVals[0][2] || "张际国").trim(),
        cash: String(aVals[0][3] || "现金").trim()
      };
    }

    // Merge Yearly Inflows (rows 2..7)
    const yrSummary = [];
    for (let r = 1; r <= 7 && r < aVals.length; r++) {
      const yCell = String(aVals[r][0] || "").trim();
      if (/^\d{4}$/.test(yCell)) {
        yrSummary.push({
          year: yCell,
          col1: Number(aVals[r][1]) || 0,
          col2: Number(aVals[r][2]) || 0,
          cash: Number(aVals[r][3]) || 0
        });
      }
    }
    if (yrSummary.length) data.asset.yearlyInflowSummary = yrSummary;

    // Merge Large Inflow Rows (rows 10+)
    const parsedInflows = [];
    for (let r = 9; r < aVals.length; r++) {
      const dStr = String(aVals[r][0] || "").trim();
      const src = String(aVals[r][1] || "").trim();
      const amt = Number(aVals[r][3]);
      if (dStr && src && !isNaN(amt) && amt > 0) {
        const up = src.toUpperCase();
        const grp = up.indexOf("CASH") !== -1 ? "cash" : "col2";
        const existing = (data.asset.inflows || []).find(function (x) {
          return x.date === dStr && x.source === src && Math.abs(x.amountHkd - amt) < 1;
        });
        parsedInflows.push({
          id: existing ? existing.id : ("inf_sh_" + r),
          date: dStr,
          source: src,
          group: existing ? existing.group : grp,
          amountHkd: amt,
          note: existing ? existing.note : ""
        });
      }
    }
    if (parsedInflows.length) {
      const dateKey = function (s) {
        const parts = String(s || "").trim().split(/[^0-9]+/).filter(Boolean).map(Number);
        return (parts[0] || 0) * 10000 + (parts[1] || 0) * 100 + (parts[2] || 0);
      };
      parsedInflows.sort(function (a, b) { return dateKey(b.date) - dateKey(a.date); });
      data.asset.inflows = parsedInflows;
    }
  }

  // Bond tab is now directly driven by IBKR Flex API; only fall back to Sheet Bond tab if IBKR has never synced
  if (bondSh && !data.ibkrLastReport) {
    const bVals = bondSh.getDataRange().getValues();
    const existingByName = {};
    (data.bonds || []).forEach(function (b) { existingByName[String(b.name).trim()] = b; });
    const parsedBonds = [];
    for (let r = 1; r < bVals.length; r++) {
      const name = String(bVals[r][0] || "").trim();
      if (!name || name === "合计") break;
      const prev = existingByName[name];
      const matRaw = bVals[r][6];
      let matIso = prev ? prev.maturity : "2040-01-01";
      if (matRaw instanceof Date) {
        matIso = Utilities.formatDate(matRaw, Session.getScriptTimeZone(), "yyyy-MM-dd");
      } else if (matRaw) {
        const parsedD = new Date(matRaw);
        if (!isNaN(parsedD.getTime())) {
          matIso = Utilities.formatDate(parsedD, Session.getScriptTimeZone(), "yyyy-MM-dd");
        }
      }
      const couponRaw = Number(bVals[r][5]) || 0;
      const couponPct = couponRaw < 1 ? Math.round(couponRaw * 100000) / 1000 : couponRaw;
      const pmStr = String(bVals[r][13] || "6,12");
      const payMonths = pmStr.split(/[,，\s]+/).map(function (x) { return parseInt(x, 10); }).filter(function (n) { return n >= 1 && n <= 12; });
      const colMAcct = String(bVals[r][12] || "").trim().toLowerCase();
      const acct = (colMAcct === "individual" || colMAcct === "joint")
        ? colMAcct
        : (assetAcctMap[name] || (prev ? prev.account : "joint"));
      const unitsK = Number(bVals[r][7]) || 0;
      const buyPrice = Number(bVals[r][8]) || 100;
      // Preserve IBKR live marketValue & P&L when already synced from IBKR API
      const hasIbkrLive = Boolean(prev && prev.ibkrAsOf);
      const mv = hasIbkrLive ? prev.marketValue : (assetMvMap[name] || (prev ? prev.marketValue : Math.round(unitsK * buyPrice * 10)));

      const bondObj = {
        id: prev ? prev.id : ("b_sh_" + r),
        account: acct,
        name: name,
        issuer: String(bVals[r][1] || ""),
        country: String(bVals[r][2] || "美国"),
        sector: String(bVals[r][3] || "银行"),
        rating: String(bVals[r][4] || "A1"),
        couponRate: couponPct,
        maturity: matIso,
        unitsK: unitsK,
        buyPrice: buyPrice,
        marketValue: mv,
        payMonths: payMonths.length ? payMonths : [6, 12],
        payDay: prev ? prev.payDay : (matIso ? parseInt(matIso.slice(8, 10), 10) || 15 : 15)
      };
      if (hasIbkrLive) {
        if (prev.ibkrPnlUsd != null) bondObj.ibkrPnlUsd = prev.ibkrPnlUsd;
        if (prev.ibkrCostBasisUsd != null) bondObj.ibkrCostBasisUsd = prev.ibkrCostBasisUsd;
        if (prev.ibkrAsOf) bondObj.ibkrAsOf = prev.ibkrAsOf;
        if (prev.isin) bondObj.isin = prev.isin;
        if (prev.cusip) bondObj.cusip = prev.cusip;
      }
      parsedBonds.push(bondObj);
    }
    if (parsedBonds.length) data.bonds = parsedBonds;
  }

  return data;
}

function parseFlowYearSheet_(sh, prevYr) {
  const vals = sh.getDataRange().getValues();
  const forms = sh.getDataRange().getFormulas();
  if (!vals.length) return prevYr || null;

  const months = [];
  for (let c = 1; c < vals[0].length; c++) {
    const m = String(vals[0][c] || "").trim();
    if (!m) break;
    months.push(m === "April" ? "Apr" : m);
  }
  if (!months.length) return prevYr || null;

  const brokerKeywords = ["IBKR", "长桥", "富途", "华泰", "微牛", "华盛", "SCHWAB"];
  const prevBankByName = {};
  const prevCcByName = {};
  if (prevYr) {
    (prevYr.bankAccounts || []).forEach(function (a) { prevBankByName[a.name] = a; });
    (prevYr.creditCards || []).forEach(function (c) { prevCcByName[c.name] = c; });
  }

  const bankAccounts = [];
  const creditCards = [];
  const balances = {};
  const balanceFormulas = {};
  const cardBills = {};
  const cardFormulas = {};
  const cardSubItems = (prevYr && prevYr.cardSubItems) ? JSON.parse(JSON.stringify(prevYr.cardSubItems)) : {};
  const comments = new Array(months.length).fill("");

  let section = "bank"; // bank | after_total | card
  for (let r = 1; r < vals.length; r++) {
    const label = String(vals[r][0] || "").trim();
    if (!label) continue;
    if (label === "总额") { section = "after_total"; continue; }
    if (label === "Comment") {
      for (let i = 0; i < months.length; i++) comments[i] = String(vals[r][i + 1] || "");
      continue;
    }
    if (label === "信用卡") { section = "card"; continue; }

    if (section === "bank") {
      const prev = prevBankByName[label];
      const id = prev ? prev.id : ("acct_" + r + "_" + label);
      const isBroker = prev ? (prev.category === "broker") : brokerKeywords.some(function (k) { return label.toUpperCase().indexOf(k) !== -1; });
      bankAccounts.push({ id: id, name: label, category: isBroker ? "broker" : "bank" });
      balances[id] = [];
      for (let i = 0; i < months.length; i++) {
        const num = Number(vals[r][i + 1]) || 0;
        balances[id].push(Math.round(num * 100) / 100);
        const f = String(forms[r][i + 1] || "").trim();
        if (f && f.charAt(0) === "=") {
          balanceFormulas[id + ":" + i] = f.slice(1)
            .replace(/GOOGLEFINANCE\("CURRENCY:USDHKD"\)/gi, "USDHKD")
            .replace(/GOOGLEFINANCE\("CURRENCY:USDEUR"\)/gi, "USDEUR")
            .replace(/GOOGLEFINANCE\("CURRENCY:CNHHKD"\)/gi, "CNHHKD");
        }
      }
    } else if (section === "card") {
      const prev = prevCcByName[label];
      const id = prev ? prev.id : ("cc_" + r + "_" + label);
      creditCards.push({ id: id, name: label });
      cardBills[id] = [];
      for (let i = 0; i < months.length; i++) {
        const num = Number(vals[r][i + 1]) || 0;
        cardBills[id].push(Math.round(num * 100) / 100);
        const key = id + ":" + i;
        const f = String(forms[r][i + 1] || "").trim();
        if (f && f.charAt(0) === "=") {
          cardFormulas[key] = f.slice(1)
            .replace(/GOOGLEFINANCE\("CURRENCY:USDHKD"\)/gi, "USDHKD")
            .replace(/GOOGLEFINANCE\("CURRENCY:USDEUR"\)/gi, "USDEUR")
            .replace(/GOOGLEFINANCE\("CURRENCY:CNHHKD"\)/gi, "CNHHKD");
        }
        // Keep sub-items only if their sum still matches the sheet cell total
        if (cardSubItems[key]) {
          const subSum = cardSubItems[key].reduce(function (s, x) { return s + (Number(x.amount) || 0); }, 0);
          if (Math.abs(subSum - num) > 0.05) {
            delete cardSubItems[key];
          }
        }
      }
    }
  }

  return {
    months: months,
    bankAccounts: bankAccounts,
    creditCards: creditCards,
    balances: balances,
    balanceFormulas: balanceFormulas,
    cardBills: cardBills,
    cardFormulas: cardFormulas,
    cardSubItems: cardSubItems,
    comments: comments
  };
}

// =========================================================================
// IBKR Flex Web Service v3 Read-Only Portfolio Sync
// =========================================================================
function syncIbkrFlex_(ibkrToken, ibkrQueryIdsRaw) {
  if (!ibkrToken || !ibkrQueryIdsRaw) {
    return { ok: false, error: "请提供 IBKR Flex Token 和 Query ID" };
  }
  const queryIds = String(ibkrQueryIdsRaw).split(/[,，\s]+/).filter(Boolean);
  const allPositions = [];
  const accountNavs = [];
  let totalNavUsd = 0;
  let totalStockUsd = 0;
  let totalBondUsd = 0;
  let totalCashUsd = 0;
  let totalInterestAccrualsUsd = 0;
  let totalDividendAccrualsUsd = 0;
  let totalOtherUsd = 0;
  let eqStockFallbackUsd = 0;
  const accountsSeen = {};
  let asOfDate = "";

  const round2 = function (n) { return Math.round((Number(n) || 0) * 100) / 100; };
  const normDate = function (d) { return String(d || "").replace(/[^0-9]/g, ""); };

  queryIds.forEach(function (qId) {
    const sendUrl = "https://ndcdyn.interactivebrokers.com/AccountManagement/FlexWebService/SendRequest?t=" +
      encodeURIComponent(ibkrToken) + "&q=" + encodeURIComponent(qId) + "&v=3";
    const sendRes = UrlFetchApp.fetch(sendUrl, {
      muteHttpExceptions: true,
      headers: { "User-Agent": "WealthFlow-AppsScript/2.1" }
    });
    const sendXml = XmlService.parse(sendRes.getContentText());
    const root = sendXml.getRootElement();
    const statusEl = root.getChild("Status");
    if (!statusEl || statusEl.getText() !== "Success") {
      const errMsg = root.getChild("ErrorMessage") ? root.getChild("ErrorMessage").getText() : sendRes.getContentText().slice(0, 200);
      throw new Error("IBKR SendRequest 失败 (Query " + qId + "): " + errMsg);
    }
    const refCode = root.getChild("ReferenceCode").getText();
    const baseUrl = root.getChild("Url")
      ? root.getChild("Url").getText()
      : "https://ndcdyn.interactivebrokers.com/AccountManagement/FlexWebService/GetStatement";

    // Poll GetStatement up to 4 times (IBKR generates report asynchronously in 1-5s)
    let stmtText = "";
    for (let attempt = 0; attempt < 4; attempt++) {
      Utilities.sleep(attempt === 0 ? 1800 : 2500);
      const getUrl = baseUrl + "?t=" + encodeURIComponent(ibkrToken) + "&q=" + encodeURIComponent(refCode) + "&v=3";
      const getRes = UrlFetchApp.fetch(getUrl, {
        muteHttpExceptions: true,
        headers: { "User-Agent": "WealthFlow-AppsScript/2.1" }
      });
      stmtText = getRes.getContentText();
      if (stmtText.indexOf("Statement generation in progress") === -1) break;
    }

    const doc = XmlService.parse(stmtText);
    const statements = doc.getRootElement().getChild("FlexStatements").getChildren("FlexStatement");
    statements.forEach(function (stmt) {
      const acctId = stmt.getAttribute("accountId") ? stmt.getAttribute("accountId").getValue() : qId;
      accountsSeen[acctId] = true;
      const stmtToDate = stmt.getAttribute("toDate") ? stmt.getAttribute("toDate").getValue() : "";
      if (normDate(stmtToDate) && (!normDate(asOfDate) || normDate(stmtToDate) > normDate(asOfDate))) {
        asOfDate = stmtToDate;
      }

      const stmtSections = stmt.getChildren().map(function (el) { return el.getName(); });
      let acctCurrency = "USD";
      let accountTypeHint = "";
      const acctInfoEl = stmt.getChild("AccountInformation");
      if (acctInfoEl) {
        if (acctInfoEl.getAttribute("currency")) {
          acctCurrency = acctInfoEl.getAttribute("currency").getValue() || "USD";
        }
        const rawTypeStr = [
          acctInfoEl.getAttribute("accountType") ? acctInfoEl.getAttribute("accountType").getValue() : "",
          acctInfoEl.getAttribute("acctAlias") ? acctInfoEl.getAttribute("acctAlias").getValue() : "",
          acctInfoEl.getAttribute("name") ? acctInfoEl.getAttribute("name").getValue() : ""
        ].join(" ").toLowerCase();
        if (rawTypeStr.indexOf("joint") !== -1) accountTypeHint = "joint";
        else if (rawTypeStr.indexOf("individual") !== -1) accountTypeHint = "individual";
      }

      let acctNav = 0;
      let acctCash = 0;
      let acctStock = 0;
      let acctBond = 0;
      let acctInterestAccruals = 0;
      let acctDividendAccruals = 0;
      let acctOther = 0;
      let acctTotalLong = 0;
      let acctTotalShort = 0;
      let acctReportDate = stmtToDate;
      let navSource = "Positions+Cash";
      let missingTotalAttr = false;

      // 1. Net Asset Value (NAV) in Base -> XML <EquitySummaryInBase><EquitySummaryByReportDateInBase .../></EquitySummaryInBase>
      const eqParent = stmt.getChild("EquitySummaryInBase");
      if (eqParent) {
        const eqRows = eqParent.getChildren("EquitySummaryByReportDateInBase");
        if (eqRows.length) {
          const parsedEq = eqRows.map(function (r) {
            const ga = function (k) { return r.getAttribute(k) ? r.getAttribute(k).getValue() : ""; };
            const num = function (k) { const v = ga(k); return v === "" ? 0 : (Number(v) || 0); };
            const hasTotal = ga("total") !== "";
            const totalLong = num("totalLong");
            const totalShort = num("totalShort");
            const total = hasTotal ? num("total") : (totalLong + totalShort);
            const otherSum = num("options") + num("funds") + num("commodities") + num("cfd") +
              num("futures") + num("forex") + num("slbCashCollateral") + num("softDollars") +
              num("crypto") + num("tBills") + num("warrants");
            return {
              reportDate: ga("reportDate"),
              reportDateNorm: normDate(ga("reportDate")),
              currency: ga("currency"),
              hasTotal: hasTotal,
              total: total,
              totalLong: totalLong,
              totalShort: totalShort,
              cash: num("cash"),
              stock: num("stock"),
              bond: num("bond"),
              interestAccruals: num("interestAccruals"),
              dividendAccruals: num("dividendAccruals"),
              other: otherSum
            };
          });
          parsedEq.sort(function (a, b) {
            if (a.reportDateNorm !== b.reportDateNorm) return a.reportDateNorm < b.reportDateNorm ? -1 : 1;
            if (a.currency === "BASE_SUMMARY" && b.currency !== "BASE_SUMMARY") return 1;
            if (b.currency === "BASE_SUMMARY" && a.currency !== "BASE_SUMMARY") return -1;
            if (a.total !== 0 && b.total === 0) return 1;
            if (b.total !== 0 && a.total === 0) return -1;
            return 0;
          });
          const latest = parsedEq[parsedEq.length - 1];
          if (latest.currency && latest.currency !== "BASE_SUMMARY") {
            acctCurrency = latest.currency;
          }
          acctCash = latest.cash;
          acctStock = latest.stock;
          acctBond = latest.bond;
          acctInterestAccruals = latest.interestAccruals;
          acctDividendAccruals = latest.dividendAccruals;
          acctOther = latest.other;
          acctTotalLong = latest.totalLong;
          acctTotalShort = latest.totalShort;
          if (latest.total !== 0) {
            acctNav = latest.total;
            navSource = "NAV in Base";
          } else {
            missingTotalAttr = !latest.hasTotal;
          }
          if (latest.reportDate) {
            acctReportDate = latest.reportDate;
            if (!normDate(asOfDate) || latest.reportDateNorm > normDate(asOfDate)) asOfDate = latest.reportDate;
          }
        }
      }

      // 2. Open Positions: parse BOTH Summary & Lot rows so Bond page can display every purchase lot (date, units, cost price, cost amount)
      const posParent = stmt.getChild("OpenPositions");
      let posBondSum = 0;
      let posStockSum = 0;
      let posOtherSum = 0;
      let posAccruedSum = 0;
      let posCount = 0;
      if (posParent) {
        const rawPos = posParent.getChildren("OpenPosition");
        const parsedRows = rawPos.map(function (p) {
          const getAttr = function (k) { return p.getAttribute(k) ? p.getAttribute(k).getValue() : ""; };
          const lod = getAttr("levelOfDetail").toUpperCase();
          const cat = getAttr("assetCategory");
          const fxRaw = Number(getAttr("fxRateToBase"));
          const fx = (!isNaN(fxRaw) && fxRaw > 0) ? fxRaw : 1;
          const mv = (Number(getAttr("positionValue")) || 0) * fx;
          const cost = (Number(getAttr("costBasisMoney")) || 0) * fx;
          const pnlRaw = Number(getAttr("fifoPnlUnrealized"));
          const pnl = isNaN(pnlRaw) ? (mv - cost) : (pnlRaw * fx);
          const accr = (Number(getAttr("accruedInterest")) || 0) * fx;
          const conid = getAttr("conid");
          const isin = getAttr("isin");
          const cusip = getAttr("cusip");
          const symbol = getAttr("symbol");
          const groupKey = acctId + "|" + (conid || isin || cusip || symbol || getAttr("description"));
          return {
            lod: lod,
            groupKey: groupKey,
            accountId: acctId,
            assetCategory: cat,
            subCategory: getAttr("subCategory"),
            conid: conid,
            symbol: symbol,
            description: getAttr("description"),
            issuer: getAttr("issuer"),
            issuerCountryCode: getAttr("issuerCountryCode"),
            cusip: cusip,
            isin: isin,
            coupon: Number(getAttr("coupon")) || 0,
            maturity: getAttr("maturity") || getAttr("expiry") || "",
            expiry: getAttr("expiry") || getAttr("maturity") || "",
            issueDate: getAttr("issueDate") || "",
            openDateTime: getAttr("openDateTime") || getAttr("holdingPeriodDateTime") || "",
            holdingPeriodDateTime: getAttr("holdingPeriodDateTime") || "",
            percentOfNAV: Number(getAttr("percentOfNAV")) || 0,
            currency: getAttr("currency") || "USD",
            fxRateToBase: fx,
            quantity: Number(getAttr("position")) || Number(getAttr("quantity")) || 0,
            markPrice: Number(getAttr("markPrice")) || 0,
            costBasisPrice: Number(getAttr("costBasisPrice")) || 0,
            marketValueUsd: round2(mv),
            costBasisUsd: round2(cost),
            unrealizedPnlUsd: round2(pnl),
            accruedInterestUsd: round2(accr)
          };
        });

        const summaryRows = parsedRows.filter(function (r) { return !r.lod || r.lod === "SUMMARY"; });
        const lotRows = parsedRows.filter(function (r) { return r.lod === "LOT"; });

        // Group LOT rows by security key so each Summary position carries its full purchase lot history
        const lotsByKey = {};
        lotRows.forEach(function (lot) {
          if (!lotsByKey[lot.groupKey]) lotsByKey[lot.groupKey] = [];
          lotsByKey[lot.groupKey].push({
            openDateTime: lot.openDateTime || lot.holdingPeriodDateTime || "",
            holdingPeriodDateTime: lot.holdingPeriodDateTime || "",
            quantity: Math.abs(lot.quantity),
            costBasisPrice: round2(lot.costBasisPrice),
            costBasisMoneyUsd: lot.costBasisUsd,
            markPrice: round2(lot.markPrice),
            marketValueUsd: lot.marketValueUsd,
            unrealizedPnlUsd: lot.unrealizedPnlUsd,
            accruedInterestUsd: lot.accruedInterestUsd
          });
        });

        // If user enabled Lots-only (without Summary), aggregate LOT rows into synthetic Summary rows automatically
        let effectivePositions = summaryRows;
        if (!effectivePositions.length && lotRows.length) {
          const aggMap = {};
          lotRows.forEach(function (r) {
            if (!aggMap[r.groupKey]) {
              aggMap[r.groupKey] = JSON.parse(JSON.stringify(r));
              aggMap[r.groupKey].lod = "SUMMARY";
              aggMap[r.groupKey].quantity = 0;
              aggMap[r.groupKey].marketValueUsd = 0;
              aggMap[r.groupKey].costBasisUsd = 0;
              aggMap[r.groupKey].unrealizedPnlUsd = 0;
              aggMap[r.groupKey].accruedInterestUsd = 0;
              aggMap[r.groupKey].percentOfNAV = 0;
            }
            const a = aggMap[r.groupKey];
            a.quantity += r.quantity;
            a.marketValueUsd = round2(a.marketValueUsd + r.marketValueUsd);
            a.costBasisUsd = round2(a.costBasisUsd + r.costBasisUsd);
            a.unrealizedPnlUsd = round2(a.unrealizedPnlUsd + r.unrealizedPnlUsd);
            a.accruedInterestUsd = round2(a.accruedInterestUsd + r.accruedInterestUsd);
            a.percentOfNAV = round2(a.percentOfNAV + r.percentOfNAV);
            if (!a.openDateTime || (r.openDateTime && r.openDateTime < a.openDateTime)) {
              a.openDateTime = r.openDateTime;
            }
          });
          effectivePositions = Object.keys(aggMap).map(function (k) {
            const a = aggMap[k];
            const absQ = Math.abs(a.quantity);
            if (absQ > 0) {
              a.costBasisPrice = a.assetCategory === "BOND"
                ? round2((a.costBasisUsd / absQ) * 100)
                : round2(a.costBasisUsd / absQ);
            }
            return a;
          });
        }

        effectivePositions.forEach(function (pos) {
          posCount += 1;
          posAccruedSum += pos.accruedInterestUsd;
          if (pos.assetCategory === "BOND") {
            totalBondUsd += pos.marketValueUsd;
            posBondSum += pos.marketValueUsd;
          } else if (pos.assetCategory === "STK" || pos.assetCategory === "ETF") {
            totalStockUsd += pos.marketValueUsd;
            posStockSum += pos.marketValueUsd;
          } else {
            posOtherSum += pos.marketValueUsd;
          }
          const matchedLots = (lotsByKey[pos.groupKey] || []).slice().sort(function (a, b) {
            return String(b.openDateTime || "").localeCompare(String(a.openDateTime || ""));
          });
          pos.lots = matchedLots;
          delete pos.groupKey;
          delete pos.lod;
          allPositions.push(pos);
        });
      }

      // 3. Per-account fallback Cash from CashReport
      if (acctCash === 0) {
        const cashParent = stmt.getChild("CashReport");
        if (cashParent) {
          cashParent.getChildren("CashReportCurrency").forEach(function (cr) {
            const curr = cr.getAttribute("currency") ? cr.getAttribute("currency").getValue() : "";
            if (curr === "BASE_SUMMARY") {
              acctCash += Number(cr.getAttribute("endingCash") && cr.getAttribute("endingCash").getValue()) || 0;
            }
          });
        }
      }

      // 4. Per-account fallback NAV from ChangeInNAV
      if (acctNav === 0) {
        const navEl = stmt.getChild("ChangeInNAV");
        if (navEl && navEl.getAttribute("endingValue")) {
          const endVal = Number(navEl.getAttribute("endingValue").getValue()) || 0;
          if (endVal !== 0) {
            acctNav = endVal;
            navSource = "ChangeInNAV";
          }
        }
      }

      const finalBond = acctBond !== 0 ? acctBond : posBondSum;
      const finalStock = acctStock !== 0 ? acctStock : posStockSum;
      const finalInterest = acctInterestAccruals !== 0 ? acctInterestAccruals : posAccruedSum;
      const finalOther = acctOther !== 0 ? acctOther : posOtherSum;
      const sumComponents = acctCash + finalBond + finalStock + finalInterest + acctDividendAccruals + finalOther;
      const effAcctNav = acctNav !== 0 ? acctNav : sumComponents;

      totalNavUsd += effAcctNav;
      totalCashUsd += acctCash;
      totalInterestAccrualsUsd += finalInterest;
      totalDividendAccrualsUsd += acctDividendAccruals;
      totalOtherUsd += finalOther;
      eqStockFallbackUsd += acctStock;

      accountNavs.push({
        accountId: acctId,
        accountTypeHint: accountTypeHint,
        reportDate: acctReportDate,
        currency: acctCurrency,
        navSource: navSource,
        navUsd: round2(effAcctNav),
        cashUsd: round2(acctCash),
        bondUsd: round2(finalBond),
        stockUsd: round2(finalStock),
        interestAccrualsUsd: round2(finalInterest),
        dividendAccrualsUsd: round2(acctDividendAccruals),
        otherUsd: round2(finalOther),
        totalLongUsd: round2(acctTotalLong),
        totalShortUsd: round2(acctTotalShort),
        unexplainedDiffUsd: round2(effAcctNav - sumComponents),
        positionsCount: posCount,
        xmlSections: stmtSections,
        missingTotalAttr: missingTotalAttr
      });
    });
  });

  if (totalStockUsd === 0 && eqStockFallbackUsd > 0) {
    totalStockUsd = eqStockFallbackUsd;
  }
  const effectiveNavUsd = totalNavUsd !== 0
    ? totalNavUsd
    : (totalBondUsd + totalStockUsd + totalCashUsd + totalInterestAccrualsUsd + totalDividendAccrualsUsd + totalOtherUsd);

  return {
    ok: true,
    asOfDate: asOfDate || new Date().toISOString().slice(0, 10),
    accounts: Object.keys(accountsSeen),
    accountNavs: accountNavs,
    totalNavUsd: round2(effectiveNavUsd),
    reportedNavUsd: round2(totalNavUsd),
    totalBondUsd: round2(totalBondUsd),
    totalStockUsd: round2(totalStockUsd),
    totalCashUsd: round2(totalCashUsd),
    totalInterestAccrualsUsd: round2(totalInterestAccrualsUsd),
    totalDividendAccrualsUsd: round2(totalDividendAccrualsUsd),
    totalOtherUsd: round2(totalOtherUsd),
    positions: allPositions
  };
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
