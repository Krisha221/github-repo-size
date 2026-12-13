// Runs the stats panel in a GitHub tab. Triggered by the Chrome shortcut, the toolbar icon,
// or the backup key listener in hotkey.js.
let lastRun = 0;

async function run(tab) {
  if (!tab || !tab.id || !/^https:\/\/github\.com\//.test(tab.url || "")) return;
  // Both the Chrome command and the backup listener may fire for one key press; act once.
  const now = Date.now();
  if (now - lastRun < 400) return;
  lastRun = now;
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
  } catch (e) {
    console.error("GitHub Repo Size: could not inject", e);
  }
}

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== "show-repo-size") return;
  if (!tab) [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  run(tab);
});

chrome.action.onClicked.addListener(run);

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg && msg.type === "show-repo-size" && sender.tab) run(sender.tab);
});
