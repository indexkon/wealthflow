/**
 * Authentic Brand Vector Logos for Hong Kong / Global Banks, Brokers & Credit Cards
 * Crisp inline SVGs — instant load, retina sharp, zero broken external links.
 */
window.BankIcons = (function () {
  const LOGOS = {
    // HSBC / 匯豐 — Iconic Red Hexagonal Bowtie Emblem
    hsbc: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#ffffff"/>
        <g transform="translate(4, 11)">
          <polygon points="8,0 24,0 16,9" fill="#DB0011"/>
          <polygon points="8,18 24,18 16,9" fill="#DB0011"/>
          <polygon points="0,9 8,0 8,18" fill="#DB0011"/>
          <polygon points="32,9 24,0 24,18" fill="#DB0011"/>
        </g>
      </svg>
    `,

    // MOX Bank — Authentic Pure Black Background, Bold Rounded White "mox" + Glowing Cyan Upper-Right Arm of "x"
    mox: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <defs>
          <linearGradient id="moxCyanArm" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#003D4D" stop-opacity="0.15"/>
            <stop offset="45%" stop-color="#00C4D6" stop-opacity="0.9"/>
            <stop offset="100%" stop-color="#4DF7FF" stop-opacity="1"/>
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="#000000"/>
        <!-- rounded "m" -->
        <path d="M5.2 23.8 V19.3 A2.6 2.6 0 0 1 10.4 19.3 V23.8 M10.4 19.3 A2.6 2.6 0 0 1 15.6 19.3 V23.8" fill="none" stroke="#FFFFFF" stroke-width="2.45" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- rounded "o" -->
        <circle cx="21.0" cy="20.2" r="3.55" fill="none" stroke="#FFFFFF" stroke-width="2.45"/>
        <!-- rounded "x": white main "\" + white lower-left "/" + glowing cyan upper-right "/" -->
        <line x1="27.2" y1="16.7" x2="34.2" y2="23.7" stroke="#FFFFFF" stroke-width="2.55" stroke-linecap="round"/>
        <line x1="27.2" y1="23.7" x2="30.7" y2="20.2" stroke="#FFFFFF" stroke-width="2.55" stroke-linecap="round"/>
        <line x1="31.7" y1="19.2" x2="34.4" y2="16.5" stroke="url(#moxCyanArm)" stroke-width="2.65" stroke-linecap="round"/>
      </svg>
    `,

    // Standard Chartered 渣打 — Signature Blue & Emerald Intertwined S-Ribbon
    sc: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#ffffff"/>
        <g transform="translate(9.5, 5.5)">
          <path d="M15.8 4.2C14.1 1.6 10.6 0.6 7.5 1.8C4.4 3.0 3.0 6.0 4.4 8.6C5.6 10.9 8.7 12.1 11.4 13.5C13.6 14.6 15.8 16.0 16.2 18.2C18.5 16.2 19.3 12.9 17.7 10.2C16.5 8.1 13.8 6.9 11.4 5.8C13.0 4.8 14.6 4.4 15.8 4.2Z" fill="#0473EA"/>
          <path d="M5.2 24.8C6.9 27.4 10.4 28.4 13.5 27.2C16.6 26.0 18.0 23.0 16.6 20.4C15.4 18.1 12.3 16.9 9.6 15.5C7.4 14.4 5.2 13.0 4.8 10.8C2.5 12.8 1.7 16.1 3.3 18.8C4.5 20.9 7.2 22.1 9.6 23.2C8.0 24.2 6.4 24.6 5.2 24.8Z" fill="#38D200"/>
          <path d="M7.6 11.6C9.5 10.4 11.9 10.6 13.6 12.0C14.6 12.9 15.1 14.1 15.1 15.3C13.3 16.3 10.9 16.1 9.2 14.8C8.1 13.9 7.6 12.7 7.6 11.6Z" fill="#009B77"/>
        </g>
      </svg>
    `,

    // Hang Seng Bank 恒生 — Authentic Red Circular Ancient Spade-Coin Emblem on Soft Hang Seng Green Gradient
    hsb: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <defs>
          <linearGradient id="hsbGreenBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#D7F7D8"/>
            <stop offset="55%" stop-color="#87DA99"/>
            <stop offset="100%" stop-color="#4AB868"/>
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#hsbGreenBg)"/>
        <!-- Red emblem circle + white inner ring -->
        <circle cx="20" cy="20" r="14.2" fill="#D80012"/>
        <circle cx="20" cy="20" r="12.2" fill="none" stroke="#FFFFFF" stroke-width="0.95"/>
        <!-- White ancient Chinese spade coin (布币) silhouette -->
        <path d="M17.5 11.1 H22.5 L22.1 14.7 H24.7 C24.6 18.8 25.3 23.4 26.5 27.3 H21.9 L20.4 22.0 H19.6 L18.1 27.3 H13.5 C14.7 23.4 15.4 18.8 15.3 14.7 H17.9 Z" fill="#FFFFFF"/>
        <!-- Red inner seal strokes -->
        <line x1="20" y1="11.1" x2="20" y2="22.1" stroke="#D80012" stroke-width="1.05"/>
        <line x1="18.3" y1="13.7" x2="21.7" y2="13.7" stroke="#D80012" stroke-width="0.95"/>
        <line x1="18.6" y1="18.3" x2="21.4" y2="18.3" stroke="#D80012" stroke-width="0.95"/>
        <!-- Left seal detail -->
        <path d="M16.9 16.4 C16.3 16.4 16.1 17.2 16.1 18.6 V21.4 C16.1 22.2 16.5 22.6 16.9 22.6 C17.3 22.6 17.7 22.2 17.7 21.4 V18.6 C17.7 17.2 17.5 16.4 16.9 16.4 Z" fill="none" stroke="#D80012" stroke-width="0.85"/>
        <line x1="16.2" y1="19.1" x2="17.6" y2="19.1" stroke="#D80012" stroke-width="0.8"/>
        <!-- Right seal diamond + stem detail -->
        <polygon points="23.1,16.4 24.1,18.3 23.1,20.1 22.1,18.3" fill="none" stroke="#D80012" stroke-width="0.85"/>
        <line x1="23.1" y1="20.1" x2="23.1" y2="23.0" stroke="#D80012" stroke-width="0.85"/>
      </svg>
    `,

    // Bank of China 中银 / 中銀 — Signature Crimson Ancient Coin "中" Emblem
    boc: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#ffffff"/>
        <circle cx="20" cy="20" r="12.5" fill="none" stroke="#B81C22" stroke-width="3.2"/>
        <rect x="15.6" y="15.6" width="8.8" height="8.8" rx="1" fill="none" stroke="#B81C22" stroke-width="2.6"/>
        <line x1="20" y1="7.5" x2="20" y2="15.6" stroke="#B81C22" stroke-width="2.8"/>
        <line x1="20" y1="24.4" x2="20" y2="32.5" stroke="#B81C22" stroke-width="2.8"/>
      </svg>
    `,

    // Citibank 花旗 — Signature Navy "citi" with Iconic Red Umbrella Arc
    citi: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#ffffff"/>
        <path d="M17.2 14.5 C20.4 9.6, 26.8 9.6, 30.0 14.5" fill="none" stroke="#EF3340" stroke-width="2.7" stroke-linecap="round"/>
        <text x="19.5" y="27" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="14.5" letter-spacing="-0.4" fill="#003B70">citi</text>
      </svg>
    `,

    // American Express AE — Iconic Blue Square Badge
    ae: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#006FCF"/>
        <rect x="3" y="3" width="34" height="34" rx="7.5" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>
        <text x="20" y="18.5" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="9.2" letter-spacing="0.3" fill="#FFFFFF">AM</text>
        <text x="20" y="29" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="9.2" letter-spacing="0.3" fill="#FFFFFF">EX</text>
      </svg>
    `,

    // Interactive Brokers IBKR — Signature Crimson Rising Wedge + Red Dot
    ibkr: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#ffffff"/>
        <polygon points="10,31 19,17 19,31" fill="#A6101B"/>
        <polygon points="10,31 20,7 20,19" fill="#D81222"/>
        <circle cx="26.5" cy="23.5" r="4.2" fill="#D81222"/>
      </svg>
    `,

    // Longbridge 长桥 — Vibrant Blue Arch / Bridge Emblem
    longbridge: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#1D5EFF"/>
        <path d="M9 26 C12 15, 28 15, 31 26" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M13 26 C15 20, 25 20, 27 26" fill="none" stroke="#93C5FD" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="20" cy="13.5" r="2.2" fill="#FFFFFF"/>
      </svg>
    `,

    // Futu 富途 — Signature Bull Orange & Deep Navy Badge
    futu: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#0B1F4D"/>
        <path d="M10 13 C11 19, 15 20, 20 20 C25 20, 29 19, 30 13 C31 18, 28 24, 24 25 L22 30 L18 30 L16 25 C12 24, 9 18, 10 13 Z" fill="#FF6A00"/>
        <circle cx="16.5" cy="22" r="1.3" fill="#FFFFFF"/>
        <circle cx="23.5" cy="22" r="1.3" fill="#FFFFFF"/>
      </svg>
    `,

    // Huatai 华泰 — Crimson Geometric Crest
    huatai: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#D6001C"/>
        <path d="M11 26 L17 13 L21 21 L25 13 L29 26" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `,

    // Webull 微牛 — Signature Azure Blue Stylized Bull Horns
    webull: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#0075EB"/>
        <path d="M8.5 14.5 C10 21, 14.5 23, 20 23 C25.5 23, 30 21, 31.5 14.5 C31.5 19.5, 28.5 25.5, 23 27 L20 29.5 L17 27 C11.5 25.5, 8.5 19.5, 8.5 14.5 Z" fill="#FFFFFF"/>
        <path d="M14 15.5 C15.5 18.5, 17.5 19.5, 20 19.5 C22.5 19.5, 24.5 18.5, 26 15.5" fill="none" stroke="#93C5FD" stroke-width="2" stroke-linecap="round"/>
      </svg>
    `,

    // Valuable Capital 华盛 — Vibrant Orange-Gold V Crest
    valuable: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <defs>
          <linearGradient id="valGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#F97316"/>
            <stop offset="100%" stop-color="#EA580C"/>
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#valGrad)"/>
        <path d="M11 13 L20 29 L29 13" fill="none" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `,

    // Bonus HK / US Banks if user adds them later
    za: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#00C48C"/>
        <text x="20" y="25" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="14" fill="#FFFFFF">ZA</text>
      </svg>
    `,
    dbs: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#E31837"/>
        <polygon points="20,8 23.5,16.5 32,20 23.5,23.5 20,32 16.5,23.5 8,20 16.5,16.5" fill="#FFFFFF"/>
      </svg>
    `,
    bea: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#C8102E"/>
        <text x="20" y="24.5" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="12" fill="#FFFFFF">BEA</text>
      </svg>
    `,
    schwab: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#00A0DF"/>
        <text x="20" y="24.5" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="11.5" fill="#FFFFFF">CS</text>
      </svg>
    `,
    chase: `
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#117ACA"/>
        <polygon points="15,10 25,10 30,15 30,25 25,30 15,30 10,25 10,15" fill="none" stroke="#FFFFFF" stroke-width="3.2"/>
      </svg>
    `
  };

  function resolveKey(name, id) {
    const raw = `${id || ""} ${name || ""}`.toLowerCase();
    if (raw.includes("hsbc") || raw.includes("匯豐") || raw.includes("汇丰")) return "hsbc";
    if (raw.includes("mox")) return "mox";
    if (raw.includes("渣打") || /\bsc\b/.test(raw) || raw.includes("sc_cc") || raw.includes("standard")) return "sc";
    if (raw.includes("恒生") || raw.includes("恆生") || raw.includes("hsb") || raw.includes("hang seng")) return "hsb";
    if (raw.includes("中银") || raw.includes("中銀") || raw.includes("boc")) return "boc";
    if (raw.includes("花旗") || raw.includes("citi")) return "citi";
    if (raw.includes("amex") || raw.includes("运通") || /\bae\b/.test(raw)) return "ae";
    if (raw.includes("ibkr") || raw.includes("盈透")) return "ibkr";
    if (raw.includes("长桥") || raw.includes("長橋") || raw.includes("longbridge")) return "longbridge";
    if (raw.includes("富途") || raw.includes("futu")) return "futu";
    if (raw.includes("华泰") || raw.includes("華泰") || raw.includes("huatai")) return "huatai";
    if (raw.includes("微牛") || raw.includes("webull")) return "webull";
    if (raw.includes("华盛") || raw.includes("華盛") || raw.includes("valuable")) return "valuable";
    if (raw.includes("za") || raw.includes("众安")) return "za";
    if (raw.includes("dbs") || raw.includes("星展")) return "dbs";
    if (raw.includes("东亚") || raw.includes("東亞") || raw.includes("bea")) return "bea";
    if (raw.includes("schwab") || raw.includes("嘉信")) return "schwab";
    if (raw.includes("chase")) return "chase";
    return null;
  }

  function renderHtml(name, id, fallbackClass = "bank") {
    const key = resolveKey(name, id);
    if (key && LOGOS[key]) {
      return `<div class="acct-avatar brand-logo" title="${String(name || "").replace(/"/g, "&quot;")}">${LOGOS[key]}</div>`;
    }
    const shortTxt = String(name || "?").trim().slice(0, 2).toUpperCase();
    return `<div class="acct-avatar ${fallbackClass}">${shortTxt}</div>`;
  }

  // Default sub-card templates for HK credit card issuers
  const CARD_SUGGESTIONS = {
    hsbc: ["Red卡", "Visa Signature", "EveryMile", "Pulse 银联", "Premier"],
    boc: ["Chill卡", "Cheers Visa", "SOGO卡", "淘宝卡"],
    sc: ["Simply Cash", "国泰 Mastercard", "Smart卡"],
    ae: ["白金卡", "Explorer", "Blue Cash"],
    hsb: ["MMPOWER", "enJoy卡", "Travel+"],
    mox: ["Mox Credit"],
    citi: ["Cash Back", "Rewards", "PremierMiles"]
  };

  function getCardSuggestions(name, id) {
    const key = resolveKey(name, id);
    return (key && CARD_SUGGESTIONS[key]) || ["主卡", "附属卡", "Visa", "Mastercard"];
  }

  return { renderHtml, resolveKey, getCardSuggestions };
})();
