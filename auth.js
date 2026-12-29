/**
 * WealthFlow Cloud-Synced Device Token Gate (v3)
 * - Validates the device access token LIVE against your Google Apps Script SYNC_TOKEN.
 * - Zero hardcoded passwords or hashes in the repository!
 * - Changing SYNC_TOKEN in Apps Script immediately takes effect online across new & existing devices.
 * - Once verified on a device, works smoothly on subsequent visits (including offline) until locked or revoked.
 */
window.WealthAuth = (function () {
  const AUTH_KEY = "wealthflow_device_auth_v2";

  function getAuthRecord() {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function isDeviceUnlocked() {
    const rec = getAuthRecord();
    if (!rec || !rec.verifiedAt) return false;
    // Also ensure cloud config still has an endpoint + token matching this device unlock
    if (window.CloudEngine) {
      const cfg = window.CloudEngine.loadConfig();
      if (!cfg.gsEndpoint || !cfg.gsToken) return false;
    }
    return true;
  }

  async function verifyOnlineWithAppsScript(endpoint, token) {
    const cleanUrl = String(endpoint || "").trim();
    const cleanToken = String(token || "").trim();
    if (!cleanUrl.startsWith("http")) {
      return { ok: false, invalidToken: false, error: "请输入有效的 Google Apps Script Web App URL" };
    }
    if (!cleanToken) {
      return { ok: false, invalidToken: false, error: "请输入访问密钥 (SYNC_TOKEN)" };
    }
    const sep = cleanUrl.includes("?") ? "&" : "?";
    // Compatible with both v2 (mode=state_only) and v3 (action=verify) Apps Script deployments
    const url = `${cleanUrl}${sep}action=verify&mode=state_only&token=${encodeURIComponent(cleanToken)}`;

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(url, { method: "GET", redirect: "follow", signal: ctrl.signal });
      const text = await res.text();
      let json;
      try {
        json = JSON.parse(text);
      } catch {
        return {
          ok: false,
          invalidToken: false,
          error: "Apps Script 响应异常，请确认链接正确且已部署为「所有人可访问」的 Web 应用"
        };
      }
      if (!res.ok || json.ok === false) {
        const msg = String(json.error || `HTTP ${res.status}`);
        const isTokenErr = /token|密钥/i.test(msg);
        return {
          ok: false,
          invalidToken: isTokenErr,
          error: isTokenErr ? "密钥校验失败：与云端 Apps Script 中的 SYNC_TOKEN 不一致" : msg
        };
      }
      return {
        ok: true,
        invalidToken: false,
        ibkrManaged: Boolean(json.ibkrManaged),
        ibkrQueryCount: Number(json.ibkrQueryCount) || 0
      };
    } catch (err) {
      return {
        ok: false,
        invalidToken: false,
        networkError: true,
        error: err && err.name === "AbortError" ? "连接云端校验超时，请检查网络" : `网络请求失败: ${err.message || err}`
      };
    } finally {
      clearTimeout(timer);
    }
  }

  function markDeviceUnlocked(endpoint, token, verifyMeta = {}) {
    const record = {
      mode: "apps_script_sync_token",
      endpoint: String(endpoint).trim(),
      deviceId: `dev_${Math.random().toString(36).slice(2, 10)}`,
      verifiedAt: new Date().toISOString()
    };
    localStorage.setItem(AUTH_KEY, JSON.stringify(record));

    if (window.CloudEngine) {
      const prev = window.CloudEngine.loadConfig();
      window.CloudEngine.saveConfig({
        provider: "google_sheets",
        enabled: true,
        autoSync: true,
        gsEndpoint: String(endpoint).trim(),
        gsToken: String(token).trim(),
        ibkrServerManaged: Boolean(verifyMeta.ibkrManaged || prev.ibkrServerManaged)
      });
    }
  }

  function lockDevice(reasonMsg) {
    localStorage.removeItem(AUTH_KEY);
    if (reasonMsg) {
      try { sessionStorage.setItem("wealthflow_lock_reason", reasonMsg); } catch {}
    }
    location.reload();
  }

  /**
   * Silent online revocation check on boot:
   * If you updated SYNC_TOKEN in Google Apps Script, already-unlocked devices will
   * detect the mismatch on next online visit and automatically re-lock to require the new token.
   * Never locks when offline or on transient network errors.
   */
  async function revalidateTokenOnline() {
    if (!isDeviceUnlocked() || !window.CloudEngine) return { ok: true };
    const cfg = window.CloudEngine.loadConfig();
    if (!cfg.gsEndpoint || !cfg.gsToken) return { ok: true };
    const result = await verifyOnlineWithAppsScript(cfg.gsEndpoint, cfg.gsToken);
    if (!result.ok && result.invalidToken) {
      lockDevice("云端 Apps Script 的 SYNC_TOKEN 已变更，请重新输入新密钥完成本设备校验");
      return { ok: false, revoked: true };
    }
    if (result.ok && result.ibkrManaged && !cfg.ibkrServerManaged) {
      window.CloudEngine.saveConfig({ ibkrServerManaged: true });
    }
    return { ok: true, ibkrManaged: Boolean(result.ibkrManaged) };
  }

  function ensureUnlocked(onUnlocked) {
    const overlay = document.getElementById("authLockOverlay");
    const appShell = document.getElementById("appShell");

    if (isDeviceUnlocked()) {
      if (overlay) overlay.style.display = "none";
      if (appShell) appShell.style.visibility = "visible";
      onUnlocked();
      return;
    }

    if (appShell) appShell.style.visibility = "hidden";
    if (!overlay) {
      onUnlocked();
      return;
    }
    overlay.style.display = "flex";

    const cfg = window.CloudEngine ? window.CloudEngine.loadConfig() : {};
    const endpointGroup = document.getElementById("authEndpointGroup");
    const endpointSummary = document.getElementById("authEndpointSummary");
    const endpointInput = document.getElementById("authEndpointInput");
    const editEndpointBtn = document.getElementById("authEditEndpointBtn");
    const tokenInput = document.getElementById("authTokenInput");
    const btn = document.getElementById("authUnlockBtn");
    const err = document.getElementById("authErrorMsg");
    const toggleVis = document.getElementById("authToggleVis");

    // Show reason if device was re-locked due to online SYNC_TOKEN rotation
    try {
      const reason = sessionStorage.getItem("wealthflow_lock_reason");
      if (reason && err) {
        err.textContent = reason;
        sessionStorage.removeItem("wealthflow_lock_reason");
      }
    } catch {}

    const presetEndpoint = (window.CloudEngine && window.CloudEngine.PRESET_GS_ENDPOINT) || "";
    const savedEndpoint = (cfg.gsEndpoint || presetEndpoint || "").trim();
    if (endpointInput) endpointInput.value = savedEndpoint;

    if (savedEndpoint && endpointGroup && endpointSummary) {
      endpointGroup.style.display = "none";
      endpointSummary.style.display = "flex";
    } else if (endpointGroup && endpointSummary) {
      endpointGroup.style.display = "block";
      endpointSummary.style.display = "none";
    }

    if (editEndpointBtn && endpointGroup && endpointSummary) {
      editEndpointBtn.addEventListener("click", () => {
        endpointGroup.style.display = "block";
        endpointSummary.style.display = "none";
        if (endpointInput) endpointInput.focus();
      });
    }

    if (savedEndpoint && tokenInput) setTimeout(() => tokenInput.focus(), 60);
    else if (endpointInput) setTimeout(() => endpointInput.focus(), 60);

    if (toggleVis && tokenInput) {
      toggleVis.addEventListener("click", () => {
        tokenInput.type = tokenInput.type === "password" ? "text" : "password";
        toggleVis.textContent = tokenInput.type === "password" ? "显示" : "隐藏";
      });
    }

    async function attempt() {
      const ep = (endpointInput ? endpointInput.value : "").trim();
      const tk = (tokenInput ? tokenInput.value : "").trim();
      if (!ep) {
        if (err) err.textContent = "请填写 Google Apps Script Web App 地址";
        if (endpointGroup) endpointGroup.style.display = "block";
        if (endpointSummary) endpointSummary.style.display = "none";
        if (endpointInput) endpointInput.focus();
        return;
      }
      if (!tk) {
        if (err) err.textContent = "请输入与 Apps Script 一致的访问密钥 (SYNC_TOKEN)";
        if (tokenInput) tokenInput.focus();
        return;
      }

      if (err) err.textContent = "";
      if (btn) {
        btn.disabled = true;
        btn.textContent = "正在联网校验云端密钥...";
      }

      const res = await verifyOnlineWithAppsScript(ep, tk);
      if (res.ok) {
        markDeviceUnlocked(ep, tk, res);
        overlay.style.display = "none";
        if (appShell) appShell.style.visibility = "visible";
        onUnlocked();
      } else {
        if (err) err.textContent = res.error || "校验失败";
        if (btn) {
          btn.disabled = false;
          btn.textContent = "验证并一键激活";
        }
        if (tokenInput) {
          tokenInput.focus();
          tokenInput.select();
        }
      }
    }

    if (btn) btn.addEventListener("click", attempt);
    if (tokenInput) tokenInput.addEventListener("keydown", (e) => { if (e.key === "Enter") attempt(); });
    if (endpointInput) endpointInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && tokenInput) tokenInput.focus();
    });
  }

  return {
    isDeviceUnlocked,
    verifyOnlineWithAppsScript,
    revalidateTokenOnline,
    lockDevice,
    ensureUnlocked
  };
})();
