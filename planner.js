"use strict";
/*
 * Assignment Planner (browser version).
 * Open index.html in a browser. Your assignments are saved in this browser's
 * localStorage. In the dev console, printCalendar() or printCalendar(2026, 12)
 * prints a month like the old --calendar option did.
 */

const STORAGE_KEY = "assignment-planner.assignments";

const PRIORITIES = ["low", "medium", "high"];
const DIFFICULTIES = ["easy", "medium", "draining"];
const MOODS = ["dreading", "neutral", "excited"];
const ENERGIES = ["low", "medium", "high"];

// Number each level (1, 2, 3...) so they can be compared in the suggestion score.
const levelMap = (names) => Object.fromEntries(names.map((n, i) => [n, i + 1]));
const DIFFICULTY_LEVEL = levelMap(DIFFICULTIES);
const ENERGY_LEVEL = levelMap(ENERGIES);
const PRIORITY_BONUS = Object.fromEntries(PRIORITIES.map((n, i) => [n, i])); // low 0, medium 1, high 2

const ALL_COURSES = "All courses";
const EVERYONE = "Everyone";
const PRIORITY_LABEL = { high: "▲ High", medium: "◆ Medium", low: "▼ Low" };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];
const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const checkbox = (done) => (done ? "☑" : "☐");
const $ = (id) => document.getElementById(id);

function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  node.append(...kids.filter((k) => k != null));
  return node;
}

// ---------- Saving and loading ----------
/** Fill in fields that older save data doesn't have, so old data still works. */
function normalize(a) {
  a.difficulty ??= "medium";
  a.mood ??= "neutral";
  a.group ??= false;
  a.done ??= false;
  a.subtasks ??= [];
  for (const step of a.subtasks) {
    step.who ??= "me";
    step.difficulty ??= a.difficulty;
    step.mood ??= a.mood;
    step.done ??= false;
  }
  return a;
}

/** Read saved data. If it is unreadable, start fresh and tell onError why. */
function loadAssignments(onError) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return [];
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) throw new TypeError("not a list");
    return data.map(normalize);
  } catch {
    if (onError) onError("Couldn't read the saved data, starting fresh.");
    return [];
  }
}

function saveAssignments(assignments) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(assignments));
}

// ---------- Dates ----------
const pad = (n) => String(n).padStart(2, "0");
const toIso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromIso = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const todayDate = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

/** The same day next year. If today is Feb 29, next year has no Feb 29, so use Feb 28. */
function oneYearFromToday() {
  const t = todayDate();
  const next = new Date(t.getFullYear() + 1, t.getMonth(), t.getDate());
  return next.getMonth() === t.getMonth() ? next : new Date(t.getFullYear() + 1, t.getMonth(), 28);
}

/**
 * Turn what the user typed into a Date, or return null if it isn't one.
 * All of these mean December 12, 2026:
 *   2026-12-12   2026/12/12   2026.12.12   2026 12 12   20261212
 * Spaces can go anywhere, and the month and day can be one digit ("2026 1 5").
 */
function parseDate(text) {
  if (/[^\d\s/.\-]/.test(text)) return null; // only digits, spaces, - / . are allowed
  const groups = text.match(/\d+/g) || [];
  let year, month, day;
  if (groups.length === 3 && groups[0].length === 4 && groups.slice(1).every((g) => g.length <= 2)) {
    [year, month, day] = groups.map(Number);
  } else {
    const digits = groups.join(""); // squash everything together, e.g. 20261212
    if (digits.length !== 8) return null;
    year = Number(digits.slice(0, 4));
    month = Number(digits.slice(4, 6));
    day = Number(digits.slice(6));
  }
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null; // e.g. month 13 or Feb 30
  }
  return date;
}

const DATE_HELP = "Please type a real date, like 2026-12-20, 2026 12 20, or 20261220.";

/** Why this date isn't allowed, or null if it's fine. */
function dateProblem(chosen) {
  if (chosen < todayDate()) return "That date is in the past. Please pick today or a future date.";
  if (chosen > oneYearFromToday()) {
    return "That date is more than a year away. Please repick a date within the next year.";
  }
  return null;
}

// ---------- Printed calendar (dev console) ----------
function monthText(year, month) {
  const title = `${MONTHS[month - 1]} ${year}`;
  const lines = [title.padStart(Math.floor((20 + title.length) / 2)), "Mo Tu We Th Fr Sa Su"];
  const offset = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  const total = new Date(year, month, 0).getDate();
  let line = "   ".repeat(offset);
  for (let day = 1; day <= total; day++) {
    line += String(day).padStart(2) + " ";
    if ((offset + day) % 7 === 0) { lines.push(line.trimEnd()); line = ""; }
  }
  if (line) lines.push(line.trimEnd());
  return lines.join("\n");
}

function printCalendar(year, month, assignments = loadAssignments()) {
  const now = new Date();
  year ??= now.getFullYear();
  month ??= now.getMonth() + 1;
  console.log(monthText(year, month));
  const due = assignments
    .filter((a) => { const d = fromIso(a.due); return d.getFullYear() === year && d.getMonth() + 1 === month; })
    .sort((a, b) => a.due.localeCompare(b.due) || a.title.toLowerCase().localeCompare(b.title.toLowerCase()));
  if (!due.length) { console.log("No assignments due this month."); return; }
  console.log("Assignments:");
  for (const a of due) {
    const d = fromIso(a.due);
    const wd = d.toLocaleDateString("en-US", { weekday: "short" });
    console.log(`${wd} ${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}: ${a.title} [${a.course}]${a.done ? " (done)" : ""}`);
  }
}
window.printCalendar = printCalendar;

// ---------- Small helpers ----------
const nextId = (items) => Math.max(0, ...items.map((i) => i.id)) + 1;
const daysUntil = (due, today) => Math.round((fromIso(due) - today) / 86400000);

function dueText(days) {
  if (days < 0) return `overdue by ${-days} day${days !== -1 ? "s" : ""}`;
  if (days === 0) return "due today";
  if (days === 1) return "due tomorrow";
  return `due in ${days} days`;
}

/** Who a step belongs to, in lowercase. Steps in solo assignments are always yours. */
const stepOwner = (a, step) => (a.group ? step.who.toLowerCase() : "me");

/** If every step is checked, the assignment is done. Unchecking one undoes it. */
function updateDoneFromSteps(a) {
  const steps = a.subtasks;
  if (!steps.length) return null;
  const allDone = steps.every((s) => s.done);
  if (allDone && !a.done) {
    a.done = true;
    return "That was the last step, so the whole assignment is marked done!";
  }
  if (!allDone && a.done) {
    a.done = false;
    return "Some steps are unfinished, so the assignment is marked not done again.";
  }
  return null;
}

// ---------- What should I do now? ----------
/** Everything you could work on right now: your unfinished steps, or whole
 *  assignments that have no steps. Other people's steps are left out. */
function candidateItems(assignments) {
  const today = todayDate();
  const items = [];
  for (const a of assignments) {
    if (a.done) continue;
    const base = { course: a.course, days: daysUntil(a.due, today), priority: a.priority };
    if (a.subtasks.length) {
      for (const step of a.subtasks) {
        if (!step.done && stepOwner(a, step) === "me") {
          items.push({ ...base, label: `${a.title} → ${step.text}`, difficulty: step.difficulty, mood: step.mood });
        }
      }
    } else {
      items.push({ ...base, label: a.title, difficulty: a.difficulty, mood: a.mood });
    }
  }
  return items;
}

const energyGap = (item, energy) => Math.abs(DIFFICULTY_LEVEL[item.difficulty] - ENERGY_LEVEL[energy]);

/** Higher score = better thing to do right now. */
function scoreItem(item, energy) {
  const days = item.days;
  let score = 10 / (Math.max(days, 0) + 1); // sooner deadlines score higher
  if (days < 0) score += 2; // overdue
  score += PRIORITY_BONUS[item.priority];
  score -= 1.5 * energyGap(item, energy);
  if (energy === "low") {
    score += { dreading: -1.0, neutral: 0.0, excited: 0.5 }[item.mood];
  } else if (energy === "high" && item.mood === "dreading") {
    score += 0.5; // good time to face it
  }
  return score;
}

// ---------- The app ----------
class PlannerApp {
  constructor() {
    const problems = [];
    this.assignments = loadAssignments((msg) => problems.push(msg));
    this.byIid = new Map(); // row id -> [assignment, step or null]
    this.collapsed = new Set(); // assignments the user folded shut
    this.selectedId = null;
    this.energy = "medium";
    this.toastTimer = null;
    this.stepTarget = null;

    this.tbody = $("tbody");
    this.courseBox = $("course-filter");
    this.personBox = $("person-filter");

    this.setupStaticUi();
    this.refresh();
    if (problems.length) this.toast(problems[0], true);
  }

  setupStaticUi() {
    const now = new Date();
    $("today").textContent = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

    for (const level of ENERGIES) {
      $("energy").append(el("button", {
        type: "button", text: cap(level), "data-level": level,
        onclick: () => { this.energy = level; this.updateSuggestion(); },
      }));
    }

    $("btn-add-assignment").onclick = () => this.addAssignment();
    $("btn-add-step").onclick = () => this.addStep();
    $("btn-toggle").onclick = () => this.toggleDone();
    $("btn-delete").onclick = () => this.deleteSelected();
    $("btn-calendar").onclick = () => this.showCalendar();
    this.courseBox.onchange = this.personBox.onchange = () => this.refresh();

    this.tbody.addEventListener("click", (e) => {
      const row = e.target.closest("tr");
      if (!row) return;
      if (e.target.classList.contains("arrow")) {
        const id = row.dataset.id;
        this.collapsed.has(id) ? this.collapsed.delete(id) : this.collapsed.add(id);
        this.selectedId = id;
        this.refresh();
        return;
      }
      this.select(row.dataset.id);
    });
    this.tbody.addEventListener("dblclick", (e) => {
      const row = e.target.closest("tr");
      if (!row || e.target.classList.contains("arrow")) return;
      this.select(row.dataset.id);
      this.toggleDone();
    });
    $("sheet").addEventListener("keydown", (e) => {
      if (e.key === " ") { e.preventDefault(); this.toggleDone(); }
      else if (e.key === "Delete") { this.deleteSelected(); }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const ids = [...this.tbody.querySelectorAll("tr")].map((r) => r.dataset.id);
        if (!ids.length) return;
        const at = ids.indexOf(this.selectedId);
        const next = e.key === "ArrowDown" ? Math.min(at + 1, ids.length - 1) : Math.max(at - 1, 0);
        this.select(ids[next]);
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.altKey && e.key.toLowerCase() === "n") { e.preventDefault(); this.addAssignment(); }
    });
    $("toast").addEventListener("click", () => this.hideToast());

    this.setupAssignmentDialog();
    this.setupStepDialog();
    this.setupCalendar();
    for (const btn of document.querySelectorAll("[data-close]")) {
      btn.onclick = () => btn.closest("dialog").close();
    }
  }

  // ----- showing the data -----
  select(iid) {
    this.selectedId = iid;
    for (const row of this.tbody.querySelectorAll("tr")) {
      row.classList.toggle("selected", row.dataset.id === iid);
    }
  }

  selected() {
    return this.byIid.get(this.selectedId) || [null, null];
  }

  /** Everyone who has been given a step in a group project (not counting you). */
  knownNames() {
    const seen = new Map();
    for (const a of this.assignments) {
      if (!a.group) continue;
      for (const step of a.subtasks) {
        const name = step.who.trim();
        if (name && name.toLowerCase() !== "me" && !seen.has(name.toLowerCase())) {
          seen.set(name.toLowerCase(), name);
        }
      }
    }
    return [...seen.values()].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
  }

  courseNames() {
    const courses = new Map(this.assignments.map((a) => [a.course.toLowerCase(), a.course]));
    return [...courses.values()].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
  }

  fillSelect(select, options) {
    const current = select.value;
    select.replaceChildren(...options.map((o) => el("option", { value: o, text: o })));
    select.value = options.includes(current) ? current : options[0];
  }

  updateFilters() {
    this.fillSelect(this.courseBox, [ALL_COURSES, ...this.courseNames()]);
    this.fillSelect(this.personBox, [EVERYONE, "me", ...this.knownNames()]);
  }

  /** [assignment, steps to show] for everything that passes the filters. */
  visibleRows() {
    const course = this.courseBox.value;
    const person = this.personBox.value;
    const courseKey = course === ALL_COURSES ? "" : course.toLowerCase();
    const personKey = person === EVERYONE ? "" : person.toLowerCase();

    const rows = [];
    const sorted = [...this.assignments].sort((a, b) => a.due.localeCompare(b.due) || a.id - b.id);
    for (const a of sorted) {
      if (courseKey && a.course.toLowerCase() !== courseKey) continue;
      let steps = a.subtasks;
      if (personKey) {
        steps = steps.filter((s) => stepOwner(a, s) === personKey);
        // An assignment with no steps at all counts as yours.
        if (!steps.length && !(personKey === "me" && !a.subtasks.length)) continue;
      }
      rows.push([a, steps]);
    }
    return rows;
  }

  dueLabel(a, days, today) {
    const due = fromIso(a.due);
    const when = `${MONTHS_SHORT[due.getMonth()]} ${due.getDate()}` +
      (due.getFullYear() !== today.getFullYear() ? `, ${due.getFullYear()}` : "");
    return a.done ? when : `${when}  ·  ${dueText(days)}`;
  }

  /** 0 to 100: average progress across all assignments. */
  overallProgress() {
    if (!this.assignments.length) return 0;
    let total = 0;
    for (const a of this.assignments) {
      if (a.done) total += 1;
      else if (a.subtasks.length) total += a.subtasks.filter((s) => s.done).length / a.subtasks.length;
    }
    return Math.floor((100 * total) / this.assignments.length + 1e-9); // 100 only when truly all done
  }

  updateStats() {
    const today = todayDate();
    const counts = { overdue: 0, soon: 0, open: 0, done: 0 };
    for (const a of this.assignments) {
      if (a.done) { counts.done++; continue; }
      counts.open++;
      const days = daysUntil(a.due, today);
      if (days < 0) counts.overdue++;
      else if (days <= 7) counts.soon++;
    }
    for (const [key, value] of Object.entries(counts)) $(`stat-${key}`).textContent = value;
  }

  refresh(select = null) {
    this.updateFilters();
    const rows = this.visibleRows();
    this.tbody.replaceChildren();
    this.byIid = new Map();

    const today = todayDate();
    for (const [a, steps] of rows) {
      const iid = `a${a.id}`;
      const days = daysUntil(a.due, today);
      const tag = a.done ? "assign_done" : days < 0 ? "assign_overdue" : days <= 2 ? "assign_soon" : "assign";

      const info = [];
      if (a.group) info.push("group");
      if (a.subtasks.length) info.push(`${a.subtasks.filter((s) => s.done).length}/${a.subtasks.length} steps`);

      const open = !this.collapsed.has(iid);
      const arrow = el("span", { class: "arrow", text: steps.length ? (open ? "▾" : "▸") : "" });
      this.tbody.append(el("tr", { class: `row ${tag}`, "data-id": iid },
        el("td", { class: "name" }, arrow, `${checkbox(a.done)}  ${a.title}`),
        el("td", { class: "course", text: a.course }),
        el("td", { class: `due${a.done ? "" : days < 0 ? " late" : days <= 2 ? " soon" : ""}`, text: this.dueLabel(a, days, today) }),
        el("td", { class: `priority p-${a.priority}`, text: PRIORITY_LABEL[a.priority] || cap(a.priority) }),
        el("td", { class: "difficulty", text: cap(a.difficulty) }),
        el("td", { class: "mood", text: cap(a.mood) }),
        el("td", { class: "info", text: info.join(" · ") })));
      this.byIid.set(iid, [a, null]);

      if (!open) continue;
      for (const step of steps) {
        const stepIid = `${iid}s${step.id}`;
        this.tbody.append(el("tr", { class: `row ${step.done ? "step_done" : "step"}`, "data-id": stepIid },
          el("td", { class: "name", text: `${checkbox(step.done)}  ${step.text}` }),
          el("td", { class: "course" }), el("td", { class: "due" }), el("td", { class: "priority" }),
          el("td", { class: "difficulty", text: cap(step.difficulty) }),
          el("td", { class: "mood", text: cap(step.mood) }),
          el("td", { class: "info", text: a.group ? step.who : "" })));
        this.byIid.set(stepIid, [a, step]);
      }
    }

    const wanted = this.byIid.has(select) ? select : this.byIid.has(this.selectedId) ? this.selectedId : null;
    this.select(wanted);

    const empty = $("empty");
    if (rows.length) {
      empty.classList.add("hidden");
    } else {
      empty.textContent = this.assignments.length
        ? "Nothing matches these filters."
        : "No assignments yet.\n\nClick + Assignment to add your first one.";
      empty.classList.remove("hidden");
    }

    $("summary").textContent = `${rows.length} assignment${rows.length === 1 ? "" : "s"} shown`;
    this.updateStats();
    const progress = this.overallProgress();
    $("progress-fill").style.width = `${progress}%`;
    $("progress-label").textContent = `${progress}%`;
    this.updateSuggestion();
  }

  updateSuggestion() {
    for (const btn of $("energy").children) btn.classList.toggle("selected", btn.dataset.level === this.energy);
    const box = $("suggestion");
    box.replaceChildren();

    const items = candidateItems(this.assignments);
    if (!items.length) {
      box.append(el("div", { text: "Nothing left to work on. Nice!" }));
      return;
    }

    const energy = this.energy;
    const top = items
      .map((item) => ({ item, score: scoreItem(item, energy) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => x.item);

    const detail = (item) => {
      const parts = [item.course, dueText(item.days), item.difficulty];
      if (energyGap(item, energy) === 0) parts.push("fits your energy");
      return parts.join("  ·  ");
    };

    box.append(
      el("div", { class: "sg-label gold", text: "Start with" }),
      el("div", { class: "pick" },
        el("div", { class: "pick-bar" }),
        el("div", {},
          el("div", { class: "sg-title", text: top[0].label }),
          el("div", { class: "sg-detail", text: detail(top[0]) }))));

    if (top.length > 1) {
      box.append(el("div", { class: "sg-label", style: "margin-top:22px", text: "Next up" }));
      for (const item of top.slice(1)) {
        box.append(el("div", { class: "sg-item", text: item.label }),
          el("div", { class: "sg-detail", text: detail(item) }));
      }
    }
  }

  // ----- pop-up messages -----
  toast(text, warn = false) {
    clearTimeout(this.toastTimer);
    $("toast-text").textContent = text;
    $("toast").classList.toggle("warn", warn);
    $("toast").classList.add("show");
    this.toastTimer = setTimeout(() => this.hideToast(), Math.min(2400 + 45 * text.length, 6000));
  }

  hideToast() {
    clearTimeout(this.toastTimer);
    $("toast").classList.remove("show");
  }

  // ----- changing the data -----
  save() {
    try {
      saveAssignments(this.assignments);
    } catch (error) {
      alert(`Your change wasn't saved:\n${error.message}`);
    }
  }

  addAssignment() {
    $("dlg-assignment").open || this.openAssignmentDialog();
  }

  commitAssignment(data) {
    const assignment = {
      id: nextId(this.assignments), title: data.title, course: data.course, due: data.due,
      priority: data.priority, difficulty: data.difficulty, mood: data.mood,
      group: data.group, done: false, subtasks: [],
    };
    for (const line of data.steps) {
      let text = line.trim();
      let who = "me";
      if (!text) continue;
      if (assignment.group && text.includes(":")) {
        const at = text.indexOf(":");
        const name = text.slice(0, at).trim();
        const rest = text.slice(at + 1).trim();
        if (name && rest) { who = name; text = rest; }
      }
      assignment.subtasks.push({
        id: nextId(assignment.subtasks), text, who,
        difficulty: assignment.difficulty, mood: assignment.mood, done: false,
      });
    }
    this.assignments.push(assignment);
    this.save();
    this.refresh(`a${assignment.id}`);
    this.toast(`Added “${assignment.title}”.`);
  }

  addStep() {
    const [assignment] = this.selected();
    if (!assignment) {
      this.toast("Click an assignment first, then press + Step.", true);
      return;
    }
    this.openStepDialog(assignment);
  }

  commitStep(assignment, data) {
    const step = {
      id: nextId(assignment.subtasks), text: data.text, who: data.who,
      difficulty: data.difficulty, mood: data.mood, done: false,
    };
    assignment.subtasks.push(step);
    let message = "Step added.";
    if (assignment.done) {
      assignment.done = false;
      message = "Step added. The assignment is marked not done again.";
    }
    this.collapsed.delete(`a${assignment.id}`);
    this.save();
    this.refresh(`a${assignment.id}s${step.id}`);
    this.toast(message);
  }

  toggleDone() {
    const [assignment, step] = this.selected();
    if (!assignment) {
      this.toast("Click an assignment or step first.", true);
      return;
    }
    const target = step || assignment;
    target.done = !target.done;
    let message = target.done ? "Done!" : "Marked as not done.";
    if (step) {
      const extra = updateDoneFromSteps(assignment);
      if (extra) message = `${message} ${extra}`;
    }
    this.save();
    this.refresh();
    this.toast(message);
  }

  deleteSelected() {
    const [assignment, step] = this.selected();
    if (!assignment) {
      this.toast("Click an assignment or step first.", true);
      return;
    }
    let question;
    if (step) {
      question = `Delete the step “${step.text}”?`;
    } else {
      const count = assignment.subtasks.length;
      const extra = count ? ` and its ${count} step${count === 1 ? "" : "s"}` : "";
      question = `Delete “${assignment.title}”${extra}?`;
    }
    if (confirm(question)) this.commitDelete(assignment, step);
  }

  commitDelete(assignment, step) {
    let message, select = null;
    if (step) {
      assignment.subtasks.splice(assignment.subtasks.indexOf(step), 1);
      message = "Step removed.";
      const extra = updateDoneFromSteps(assignment);
      if (extra) message = `${message} ${extra}`;
      select = `a${assignment.id}`;
    } else {
      this.assignments.splice(this.assignments.indexOf(assignment), 1);
      message = "Deleted.";
    }
    this.save();
    this.refresh(select);
    this.toast(message);
  }

  // ----- add-assignment dialog -----
  setupAssignmentDialog() {
    this.fillSelect($("a-priority"), PRIORITIES);
    this.fillSelect($("a-difficulty"), DIFFICULTIES);
    this.fillSelect($("a-mood"), MOODS);
    $("btn-pick").onclick = () => this.togglePicker();
    $("form-assignment").onsubmit = (e) => {
      e.preventDefault();
      this.submitAssignment();
    };
  }

  openAssignmentDialog() {
    $("form-assignment").reset();
    $("a-priority").value = "medium";
    $("a-difficulty").value = "medium";
    $("a-mood").value = "neutral";
    $("a-error").textContent = "";
    $("picker").classList.add("hidden");
    $("course-list").replaceChildren(...this.courseNames().map((c) => el("option", { value: c })));
    $("dlg-assignment").showModal();
    $("a-title").focus();
  }

  submitAssignment() {
    const title = $("a-title").value.trim();
    const course = $("a-course").value.trim();
    const fail = (msg) => { $("a-error").textContent = msg; };
    if (!title || !course) return fail("Add a title and a course.");

    const chosen = parseDate($("a-due").value);
    if (!chosen) return fail(DATE_HELP);
    const problem = dateProblem(chosen);
    if (problem) return fail(problem);

    $("dlg-assignment").close();
    this.commitAssignment({
      title, course, due: toIso(chosen),
      priority: $("a-priority").value, difficulty: $("a-difficulty").value, mood: $("a-mood").value,
      group: $("a-group").checked, steps: $("a-steps").value.split(/\r?\n/),
    });
  }

  /** Month picker under the due-date field. */
  togglePicker() {
    const picker = $("picker");
    if (!picker.classList.contains("hidden")) { picker.classList.add("hidden"); return; }
    const shown = parseDate($("a-due").value) || todayDate();
    this.pickYear = shown.getFullYear();
    this.pickMonth = shown.getMonth() + 1;
    picker.classList.remove("hidden");
    this.renderPicker();
  }

  renderPicker() {
    const picker = $("picker");
    const move = (offset) => {
      const index = this.pickYear * 12 + this.pickMonth - 1 + offset;
      this.pickYear = Math.floor(index / 12);
      this.pickMonth = (index % 12) + 1;
      this.renderPicker();
    };
    const days = el("div", { class: "picker-days" });
    for (const wd of ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]) days.append(el("span", { class: "muted", text: wd }));
    const offset = (new Date(this.pickYear, this.pickMonth - 1, 1).getDay() + 6) % 7;
    for (let i = 0; i < offset; i++) days.append(el("span"));
    const total = new Date(this.pickYear, this.pickMonth, 0).getDate();
    for (let day = 1; day <= total; day++) {
      const option = new Date(this.pickYear, this.pickMonth - 1, day);
      const button = el("button", {
        type: "button", class: "btn", text: String(day),
        onclick: () => {
          $("a-due").value = toIso(option);
          $("picker").classList.add("hidden");
          $("a-due").focus();
        },
      });
      button.disabled = dateProblem(option) !== null;
      days.append(button);
    }
    picker.replaceChildren(
      el("div", { class: "picker-head" },
        el("button", { type: "button", class: "btn", text: "‹", onclick: () => move(-1) }),
        el("strong", { text: `${MONTHS[this.pickMonth - 1]} ${this.pickYear}` }),
        el("button", { type: "button", class: "btn", text: "›", onclick: () => move(1) })),
      days);
  }

  // ----- add-step dialog -----
  setupStepDialog() {
    this.fillSelect($("s-difficulty"), DIFFICULTIES);
    this.fillSelect($("s-mood"), MOODS);
    $("form-step").onsubmit = (e) => {
      e.preventDefault();
      this.submitStep();
    };
  }

  openStepDialog(assignment) {
    this.stepTarget = assignment;
    $("form-step").reset();
    $("s-heading").textContent = `New step for ${assignment.title}`;
    $("s-who").value = "me";
    for (const id of ["s-who", "s-who-label"]) $(id).closest("div, label").classList.toggle("hidden", !assignment.group);
    $("s-who-label").classList.toggle("hidden", !assignment.group);
    $("who-list").replaceChildren(...["me", ...this.knownNames()].map((n) => el("option", { value: n })));
    $("s-difficulty").value = assignment.difficulty;
    $("s-mood").value = assignment.mood;
    $("s-error").textContent = "";
    $("dlg-step").showModal();
    $("s-text").focus();
  }

  submitStep() {
    const text = $("s-text").value.trim();
    if (!text) { $("s-error").textContent = "Type what the step is."; return; }
    const assignment = this.stepTarget;
    $("dlg-step").close();
    this.commitStep(assignment, {
      text,
      who: assignment.group ? $("s-who").value.trim() || "me" : "me",
      difficulty: $("s-difficulty").value, mood: $("s-mood").value,
    });
  }

  // ----- calendar window -----
  setupCalendar() {
    const now = todayDate();
    this.calYear = now.getFullYear();
    this.calMonth = now.getMonth() + 1;
    const move = (offset) => {
      const index = this.calYear * 12 + this.calMonth - 1 + offset;
      this.calYear = Math.floor(index / 12);
      this.calMonth = (index % 12) + 1;
      this.renderCalendar();
    };
    $("cal-prev").onclick = () => move(-1);
    $("cal-next").onclick = () => move(1);
    $("cal-today").onclick = () => {
      const t = todayDate();
      this.calYear = t.getFullYear();
      this.calMonth = t.getMonth() + 1;
      this.renderCalendar();
    };
    $("cal-close").onclick = () => $("dlg-calendar").close();
  }

  showCalendar() {
    $("dlg-calendar").showModal();
    this.renderCalendar();
  }

  renderCalendar() {
    const { calYear: year, calMonth: month } = this;
    const today = todayDate();
    $("cal-title").textContent = `${MONTHS[month - 1]} ${year}`;
    const grid = $("cal-grid");
    grid.replaceChildren(...["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => el("div", { class: "wd", text: d })));

    const byDay = new Map();
    for (const a of this.assignments) {
      const due = fromIso(a.due);
      if (due.getFullYear() === year && due.getMonth() + 1 === month) {
        if (!byDay.has(due.getDate())) byDay.set(due.getDate(), []);
        byDay.get(due.getDate()).push(a);
      }
    }
    for (const list of byDay.values()) {
      list.sort((a, b) => a.done - b.done || a.title.toLowerCase().localeCompare(b.title.toLowerCase()));
    }

    const offset = (new Date(year, month - 1, 1).getDay() + 6) % 7;
    const total = new Date(year, month, 0).getDate();
    for (let i = 0; i < offset; i++) grid.append(el("div", { class: "cal-day blank" }));
    for (let day = 1; day <= total; day++) {
      const date = new Date(year, month - 1, day);
      const isToday = +date === +today;
      const card = el("div", { class: `cal-day${isToday ? " today" : ""}` }, el("b", { text: String(day) }));
      const daily = byDay.get(day) || [];
      for (const a of daily.slice(0, 3)) {
        const cls = a.done ? "done" : date < today ? "late" : "";
        card.append(el("div", { class: `cal-item ${cls}`, text: a.title }));
      }
      if (daily.length > 3) card.append(el("div", { class: "cal-item muted", text: `+ ${daily.length - 3} more` }));
      grid.append(card);
    }
  }
}

new PlannerApp();
