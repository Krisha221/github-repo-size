// Injected on demand. Pressing the shortcut again closes the panel.
(() => {
  const HOST_ID = "gh-repo-size-panel-host";
  const existing = document.getElementById(HOST_ID);
  if (existing) { existing.remove(); return; }

  // ---------- file classification ----------
  // Groups: important (core source to review), deps (manifests, lockfiles, build/CI config,
  // vendored & generated code), tests, docs, assets (media, data, binaries, other).
  const CODE_EXT = new Set(("js mjs cjs jsx ts tsx py pyw rb go rs java kt kts scala groovy c h cc cpp cxx hpp hh hxx " +
    "cs fs vb swift m mm php pl pm r jl lua dart ex exs erl hrl clj cljs elm hs ml mli nim zig v sol " +
    "sh bash zsh fish ps1 bat cmd vue svelte astro html htm css scss sass less styl sql graphql gql " +
    "proto asm s wat cu cuh f f90 f95 pas d cr coffee tf hcl ipynb").split(" "));
  const DOC_EXT = new Set("md mdx markdown rst txt adoc asciidoc org tex rtf pdf doc docx".split(" "));
  const CONFIG_EXT = new Set("json jsonc json5 yaml yml toml ini cfg conf env properties xml plist gradle cmake mk".split(" "));
  const DATA_EXT = new Set("csv tsv parquet db sqlite sqlite3 npy npz pkl pickle h5 hdf5 arrow feather avro jsonl ndjson".split(" "));
  const MEDIA_EXT = new Set(("png jpg jpeg gif svg webp ico bmp tif tiff psd ai sketch fig mp3 wav ogg flac m4a " +
    "mp4 mov webm avi mkv ttf otf woff woff2 eot glb gltf obj fbx stl blend").split(" "));
  const BINARY_EXT = new Set("zip gz tgz tar rar 7z jar war exe dll so dylib a o class bin dat apk ipa dmg iso whl wasm".split(" "));

  // Dependency manifests (the files that declare what a project depends on)
  const MANIFESTS = new Set(["package.json", "cargo.toml", "go.mod", "pyproject.toml", "setup.py", "setup.cfg",
    "pipfile", "environment.yml", "environment.yaml", "gemfile", "composer.json", "pom.xml", "build.gradle",
    "build.gradle.kts", "settings.gradle", "settings.gradle.kts", "build.sbt", "package.swift", "podfile",
    "cartfile", "pubspec.yaml", "mix.exs", "rebar.config", "deno.json", "deno.jsonc", "vcpkg.json", "conanfile.txt",
    "conanfile.py", "packages.config", "directory.packages.props", "project.clj", "deps.edn", "stack.yaml",
    "dune-project", "build.zig.zon", "flake.nix", "default.nix", "description", "renv.lock"]);
  const MANIFEST_RE = /^requirements[\w.-]*\.(txt|in)$|\.(csproj|fsproj|vbproj|sln|gemspec|cabal|nimble|podspec|opam)$/;
  const LOCKFILES = new Set(["package-lock.json", "npm-shrinkwrap.json", "yarn.lock", "pnpm-lock.yaml", "bun.lockb",
    "bun.lock", "cargo.lock", "go.sum", "go.work.sum", "poetry.lock", "pipfile.lock", "uv.lock", "pdm.lock",
    "gemfile.lock", "composer.lock", "podfile.lock", "cartfile.resolved", "package.resolved", "pubspec.lock",
    "mix.lock", "flake.lock", "deno.lock", "gradle.lockfile", "packages.lock.json", "conda-lock.yml"]);
  const BUILD_NAMES = new Set(["dockerfile", "makefile", "cmakelists.txt", "procfile", "rakefile", "vagrantfile",
    "jenkinsfile", "justfile", "taskfile.yml", "gradlew", "gradlew.bat", "mvnw", "mvnw.cmd", "build.rs", "build.zig",
    "meson.build", "bazel", "build.bazel", "workspace", "module.bazel", "docker-compose.yml", "docker-compose.yaml",
    "compose.yml", "compose.yaml", "tsconfig.json", "jsconfig.json", "tox.ini", "noxfile.py", "manifest.in"]);
  const BUILD_CFG_RE = /^(\.[\w.-]+|[\w.-]+\.config\.[cm]?[jt]s|[\w.-]+rc(\.[\w]+)?|tsconfig[\w.-]*\.json|rust-toolchain(\.toml)?|gradle\.properties)$/;
  const CI_RE = /^(\.github|\.circleci|\.gitlab|\.buildkite|\.husky|\.devcontainer|\.vscode|\.idea)\/|^(\.gitlab-ci\.yml|\.travis\.yml|azure-pipelines\.yml|appveyor\.yml|bitbucket-pipelines\.yml|netlify\.toml|vercel\.json|renovate\.json|\.pre-commit-config\.yaml)$/i;
  const VENDOR_RE = /(^|\/)(node_modules|vendor|vendors|third_party|thirdparty|third-party|external|extern|deps|bower_components|\.yarn|\.cargo|dist|build|out|target|bin|obj|site-packages|venv|\.venv|Pods)\//i;
  const GENERATED_RE = /\.min\.(js|css)$|\.(map|d\.ts|pb\.go|pb\.cc|pb\.h|g\.dart|freezed\.dart|designer\.cs)$|_pb2(_grpc)?\.py$|\.generated\.|(^|\/)(generated|__generated__|gen)\//i;
  const TEST_RE = /(^|\/)(tests?|__tests__|__mocks__|spec|specs|testing|testdata|fixtures|e2e|benches|benchmarks?)\/|(\.|_|-)(test|spec)s?\.[a-z0-9.]+$|(^|\/)test_[^/]+$|(^|\/)conftest\.py$/i;
  const DOC_NAMES = new Set(["license", "licence", "copying", "notice", "authors", "contributors", "changelog",
    "changes", "history", "readme", "codeowners", "security", "code_of_conduct", "contributing"]);

  function extOf(path) {
    const name = path.split("/").pop().toLowerCase();
    const dot = name.lastIndexOf(".");
    return { name, ext: dot > 0 ? name.slice(dot + 1) : "" };
  }

  function classify(path) {
    const { name, ext } = extOf(path);
    const base = name.replace(/\.[^.]+$/, "");
    if (LOCKFILES.has(name)) return ["deps", "lock"];
    if (MANIFESTS.has(name) || MANIFEST_RE.test(name)) return ["deps", "manifest"];
    if (CI_RE.test(path)) return ["deps", "ci"];
    if (VENDOR_RE.test(path)) return ["deps", "vendored"];
    if (GENERATED_RE.test(path)) return ["deps", "generated"];
    if (BUILD_NAMES.has(name) || /^dockerfile/.test(name)) return ["deps", "build"];
    if (DOC_EXT.has(ext) || DOC_NAMES.has(name) || DOC_NAMES.has(base) || /(^|\/)(docs?|documentation)\//i.test(path) && !CODE_EXT.has(ext)) return ["docs", "docs"];
    if (TEST_RE.test(path)) return ["tests", CODE_EXT.has(ext) ? "testcode" : "testdata"];
    if (BUILD_CFG_RE.test(name) || CONFIG_EXT.has(ext)) return ["deps", "build"];
    if (CODE_EXT.has(ext)) return ["important", ext];
    if (MEDIA_EXT.has(ext)) return ["assets", "media"];
    if (DATA_EXT.has(ext)) return ["assets", "data"];
    if (BINARY_EXT.has(ext)) return ["assets", "binary"];
    return ["assets", "other"];
  }

  // ---------- helpers ----------
  const fmtBytes = (b) => {
    if (b < 1024) return b + " B";
    const u = ["KB", "MB", "GB", "TB"]; let i = -1;
    do { b /= 1024; i++; } while (b >= 1024 && i < u.length - 1);
    return b.toFixed(b < 10 ? 2 : 1) + " " + u[i];
  };
  const fmtNum = (n) => n.toLocaleString();
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function parseRepo() {
    const parts = location.pathname.split("/").filter(Boolean);
    const reserved = new Set(["settings", "orgs", "marketplace", "explore", "topics", "notifications", "new",
      "login", "search", "sponsors", "trending", "collections", "events", "features", "pulls", "issues", "codespaces"]);
    if (parts.length < 2 || reserved.has(parts[0])) return null;
    const owner = parts[0], repo = parts[1].replace(/\.git$/, "");
    let ref = null;
    if ((parts[2] === "tree" || parts[2] === "blob") && parts[3]) ref = decodeURIComponent(parts[3]);
    return { owner, repo, ref };
  }

  async function api(path, token) {
    const headers = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
    if (token) headers.Authorization = "Bearer " + token;
    const res = await fetch("https://api.github.com" + path, { headers });
    if (!res.ok) {
      let msg = `GitHub API error ${res.status}`;
      if (res.status === 404) msg = "Repo not found. If it's private, add a token in the extension options.";
      else if ((res.status === 403 || res.status === 429) && res.headers.get("x-ratelimit-remaining") === "0") {
        const reset = new Date(Number(res.headers.get("x-ratelimit-reset")) * 1000);
        msg = `API rate limit reached (resets ${reset.toLocaleTimeString()}). Add a token in the extension options for a higher limit.`;
      } else if (res.status === 401) msg = "Your saved token was rejected. Update it in the extension options.";
      const err = new Error(msg); err.status = res.status; throw err;
    }
    return res.json();
  }

  // ---------- panel UI ----------
  const host = document.createElement("div");
  host.id = HOST_ID;
  host.style.cssText = "position:fixed;top:72px;right:20px;z-index:2147483647;";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      :host { all: initial; }
      .panel { width: 360px; max-height: calc(100vh - 100px); overflow: auto; box-sizing: border-box;
        font: 13px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
        background: #fff; color: #1f2328; border: 1px solid #d0d7de; border-radius: 12px;
        box-shadow: 0 12px 32px rgba(31,35,40,.18); padding: 16px 18px; }
      @media (prefers-color-scheme: dark) {
        .panel { background: #161b22; color: #e6edf3; border-color: #30363d; box-shadow: 0 12px 32px rgba(0,0,0,.5); }
        .muted, .sub td { color: #8d96a0 !important; } .bar { background: #30363d !important; }
        .stat { background: #0d1117 !important; border-color: #30363d !important; } tr.cat td { border-color: #30363d !important; }
        button { color: #8d96a0 !important; } .warn { background: #3b2e00 !important; color: #e3b341 !important; }
      }
      .head { display: flex; justify-content: space-between; align-items: start; gap: 8px; margin-bottom: 12px; }
      .title { font-weight: 600; font-size: 14px; word-break: break-all; }
      .muted { color: #59636e; font-size: 12px; }
      button { background: none; border: 0; font-size: 18px; line-height: 1; cursor: pointer; color: #59636e; padding: 0 2px; }
      .stats { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px; }
      .stat { border: 1px solid #d0d7de; background: #f6f8fa; border-radius: 8px; padding: 8px 10px; }
      .stat b { display: block; font-size: 17px; font-weight: 600; }
      .stat.key { border-color: #3fb950 !important; border-width: 2px; }
      .stat span.muted { display: block; }
      table { width: 100%; border-collapse: collapse; }
      td { padding: 3px 0; vertical-align: middle; } td.n { text-align: right; white-space: nowrap; padding-left: 10px; font-variant-numeric: tabular-nums; }
      tr.cat td { font-weight: 600; padding-top: 8px; border-top: 1px solid #eaeef2; }
      tr.cat:first-child td { border-top: 0; padding-top: 0; }
      tr.sub td { color: #59636e; font-size: 12px; } tr.sub td:first-child { padding-left: 16px; }
      .dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 7px; }
      .bar { display: flex; height: 8px; border-radius: 4px; overflow: hidden; background: #eaeef2; margin: 2px 0 14px; }
      .bar span { height: 100%; }
      .warn { background: #fff8c5; color: #7d4e00; border-radius: 6px; padding: 6px 8px; font-size: 12px; margin-bottom: 10px; }
      .err { color: #d1242f; } .spin { padding: 18px 0; text-align: center; }
      .foot { margin-top: 12px; }
    </style>
    <div class="panel"><div class="head"><div class="title">Repo size</div><button title="Close (Esc)">×</button></div>
    <div class="body"><div class="spin muted">Loading…</div></div></div>`;
  document.documentElement.appendChild(host);
  const body = root.querySelector(".body");
  const close = () => { host.remove(); document.removeEventListener("keydown", onKey, true); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  root.querySelector("button").addEventListener("click", close);
  document.addEventListener("keydown", onKey, true);

  const COLORS = { important: "#3fb950", deps: "#d29922", tests: "#a371f7", docs: "#58a6ff", assets: "#8b949e" };
  const LABELS = { important: "Important code (core source)", deps: "Dependency & build files", tests: "Tests", docs: "Docs & license", assets: "Assets & other" };
  const SUB_LABELS = { manifest: "Package manifests (package.json, Cargo.toml…)", lock: "Lockfiles (Cargo.lock, yarn.lock…)",
    build: "Build & tool config", ci: "CI / editor config", vendored: "Vendored deps & build output", generated: "Generated / minified",
    testcode: "Test code", testdata: "Fixtures & test data", docs: "Docs", media: "Images, fonts & media", data: "Data files",
    binary: "Archives & binaries", other: "Other" };

  // ---------- main ----------
  (async () => {
    const info = parseRepo();
    if (!info) { body.innerHTML = `<div class="err">Open a GitHub repository page first.</div>`; return; }
    const { ghToken } = await chrome.storage.local.get("ghToken");
    const { owner, repo } = info;
    root.querySelector(".title").textContent = `${owner}/${repo}`;

    try {
      const meta = await api(`/repos/${owner}/${repo}`, ghToken);
      const ref = info.ref || meta.default_branch;
      const tree = await api(`/repos/${owner}/${repo}/git/trees/${encodeURIComponent(ref)}?recursive=1`, ghToken)
        .catch((e) => { if (info.ref && e.status === 404) return api(`/repos/${owner}/${repo}/git/trees/${encodeURIComponent(meta.default_branch)}?recursive=1`, ghToken); throw e; });

      const groups = {}; Object.keys(LABELS).forEach((k) => (groups[k] = { files: 0, bytes: 0, subs: {} }));
      let files = 0, bytes = 0, dirs = 0, submodules = 0, largest = null;
      const keyFiles = [];

      for (const item of tree.tree) {
        if (item.type === "tree") { dirs++; continue; }
        if (item.type === "commit") { submodules++; continue; }
        const size = item.size || 0;
        files++; bytes += size;
        const [g, sub] = classify(item.path);
        const G = groups[g]; G.files++; G.bytes += size;
        const S = (G.subs[sub] ||= { files: 0, bytes: 0 }); S.files++; S.bytes += size;
        if (g === "important" && (!largest || size > largest.size)) largest = { path: item.path, size };
        if (g === "deps" && sub === "manifest" && !item.path.includes("/")) keyFiles.push(item.path);
      }

      const order = Object.keys(LABELS).filter((k) => groups[k].files > 0);
      const pct = (n) => (files ? (n / files) * 100 : 0);
      const row = (label, f, b, cls = "sub") => `<tr class="${cls}"><td>${label}</td><td class="n">${fmtNum(f)}</td><td class="n">${fmtBytes(b)}</td></tr>`;
      const subsSorted = (g) => Object.entries(groups[g].subs).sort((a, b) => b[1].files - a[1].files);
      const imp = groups.important, dep = groups.deps;

      let html = "";
      if (tree.truncated) html += `<div class="warn">This repo is very large; GitHub returned only part of the file list, so counts are lower than the real totals.</div>`;
      html += `<div class="stats">
        <div class="stat"><span class="muted">Files size (${esc(ref)})</span><b>${fmtBytes(bytes)}</b></div>
        <div class="stat"><span class="muted">Total files</span><b>${fmtNum(files)}</b></div>
        <div class="stat key"><span class="muted">Important files (to review)</span><b>${fmtNum(imp.files)}</b><span class="muted">${fmtBytes(imp.bytes)} · ${pct(imp.files).toFixed(0)}% of files</span></div>
        <div class="stat"><span class="muted">Dependency &amp; build files</span><b>${fmtNum(dep.files)}</b><span class="muted">${fmtBytes(dep.bytes)} · ${pct(dep.files).toFixed(0)}% of files</span></div>
      </div>`;
      html += `<div class="bar">${order.map((k) => `<span title="${LABELS[k]}: ${pct(groups[k].files).toFixed(1)}%" style="width:${pct(groups[k].files)}%;background:${COLORS[k]}"></span>`).join("")}</div>`;
      html += `<table>`;
      for (const k of order) {
        html += row(`<span class="dot" style="background:${COLORS[k]}"></span>${LABELS[k]}`, groups[k].files, groups[k].bytes, "cat");
        const subs = subsSorted(k);
        const shown = k === "important" ? subs.slice(0, 8) : subs;
        for (const [s, v] of shown) html += row(k === "important" ? `.${esc(s)}` : (SUB_LABELS[s] || esc(s)), v.files, v.bytes);
        if (k === "important" && subs.length > 8) {
          const rest = subs.slice(8).reduce((a, [, v]) => ({ files: a.files + v.files, bytes: a.bytes + v.bytes }), { files: 0, bytes: 0 });
          html += row(`${subs.length - 8} more languages`, rest.files, rest.bytes);
        }
      }
      html += `</table><div class="foot muted">${fmtNum(dirs)} folders · Git repo size with history: ${fmtBytes(meta.size * 1024)}${submodules ? ` · ${submodules} submodules` : ""}`;
      if (keyFiles.length) html += `<br>Manifests: ${keyFiles.slice(0, 6).map(esc).join(", ")}`;
      if (largest) html += `<br>Largest code file: ${esc(largest.path)} (${fmtBytes(largest.size)})`;
      html += `<br>Press the shortcut again or Esc to close.</div>`;
      body.innerHTML = html;
    } catch (e) {
      body.innerHTML = `<div class="err">${esc(e.message || e)}</div>`;
    }
  })();
})();
