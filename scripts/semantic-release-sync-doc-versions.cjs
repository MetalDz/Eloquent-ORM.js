const fs = require("fs");
const path = require("path");
const { syncSupportedVersions } = require("./sync-supported-versions.cjs");

const VERSION_LINE_REGEX = /Version:\s*`[^`]+`/g;
const SEMVER_REGEX = /\b\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?\b/g;
const CURRENT_PACKAGE_VERSION_REGEX = /Current package version:\s*`[^`]+`/g;
const RELEASE_HISTORY_TITLE_REGEX = /title:\s*Release History \/ v[^\r\n]+ \/ Latest Release Notes/g;
const RELEASE_HISTORY_HEADING_REGEX = /^# Release History \/ v[^\r\n]+ \/ Latest Release Notes$/gm;
const QUICK_INFO_SOURCE_FILE = "PACKAGE-UPDATE-SUMMARY.md";
const QUICK_INFO_TARGET_FILE = "README.md";
const LATEST_RELEASE_DOC_TARGETS = [
  path.join("docs", "release", "latest-release-summary.mdx"),
  path.join("src", "documentation", "latest-release-summary.md"),
];
const LATEST_HEADLINE_START = "<!-- latest-package-headline:start -->";
const LATEST_HEADLINE_END = "<!-- latest-package-headline:end -->";
const LATEST_HEADLINE_MDX_START = "{/* latest-package-headline:start */}";
const LATEST_HEADLINE_MDX_END = "{/* latest-package-headline:end */}";
const LATEST_UPDATE_START = "<!-- latest-package-update:start -->";
const LATEST_UPDATE_END = "<!-- latest-package-update:end -->";
const LATEST_UPDATE_MDX_START = "{/* latest-package-update:start */}";
const LATEST_UPDATE_MDX_END = "{/* latest-package-update:end */}";
const RELEASE_LINEUP_START = "<!-- release-lineup:start -->";
const RELEASE_LINEUP_END = "<!-- release-lineup:end -->";
const QUICK_INFO_START = "<!-- package-quick-info:start -->";
const QUICK_INFO_END = "<!-- package-quick-info:end -->";
const LATEST_RELEASE_SUMMARY_TITLE_REGEX = /title:\s*Latest Release Summary \/ v[^\r\n]+/g;
const LATEST_RELEASE_SUMMARY_HEADING_REGEX = /^# Latest Release Summary \/ v[^\r\n]+$/gm;

function walkFiles(rootDir, extensions, output = []) {
  if (!fs.existsSync(rootDir)) {
    return output;
  }

  for (const entry of fs.readdirSync(rootDir, { withFileTypes: true })) {
    const fullPath = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, extensions, output);
      continue;
    }

    if (extensions.has(path.extname(entry.name))) {
      output.push(fullPath);
    }
  }

  return output;
}

function updateVersionMarkers(filePath, version) {
  const original = fs.readFileSync(filePath, "utf8");
  const updated = original
    .replace(VERSION_LINE_REGEX, `Version: \`${version}\``)
    .replace(CURRENT_PACKAGE_VERSION_REGEX, `Current package version: \`${version}\``)
    .replace(
      RELEASE_HISTORY_TITLE_REGEX,
      `title: Release History / v${version} / Latest Release Notes`,
    )
    .replace(
      RELEASE_HISTORY_HEADING_REGEX,
      `# Release History / v${version} / Latest Release Notes`,
    )
    .replace(
      LATEST_RELEASE_SUMMARY_TITLE_REGEX,
      `title: Latest Release Summary / v${version}`,
    )
    .replace(
      LATEST_RELEASE_SUMMARY_HEADING_REGEX,
      `# Latest Release Summary / v${version}`,
    );
  if (updated === original) {
    return false;
  }

  fs.writeFileSync(filePath, updated, "utf8");
  return true;
}

function updatePackageJson(packageJsonPath, version) {
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
  let changed = false;

  if (packageJson.version !== version) {
    packageJson.version = version;
    changed = true;
  }

  if (typeof packageJson.readme === "string") {
    const nextReadme = packageJson.readme.replace(SEMVER_REGEX, version);
    if (nextReadme !== packageJson.readme) {
      packageJson.readme = nextReadme;
      changed = true;
    }
  }

  if (changed) {
    fs.writeFileSync(packageJsonPath, `${JSON.stringify(packageJson, null, 2)}\n`, "utf8");
  }

  return changed;
}

function extractMarkedBlock(content, startMarker, endMarker) {
  const startIndex = content.indexOf(startMarker);
  const endIndex = content.indexOf(endMarker);

  if (startIndex === -1 || endIndex === -1 || endIndex <= startIndex) {
    return null;
  }

  return content.slice(startIndex + startMarker.length, endIndex).trim();
}

function replaceMarkedBlock(content, startMarker, endMarker, replacementBlock) {
  const startIndex = content.indexOf(startMarker);
  const endIndex = content.indexOf(endMarker);

  if (startIndex === -1 || endIndex === -1 || endIndex <= startIndex) {
    return content;
  }

  const before = content.slice(0, startIndex);
  const after = content.slice(endIndex + endMarker.length);
  return `${before}${replacementBlock}${after}`;
}

function normalizeLatestUpdate(content) {
  return content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !line.startsWith("#"))
    .map((line) =>
      line
        .replace(/^[-*]+\s*/, "")
        .replace(/\s+\(\[[0-9a-f]{7,40}\]\([^)]+\)\)$/i, "")
        .trim(),
    )
    .filter(Boolean)
    .map((line) => `${line[0].toUpperCase()}${line.slice(1)}`)
    .join("; ");
}

function normalizeHeadline(content) {
  const normalized = normalizeLatestUpdate(content);
  return normalized.endsWith(".") ? normalized : `${normalized}.`;
}

function extractReleaseNotes(changelogContent, version) {
  const headingRegex =
    /^#{1,2}\s+(?:\[([0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?)\]\([^)]+\)|([0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?))\s+\([^)]+\)\s*$/gm;
  const headings = Array.from(changelogContent.matchAll(headingRegex));
  const releaseIndex = headings.findIndex(
    (heading) => (heading[1] || heading[2]) === version,
  );
  if (releaseIndex === -1) {
    return null;
  }

  const releaseHeading = headings[releaseIndex];
  const notesStart = releaseHeading.index + releaseHeading[0].length;
  const nextHeading = headings[releaseIndex + 1];
  const notesEnd = nextHeading ? nextHeading.index : changelogContent.length;
  const notes = changelogContent.slice(notesStart, notesEnd).trim();
  if (!notes) {
    throw new Error(`CHANGELOG.md has no release notes for version ${version}.`);
  }

  const items = Array.from(
    notes.matchAll(/^\s{0,3}[-*]\s+(.+)$/gm),
    (match) =>
      match[1]
        .replace(/\s+\(\[[0-9a-f]{7,40}\]\([^)]+\)\)$/i, "")
        .trim(),
  ).filter(Boolean);
  const firstItem = items[0];
  if (!firstItem) {
    throw new Error(`CHANGELOG.md has no change entries for version ${version}.`);
  }

  const headlineBase = `${firstItem[0].toUpperCase()}${firstItem.slice(1)}`;
  const additionalChanges =
    items.length > 1
      ? ` (plus ${items.length - 1} more documented change${items.length === 2 ? "" : "s"})`
      : "";
  const headline = normalizeHeadline(`${headlineBase}${additionalChanges}`);

  return { headline, notes };
}

function replaceRequiredMarkedBlock(content, startMarker, endMarker, replacement, filePath) {
  const startIndex = content.indexOf(startMarker);
  const endIndex = content.indexOf(endMarker);
  if (
    startIndex === -1 ||
    endIndex === -1 ||
    endIndex <= startIndex ||
    startIndex !== content.lastIndexOf(startMarker) ||
    endIndex !== content.lastIndexOf(endMarker)
  ) {
    throw new Error(`Expected one well-formed ${startMarker} block in ${filePath}.`);
  }
  return replaceMarkedBlock(
    content,
    startMarker,
    endMarker,
    [startMarker, replacement, endMarker].join("\n"),
  );
}

function syncLatestReleaseSummaryFromChangelog(cwd, version) {
  const changelogPath = path.join(cwd, "CHANGELOG.md");
  const summaryPath = path.join(cwd, QUICK_INFO_SOURCE_FILE);
  if (!fs.existsSync(changelogPath) || !fs.existsSync(summaryPath)) {
    return [];
  }

  const releaseNotes = extractReleaseNotes(
    fs.readFileSync(changelogPath, "utf8"),
    version,
  );
  if (!releaseNotes) {
    throw new Error(`CHANGELOG.md has no release entry for package version ${version}.`);
  }

  const original = fs.readFileSync(summaryPath, "utf8");
  const withHeadline = replaceRequiredMarkedBlock(
    original,
    LATEST_HEADLINE_START,
    LATEST_HEADLINE_END,
    `- ${releaseNotes.headline}`,
    summaryPath,
  );
  const updated = replaceRequiredMarkedBlock(
    withHeadline,
    LATEST_UPDATE_START,
    LATEST_UPDATE_END,
    releaseNotes.notes,
    summaryPath,
  );

  if (updated === original) {
    return [];
  }
  fs.writeFileSync(summaryPath, updated, "utf8");
  return [summaryPath];
}

function escapeMdxContent(content) {
  return content
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/{/g, "&#123;")
    .replace(/}/g, "&#125;");
}

function normalizeDocsUrl(homepage) {
  const trimmed = String(homepage || "https://alphaconsultings.mintlify.app/").trim();
  return trimmed.replace(/\/+$/, "");
}

function extractPublishedReleaseVersions(changelogContent) {
  return Array.from(
    changelogContent.matchAll(
      /^#{1,2}\s+(?:\[(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\]\([^)]+\)|(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?))\s+\([^)]+\)/gm,
    ),
  )
    .map((match) => match[1] || match[2])
    .filter(Boolean);
}

function getReleaseLineup(cwd, version) {
  const changelogPath = path.join(cwd, "CHANGELOG.md");
  if (!fs.existsSync(changelogPath)) {
    return {
      latestVersion: version,
      oldVersion: null,
      latestRelease: `v${version} latest`,
      oldRelease: null,
    };
  }

  const changelogContent = fs.readFileSync(changelogPath, "utf8");
  const releaseVersions = extractPublishedReleaseVersions(changelogContent);
  const latestVersion = releaseVersions[0] || version;
  const oldVersion = releaseVersions.find((entry) => entry !== latestVersion) || null;

  return {
    latestVersion,
    oldVersion,
    latestRelease: `v${latestVersion} latest`,
    oldRelease: oldVersion ? `v${oldVersion}` : null,
  };
}

function parseCoreSemver(version) {
  const match = String(version || "").match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!match) {
    return null;
  }

  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  };
}

function getReleaseKind(latestVersion, oldVersion) {
  if (!oldVersion) {
    return "Initial release";
  }

  const latest = parseCoreSemver(latestVersion);
  const old = parseCoreSemver(oldVersion);

  if (!latest || !old) {
    return "Release update";
  }

  if (latest.major !== old.major) {
    return "Major release";
  }

  if (latest.minor !== old.minor) {
    return "Minor release";
  }

  if (latest.patch !== old.patch) {
    return "Fix release";
  }

  return "Release update";
}

function renderReleaseLineupBlock({ latestRelease, oldRelease }) {
  return [
    RELEASE_LINEUP_START,
    "Latest Release:",
    `- \`${latestRelease}\``,
    "",
    "Old Release:",
    oldRelease ? `- \`${oldRelease}\`` : "- none yet",
    RELEASE_LINEUP_END,
  ].join("\n");
}

function renderQuickInfoBlock({
  packageName,
  version,
  docsUrl,
  latestHeadline,
  latestUpdate,
  latestRelease,
  oldRelease,
}) {
  return [
    QUICK_INFO_START,
    "Quick info:",
    `- Package: \`${packageName}\``,
    `- Version: \`v${version}\``,
    `- Latest release: \`${latestRelease}\``,
    `- What's new: [${latestHeadline}](${docsUrl}/release/latest-release-summary)`,
    `- Old release: ${oldRelease ? `\`${oldRelease}\`` : "none yet"}`,
    `- Latest update: ${latestUpdate}`,
    `- Official docs: ${docsUrl}`,
    `- Quick start: ${docsUrl}/getting-started/quick-start`,
    `- Release history: ${docsUrl}/release/history`,
    "- Latest release notes: [PACKAGE-UPDATE-SUMMARY.md](./PACKAGE-UPDATE-SUMMARY.md)",
    QUICK_INFO_END,
  ].join("\n");
}

function syncQuickInfoFiles(cwd, packageJson) {
  const sourcePath = path.join(cwd, QUICK_INFO_SOURCE_FILE);
  const targetPath = path.join(cwd, QUICK_INFO_TARGET_FILE);

  if (!fs.existsSync(sourcePath) || !fs.existsSync(targetPath)) {
    return [];
  }

  const sourceOriginal = fs.readFileSync(sourcePath, "utf8");
  const latestHeadlineBlock = extractMarkedBlock(
    sourceOriginal,
    LATEST_HEADLINE_START,
    LATEST_HEADLINE_END,
  );
  const latestUpdateBlock = extractMarkedBlock(
    sourceOriginal,
    LATEST_UPDATE_START,
    LATEST_UPDATE_END,
  );

  if (!latestHeadlineBlock || !latestUpdateBlock) {
    return [];
  }

  const latestHeadline = normalizeHeadline(latestHeadlineBlock);
  const latestUpdate = normalizeLatestUpdate(latestUpdateBlock);
  const docsUrl = normalizeDocsUrl(packageJson.homepage);
  const { latestVersion, oldVersion, latestRelease, oldRelease } = getReleaseLineup(
    cwd,
    packageJson.version || "0.0.0",
  );
  const renderedReleaseLineup = renderReleaseLineupBlock({
    latestRelease,
    oldRelease,
  });
  const renderedQuickInfo = renderQuickInfoBlock({
    packageName: packageJson.name || "@alpha.consultings/eloquent-orm.js",
    version: packageJson.version || "0.0.0",
    docsUrl,
    latestHeadline,
    latestUpdate,
    latestRelease,
    oldRelease,
  });

  const changedFiles = [];
  const sourceWithReleaseLineup = replaceMarkedBlock(
    sourceOriginal,
    RELEASE_LINEUP_START,
    RELEASE_LINEUP_END,
    renderedReleaseLineup,
  );
  const sourceUpdated = replaceMarkedBlock(
    sourceWithReleaseLineup,
    QUICK_INFO_START,
    QUICK_INFO_END,
    renderedQuickInfo,
  );
  if (sourceUpdated !== sourceOriginal) {
    fs.writeFileSync(sourcePath, sourceUpdated, "utf8");
    changedFiles.push(sourcePath);
  }

  const targetOriginal = fs.readFileSync(targetPath, "utf8");
  const targetUpdated = replaceMarkedBlock(
    targetOriginal,
    QUICK_INFO_START,
    QUICK_INFO_END,
    renderedQuickInfo,
  );
  if (targetUpdated !== targetOriginal) {
    fs.writeFileSync(targetPath, targetUpdated, "utf8");
    changedFiles.push(targetPath);
  }

  for (const relativeTarget of LATEST_RELEASE_DOC_TARGETS) {
    const latestReleaseDocPath = path.join(cwd, relativeTarget);
    if (!fs.existsSync(latestReleaseDocPath)) {
      continue;
    }

    const original = fs.readFileSync(latestReleaseDocPath, "utf8");
    const isMdx = latestReleaseDocPath.endsWith(".mdx");
    const headlineStartMarker = isMdx ? LATEST_HEADLINE_MDX_START : LATEST_HEADLINE_START;
    const headlineEndMarker = isMdx ? LATEST_HEADLINE_MDX_END : LATEST_HEADLINE_END;
    const updateStartMarker = isMdx ? LATEST_UPDATE_MDX_START : LATEST_UPDATE_START;
    const updateEndMarker = isMdx ? LATEST_UPDATE_MDX_END : LATEST_UPDATE_END;
    const renderedHeadline = isMdx
      ? escapeMdxContent(`- ${latestHeadline}`)
      : `- ${latestHeadline}`;
    const renderedUpdate = isMdx
      ? escapeMdxContent(latestUpdateBlock)
      : latestUpdateBlock;
    const withHeadline = replaceMarkedBlock(
      original,
      headlineStartMarker,
      headlineEndMarker,
      [headlineStartMarker, renderedHeadline, headlineEndMarker].join("\n"),
    );
    const withUpdate = replaceMarkedBlock(
      withHeadline,
      updateStartMarker,
      updateEndMarker,
      [updateStartMarker, renderedUpdate, updateEndMarker].join("\n"),
    );

    if (withUpdate !== original) {
      fs.writeFileSync(latestReleaseDocPath, withUpdate, "utf8");
      changedFiles.push(latestReleaseDocPath);
    }
  }

  return Array.from(new Set(changedFiles));
}

function syncVersionFiles({ cwd, version }) {
  const changedFiles = [];
  const packageJsonPath = path.join(cwd, "package.json");
  const quickInfoSourcePath = path.join(cwd, QUICK_INFO_SOURCE_FILE);

  if (updatePackageJson(packageJsonPath, version)) {
    changedFiles.push(packageJsonPath);
  }

  changedFiles.push(...syncLatestReleaseSummaryFromChangelog(cwd, version));

  if (fs.existsSync(quickInfoSourcePath) && updateVersionMarkers(quickInfoSourcePath, version)) {
    changedFiles.push(quickInfoSourcePath);
  }

  const docRoots = [
    path.join(cwd, "docs"),
    path.join(cwd, "src", "documentation"),
  ];

  const securityPolicyPath = path.join(cwd, "SECURITY.md");
  if (fs.existsSync(securityPolicyPath) && updateVersionMarkers(securityPolicyPath, version)) {
    changedFiles.push(securityPolicyPath);
  }

  for (const docRoot of docRoots) {
    for (const filePath of walkFiles(docRoot, new Set([".md", ".mdx"]))) {
      if (updateVersionMarkers(filePath, version)) {
        changedFiles.push(filePath);
      }
    }
  }

  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
  changedFiles.push(...syncQuickInfoFiles(cwd, packageJson));

  return Array.from(new Set(changedFiles));
}

async function prepare(_pluginConfig, context) {
  const {
    cwd,
    logger,
    nextRelease: { version },
  } = context;

  const changedFiles = syncVersionFiles({ cwd, version });
  const supportSync = syncSupportedVersions({ cwd });
  logger.log(
    "Synced release version %s into %d file(s) and refreshed supported-version docs in %d file(s).",
    version,
    changedFiles.length,
    supportSync.changedFiles.length
  );
}

module.exports = {
  prepare,
  extractReleaseNotes,
  syncLatestReleaseSummaryFromChangelog,
  syncVersionFiles,
  syncQuickInfoFiles,
};
