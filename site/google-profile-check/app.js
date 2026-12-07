(function () {
  const gbp = window.GBP;
  const listEl = document.getElementById("checklist");
  const progressEl = document.getElementById("progress");
  const countEl = document.getElementById("count");
  const summaryEl = document.getElementById("summary");
  const resetBtn = document.getElementById("reset");
  function readStored() {
    try {
      return gbp.knownIds(JSON.parse(localStorage.getItem(gbp.STORAGE_KEY) || "[]"));
    } catch (err) {
      return [];
    }
  }

  function writeStored(ids) {
    localStorage.setItem(gbp.STORAGE_KEY, JSON.stringify(gbp.knownIds(ids)));
  }

  function checkedIds() {
    return Array.from(listEl.querySelectorAll('input[type="checkbox"]:checked')).map(function (input) {
      return input.value;
    });
  }

  function renderSummary(result) {
    countEl.textContent = result.done + " of " + result.total;
    progressEl.setAttribute("aria-valuenow", String(result.done));
    progressEl.setAttribute("aria-valuetext", result.done + " of " + result.total + " checked");
    progressEl.querySelector("[data-bar]").style.transform = "scaleX(" + result.percent / 100 + ")";

    const heading = document.createElement("h2");
    heading.id = "summary-heading";
    heading.textContent = result.headline;

    const score = document.createElement("p");
    score.className = "score";
    score.textContent = result.percent + "% · " + result.done + " of " + result.total + " checked";

    const note = document.createElement("p");
    if (result.done === result.total) {
      note.textContent = "The ongoing part is fresh photos, posts, and review replies. This list is setup, not a ranking promise.";
    } else if (result.done === 0) {
      note.textContent = "Start with the primary category and the phone number. Check an item only when it is true on the live profile.";
    } else {
      note.textContent = "These are the next items that matter most. Check one only after it is true on the live profile.";
    }

    summaryEl.replaceChildren(heading, score, note);

    if (result.next.length) {
      const listHeading = document.createElement("h3");
      listHeading.textContent = "What to fix next";
      const list = document.createElement("ol");
      result.next.forEach(function (item) {
        const li = document.createElement("li");
        li.textContent = item.next;
        list.appendChild(li);
      });
      summaryEl.append(listHeading, list);
    }
  }

  function paint() {
    renderSummary(gbp.summarize(checkedIds()));
  }

  function buildList(selected) {
    const selectedSet = new Set(selected);
    gbp.groups().forEach(function (group) {
      const fieldset = document.createElement("fieldset");
      const legend = document.createElement("legend");
      legend.textContent = group.name;
      fieldset.appendChild(legend);

      group.items.forEach(function (item) {
        const label = document.createElement("label");
        label.className = "item";

        const input = document.createElement("input");
        input.type = "checkbox";
        input.name = "item";
        input.value = item.id;
        input.checked = selectedSet.has(item.id);

        const copy = document.createElement("span");
        copy.className = "item-copy";

        const title = document.createElement("span");
        title.className = "item-title";
        title.textContent = item.title;

        const detail = document.createElement("span");
        detail.className = "item-detail";
        detail.textContent = item.detail;

        copy.append(title, detail);
        label.append(input, copy);
        fieldset.appendChild(label);
      });

      listEl.appendChild(fieldset);
    });
  }

  const stored = readStored();
  if (listEl.querySelector("fieldset")) {
    // The list is pre-rendered in index.html (tools/gbp_prerender.js) so the page does not shift.
    const storedSet = new Set(stored);
    listEl.querySelectorAll('input[type="checkbox"]').forEach(function (input) {
      input.checked = storedSet.has(input.value);
    });
  } else {
    buildList(stored);
  }
  paint();

  listEl.addEventListener("change", function () {
    writeStored(checkedIds());
    paint();
  });

  resetBtn.addEventListener("click", function () {
    listEl.querySelectorAll('input[type="checkbox"]').forEach(function (input) {
      input.checked = false;
    });
    localStorage.removeItem(gbp.STORAGE_KEY);
    paint();
  });
})();
