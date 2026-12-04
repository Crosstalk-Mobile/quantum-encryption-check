const $ = (id) => document.getElementById(id);

const GROUP_NAMES = {
  mlkem768x25519: "X25519 + ML-KEM-768 (hybrid post-quantum)",
  xyber76800: "X25519 + Kyber-768 draft (hybrid post-quantum)",
  x25519: "X25519 (classical)",
  P256: "P-256 (classical)",
  P384: "P-384 (classical)",
  P521: "P-521 (classical)",
};

const COPY = {
  pq: {
    icon: "green.svg",
    headline: "Quantum-safe",
    explain:
      "This connection uses a post-quantum key exchange. Traffic recorded today stays protected even against a future quantum computer.",
  },
  classical: {
    icon: "red.svg",
    headline: "Not quantum-safe",
    explain:
      "This connection is encrypted, but only with classical key exchange. An attacker who records it now could decrypt it once large quantum computers exist.",
  },
  insecure: {
    icon: "red.svg",
    headline: "Not encrypted",
    explain: "This page loaded over plain HTTP. Anyone on the network can read it.",
  },
  unknown: {
    icon: "gray.svg",
    headline: "No data yet",
    explain:
      "Quantum Encryption Check couldn't read a connection for this tab. Browser pages like about: and file: don't have one. If this is a website, try reloading it.",
  },
};

// "TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256" -> "ECDHE RSA, AES 128 GCM SHA256"
function cleanCipher(name) {
  return (name || "").replace(/^TLS_/, "").replace("_WITH_", ", ").replace(/_/g, " ");
}

function cleanIssuer(dn) {
  const m = /(?:^|,\s*)O=("?)([^,"]+)\1/.exec(dn || "");
  if (m) return m[2];
  const cn = /CN=([^,]+)/.exec(dn || "");
  return cn ? cn[1] : dn || "";
}

function render(state, tab) {
  const status = state ? state.status : "unknown";
  const copy = COPY[status];

  $("hero").className = "hero " + status;
  $("badge").src = "../icons/" + copy.icon;
  $("headline").textContent = copy.headline;
  $("explain").textContent = copy.explain;

  let host = state ? state.host : "";
  if (!host && tab && tab.url) {
    try { host = new URL(tab.url).hostname || tab.url; } catch { host = tab.url; }
  }
  $("host").textContent = host;

  if (state && (status === "pq" || status === "classical")) {
    $("kea").textContent = GROUP_NAMES[state.keaGroupName] || state.keaGroupName || "Unknown";
    $("proto").textContent = state.protocolVersion.replace("TLSv", "TLS ");
    $("cipher").textContent = cleanCipher(state.cipherSuite) || "Unknown";
    $("sig").textContent = state.signatureSchemeName || "Unknown";
    $("issuer").textContent = cleanIssuer(state.certIssuer) || "Unknown";
    $("ech").textContent = state.usedEch ? "Yes" : "No";
    $("details").hidden = false;
  }
}

for (const link of document.querySelectorAll('a[href="https://crosstalkmobile.com"]')) {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    browser.tabs.create({ url: "https://crosstalkmobile.com" });
    window.close();
  });
}

browser.storage.local.get({ alertsEnabled: true }).then((v) => {
  $("alerts").checked = v.alertsEnabled;
});
$("alerts").addEventListener("change", (e) => {
  browser.storage.local.set({ alertsEnabled: e.target.checked });
});

(async () => {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  const state = tab ? await browser.runtime.sendMessage({ type: "getState", tabId: tab.id }) : null;
  render(state, tab);
})();
