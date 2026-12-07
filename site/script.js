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

const codeShowcase = document.querySelector("[data-code-showcase]");

if (codeShowcase) {
  const codeOutput = codeShowcase.querySelector("[data-live-code]");
  const codeHeading = codeShowcase.querySelector("[data-code-heading]");
  const codeLanguage = codeShowcase.querySelector("[data-code-language]");
  const codeCaption = codeShowcase.querySelector("[data-code-caption]");
  const codeStatus = codeShowcase.querySelector("[data-code-status]");
  const codeControls = codeShowcase.querySelector("[data-code-controls]");
  const toggleButton = codeShowcase.querySelector("[data-code-toggle]");
  const toggleLabel = codeShowcase.querySelector("[data-code-toggle-label]");
  const toggleIcon = codeShowcase.querySelector("[data-code-toggle-icon]");
  const indicator = codeShowcase.querySelector("[data-code-indicator]");
  const codePanel = codeShowcase.querySelector("[role='tabpanel']");
  const codeViewport = codeShowcase.querySelector("pre");
  const tabs = Array.from(codeShowcase.querySelectorAll("[data-code-tab]"));
  const templates = Array.from(codeShowcase.querySelectorAll("template[data-code-example]"));

  const examples = [
    {
      id: "transaction",
      heading: "Row-level locking",
      language: "TypeScript · PostgreSQL",
      caption: "Bind every query and write with .useTransaction(tx); both models must use the pg connection.",
      code: codeOutput ? codeOutput.textContent.trim() : "",
    },
    ...templates.map((template) => {
      const code = template.content.querySelector("code");
      return {
        id: template.dataset.codeExample,
        heading: template.dataset.heading,
        language: template.dataset.language,
        caption: template.dataset.caption,
        code: code ? code.textContent.trim() : "",
      };
    }),
  ];

  const hasValidExamples =
    codeOutput &&
    codeHeading &&
    codeLanguage &&
    codeCaption &&
    codeStatus &&
    codeControls &&
    toggleButton &&
    toggleLabel &&
    toggleIcon &&
    indicator &&
    codePanel &&
    codeViewport &&
    tabs.length === examples.length &&
    examples.every((example) =>
      example.id && example.heading && example.language && example.caption && example.code
    ) &&
    tabs.every((tab) => examples.some((example) => example.id === tab.dataset.codeTab));

  if (!hasValidExamples) {
    console.error("The ORM code showcase is missing a tab, example, or required control.");
  } else {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syntaxPattern =
      /\/\/.*$|--.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+\b|\b(?:import|from|const|await|async|if|return|throw|null|new|true|false|static|CREATE|TABLE|IF|NOT|EXISTS|SERIAL|PRIMARY|KEY|VARCHAR|INTEGER|TIMESTAMP|DEFAULT|NOW|FOREIGN|REFERENCES)\b|\b(?:transaction|useTransaction|where|forUpdate|skipLocked|first|save|create|with|get|orderBy|limit)\b/g;
    const keywordPattern =
      /^(?:import|from|const|await|async|if|return|throw|null|new|true|false|static|CREATE|TABLE|IF|NOT|EXISTS|SERIAL|PRIMARY|KEY|VARCHAR|INTEGER|TIMESTAMP|DEFAULT|NOW|FOREIGN|REFERENCES)$/i;
    const methodPattern =
      /^(?:transaction|useTransaction|where|forUpdate|skipLocked|first|save|create|with|get|orderBy|limit)$/;
    let activeExampleIndex = 0;
    let activeCharacters = Array.from(examples[0].code);
    let typedCharacterCount = motionPreference.matches ? activeCharacters.length : 0;
    let isPaused = motionPreference.matches;
    let waitingToAdvance = false;
    let timer = 0;
    const pauseDuration = 2600;

    function appendHighlightedLine(lineElement, line) {
      let cursor = 0;

      for (const match of line.matchAll(syntaxPattern)) {
        const token = match[0];
        const tokenStart = match.index;
        if (tokenStart > cursor) {
          lineElement.append(document.createTextNode(line.slice(cursor, tokenStart)));
        }

        const tokenElement = document.createElement("span");
        if (token.startsWith("//") || token.startsWith("--")) {
          tokenElement.className = "syntax-comment";
        } else if (token.startsWith('"') || token.startsWith("'")) {
          tokenElement.className = "syntax-string";
        } else if (/^\d+$/.test(token)) {
          tokenElement.className = "syntax-number";
        } else if (keywordPattern.test(token)) {
          tokenElement.className = "syntax-keyword";
        } else if (methodPattern.test(token)) {
          tokenElement.className = "syntax-method";
        }
        tokenElement.textContent = token;
        lineElement.append(tokenElement);
        cursor = tokenStart + token.length;
      }

      if (cursor < line.length) {
        lineElement.append(document.createTextNode(line.slice(cursor)));
      }
    }

    function renderCode(text, showCaret) {
      const fragment = document.createDocumentFragment();
      const lines = text.split("\n");

      lines.forEach((line, index) => {
        const lineElement = document.createElement("span");
        lineElement.className = "code-line";
        appendHighlightedLine(lineElement, line);

        if (showCaret && index === lines.length - 1) {
          const caret = document.createElement("span");
          caret.className = "code-caret";
          caret.setAttribute("aria-hidden", "true");
          lineElement.append(caret);
        }

        fragment.append(lineElement);
      });

      codeOutput.replaceChildren(fragment);
      codeViewport.scrollTop = showCaret ? codeViewport.scrollHeight : 0;
    }

    function updatePlaybackControls() {
      const isPlaying = !isPaused;
      toggleLabel.textContent = isPlaying ? "Pause" : "Play";
      toggleButton.setAttribute(
        "aria-label",
        isPlaying ? "Pause code animation" : "Play code animation",
      );
      toggleIcon.textContent = isPlaying ? "Ⅱ" : "▶";
      indicator.dataset.playing = String(isPlaying);
    }

    function updateSelectedTab() {
      const activeExample = examples[activeExampleIndex];
      const activeTab = tabs.find((tab) => tab.dataset.codeTab === activeExample.id);

      tabs.forEach((tab) => {
        const isSelected = tab === activeTab;
        tab.setAttribute("aria-selected", String(isSelected));
        tab.tabIndex = isSelected ? 0 : -1;
      });
      codePanel.setAttribute("aria-labelledby", activeTab.id);

      const tabsViewport = activeTab.parentElement;
      const tabBounds = activeTab.getBoundingClientRect();
      const viewportBounds = tabsViewport.getBoundingClientRect();
      if (tabBounds.left < viewportBounds.left) {
        tabsViewport.scrollLeft -= viewportBounds.left - tabBounds.left;
      } else if (tabBounds.right > viewportBounds.right) {
        tabsViewport.scrollLeft += tabBounds.right - viewportBounds.right;
      }
    }

    function schedule(callback, delay) {
      window.clearTimeout(timer);
      if (!isPaused && !document.hidden) {
        timer = window.setTimeout(callback, delay);
      }
    }

    function setExample(index, animate) {
      window.clearTimeout(timer);
      activeExampleIndex = index;
      const example = examples[index];
      activeCharacters = Array.from(example.code);
      waitingToAdvance = false;
      codeHeading.textContent = example.heading;
      codeLanguage.textContent = example.language;
      codeCaption.textContent = example.caption;
      updateSelectedTab();

      if (animate && !isPaused) {
        typedCharacterCount = 0;
        renderCode("", true);
        schedule(typeNextCharacter, 100);
      } else {
        typedCharacterCount = activeCharacters.length;
        renderCode(example.code, false);
      }
    }

    function advanceExample() {
      waitingToAdvance = false;
      setExample((activeExampleIndex + 1) % examples.length, true);
    }

    function typeNextCharacter() {
      if (isPaused || document.hidden) {
        return;
      }

      if (typedCharacterCount >= activeCharacters.length) {
        waitingToAdvance = true;
        schedule(advanceExample, pauseDuration);
        return;
      }

      typedCharacterCount += 1;
      renderCode(activeCharacters.slice(0, typedCharacterCount).join(""), true);

      const currentCharacter = activeCharacters[typedCharacterCount - 1];
      const delay = currentCharacter === "\n" ? 52 : /[.,;{}():]/.test(currentCharacter) ? 58 : 23;
      schedule(typeNextCharacter, delay);
    }

    function pauseAnimation() {
      isPaused = true;
      window.clearTimeout(timer);
      updatePlaybackControls();
      renderCode(
        activeCharacters.slice(0, typedCharacterCount).join(""),
        typedCharacterCount < activeCharacters.length,
      );
    }

    function selectExample(index) {
      pauseAnimation();
      waitingToAdvance = false;
      setExample(index, false);
      codeStatus.textContent = `${examples[index].heading} example selected. Animation paused.`;
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => selectExample(index));
      tab.addEventListener("keydown", (event) => {
        let nextIndex = index;
        if (event.key === "ArrowRight") {
          nextIndex = (index + 1) % tabs.length;
        } else if (event.key === "ArrowLeft") {
          nextIndex = (index - 1 + tabs.length) % tabs.length;
        } else if (event.key === "Home") {
          nextIndex = 0;
        } else if (event.key === "End") {
          nextIndex = tabs.length - 1;
        } else {
          return;
        }

        event.preventDefault();
        tabs[nextIndex].focus();
        selectExample(nextIndex);
      });
    });

    toggleButton.addEventListener("click", () => {
      if (!isPaused) {
        pauseAnimation();
        return;
      }

      isPaused = false;
      updatePlaybackControls();
      if (waitingToAdvance) {
        schedule(advanceExample, pauseDuration);
      } else {
        if (typedCharacterCount >= activeCharacters.length) {
          typedCharacterCount = 0;
          renderCode("", true);
        }
        schedule(typeNextCharacter, 70);
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        window.clearTimeout(timer);
      } else if (!isPaused) {
        schedule(waitingToAdvance ? advanceExample : typeNextCharacter, waitingToAdvance ? pauseDuration : 70);
      }
    });

    if (typeof motionPreference.addEventListener === "function") {
      motionPreference.addEventListener("change", (event) => {
        if (event.matches && !isPaused) {
          pauseAnimation();
        }
      });
    }

    codeControls.hidden = false;
    updatePlaybackControls();
    setExample(0, !isPaused);
  }
}
