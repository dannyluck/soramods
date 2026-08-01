"use strict";

document.addEventListener("DOMContentLoaded", async () => {
  const select = document.getElementById("game-version");
  const list = document.getElementById("combo-list");
  const status = document.getElementById("combo-status");
  const count = document.getElementById("combo-count");
  const heading = document.getElementById("combo-heading");
  if (!select || !list || !status || !count || !heading) return;

  const setStatus = (message) => { status.textContent = message; };

  const externalLink = (href, label, className = "") => {
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.className = `combo-link ${className}`.trim();
    anchor.textContent = label;
    return anchor;
  };

  /**
   * Parses one entry written in the old TXT-style notation:
   * [Mod name](https://example.com) [1.0]
   * Mod name ([AIO](https://example.com)) [1.0]
   */
  const parseEntry = (rawEntry) => {
    const raw = String(rawEntry ?? "").trim();
    let working = raw;
    let primaryLink = "";
    let aioLink = "";
    let infoLink = "";
    let version = "";
    let note = "";

    const noteMatch = working.match(/\s+—\s+(.+)$/u);
    if (noteMatch) {
      note = noteMatch[1].trim();
      working = working.slice(0, noteMatch.index).trim();
    }

    const versionMatch = working.match(/\s*\[([^\]]*)\]\s*$/u);
    if (versionMatch) {
      version = versionMatch[1].trim();
      working = working.slice(0, versionMatch.index).trim();
    }

    const aioMatch = working.match(/\s*\(\[AIO\]\((https?:\/\/[^)]+)\)\)/iu);
    if (aioMatch) {
      aioLink = aioMatch[1];
      working = working.replace(aioMatch[0], " ").trim();
    }

    const infoMatch = working.match(/\s*\(\[Info(?:\s*\/\s*README)?\]\((https?:\/\/[^)]+)\)\)/iu);
    if (infoMatch) {
      infoLink = infoMatch[1];
      working = working.replace(infoMatch[0], " ").trim();
    }

    const primaryMatch = working.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)/u);
    let name = working;
    if (primaryMatch) {
      name = primaryMatch[1].trim();
      primaryLink = primaryMatch[2];
      const remainder = working.slice(primaryMatch[0].length).trim();
      if (remainder) name += ` ${remainder}`;
    }

    return { name: name.trim(), primaryLink, aioLink, infoLink, version, note };
  };

  const render = (entries, gameVersion) => {
    const mods = entries
      .map(parseEntry)
      .filter((mod) => mod.name);

    heading.textContent = `Game version ${gameVersion}`;
    count.textContent = String(mods.length);
    list.replaceChildren();

    const fragment = document.createDocumentFragment();
    mods.forEach((mod) => {
      const item = document.createElement("li");
      item.className = "combo-item";

      const content = document.createElement("div");
      content.className = "combo-item-content";

      const titleRow = document.createElement("div");
      titleRow.className = "combo-title-row";

      const title = document.createElement("h3");
      title.textContent = mod.name;
      titleRow.append(title);

      if (mod.version) {
        const badge = document.createElement("span");
        badge.className = "combo-version";
        badge.textContent = mod.version;
        titleRow.append(badge);
      }

      content.append(titleRow);

      if (mod.note) {
        const note = document.createElement("p");
        note.className = "combo-note";
        note.textContent = mod.note;
        content.append(note);
      }

      const links = document.createElement("div");
      links.className = "combo-links";
      if (mod.primaryLink) links.append(externalLink(mod.primaryLink, "View mod"));
      if (mod.aioLink) links.append(externalLink(mod.aioLink, "AIO download", "combo-link-accent"));
      if (mod.infoLink) links.append(externalLink(mod.infoLink, "Info / README"));
      if (links.childElementCount) content.append(links);

      item.append(content);
      fragment.append(item);
    });

    list.append(fragment);
    setStatus(`${mods.length} entries loaded`);
  };

  const loadVersion = async (version) => {
    list.replaceChildren();
    setStatus("Loading load order…");
    count.textContent = "—";

    try {
      const response = await fetch(version.file, { cache: "no-cache" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const entries = await response.json();
      if (!Array.isArray(entries)) {
        throw new TypeError("The load order JSON must contain an array of text entries.");
      }

      render(entries, version.label);
    } catch (error) {
      console.error(error);
      setStatus("Could not load this load order.");
      const errorItem = document.createElement("li");
      errorItem.className = "combo-empty";
      errorItem.textContent = "The data file could not be loaded. Run the site through a local server or deploy it to your host.";
      list.append(errorItem);
    }
  };

  try {
    const response = await fetch("/data/versions.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const manifest = await response.json();
    select.replaceChildren(...manifest.versions.map((version) => {
      const option = document.createElement("option");
      option.value = version.key;
      option.textContent = version.label;
      return option;
    }));

    const latest = manifest.versions.at(-1);
    if (latest) {
      select.value = latest.key;
      await loadVersion(latest);
    } else {
      setStatus("No archived versions found.");
    }

    select.addEventListener("change", () => {
      const selected = manifest.versions.find((version) => version.key === select.value);
      if (selected) loadVersion(selected);
    });
  } catch (error) {
    console.error(error);
    setStatus("Could not load archived versions.");
  }
});
