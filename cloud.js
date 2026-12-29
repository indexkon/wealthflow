/**
 * WealthFlow Cloud Storage, Bidirectional Google Sheets Sync, IBKR Flex & Live FX Engine (v2)
 */
window.CloudEngine = (function () {
  const DATA_KEY = "wealthflow_financial_analysis_v2";
  const CFG_KEY = "wealthflow_cloud_config_v2";
  const LOG_KEY = "wealthflow_sync_logs_v2";

  // Pre-bound Google Apps Script Web App URL (every endpoint is gated by SYNC_TOKEN; zero secrets stored here)
  const PRESET_GS_ENDPOINT = "https://script.google.com/macros/s/AKfycbzzLlXbMVYnlQLs3xJII111Ght8mzz7CI7g1U8ZyW6f2UobnzQl4jclEFtkzcjprr7WWQ/exec";

  const DEFAULT_CONFIG = {
    provider: "google_sheets",
    enabled: false,
    autoSync: true,
    // Google Sheets Apps Script (Bidirectional)
    gsEndpoint: PRESET_GS_ENDPOINT,
    gsToken: "",
    gsSyncReadableSheets: true,
    // IBKR Flex Web Service (server-managed privately inside Apps Script ScriptProperties, or local override)
    ibkrServerManaged: false,
    ibkrToken: "",
    ibkrQueryIds: "",
    // Supabase
    sbUrl: "",
    sbAnonKey: "",
    sbTable: "financial_snapshots",
    sbRowId: "primary_portfolio",
    // Firebase
    fbUrl: "",
    fbPath: "financial_analysis",
    fbAuth: "",
    // GitHub Gist
    gistId: "",
    gistToken: ""
  };

  let status = "local"; // local | syncing | synced | error
  let lastError = "";
  let lastSyncTime = null;
  let debounceTimer = null;
  let listeners = [];

  function notify() {
    listeners.forEach((fn) => {
      try { fn(getStatus()); } catch (e) {}
    });
  }

  function subscribe(fn) {
    listeners.push(fn);
    return () => { listeners = listeners.filter((f) => f !== fn); };
  }

  function getStatus() {
    const cfg = loadConfig();
    return {
      status,
      lastError,
      lastSyncTime,
      provider: cfg.provider,
      enabled: cfg.enabled,
      autoSync: cfg.autoSync,
      configured: isConfigured(cfg)
    };
  }

  function loadConfig() {
    try {
      const raw = localStorage.getItem(CFG_KEY);
      if (!raw) return { ...DEFAULT_CONFIG };
      const merged = { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
      if (!merged.gsEndpoint && PRESET_GS_ENDPOINT) merged.gsEndpoint = PRESET_GS_ENDPOINT;
      return merged;
    } catch {
      return { ...DEFAULT_CONFIG };
    }
  }

  function saveConfig(partial) {
    const merged = { ...loadConfig(), ...partial };
    localStorage.setItem(CFG_KEY, JSON.stringify(merged));
    if (!merged.enabled || !isConfigured(merged)) {
      status = "local";
    }
    notify();
    return merged;
  }

  function isConfigured(cfg = loadConfig()) {
    switch (cfg.provider) {
      case "google_sheets": return Boolean(cfg.gsEndpoint && cfg.gsEndpoint.trim().startsWith("http"));
      case "supabase": return Boolean(cfg.sbUrl && cfg.sbAnonKey);
      case "firebase": return Boolean(cfg.fbUrl && cfg.fbUrl.trim().startsWith("http"));
      case "github_gist": return Boolean(cfg.gistId && cfg.gistToken);
      default: return false;
    }
  }

  function loadLocalData() {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      if (!raw) return structuredClone(window.INITIAL_FINANCIAL_DATA);
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.flow || !parsed.asset || !parsed.bonds) {
        return structuredClone(window.INITIAL_FINANCIAL_DATA);
      }
      return parsed;
    } catch {
      return structuredClone(window.INITIAL_FINANCIAL_DATA);
    }
  }

  function saveLocalData(data) {
    data.updatedAt = new Date().toISOString();
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
    return data;
  }

  function resetLocalData() {
    const fresh = structuredClone(window.INITIAL_FINANCIAL_DATA);
    fresh.updatedAt = new Date().toISOString();
    localStorage.setItem(DATA_KEY, JSON.stringify(fresh));
    return fresh;
  }

  function addLog(type, message) {
    let logs = getLogs();
    logs.unshift({
      time: new Date().toLocaleTimeString("zh-CN", { hour12: false }),
      type,
      message
    });
    logs = logs.slice(0, 24);
    try { localStorage.setItem(LOG_KEY, JSON.stringify(logs)); } catch {}
  }

  function getLogs() {
    try {
      return JSON.parse(localStorage.getItem(LOG_KEY) || "[]");
    } catch {
      return [];
    }
  }

  async function fetchWithTimeout(url, options = {}, ms = 25000) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    try {
      return await fetch(url, { ...options, signal: ctrl.signal });
    } finally {
      clearTimeout(t);
    }
  }

  // ---- Provider Push Implementation ----
  async function pushToCloud(data, cfg = loadConfig()) {
    if (!isConfigured(cfg)) {
      throw new Error("请先填写云端连接配置信息");
    }
    status = "syncing";
    lastError = "";
    notify();

    try {
      const payloadStr = JSON.stringify(data);
      const sizeKb = (payloadStr.length / 1024).toFixed(1);
      let extraNote = "";

      if (cfg.provider === "google_sheets") {
        const res = await fetchWithTimeout(cfg.gsEndpoint.trim(), {
          method: "POST",
          redirect: "follow",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            action: "save",
            token: cfg.gsToken || "",
            syncReadableSheets: Boolean(cfg.gsSyncReadableSheets),
            data
          })
        });
        const text = await res.text();
        let json;
        try { json = JSON.parse(text); } catch {
          throw new Error("Apps Script 响应格式异常，请确认已部署为「所有人可访问」的 Web 应用");
        }
        if (!res.ok || json.ok === false) {
          throw new Error(json.error || `HTTP ${res.status}`);
        }
        if (json.syncedTabs && json.syncedTabs.length) {
          extraNote = ` · 已双向写回 [${json.syncedTabs.join(", ")}]`;
        }
      } else if (cfg.provider === "supabase") {
        const base = cfg.sbUrl.trim().replace(/\/+$/, "");
        const url = `${base}/rest/v1/${encodeURIComponent(cfg.sbTable || "financial_snapshots")}`;
        const res = await fetchWithTimeout(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": cfg.sbAnonKey.trim(),
            "Authorization": `Bearer ${cfg.sbAnonKey.trim()}`,
            "Prefer": "resolution=merge-duplicates,return=minimal"
          },
          body: JSON.stringify({
            id: cfg.sbRowId || "primary_portfolio",
            payload: data,
            updated_at: data.updatedAt || new Date().toISOString()
          })
        });
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`Supabase 错误 (${res.status}): ${errText.slice(0, 140)}`);
        }
      } else if (cfg.provider === "firebase") {
        const base = cfg.fbUrl.trim().replace(/\/+$/, "");
        const path = (cfg.fbPath || "financial_analysis").replace(/^\/+|\/+$/g, "");
        const qs = cfg.fbAuth ? `?auth=${encodeURIComponent(cfg.fbAuth.trim())}` : "";
        const res = await fetchWithTimeout(`${base}/${path}.json${qs}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: payloadStr
        });
        if (!res.ok) throw new Error(`Firebase 写入失败 (${res.status})`);
      } else if (cfg.provider === "github_gist") {
        const res = await fetchWithTimeout(`https://api.github.com/gists/${encodeURIComponent(cfg.gistId.trim())}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/vnd.github+json",
            "Authorization": `Bearer ${cfg.gistToken.trim()}`
          },
          body: JSON.stringify({
            files: {
              "financial-analysis.json": { content: JSON.stringify(data, null, 2) }
            }
          })
        });
        if (!res.ok) throw new Error(`GitHub Gist 保存失败 (${res.status})`);
      }

      status = "synced";
      lastSyncTime = new Date().toLocaleTimeString("zh-CN", { hour12: false });
      addLog("ok", `已上传云端 (${providerLabel(cfg.provider)} · ${sizeKb} KB${extraNote})`);
      notify();
      return { ok: true, extraNote };
    } catch (err) {
      status = "error";
      lastError = err.message || "网络请求失败";
      addLog("err", `上传失败: ${lastError}`);
      notify();
      throw err;
    }
  }

  // ---- Provider Pull Implementation (supports mode: "smart" | "from_sheet") ----
  async function pullFromCloud(cfg = loadConfig(), mode = "smart") {
    if (!isConfigured(cfg)) {
      throw new Error("请先填写云端连接配置信息");
    }
    status = "syncing";
    lastError = "";
    notify();

    try {
      let remoteData = null;
      let sourceNote = "";

      if (cfg.provider === "google_sheets") {
        const sep = cfg.gsEndpoint.includes("?") ? "&" : "?";
        const url = `${cfg.gsEndpoint.trim()}${sep}action=load&mode=${encodeURIComponent(mode)}&token=${encodeURIComponent(cfg.gsToken || "")}`;
        const res = await fetchWithTimeout(url, { method: "GET", redirect: "follow" });
        const json = await res.json();
        if (!res.ok || json.ok === false) {
          throw new Error(json.error || `HTTP ${res.status}`);
        }
        remoteData = json.data || null;
        if (json.source === "google_sheets_merged") {
          sourceNote = "（已合并 Google Sheet 表格最新改动）";
        }
      } else if (cfg.provider === "supabase") {
        const base = cfg.sbUrl.trim().replace(/\/+$/, "");
        const table = encodeURIComponent(cfg.sbTable || "financial_snapshots");
        const rowId = encodeURIComponent(cfg.sbRowId || "primary_portfolio");
        const url = `${base}/rest/v1/${table}?id=eq.${rowId}&select=payload,updated_at`;
        const res = await fetchWithTimeout(url, {
          headers: {
            "apikey": cfg.sbAnonKey.trim(),
            "Authorization": `Bearer ${cfg.sbAnonKey.trim()}`
          }
        });
        if (!res.ok) throw new Error(`Supabase 读取失败 (${res.status})`);
        const rows = await res.json();
        remoteData = rows && rows[0] ? rows[0].payload : null;
      } else if (cfg.provider === "firebase") {
        const base = cfg.fbUrl.trim().replace(/\/+$/, "");
        const path = (cfg.fbPath || "financial_analysis").replace(/^\/+|\/+$/g, "");
        const qs = cfg.fbAuth ? `?auth=${encodeURIComponent(cfg.fbAuth.trim())}` : "";
        const res = await fetchWithTimeout(`${base}/${path}.json${qs}`);
        if (!res.ok) throw new Error(`Firebase 读取失败 (${res.status})`);
        remoteData = await res.json();
      } else if (cfg.provider === "github_gist") {
        const res = await fetchWithTimeout(`https://api.github.com/gists/${encodeURIComponent(cfg.gistId.trim())}`, {
          headers: {
            "Accept": "application/vnd.github+json",
            "Authorization": `Bearer ${cfg.gistToken.trim()}`
          }
        });
        if (!res.ok) throw new Error(`GitHub Gist 读取失败 (${res.status})`);
        const gist = await res.json();
        const file = gist.files && gist.files["financial-analysis.json"];
        remoteData = file && file.content ? JSON.parse(file.content) : null;
      }

      status = "synced";
      lastSyncTime = new Date().toLocaleTimeString("zh-CN", { hour12: false });
      addLog("ok", remoteData ? `已从云端拉取数据${sourceNote}` : "云端暂无记录，请先上传初始化");
      notify();
      return remoteData;
    } catch (err) {
      status = "error";
      lastError = err.message || "网络请求失败";
      addLog("err", `拉取失败: ${lastError}`);
      notify();
      throw err;
    }
  }

  // ---- Persist IBKR credentials privately into user's Google Apps Script ScriptProperties ----
  async function saveIbkrConfigToServer(cfg = loadConfig()) {
    if (!cfg.gsEndpoint || !cfg.gsEndpoint.trim().startsWith("http") || !cfg.gsToken) {
      throw new Error("请先连接云端 Apps Script");
    }
    if (!cfg.ibkrToken || !cfg.ibkrQueryIds) {
      throw new Error("请填写 IBKR Flex Token 与 Query ID");
    }
    const res = await fetchWithTimeout(cfg.gsEndpoint.trim(), {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "save_ibkr_config",
        token: cfg.gsToken.trim(),
        ibkrToken: cfg.ibkrToken.trim(),
        ibkrQueryIds: cfg.ibkrQueryIds.trim()
      })
    }, 15000);
    const json = await res.json();
    if (!res.ok || json.ok === false) {
      throw new Error(json.error || `云端托管失败 (${res.status})`);
    }
    if (json.ibkrManaged) {
      saveConfig({ ibkrServerManaged: true });
      addLog("ok", `IBKR 凭证已安全托管至私有 Apps Script (${json.ibkrQueryCount || 1} 个查询，新设备免填)`);
    }
    return json;
  }

  // ---- IBKR Flex Web Service Sync (uses server-managed ScriptProperties or local override) ----
  async function syncIbkrFlex(cfg = loadConfig()) {
    if (!cfg.gsEndpoint || !cfg.gsEndpoint.trim().startsWith("http")) {
      throw new Error("请先配置 Google Apps Script 链接作为安全代理");
    }
    if (!cfg.ibkrServerManaged && (!cfg.ibkrToken || !cfg.ibkrQueryIds)) {
      throw new Error("请填写 IBKR Flex Token 与 Query ID（或在 Apps Script 托管）");
    }
    const res = await fetchWithTimeout(cfg.gsEndpoint.trim(), {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "sync_ibkr",
        token: cfg.gsToken || "",
        ibkrToken: (cfg.ibkrToken || "").trim(),
        ibkrQueryIds: (cfg.ibkrQueryIds || "").trim()
      })
    }, 35000);
    const json = await res.json();
    if (!res.ok || json.ok === false) {
      throw new Error(json.error || `IBKR 同步失败 (${res.status})`);
    }
    if (!cfg.ibkrServerManaged && cfg.ibkrToken && cfg.ibkrQueryIds) {
      saveConfig({ ibkrServerManaged: true });
    }
    addLog("ok", `IBKR Flex 已拉取 (${json.positions ? json.positions.length : 0} 条持仓 · NAV $${json.totalNavUsd})`);
    return json;
  }

  // ---- Credit Card Auto-Ledger: Test/Send Notification OR Scan Gmail Bank Alerts ----
  async function sendCardTxNotification(payload, cfg = loadConfig()) {
    if (!cfg.gsEndpoint || !cfg.gsEndpoint.trim().startsWith("http") || !cfg.gsToken) {
      throw new Error("请先连接云端 Apps Script");
    }
    const res = await fetchWithTimeout(cfg.gsEndpoint.trim(), {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "record_card_tx",
        token: cfg.gsToken.trim(),
        ...payload
      })
    }, 20000);
    const json = await res.json();
    if (!res.ok || json.ok === false) {
      throw new Error(json.error || `自动记账请求失败 (${res.status})`);
    }
    return json;
  }

  async function scanGmailCardAlerts(cfg = loadConfig()) {
    if (!cfg.gsEndpoint || !cfg.gsEndpoint.trim().startsWith("http") || !cfg.gsToken) {
      throw new Error("请先连接云端 Apps Script");
    }
    const res = await fetchWithTimeout(cfg.gsEndpoint.trim(), {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "scan_gmail_cards",
        token: cfg.gsToken.trim()
      })
    }, 30000);
    const json = await res.json();
    if (!res.ok || json.ok === false) {
      throw new Error(json.error || `Gmail 扫描失败 (${res.status})`);
    }
    addLog("ok", `Gmail 银行邮件扫描完成：新增 ${json.recordedCount || 0} 笔，去重 ${json.duplicateCount || 0} 笔`);
    return json;
  }

  function scheduleAutoSync(data) {
    const cfg = loadConfig();
    if (!cfg.enabled || !cfg.autoSync || !isConfigured(cfg)) {
      status = "local";
      notify();
      return;
    }
    clearTimeout(debounceTimer);
    status = "syncing";
    notify();
    debounceTimer = setTimeout(() => {
      pushToCloud(data, cfg).catch(() => {});
    }, 1100);
  }

  async function fetchLiveFxRates() {
    const res = await fetchWithTimeout("https://open.er-api.com/v6/latest/USD", {}, 8000);
    if (!res.ok) throw new Error(`汇率服务返回 ${res.status}`);
    const json = await res.json();
    if (!json || !json.rates || !json.rates.HKD || !json.rates.EUR) {
      throw new Error("汇率数据不完整");
    }
    const USDHKD = Number(json.rates.HKD.toFixed(6));
    const USDEUR = Number(json.rates.EUR.toFixed(6));
    const CNHHKD = json.rates.CNY ? Number((json.rates.HKD / json.rates.CNY).toFixed(6)) : 1.174276;
    const fx = {
      USDHKD,
      USDEUR,
      CNHHKD,
      updatedAt: new Date().toLocaleString("zh-CN", { hour12: false }),
      source: "Live FX API (open.er-api.com)"
    };
    addLog("ok", `实时汇率已更新: USD/HKD ${USDHKD.toFixed(4)} · USD/EUR ${USDEUR.toFixed(4)}`);
    return fx;
  }

  function providerLabel(p) {
    return {
      google_sheets: "Google Sheets",
      supabase: "Supabase",
      firebase: "Firebase RTDB",
      github_gist: "GitHub Gist"
    }[p] || p;
  }

  const SUPABASE_SQL_SNIPPET = `create table if not exists public.financial_snapshots (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz default now()
);`;

  return {
    PRESET_GS_ENDPOINT,
    subscribe,
    getStatus,
    loadConfig,
    saveConfig,
    isConfigured,
    loadLocalData,
    saveLocalData,
    resetLocalData,
    pushToCloud,
    pullFromCloud,
    saveIbkrConfigToServer,
    syncIbkrFlex,
    sendCardTxNotification,
    scanGmailCardAlerts,
    scheduleAutoSync,
    fetchLiveFxRates,
    getLogs,
    providerLabel,
    SUPABASE_SQL_SNIPPET
  };
})();
