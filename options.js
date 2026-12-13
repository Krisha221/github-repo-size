const input = document.getElementById("token");
const status = document.getElementById("status");

chrome.storage.local.get("ghToken", ({ ghToken }) => { input.value = ghToken || ""; });

document.getElementById("save").addEventListener("click", () => {
  chrome.storage.local.set({ ghToken: input.value.trim() }, () => {
    status.textContent = "Saved";
    setTimeout(() => (status.textContent = ""), 1500);
  });
});
