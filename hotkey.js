// Backup shortcut listener on github.com, in case Chrome didn't register the command
// (another extension or the browser already uses Alt+Shift+S).
window.addEventListener("keydown", (e) => {
  // e.code is used because on macOS Option+Shift+S types a special character into e.key.
  if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === "KeyS") {
    e.preventDefault();
    e.stopPropagation();
    try { chrome.runtime.sendMessage({ type: "show-repo-size" }); } catch (_) { /* extension was reloaded; refresh the page */ }
  }
}, true);
