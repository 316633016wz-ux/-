const STORE_KEY = "ielts-trainer-state-v1";
const TODAY = new Date();
const $ = (selector) => document.querySelector(selector);

const navItems = [
  ["dashboard", "总览", "⌂"],
  ["plan", "计划", "▦"],
  ["practice", "训练", "◉"],
  ["notebook", "错题", "✎"],
  ["mock", "模考", "✓"],
  ["sync", "同步", "↻"],
];

const defaultState = {
  version: 1,
  activeView: "dashboard",
  activePractice: "listening",
  activeNotebook: "mistakes",
  updatedAt: new Date().toISOString(),
  profile: {
    name: "我的雅思",
    background: "工科研究生｜CET-6 539｜英二 72",
    examType: "Academic",
    targetOverall: 7,
    targetL: 7,
    targetR: 7,
    targetW: 6.5,
    targetS: 6.5,
    dailyMinutes: 120,
    startDate: formatDate(TODAY),
    examDate: formatDate(addDays(TODAY, 84)),
    focus: "听力细节、口语连续表达、写作任务回应",
  },
  completions: {},
  sessions: [],
  mistakes: [
    {
      id: crypto.randomUUID(),
      date: formatDate(TODAY),
      skill: "听力",
      source: "摸底",
      issue: "数字、单复数和定位词容易丢",
      fix: "错题附近 1-3 句精听，标出弱读和同义替换。",
      status: "open",
    },
  ],
  expressions: [
    {
      id: crypto.randomUUID(),
      date: formatDate(TODAY),
      topic: "学习规划",
      text: "I need a structured plan that turns passive knowledge into active output.",
      usage: "口语 Part 3 / 写作 Task 2",
    },
  ],
  writing: [],
  speaking: [],
  mocks: [],
  sync: {
    supabaseUrl: "",
    anonKey: "",
    syncCode: "",
    lastSyncAt: "",
    lastSyncStatus: "未启用",
  },
};

let state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return structuredClone(defaultState);
    return { ...structuredClone(defaultState), ...JSON.parse(raw) };
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState() {
  state.updatedAt = new Date().toISOString();
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

function persist(message) {
  saveState();
  render();
  if (message) toast(message);
}

function formatDate(date) {
  return new Date(date).toISOString().slice(0, 10);
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function daysBetween(a, b) {
  return Math.ceil((new Date(b) - new Date(a)) / 86400000);
}

function getWeekNumber() {
  const start = new Date(state.profile.startDate);
  const diff = Math.max(0, Math.floor((TODAY - start) / 86400000));
  return Math.min(12, Math.floor(diff / 7) + 1);
}

function planStage() {
  const week = getWeekNumber();
  if (week <= 2) return "恢复语感";
  if (week <= 6) return "专项突破";
  if (week <= 10) return "真题提速";
  return "冲刺模考";
}

function todaysTasks() {
  const stage = planStage();
  const base = [
    {
      id: "listen",
      skill: "听力",
      minutes: stage === "恢复语感" ? 35 : 30,
      title: stage === "冲刺模考" ? "完成 1 个 Section 并复盘拼写" : "错题附近精听 1-3 句",
      detail: "重点抓数字、单复数、弱读、地图方向词和同义替换。",
    },
    {
      id: "read",
      skill: "阅读",
      minutes: stage === "真题提速" ? 45 : 35,
      title: "限时 Passage 训练",
      detail: "先定位题干关键词，再找改写；错因只归到一个主因。",
    },
    {
      id: "output",
      skill: TODAY.getDate() % 2 === 0 ? "写作" : "口语",
      minutes: 35,
      title: TODAY.getDate() % 2 === 0 ? "Task 2 段落展开" : "Part 2 录音 2 遍",
      detail: TODAY.getDate() % 2 === 0 ? "写观点句、解释、例子、收束句，不追求复杂长句。" : "第一遍保流利，第二遍修正卡顿和重复词。",
    },
    {
      id: "review",
      skill: "复盘",
      minutes: 20,
      title: "错题和表达入库",
      detail: "每次只写清楚：为什么错、下次怎么避免、可复用表达。",
    },
  ];
  const scale = state.profile.dailyMinutes / base.reduce((sum, item) => sum + item.minutes, 0);
  return base.map((task) => ({ ...task, minutes: Math.max(15, Math.round(task.minutes * scale)) }));
}

function completionKey(taskId) {
  return `${formatDate(TODAY)}:${taskId}`;
}

function completionRate() {
  const tasks = todaysTasks();
  const done = tasks.filter((task) => state.completions[completionKey(task.id)]).length;
  return Math.round((done / tasks.length) * 100);
}

function recentDays() {
  return Array.from({ length: 14 }, (_, index) => {
    const date = formatDate(addDays(TODAY, index - 13));
    return {
      date,
      on: Object.keys(state.completions).some((key) => key.startsWith(`${date}:`)),
    };
  });
}

function skillMinutes(skill) {
  return state.sessions
    .filter((item) => item.skill === skill)
    .reduce((sum, item) => sum + Number(item.minutes || 0), 0);
}

function latestMock() {
  return state.mocks[0];
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function render() {
  const root = $("#app");
  root.innerHTML = `
    <div class="app-shell">
      ${renderSideNav()}
      <main class="main">
        ${renderTopbar()}
        ${renderView()}
      </main>
      ${renderMobileNav()}
    </div>
  `;
  bindEvents();
}

function renderSideNav() {
  return `
    <aside class="side">
      <div class="brand">
        <div class="brand-mark">7</div>
        <div>
          <h1>雅思工作台</h1>
          <p>${escapeHtml(state.profile.background)}</p>
        </div>
      </div>
      <nav class="nav">
        ${navItems
          .map(([id, label, icon]) => `<button data-view="${id}" class="${state.activeView === id ? "active" : ""}"><span>${icon}</span>${label}</button>`)
          .join("")}
      </nav>
    </aside>
  `;
}

function renderMobileNav() {
  return `
    <nav class="mobile-nav">
      ${navItems
        .slice(0, 5)
        .map(([id, label]) => `<button data-view="${id}" class="${state.activeView === id ? "active" : ""}">${label}</button>`)
        .join("")}
    </nav>
  `;
}

function renderTopbar() {
  const daysLeft = Math.max(0, daysBetween(TODAY, state.profile.examDate));
  return `
    <section class="topbar">
      <div>
        <p class="eyebrow">${planStage()}｜第 ${getWeekNumber()} 周｜距考试 ${daysLeft} 天</p>
        <h2>${viewTitle()}</h2>
        <p>${escapeHtml(state.profile.focus)}</p>
      </div>
      <div class="actions">
        <button class="button secondary" data-view="sync">同步</button>
        <button class="button green" data-quick-session>记录训练</button>
      </div>
    </section>
  `;
}

function viewTitle() {
  return {
    dashboard: "今天的学习节奏",
    plan: "12 周个性化计划",
    practice: "四科训练记录",
    notebook: "错题和表达本",
    mock: "模考与分数趋势",
    sync: "手机电脑同步",
  }[state.activeView];
}

function renderView() {
  if (state.activeView === "plan") return renderPlan();
  if (state.activeView === "practice") return renderPractice();
  if (state.activeView === "notebook") return renderNotebook();
  if (state.activeView === "mock") return renderMock();
  if (state.activeView === "sync") return renderSync();
  return renderDashboard();
}

function renderDashboard() {
  const mock = latestMock();
  return `
    <div class="grid">
      <section class="stats">
        <div class="stat"><span>今日完成</span><strong>${completionRate()}%</strong><div class="progress-track"><div class="progress-fill" style="--value:${completionRate()}%"></div></div></div>
        <div class="stat"><span>目标总分</span><strong>${state.profile.targetOverall}</strong><p class="mini">L${state.profile.targetL} R${state.profile.targetR} W${state.profile.targetW} S${state.profile.targetS}</p></div>
        <div class="stat"><span>累计训练</span><strong>${state.sessions.reduce((sum, item) => sum + Number(item.minutes || 0), 0)}</strong><p class="mini">分钟</p></div>
        <div class="stat"><span>最近模考</span><strong>${mock ? mock.overall : "-"}</strong><p class="mini">${mock ? mock.date : "尚未记录"}</p></div>
      </section>
      <div class="grid two">
        <section class="panel">
          <div class="panel-head">
            <div><h3 class="panel-title">今日任务</h3><p class="panel-sub">按你的基础设计：先恢复反应速度，再把输入能力转成输出分数。</p></div>
          </div>
          <div class="panel-body task-list">${todaysTasks().map(renderTask).join("")}</div>
        </section>
        <section class="panel">
          <div class="panel-head"><div><h3 class="panel-title">连续感</h3><p class="panel-sub">最近 14 天学习痕迹</p></div></div>
          <div class="panel-body">
            <div class="heat">${recentDays().map((day) => `<div class="${day.on ? "on" : ""}" title="${day.date}"></div>`).join("")}</div>
            <div style="height:16px"></div>
            <div class="notes">
              ${renderCoachNote()}
            </div>
          </div>
        </section>
      </div>
    </div>
  `;
}

function renderTask(task) {
  const key = completionKey(task.id);
  const done = Boolean(state.completions[key]);
  return `
    <article class="task ${done ? "done" : ""}">
      <button class="check" data-toggle-task="${task.id}">${done ? "✓" : ""}</button>
      <div><h3>${task.skill}｜${task.title}</h3><p>${task.detail}</p></div>
      <span class="pill ${task.skill === "复盘" ? "gold" : "green"}">${task.minutes} 分钟</span>
    </article>
  `;
}

function renderCoachNote() {
  const openMistakes = state.mistakes.filter((item) => item.status !== "closed").length;
  const speakingCount = state.speaking.length;
  const writingCount = state.writing.length;
  return `
    <article class="note">
      <div class="note-meta"><span class="pill green">当前建议</span><span class="mini">${formatDate(TODAY)}</span></div>
      <h3>本周不要平均用力</h3>
      <p>你的阅读基础大概率够用，优先把听力错题复盘和口语录音做实。当前开放错题 ${openMistakes} 条，写作 ${writingCount} 篇，口语 ${speakingCount} 次。</p>
    </article>
  `;
}

function renderPlan() {
  const weeks = [
    ["1-2", "恢复语感", "听力 Section 精听、阅读定位、真题词汇回收", "每天 1 个听力 Section + 1 篇阅读 Passage"],
    ["3-6", "专项突破", "题型拆解、写作段落、口语 Part 2/3 展开", "每周 2 篇 Task 1、2 篇 Task 2、4 次口语录音"],
    ["7-10", "真题提速", "听读套题、错因统计、输出稳定性", "每周听力 2 套、阅读 2 套、写作 3 篇"],
    ["11-12", "冲刺模考", "全真计时、分数波动控制、考前清单", "至少 3 次听读连做，固定写作框架"],
  ];
  return `
    <div class="grid two">
      <section class="panel">
        <div class="panel-head"><div><h3 class="panel-title">阶段路线</h3><p class="panel-sub">基于六级 539 和英二 72：不补“初中语法”，直接做雅思任务化训练。</p></div></div>
        <div class="panel-body timeline">
          ${weeks
            .map(
              ([week, title, focus, output]) => `
                <article class="note">
                  <div class="note-meta"><span class="pill ${title === planStage() ? "green" : "blue"}">第 ${week} 周</span><span class="mini">${title}</span></div>
                  <h3>${focus}</h3>
                  <p>${output}</p>
                </article>
              `,
            )
            .join("")}
        </div>
      </section>
      <section class="panel">
        <div class="panel-head"><div><h3 class="panel-title">个人参数</h3><p class="panel-sub">调整后会重新影响任务时长和倒计时。</p></div></div>
        <div class="panel-body">
          <form class="form-grid" data-profile-form>
            ${inputField("name", "名称", state.profile.name)}
            ${inputField("dailyMinutes", "每天分钟", state.profile.dailyMinutes, "number")}
            ${inputField("targetOverall", "目标总分", state.profile.targetOverall, "number", "0.5")}
            ${inputField("examDate", "考试日期", state.profile.examDate, "date")}
            ${inputField("targetL", "听力目标", state.profile.targetL, "number", "0.5")}
            ${inputField("targetR", "阅读目标", state.profile.targetR, "number", "0.5")}
            ${inputField("targetW", "写作目标", state.profile.targetW, "number", "0.5")}
            ${inputField("targetS", "口语目标", state.profile.targetS, "number", "0.5")}
            <div class="field full"><label>当前重点</label><textarea name="focus">${escapeHtml(state.profile.focus)}</textarea></div>
            <button class="button green" type="submit">保存计划</button>
          </form>
        </div>
      </section>
    </div>
  `;
}

function inputField(name, label, value, type = "text", step = "") {
  return `<div class="field"><label>${label}</label><input name="${name}" type="${type}" ${step ? `step="${step}"` : ""} value="${escapeHtml(value)}"></div>`;
}

function renderPractice() {
  const skills = ["listening", "reading", "writing", "speaking"];
  const labels = { listening: "听力", reading: "阅读", writing: "写作", speaking: "口语" };
  const current = labels[state.activePractice];
  return `
    <section class="panel">
      <div class="panel-head"><div><h3 class="panel-title">训练记录</h3><p class="panel-sub">记录的是有效训练时间，不是坐在桌前的时间。</p></div></div>
      <div class="panel-body">
        <div class="tabs">${skills.map((id) => `<button class="tab-button ${state.activePractice === id ? "active" : ""}" data-practice-tab="${id}">${labels[id]}</button>`).join("")}</div>
        <div class="grid two">
          <form class="form-grid" data-session-form>
            <input type="hidden" name="skill" value="${current}">
            ${inputField("date", "日期", formatDate(TODAY), "date")}
            ${inputField("minutes", "分钟", 30, "number")}
            ${inputField("source", "材料", current === "听力" ? "Cambridge IELTS Section" : "Cambridge IELTS")}
            ${inputField("score", "结果", "")}
            <div class="field full"><label>复盘</label><textarea name="note" placeholder="错因、卡顿点、同义替换、下次修正动作"></textarea></div>
            <button class="button green" type="submit">保存训练</button>
          </form>
          <div class="notes">
            <article class="note"><div class="note-meta"><span class="pill gold">${current}</span><span class="mini">累计 ${skillMinutes(current)} 分钟</span></div><h3>${practiceHint(current).title}</h3><p>${practiceHint(current).body}</p></article>
            ${state.sessions
              .filter((item) => item.skill === current)
              .slice(0, 5)
              .map((item) => `<article class="note"><div class="note-meta"><span class="pill blue">${item.date}</span><span class="mini">${item.minutes} 分钟｜${escapeHtml(item.score || "未填结果")}</span></div><h3>${escapeHtml(item.source)}</h3><p>${escapeHtml(item.note)}</p></article>`)
              .join("")}
          </div>
        </div>
      </div>
    </section>
  `;
}

function practiceHint(skill) {
  return {
    听力: { title: "先练听得准，再练听得快", body: "每次只深挖错题附近几句，标出弱读、复数、拼写和同义替换。" },
    阅读: { title: "阅读不逐句翻译", body: "你已有研究生英语基础，重点是题型策略、定位速度和判断题陷阱。" },
    写作: { title: "优先让段落可控", body: "观点句、解释、例子、收束句稳定后，再提升词汇和句式丰富度。" },
    口语: { title: "录音比默想重要", body: "Part 2 讲满 1 分 40 秒，Part 3 用原因、对比、例子把答案撑开。" },
  }[skill];
}

function renderNotebook() {
  return `
    <section class="panel">
      <div class="panel-head"><div><h3 class="panel-title">错题和表达本</h3><p class="panel-sub">一个错题只留一个主因，一个表达必须写使用场景。</p></div></div>
      <div class="panel-body">
        <div class="tabs">
          <button class="tab-button ${state.activeNotebook === "mistakes" ? "active" : ""}" data-notebook-tab="mistakes">错题</button>
          <button class="tab-button ${state.activeNotebook === "expressions" ? "active" : ""}" data-notebook-tab="expressions">表达</button>
        </div>
        ${state.activeNotebook === "mistakes" ? renderMistakes() : renderExpressions()}
      </div>
    </section>
  `;
}

function renderMistakes() {
  return `
    <div class="grid two">
      <form class="form-grid" data-mistake-form>
        ${inputField("date", "日期", formatDate(TODAY), "date")}
        <div class="field"><label>科目</label><select name="skill"><option>听力</option><option>阅读</option><option>写作</option><option>口语</option></select></div>
        ${inputField("source", "来源", "")}
        <div class="field full"><label>问题</label><textarea name="issue"></textarea></div>
        <div class="field full"><label>修正动作</label><textarea name="fix"></textarea></div>
        <button class="button green" type="submit">加入错题</button>
      </form>
      <div class="notes">${state.mistakes.map(renderMistake).join("")}</div>
    </div>
  `;
}

function renderMistake(item) {
  return `
    <article class="note">
      <div class="note-meta"><span class="pill ${item.status === "closed" ? "green" : "gold"}">${item.skill}</span><span class="mini">${item.date}｜${escapeHtml(item.source)}</span></div>
      <h3>${escapeHtml(item.issue)}</h3>
      <p>${escapeHtml(item.fix)}</p>
      <div style="height:10px"></div>
      <button class="button secondary" data-close-mistake="${item.id}">${item.status === "closed" ? "重新打开" : "标为解决"}</button>
    </article>
  `;
}

function renderExpressions() {
  return `
    <div class="grid two">
      <form class="form-grid" data-expression-form>
        ${inputField("date", "日期", formatDate(TODAY), "date")}
        ${inputField("topic", "主题", "")}
        <div class="field full"><label>表达</label><textarea name="text"></textarea></div>
        ${inputField("usage", "使用场景", "口语 Part 3 / 写作 Task 2")}
        <button class="button green" type="submit">加入表达</button>
      </form>
      <div class="notes">${state.expressions.map((item) => `<article class="note"><div class="note-meta"><span class="pill blue">${escapeHtml(item.topic)}</span><span class="mini">${item.date}</span></div><h3>${escapeHtml(item.text)}</h3><p>${escapeHtml(item.usage)}</p></article>`).join("")}</div>
    </div>
  `;
}

function renderMock() {
  return `
    <div class="grid two">
      <section class="panel">
        <div class="panel-head"><div><h3 class="panel-title">新增模考</h3><p class="panel-sub">建议周末记录一次听读连做，写口分数可先用自评。</p></div></div>
        <div class="panel-body">
          <form class="form-grid" data-mock-form>
            ${inputField("date", "日期", formatDate(TODAY), "date")}
            ${inputField("source", "套题", "Cambridge IELTS")}
            ${inputField("l", "Listening", "", "number", "0.5")}
            ${inputField("r", "Reading", "", "number", "0.5")}
            ${inputField("w", "Writing", "", "number", "0.5")}
            ${inputField("s", "Speaking", "", "number", "0.5")}
            <div class="field full"><label>结论</label><textarea name="note"></textarea></div>
            <button class="button green" type="submit">保存模考</button>
          </form>
        </div>
      </section>
      <section class="panel">
        <div class="panel-head"><div><h3 class="panel-title">分数记录</h3><p class="panel-sub">总分按四项平均四舍五入到 0.5。</p></div></div>
        <div class="panel-body notes">
          ${state.mocks.map((item) => `<article class="note"><div class="note-meta"><span class="pill green">${item.overall}</span><span class="mini">${item.date}｜${escapeHtml(item.source)}</span></div><div class="score-row"><span>L ${item.l}</span><span>R ${item.r}</span><span>W ${item.w}</span><span>S ${item.s}</span></div><p>${escapeHtml(item.note)}</p></article>`).join("") || `<article class="note"><h3>还没有模考记录</h3><p>先完成一次听力和阅读摸底，再把结果填进来。</p></article>`}
        </div>
      </section>
    </div>
  `;
}

function renderSync() {
  return `
    <div class="grid two">
      <section class="panel">
        <div class="panel-head"><div><h3 class="panel-title">云同步配置</h3><p class="panel-sub">同一组 Supabase 配置和同步口令填在电脑与 iPhone 上，就会合并同一份学习档案。</p></div></div>
        <div class="panel-body">
          <form class="form-grid" data-sync-form>
            <div class="field full"><label>Supabase URL</label><input name="supabaseUrl" value="${escapeHtml(state.sync.supabaseUrl)}" placeholder="https://xxxx.supabase.co"></div>
            <div class="field full"><label>Anon Key</label><input name="anonKey" value="${escapeHtml(state.sync.anonKey)}" placeholder="eyJ..."></div>
            <div class="field full"><label>同步口令</label><input name="syncCode" value="${escapeHtml(state.sync.syncCode)}" placeholder="自己设置一串长口令"></div>
            <button class="button green" type="submit">保存配置</button>
          </form>
          <div style="height:14px"></div>
          <div class="sync-state"><span class="pill ${state.sync.lastSyncAt ? "green" : "gold"}">${escapeHtml(state.sync.lastSyncStatus)}</span><span class="mini">${state.sync.lastSyncAt || "尚未同步"}</span></div>
          <div style="height:14px"></div>
          <div class="actions">
            <button class="button" data-cloud-pull>从云端拉取</button>
            <button class="button green" data-cloud-push>推送到云端</button>
          </div>
        </div>
      </section>
      <section class="panel">
        <div class="panel-head"><div><h3 class="panel-title">本地备份</h3><p class="panel-sub">可导出 JSON，换浏览器前也能手动恢复。</p></div></div>
        <div class="panel-body">
          <div class="actions">
            <button class="button secondary" data-export>导出</button>
            <label class="button secondary">导入<input class="hidden" type="file" accept="application/json" data-import></label>
            <button class="button warn" data-reset>清空本地</button>
          </div>
          <div style="height:16px"></div>
          <article class="note"><h3>iPhone 使用方式</h3><p>部署到 HTTPS 地址后，用 Safari 打开，点分享按钮，选择添加到主屏幕。</p></article>
        </div>
      </section>
    </div>
  `;
}

function bindEvents() {
  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeView = button.dataset.view;
      persist();
    });
  });

  document.querySelectorAll("[data-toggle-task]").forEach((button) => {
    button.addEventListener("click", () => {
      const key = completionKey(button.dataset.toggleTask);
      state.completions[key] = !state.completions[key];
      persist(state.completions[key] ? "任务已完成" : "已取消完成");
    });
  });

  const profileForm = $("[data-profile-form]");
  if (profileForm) profileForm.addEventListener("submit", handleProfile);

  const sessionForm = $("[data-session-form]");
  if (sessionForm) sessionForm.addEventListener("submit", handleSession);

  document.querySelectorAll("[data-practice-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      state.activePractice = button.dataset.practiceTab;
      persist();
    });
  });

  document.querySelectorAll("[data-notebook-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeNotebook = button.dataset.notebookTab;
      persist();
    });
  });

  const mistakeForm = $("[data-mistake-form]");
  if (mistakeForm) mistakeForm.addEventListener("submit", handleMistake);

  const expressionForm = $("[data-expression-form]");
  if (expressionForm) expressionForm.addEventListener("submit", handleExpression);

  const mockForm = $("[data-mock-form]");
  if (mockForm) mockForm.addEventListener("submit", handleMock);

  document.querySelectorAll("[data-close-mistake]").forEach((button) => {
    button.addEventListener("click", () => {
      const item = state.mistakes.find((mistake) => mistake.id === button.dataset.closeMistake);
      item.status = item.status === "closed" ? "open" : "closed";
      persist(item.status === "closed" ? "已标为解决" : "已重新打开");
    });
  });

  const syncForm = $("[data-sync-form]");
  if (syncForm) syncForm.addEventListener("submit", handleSyncConfig);

  $("[data-cloud-pull]")?.addEventListener("click", cloudPull);
  $("[data-cloud-push]")?.addEventListener("click", cloudPush);
  $("[data-export]")?.addEventListener("click", exportData);
  $("[data-import]")?.addEventListener("change", importData);
  $("[data-reset]")?.addEventListener("click", resetData);
  $("[data-quick-session]")?.addEventListener("click", () => {
    state.activeView = "practice";
    persist();
  });
}

function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function handleProfile(event) {
  event.preventDefault();
  const data = formData(event.currentTarget);
  state.profile = {
    ...state.profile,
    ...data,
    dailyMinutes: Number(data.dailyMinutes),
    targetOverall: Number(data.targetOverall),
    targetL: Number(data.targetL),
    targetR: Number(data.targetR),
    targetW: Number(data.targetW),
    targetS: Number(data.targetS),
  };
  persist("计划已更新");
}

function handleSession(event) {
  event.preventDefault();
  const data = formData(event.currentTarget);
  state.sessions.unshift({ id: crypto.randomUUID(), ...data, minutes: Number(data.minutes) });
  persist("训练已记录");
}

function handleMistake(event) {
  event.preventDefault();
  const data = formData(event.currentTarget);
  state.mistakes.unshift({ id: crypto.randomUUID(), ...data, status: "open" });
  persist("错题已加入");
}

function handleExpression(event) {
  event.preventDefault();
  const data = formData(event.currentTarget);
  state.expressions.unshift({ id: crypto.randomUUID(), ...data });
  persist("表达已加入");
}

function handleMock(event) {
  event.preventDefault();
  const data = formData(event.currentTarget);
  const scores = ["l", "r", "w", "s"].map((key) => Number(data[key] || 0));
  const overall = Math.round((scores.reduce((sum, value) => sum + value, 0) / 4) * 2) / 2;
  state.mocks.unshift({ id: crypto.randomUUID(), ...data, overall });
  persist("模考已保存");
}

function handleSyncConfig(event) {
  event.preventDefault();
  state.sync = { ...state.sync, ...formData(event.currentTarget) };
  persist("同步配置已保存");
}

async function syncId() {
  const source = state.sync.syncCode.trim();
  if (!source) throw new Error("请先填写同步口令");
  const bytes = new TextEncoder().encode(source);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return `sync_${Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

function syncHeaders() {
  const { anonKey } = state.sync;
  return {
    apikey: anonKey,
    Authorization: `Bearer ${anonKey}`,
    "Content-Type": "application/json",
  };
}

function checkSyncConfig() {
  if (!state.sync.supabaseUrl || !state.sync.anonKey || !state.sync.syncCode) {
    throw new Error("请先填写 Supabase URL、Anon Key 和同步口令");
  }
}

async function cloudPull() {
  try {
    checkSyncConfig();
    const id = await syncId();
    const url = `${state.sync.supabaseUrl.replace(/\/$/, "")}/rest/v1/ielts_app_states?id=eq.${id}&select=*`;
    const response = await fetch(url, { headers: syncHeaders() });
    if (!response.ok) throw new Error(`云端读取失败：${response.status}`);
    const rows = await response.json();
    if (!rows.length) {
      await cloudPush();
      return;
    }
    state = mergeState(state, rows[0].payload);
    state.sync.lastSyncAt = new Date().toLocaleString();
    state.sync.lastSyncStatus = "已从云端合并";
    persist("已从云端合并");
  } catch (error) {
    state.sync.lastSyncStatus = error.message;
    persist(error.message);
  }
}

async function cloudPush() {
  try {
    checkSyncConfig();
    const id = await syncId();
    const payload = { id, payload: state, updated_at: new Date().toISOString() };
    const url = `${state.sync.supabaseUrl.replace(/\/$/, "")}/rest/v1/ielts_app_states`;
    const response = await fetch(url, {
      method: "POST",
      headers: { ...syncHeaders(), Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(`云端推送失败：${response.status}`);
    state.sync.lastSyncAt = new Date().toLocaleString();
    state.sync.lastSyncStatus = "已推送到云端";
    persist("已推送到云端");
  } catch (error) {
    state.sync.lastSyncStatus = error.message;
    persist(error.message);
  }
}

function mergeState(local, remote) {
  const merged = structuredClone(local);
  for (const key of ["sessions", "mistakes", "expressions", "writing", "speaking", "mocks"]) {
    const map = new Map();
    [...(remote?.[key] || []), ...(local[key] || [])].forEach((item) => map.set(item.id, item));
    merged[key] = Array.from(map.values()).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  }
  merged.completions = { ...(remote?.completions || {}), ...(local.completions || {}) };
  merged.profile = newer(local.updatedAt, remote?.updatedAt) ? local.profile : remote.profile || local.profile;
  merged.sync = { ...local.sync };
  return merged;
}

function newer(a, b) {
  return new Date(a || 0) >= new Date(b || 0);
}

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `ielts-trainer-${formatDate(TODAY)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    state = mergeState(state, JSON.parse(reader.result));
    persist("备份已导入");
  };
  reader.readAsText(file);
}

function resetData() {
  if (!confirm("确定清空本地数据？")) return;
  state = structuredClone(defaultState);
  persist("本地数据已清空");
}

function toast(message) {
  const old = $(".toast");
  if (old) old.remove();
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  document.body.appendChild(node);
  setTimeout(() => node.remove(), 2200);
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}

render();
