// Interactive state, timer, and localStorage persistence for TCS NQT 45-Day Roadmap

(function () {
  const STORAGE_KEY = "tcs_nqt_roadmap_v1";

  const defaultState = () => ({
    selectedDay: 1,
    activePhase: "all",
    completed: {}, // { "1-maths": true, "1-review": true }
    logs: {} // { "1": { maths: "", reasoning: "", english: "", java: "", doubt: "" } }
  });

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return {
        selectedDay: parsed.selectedDay || 1,
        activePhase: parsed.activePhase || "all",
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

  // Timer state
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
        alert(`${timerLabel} timer finished!`);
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

  function updateGlobalStats() {
    let daysDone = 0;
    let tasksDone = 0;
    const totalTasks = CURRICULUM.length * 5;

    for (const dayObj of CURRICULUM) {
      const c = getDayCompletionCount(dayObj);
      tasksDone += c;
      if (c === 5) daysDone += 1;
    }

    const daysEl = document.getElementById("days-done-stat");
    const tasksEl = document.getElementById("tasks-done-stat");
    if (daysEl) daysEl.textContent = `${daysDone} / ${CURRICULUM.length}`;
    if (tasksEl) tasksEl.textContent = `${tasksDone} / ${totalTasks}`;
  }

  function renderSidebar() {
    const listEl = document.getElementById("day-list");
    const countEl = document.getElementById("sidebar-count");
    if (!listEl) return;

    const filtered = CURRICULUM.filter((d) =>
      state.activePhase === "all" ? true : String(d.phase) === String(state.activePhase)
    );

    if (countEl) countEl.textContent = `${filtered.length} days`;

    listEl.innerHTML = "";
    for (const d of filtered) {
      const doneCount = getDayCompletionCount(d);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `day-item${d.day === state.selectedDay ? " active" : ""}`;
      btn.setAttribute("data-day", d.day);

      btn.innerHTML = `
        <span class="day-item-left">
          <span class="day-item-title">Day ${d.day} (${d.date})</span>
          <span class="day-item-topic">${escapeHtml(d.focus)}</span>
        </span>
        <span class="day-badge${doneCount === 5 ? " done" : ""}">${doneCount}/5</span>
      `;

      btn.addEventListener("click", () => {
        state.selectedDay = d.day;
        saveState();
        renderSidebar();
        renderDayPanel();
      });

      listEl.appendChild(btn);
    }
  }

  function renderDayPanel() {
    const panel = document.getElementById("day-panel");
    if (!panel) return;

    const dayObj = CURRICULUM.find((d) => d.day === state.selectedDay) || CURRICULUM[0];
    const doneCount = getDayCompletionCount(dayObj);
    const log = state.logs[String(dayObj.day)] || {
      maths: "",
      reasoning: "",
      english: "",
      java: "",
      doubt: ""
    };

    const blocksHtml = dayObj.blocks
      .map((block) => {
        const key = `${dayObj.day}-${block.id}`;
        const isDone = Boolean(state.completed[key]);
        const resourcesHtml = block.resources
          .map(
            (r) =>
              `<li class="resource-item"><a href="${escapeAttr(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.label)}</a> <span class="resource-note">${escapeHtml(r.note)}</span></li>`
          )
          .join("");

        return `
          <article class="task-block${isDone ? " completed" : ""}">
            <div class="task-head">
              <label class="task-check-label">
                <input type="checkbox" class="task-checkbox" data-task-key="${escapeAttr(key)}" ${isDone ? "checked" : ""} />
                <span>${escapeHtml(block.title)}</span>
                <span class="task-duration">${block.minutes} min</span>
              </label>
              <div class="task-actions">
                <button type="button" class="timer-btn start-block-timer" data-minutes="${block.minutes}" data-label="${escapeAttr(block.title)}">Start ${block.minutes}m timer</button>
              </div>
            </div>
            <div class="task-body">
              <ul class="resource-list">${resourcesHtml}</ul>
              <div class="practice-box">
                <p class="practice-title">Practice task</p>
                <p class="practice-text">${escapeHtml(block.practice)}</p>
                <button type="button" class="answer-toggle" aria-expanded="false">Show answer / hint</button>
                <div class="answer-content" hidden>${escapeHtml(block.answer)}</div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    const reviewKey = `${dayObj.day}-review`;
    const reviewDone = Boolean(state.completed[reviewKey]);

    panel.innerHTML = `
      <header class="day-header">
        <div class="day-header-info">
          <h2>Day ${dayObj.day}: ${escapeHtml(dayObj.date)}</h2>
          <div class="day-meta">
            <span class="meta-tag">${escapeHtml(dayObj.phaseName)}</span>
            <span class="meta-tag">${escapeHtml(dayObj.totalTime)}</span>
            <span class="meta-tag">${doneCount} of 5 completed</span>
          </div>
        </div>
        <div class="day-nav-controls">
          <button type="button" class="btn-secondary" id="prev-day-btn" ${dayObj.day <= 1 ? "disabled" : ""}>Previous</button>
          <button type="button" class="btn-secondary" id="next-day-btn" ${dayObj.day >= CURRICULUM.length ? "disabled" : ""}>Next</button>
        </div>
      </header>

      <div class="day-rule-banner">
        <span><strong>Daily focus:</strong> ${escapeHtml(dayObj.rule)}</span>
        <div class="timer-box" aria-label="Study block timer">
          <span class="timer-display" id="timer-display">${formatTime(timerSeconds)}</span>
          <button type="button" class="timer-btn" id="timer-toggle">${timerRunning ? "Pause" : "Start"}</button>
          <button type="button" class="timer-btn" id="timer-reset">Reset</button>
        </div>
      </div>

      <div class="task-list">
        ${blocksHtml}

        <article class="task-block${reviewDone ? " completed" : ""}">
          <div class="task-head">
            <label class="task-check-label">
              <input type="checkbox" class="task-checkbox" data-task-key="${escapeAttr(reviewKey)}" ${reviewDone ? "checked" : ""} />
              <span>5. Review &amp; Daily Log</span>
              <span class="task-duration">${dayObj.reviewMinutes} min</span>
            </label>
            <div class="task-actions">
              <button type="button" class="timer-btn start-block-timer" data-minutes="${dayObj.reviewMinutes}" data-label="5. Review">Start ${dayObj.reviewMinutes}m timer</button>
            </div>
          </div>
          <div class="task-body">
            <p class="resource-note">Write down anything you couldn't solve, log your scores, and copy your daily summary.</p>
            <div class="review-grid">
              <div class="field-group">
                <label for="log-maths">Maths score</label>
                <input id="log-maths" class="field-input log-input" data-field="maths" type="text" placeholder="e.g. 4/5" value="${escapeAttr(log.maths)}" />
              </div>
              <div class="field-group">
                <label for="log-reasoning">Reasoning score</label>
                <input id="log-reasoning" class="field-input log-input" data-field="reasoning" type="text" placeholder="e.g. 2/3" value="${escapeAttr(log.reasoning)}" />
              </div>
              <div class="field-group">
                <label for="log-english">English status</label>
                <input id="log-english" class="field-input log-input" data-field="english" type="text" placeholder="e.g. sent sentences" value="${escapeAttr(log.english)}" />
              </div>
              <div class="field-group">
                <label for="log-java">Java status</label>
                <input id="log-java" class="field-input log-input" data-field="java" type="text" placeholder="e.g. sum done, odd/even stuck" value="${escapeAttr(log.java)}" />
              </div>
            </div>
            <div class="field-group">
              <label for="log-doubt">Doubts / topics to revisit</label>
              <input id="log-doubt" class="field-input log-input" data-field="doubt" type="text" placeholder="Write any specific doubt or edge case..." value="${escapeAttr(log.doubt)}" />
            </div>
            <div class="review-footer">
              <button type="button" class="btn-primary" id="copy-report-btn">Copy daily report</button>
              <span class="copy-status" id="copy-status" aria-live="polite"></span>
            </div>
          </div>
        </article>
      </div>
    `;

    bindDayPanelEvents(dayObj);
  }

  function bindDayPanelEvents(dayObj) {
    // Checkboxes
    document.querySelectorAll(".task-checkbox").forEach((cb) => {
      cb.addEventListener("change", (e) => {
        const key = e.target.getAttribute("data-task-key");
        state.completed[key] = e.target.checked;
        saveState();
        updateGlobalStats();
        renderSidebar();
        e.target.closest(".task-block").classList.toggle("completed", e.target.checked);
        const meta = document.querySelector(".day-meta");
        if (meta) {
          const count = getDayCompletionCount(dayObj);
          meta.lastElementChild.textContent = `${count} of 5 completed`;
        }
      });
    });

    // Answer toggles
    document.querySelectorAll(".answer-toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        const content = btn.nextElementSibling;
        const expanded = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!expanded));
        btn.textContent = expanded ? "Show answer / hint" : "Hide answer / hint";
        content.hidden = expanded;
      });
    });

    // Block timer buttons
    document.querySelectorAll(".start-block-timer").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mins = Number(btn.getAttribute("data-minutes")) || 25;
        const label = btn.getAttribute("data-label") || "Block";
        startTimer(mins, label);
      });
    });

    // Main timer controls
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

    // Prev / Next day
    const prevBtn = document.getElementById("prev-day-btn");
    const nextBtn = document.getElementById("next-day-btn");
    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        if (state.selectedDay > 1) {
          state.selectedDay -= 1;
          saveState();
          renderSidebar();
          renderDayPanel();
        }
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (state.selectedDay < CURRICULUM.length) {
          state.selectedDay += 1;
          saveState();
          renderSidebar();
          renderDayPanel();
        }
      });
    }

    // Log inputs
    document.querySelectorAll(".log-input").forEach((input) => {
      input.addEventListener("input", () => {
        const field = input.getAttribute("data-field");
        const dayKey = String(dayObj.day);
        if (!state.logs[dayKey]) {
          state.logs[dayKey] = { maths: "", reasoning: "", english: "", java: "", doubt: "" };
        }
        state.logs[dayKey][field] = input.value;
        saveState();
      });
    });

    // Copy daily report
    const copyBtn = document.getElementById("copy-report-btn");
    const copyStatus = document.getElementById("copy-status");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        const log = state.logs[String(dayObj.day)] || {};
        const report = `Day ${dayObj.day} (${dayObj.date}) | Maths ${log.maths || "-"} | Reasoning ${log.reasoning || "-"} | English: ${log.english || "-"} | Java: ${log.java || "-"} | Doubt: ${log.doubt || "none"}`;
        try {
          await navigator.clipboard.writeText(report);
          if (copyStatus) copyStatus.textContent = "Copied to clipboard.";
        } catch {
          if (copyStatus) copyStatus.textContent = report;
        }
      });
    }
  }

  function bindGlobalControls() {
    document.querySelectorAll(".phase-btn").forEach((btn) => {
      if (btn.getAttribute("data-phase") === String(state.activePhase)) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }

      btn.addEventListener("click", () => {
        state.activePhase = btn.getAttribute("data-phase");
        saveState();
        document.querySelectorAll(".phase-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderSidebar();
      });
    });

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
  updateGlobalStats();
  renderSidebar();
  renderDayPanel();
})();
