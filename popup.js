const toggle = document.getElementById("show-sponsored");
const status = document.getElementById("status");
const support = document.getElementById("support");

// Add the verified Buy Me a Coffee page URL before publishing.
const BUY_ME_A_COFFEE_URL = "";

if (BUY_ME_A_COFFEE_URL) {
  support.href = BUY_ME_A_COFFEE_URL;
  support.hidden = false;
}

function render(showSponsored) {
  toggle.checked = showSponsored;
  status.textContent = showSponsored ? "Visible on Amazon" : "Hidden on Amazon";
}

chrome.storage.sync.get({ showSponsored: false }, ({ showSponsored }) => {
  render(showSponsored);
});

toggle.addEventListener("change", () => {
  const showSponsored = toggle.checked;
  render(showSponsored);
  chrome.storage.sync.set({ showSponsored });
});
