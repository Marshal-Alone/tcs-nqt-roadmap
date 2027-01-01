// Minimalist interactive state, timer, and localStorage persistence for TCS NQT Roadmap

(function () {
  const STORAGE_KEY = "tcs_nqt_roadmap_v1";

  const defaultState = () => ({
    selectedDay: 1,
    activeTrack: "all",
    completed: {},
    logs: {}
  });

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return {
        selectedDay: parsed.selectedDay || 1,
        activeTrack: parsed.activeTrack || "all",
        completed: parsed.completed || {},
        logs: parsed.logs || {}
      };
    } catch {
      return defaultState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }

  // Timer
  let timerSeconds = 40 * 60;
  let timerRunning = false;
  let timerInterval = null;
  let timerLabel = "Timer";

  function formatTime(totalSec) {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function updateTimerDisplay() {
    const el = document.getElementById("timer-display");
    const toggleBtn = document.getElementById("timer-toggle");
    if (el) el.textContent = formatTime(timerSeconds);
    if (toggleBtn) toggleBtn.textContent = timerRunning ? "Pause" : "Start";
  }

  function stopTimer() {
    timerRunning = false;
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    updateTimerDisplay();
  }

  function startTimer(minutes, label) {
    if (typeof minutes === "number") {
      stopTimer();
      timerSeconds = minutes * 60;
      timerLabel = label || "Block";
    }
    if (timerRunning) {
      stopTimer();
      return;
    }
    timerRunning = true;
    updateTimerDisplay();
    timerInterval = setInterval(() => {
      if (timerSeconds > 0) {
        timerSeconds -= 1;
        updateTimerDisplay();
      } else {
        stopTimer();
        alert(`${timerLabel} timer finished`);
      }
    }, 1000);
  }

  function getDayCompletionCount(dayObj) {
    let count = 0;
    for (const block of dayObj.blocks) {
      if (state.completed[`${dayObj.day}-${block.id}`]) count += 1;
    }
    if (state.completed[`${dayObj.day}-review`]) count += 1;
    return count;
  }

  function updateStats() {
    let tasksDone = 0;
    const totalTasks = CURRICULUM.length * 5;
    for (const dayObj of CURRICULUM) {
      tasksDone += getDayCompletionCount(dayObj);
    }
    const el = document.getElementById("global-stats");
    if (el) el.textContent = `${tasksDone}/${totalTasks} done`;
  }

  function renderDaySelect() {
    const select = document.getElementById("day-select");
    const totalTimeEl = document.getElementById("day-total-time");
    const prevBtn = document.getElementById("prev-day-btn");
    const nextBtn = document.getElementById("next-day-btn");
    if (!select) return;

    select.innerHTML = "";
    for (const d of CURRICULUM) {
      const opt = document.createElement("option");
      opt.value = d.day;
      opt.textContent = `Day ${d.day} (${d.date}) - ${getDayCompletionCount(d)}/5`;
      if (d.day === state.selectedDay) opt.selected = true;
      select.appendChild(opt);
    }

    const activeDay = CURRICULUM.find((d) => d.day === state.selectedDay) || CURRICULUM[0];
    if (totalTimeEl) totalTimeEl.textContent = activeDay.totalTime;
    if (prevBtn) prevBtn.disabled = activeDay.day <= 1;
    if (nextBtn) nextBtn.disabled = activeDay.day >= CURRICULUM.length;
  }

  function renderDayPanel() {
    const panel = document.getElementById("day-panel");
    if (!panel) return;

    const dayObj = CURRICULUM.find((d) => d.day === state.selectedDay) || CURRICULUM[0];
    const log = state.logs[String(dayObj.day)] || {
      quant: "",
      reasoning: "",
      verbal: "",
      java: "",
      stuck: ""
    };

    const renderBlock = (block) => {
      const key = `${dayObj.day}-${block.id}`;
      const isDone = Boolean(state.completed[key]);
      const resourcesHtml = block.resources
        .map(
          (r) =>
            `<li class="res-item"><a href="${escapeAttr(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.label)}</a> <span class="res-note">${escapeHtml(r.note)}</span></li>`
        )
        .join("");

      return `
        <article class="row${isDone ? " done" : ""}">
          <div class="row-head">
            <label class="check-label">
              <input type="checkbox" class="check-box" data-task-key="${escapeAttr(key)}" ${isDone ? "checked" : ""} />
              <span>${escapeHtml(block.title)}</span>
              <span class="row-mins">${block.minutes}m</span>
            </label>
            <button type="button" class="btn-ghost start-block-timer" data-minutes="${block.minutes}" data-label="${escapeAttr(block.title)}">Start ${block.minutes}m</button>
          </div>
          <div class="row-body">
            <ul class="res-list">${resourcesHtml}</ul>
            <p class="practice-line">${escapeHtml(block.practice)}</p>
            <button type="button" class="answer-btn" aria-expanded="false">Show answer</button>
            <div class="answer-text" hidden>${escapeHtml(block.answer)}</div>
          </div>
        </article>
      `;
    };

    const aptiBlocks = dayObj.blocks.filter((b) => (b.track || "apti") === "apti");
    const codingBlocks = dayObj.blocks.filter((b) => b.track === "coding");

    let sectionsHtml = "";
    if ((state.activeTrack === "all" || state.activeTrack === "apti") && aptiBlocks.length) {
      sectionsHtml += `<div class="track-heading">Apti Prep</div>${aptiBlocks.map(renderBlock).join("")}`;
    }
    if ((state.activeTrack === "all" || state.activeTrack === "coding") && codingBlocks.length) {
      sectionsHtml += `<div class="track-heading">Coding Prep</div>${codingBlocks.map(renderBlock).join("")}`;
    }

    const reviewKey = `${dayObj.day}-review`;
    const reviewDone = Boolean(state.completed[reviewKey]);

    panel.innerHTML = `
      <div class="rule-strip">${escapeHtml(dayObj.rule)}</div>
      ${sectionsHtml}
      <article class="row${reviewDone ? " done" : ""}">
        <div class="row-head">
          <label class="check-label">
            <input type="checkbox" class="check-box" data-task-key="${escapeAttr(reviewKey)}" ${reviewDone ? "checked" : ""} />
            <span>5. Review</span>
            <span class="row-mins">${dayObj.reviewMinutes}m</span>
          </label>
          <button type="button" class="btn-ghost start-block-timer" data-minutes="${dayObj.reviewMinutes}" data-label="5. Review">Start ${dayObj.reviewMinutes}m</button>
        </div>
        <div class="row-body">
          <div class="log-grid">
            <input class="log-input" data-field="quant" type="text" aria-label="Quant score" placeholder="Quant (e.g. 4/5)" value="${escapeAttr(log.quant || "")}" />
            <input class="log-input" data-field="reasoning" type="text" aria-label="Reasoning score" placeholder="Reasoning (e.g. 3/3)" value="${escapeAttr(log.reasoning || "")}" />
            <input class="log-input" data-field="verbal" type="text" aria-label="Verbal score" placeholder="Verbal (e.g. 2/3)" value="${escapeAttr(log.verbal || "")}" />
            <input class="log-input" data-field="java" type="text" aria-label="Java status" placeholder="Java: sum __, palindrome __" value="${escapeAttr(log.java || "")}" />
          </div>
          <input class="log-input" data-field="stuck" type="text" aria-label="Stuck on" placeholder="Stuck on: __" value="${escapeAttr(log.stuck || "")}" />
          <div class="log-actions">
            <button type="button" class="btn-accent" id="copy-report-btn">Copy report</button>
            <span class="copy-msg" id="copy-status" aria-live="polite"></span>
          </div>
        </div>
      </article>
    `;

    bindPanelEvents(dayObj);
  }

  function bindPanelEvents(dayObj) {
    document.querySelectorAll(".check-box").forEach((cb) => {
      cb.addEventListener("change", (e) => {
        const key = e.target.getAttribute("data-task-key");
        state.completed[key] = e.target.checked;
        saveState();
        updateStats();
        renderDaySelect();
        e.target.closest(".row").classList.toggle("done", e.target.checked);
      });
    });

    document.querySelectorAll(".answer-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const content = btn.nextElementSibling;
        const expanded = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!expanded));
        btn.textContent = expanded ? "Show answer" : "Hide answer";
        content.hidden = expanded;
      });
    });

    document.querySelectorAll(".start-block-timer").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mins = Number(btn.getAttribute("data-minutes")) || 25;
        const label = btn.getAttribute("data-label") || "Block";
        startTimer(mins, label);
      });
    });

    document.querySelectorAll(".log-input").forEach((input) => {
      input.addEventListener("input", () => {
        const field = input.getAttribute("data-field");
        const dayKey = String(dayObj.day);
        if (!state.logs[dayKey]) {
          state.logs[dayKey] = { quant: "", reasoning: "", verbal: "", java: "", stuck: "" };
        }
        state.logs[dayKey][field] = input.value;
        saveState();
      });
    });

    const copyBtn = document.getElementById("copy-report-btn");
    const copyStatus = document.getElementById("copy-status");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        const log = state.logs[String(dayObj.day)] || {};
        const report = `Quant ${log.quant || "__/5"} | Reasoning ${log.reasoning || "__/3"} | Verbal ${log.verbal || "__/3"} | Java: ${log.java || "sum __, palindrome __"} | Stuck on: ${log.stuck || "none"}`;
        try {
          await navigator.clipboard.writeText(report);
          if (copyStatus) copyStatus.textContent = "Copied";
        } catch {
          if (copyStatus) copyStatus.textContent = report;
        }
      });
    }
  }

  function bindGlobalControls() {
    document.querySelectorAll("[data-track]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-track") === state.activeTrack);
      btn.addEventListener("click", () => {
        state.activeTrack = btn.getAttribute("data-track");
        saveState();
        document.querySelectorAll("[data-track]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderDayPanel();
      });
    });

    const select = document.getElementById("day-select");
    if (select) {
      select.addEventListener("change", () => {
        state.selectedDay = Number(select.value) || 1;
        saveState();
        renderDaySelect();
        renderDayPanel();
      });
    }

    const prevBtn = document.getElementById("prev-day-btn");
    const nextBtn = document.getElementById("next-day-btn");
    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        if (state.selectedDay > 1) {
          state.selectedDay -= 1;
          saveState();
          renderDaySelect();
          renderDayPanel();
        }
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (state.selectedDay < CURRICULUM.length) {
          state.selectedDay += 1;
          saveState();
          renderDaySelect();
          renderDayPanel();
        }
      });
    }

    const toggleBtn = document.getElementById("timer-toggle");
    const resetBtn = document.getElementById("timer-reset");
    if (toggleBtn) toggleBtn.addEventListener("click", () => startTimer());
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        stopTimer();
        timerSeconds = 40 * 60;
        updateTimerDisplay();
      });
    }

    const exportBtn = document.getElementById("export-btn");
    if (exportBtn) {
      exportBtn.addEventListener("click", () => {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "tcs-nqt-progress.json";
        a.click();
        URL.revokeObjectURL(url);
      });
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, "&#39;");
  }

  bindGlobalControls();
  updateStats();
  renderDaySelect();
  renderDayPanel();
})();
