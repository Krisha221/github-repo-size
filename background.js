// Runs the stats panel in the active tab when the shortcut or toolbar icon is used.
async function run(tab) {
  if (!tab || !tab.id || !/^https:\/\/github\.com\//.test(tab.url || "")) return;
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
