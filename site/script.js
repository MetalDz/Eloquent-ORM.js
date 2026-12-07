"use strict";

const copyButton = document.querySelector("[data-copy-command]");
const installCommand = document.querySelector("#install-command");
const copyStatus = document.querySelector("[data-copy-status]");
const currentYear = document.querySelector("[data-current-year]");

if (copyButton && installCommand && copyStatus) {
  copyButton.addEventListener("click", async () => {
    const command = installCommand.textContent.trim();
    if (!command) {
      copyStatus.textContent = "The install command is unavailable.";
      return;
    }

    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      copyStatus.textContent = "Clipboard access is unavailable. Select the command to copy it.";
      return;
    }

    try {
      await navigator.clipboard.writeText(command);
      copyButton.textContent = "Copied";
      copyStatus.textContent = "Install command copied to clipboard.";
      window.setTimeout(() => {
        copyButton.textContent = "Copy";
      }, 1800);
    } catch (error) {
      copyStatus.textContent = "Copy failed. Select the command and copy it manually.";
      console.error("Unable to copy the Eloquent ORM install command.", error);
    }
  });
} else {
  console.error("The package landing page is missing its install command copy controls.");
}

if (currentYear) {
  currentYear.textContent = String(new Date().getFullYear());
}
