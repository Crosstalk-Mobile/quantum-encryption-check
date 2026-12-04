// Quantum Encryption Check: records the TLS key exchange of each tab's top-level page and
// colors the toolbar icon. Uses Firefox's webRequest.getSecurityInfo API,
// which only works inside a blocking onHeadersReceived listener.

const tabState = new Map();

const ICONS = {
  pq: "icons/green.svg",
  classical: "icons/red.svg",
  insecure: "icons/red.svg",
  unknown: "icons/gray.svg",
};

const TITLES = {
  pq: "Quantum-safe: this site uses post-quantum key exchange",
  classical: "Not quantum-safe: classical key exchange only",
  insecure: "Not encrypted: this page uses plain HTTP",
  unknown: "Quantum Encryption Check: no data for this page",
};

// Firefox reports hybrid PQ groups as e.g. "mlkem768x25519" (current) or
// "xyber76800" / "x25519Kyber768" (older draft versions).
function isPostQuantum(group) {
  return /mlkem|kyber|xyber/i.test(group || "");
}

// Alerts: at most one per host per browser session.
let alertsEnabled = true;
const alertedHosts = new Set();

browser.storage.local.get({ alertsEnabled: true }).then((v) => {
  alertsEnabled = v.alertsEnabled;
});
browser.storage.onChanged.addListener((changes) => {
  if (changes.alertsEnabled) alertsEnabled = changes.alertsEnabled.newValue;
});

// Alerts are decided once the page finishes loading, using the tab's final
// state. That way an http -> https redirect never triggers a false alert,
// and the panel doesn't open over a half-drawn page.
const alertCheckTabs = new Set();

function runAlertCheck(tabId, tab) {
  alertCheckTabs.delete(tabId);
  const state = tabState.get(tabId);
  if (!alertsEnabled || !state || state.status === "pq" || state.status === "unknown") return;
  if (hostOf(tab.url) !== state.host || alertedHosts.has(state.host)) return;
  alertedHosts.add(state.host);
  deliverAlert(tabId, state);
}

// If you're looking at the tab, open the Quantum Encryption Check panel on it. Otherwise
// (background tab, other window focused) fall back to a desktop notification.
async function deliverAlert(tabId, state) {
  try {
    const tab = await browser.tabs.get(tabId);
    const win = await browser.windows.get(tab.windowId);
    if (tab.active && win.focused) {
      await browser.browserAction.openPopup({ windowId: tab.windowId });
      return;
    }
  } catch (e) {
    console.warn("Quantum Encryption Check: could not open panel, using a notification instead.", e);
  }
  notify(tabId, state);
}

function notify(tabId, state) {
  const message =
    state.status === "insecure"
      ? `${state.host} is not encrypted at all (plain HTTP).`
      : `${state.host} uses classical encryption only (${state.keaGroupName || "unknown group"}). Traffic recorded today could be decrypted by a future quantum computer.`;
  browser.notifications
    .create(`pq-${tabId}-${Date.now()}`, {
      type: "basic",
      iconUrl: "icons/red-96.png",
      title: state.status === "insecure" ? "Not encrypted" : "Not quantum-safe",
      message,
    })
    .catch((e) => console.warn("Quantum Encryption Check: notification failed.", e));
}

// Clicking a notification brings its tab to the front and opens the panel.
browser.notifications.onClicked.addListener(async (id) => {
  browser.notifications.clear(id);
  const tabId = Number(id.split("-")[1]);
  try {
    const tab = await browser.tabs.update(tabId, { active: true });
    await browser.windows.update(tab.windowId, { focused: true });
    await browser.browserAction.openPopup({ windowId: tab.windowId });
  } catch {}
});

function hostOf(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

function applyIcon(tabId, tabUrl) {
  let state = tabState.get(tabId);
  // Guard against stale data if the tab has moved to another host.
  if (state && tabUrl && hostOf(tabUrl) !== state.host) state = null;
  const status = state ? state.status : "unknown";
  browser.browserAction.setIcon({ tabId, path: ICONS[status] }).catch(() => {});
  browser.browserAction.setTitle({ tabId, title: TITLES[status] }).catch(() => {});
}

function buildState(details, info) {
  const url = new URL(details.url);
  const base = { url: details.url, host: url.hostname, checkedAt: Date.now() };
  if (url.protocol !== "https:") return { ...base, status: "insecure" };
  const cert = info.certificates && info.certificates[0];
  return {
    ...base,
    status: isPostQuantum(info.keaGroupName) ? "pq" : "classical",
    keaGroupName: info.keaGroupName || "",
    protocolVersion: info.protocolVersion || "",
    cipherSuite: info.cipherSuite || "",
    signatureSchemeName: info.signatureSchemeName || "",
    usedEch: !!info.usedEch,
    tlsState: info.state,
    certIssuer: cert ? cert.issuer : "",
    certSubject: cert ? cert.subject : "",
    certValidTo: cert && cert.validity ? cert.validity.end : null,
  };
}

// Tabs that loaded before the extension started (install, update, reload,
// browser restore) have no data. For those we send our own HEAD request to
// the same host and read its TLS info instead. host -> Set of tabIds.
const pendingProbes = new Map();

function probeTab(tabId, tabUrl) {
  if (!/^https?:/.test(tabUrl || "") || tabState.has(tabId)) return;
  const host = hostOf(tabUrl);
  if (!pendingProbes.has(host)) {
    pendingProbes.set(host, new Set());
    const origin = new URL(tabUrl).origin + "/";
    fetch(origin, { method: "HEAD", cache: "no-store", credentials: "omit", redirect: "manual" })
      .catch(() => {})
      .finally(() => setTimeout(() => pendingProbes.delete(host), 2000));
  }
  pendingProbes.get(host).add(tabId);
}

browser.webRequest.onHeadersReceived.addListener(
  async (details) => {
    if (details.tabId >= 0 || details.method !== "HEAD") return;
    const host = hostOf(details.url);
    const tabs = pendingProbes.get(host);
    if (!tabs) return;
    let info = {};
    try {
      if (details.url.startsWith("https:")) {
        info = await browser.webRequest.getSecurityInfo(details.requestId, {});
      }
    } catch {
      return;
    }
    for (const tabId of tabs) {
      if (tabState.has(tabId)) continue;
      const tab = await browser.tabs.get(tabId).catch(() => null);
      if (!tab || hostOf(tab.url) !== host) continue;
      // Report the tab's own URL, not the probe's.
      const state = { ...buildState({ url: details.url }, info), url: tab.url, probed: true };
      tabState.set(tabId, state);
      applyIcon(tabId, tab.url);
      runAlertCheck(tabId, tab);
    }
    pendingProbes.delete(host);
  },
  { urls: ["<all_urls>"], types: ["xmlhttprequest"] },
  ["blocking"]
);

browser.webRequest.onHeadersReceived.addListener(
  async (details) => {
    if (details.tabId < 0) return;
    // Redirects (e.g. http -> https) aren't the page you end up on.
    if (details.statusCode >= 300 && details.statusCode < 400) return;
    let state;
    try {
      const info = details.url.startsWith("https:")
        ? await browser.webRequest.getSecurityInfo(details.requestId, {})
        : {};
      state = buildState(details, info);
    } catch (e) {
      state = { url: details.url, host: hostOf(details.url), status: "unknown", error: String(e) };
    }
    tabState.set(details.tabId, state);
    applyIcon(details.tabId);
    alertCheckTabs.add(details.tabId);
  },
  { urls: ["<all_urls>"], types: ["main_frame"] },
  ["blocking"]
);

// Firefox resets per-tab icons when a navigation commits, which happens
// after onHeadersReceived. Reapply on every load-status change.
browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url && !/^https?:/.test(changeInfo.url)) tabState.delete(tabId);
  if (changeInfo.status || changeInfo.url) applyIcon(tabId, tab.url);
  if (changeInfo.status === "complete") {
    probeTab(tabId, tab.url);
    if (alertCheckTabs.has(tabId)) runAlertCheck(tabId, tab);
  }
});

// Check the tab you switch to, and every open tab at startup.
browser.tabs.onActivated.addListener(({ tabId }) => {
  browser.tabs.get(tabId).then((tab) => probeTab(tabId, tab.url), () => {});
});
browser.tabs.query({}).then((tabs) => {
  for (const tab of tabs) if (!tab.discarded) probeTab(tab.id, tab.url);
});

browser.tabs.onRemoved.addListener((tabId) => {
  tabState.delete(tabId);
  alertCheckTabs.delete(tabId);
});

browser.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === "getState") {
    const state = tabState.get(msg.tabId);
    if (state) return Promise.resolve(state);
    // No data yet: probe now and give it a moment.
    return browser.tabs.get(msg.tabId).then(async (tab) => {
      probeTab(msg.tabId, tab.url);
      for (let i = 0; i < 20 && !tabState.has(msg.tabId); i++) {
        await new Promise((r) => setTimeout(r, 150));
      }
      return tabState.get(msg.tabId) || null;
    });
  }
});
