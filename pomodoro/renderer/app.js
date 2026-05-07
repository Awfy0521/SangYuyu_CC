(() => {
  const WORK_MINUTES = 25;
  const BREAK_MINUTES = 5;
  const STORAGE_KEY = 'pomodoro-timers';
  const circumference = 2 * Math.PI * 90;

  // ── DOM ──
  const listView = document.getElementById('list-view');
  const timerView = document.getElementById('timer-view');
  const timerListEl = document.getElementById('timer-list');
  const btnNew = document.getElementById('btn-new');
  const btnBack = document.getElementById('btn-back');

  const modeLabel = document.getElementById('mode-label');
  const taskInput = document.getElementById('task-input');
  const display = document.getElementById('timer-display');
  const progressCircle = document.getElementById('progress-circle');
  const btnStart = document.getElementById('btn-start');
  const btnPause = document.getElementById('btn-pause');
  const btnReset = document.getElementById('btn-reset');
  const cycleInfo = document.getElementById('cycle-info');

  progressCircle.style.strokeDasharray = circumference;

  // ── 数据 ──
  let timers = loadTimers();
  let activeTimerId = null; // 当前查看的计时器 id
  let tickId = null;

  function loadTimers() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveTimers() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(timers));
  }

  function getTimer(id) {
    return timers.find(t => t.id === id);
  }

  // ── 通知 ──
  function sendNotification(title, body) {
    if (Notification.permission === 'granted') {
      new Notification(title, { body });
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then((perm) => {
        if (perm === 'granted') new Notification(title, { body });
      });
    }
  }

  // ── 格式化 ──
  function formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  function statusText(status) {
    switch (status) {
      case 'pending': return '待开始';
      case 'running': return '进行中';
      case 'paused': return '已暂停';
      default: return '';
    }
  }

  function statusClass(status) {
    switch (status) {
      case 'running': return 'status-running';
      case 'paused': return 'status-paused';
      default: return 'status-pending';
    }
  }

  // ── 列表视图 ──
  function renderList() {
    if (timers.length === 0) {
      timerListEl.innerHTML = '<div class="empty-hint">还没有番茄钟，点击上方新建</div>';
      return;
    }
    timerListEl.innerHTML = timers.map(t => `
      <div class="timer-card" data-id="${t.id}">
        <div class="timer-card-left">
          <div class="timer-card-task">${t.task || '未命名任务'}</div>
          <div class="timer-card-meta">
            <span class="timer-card-status ${statusClass(t.status)}">${statusText(t.status)}</span>
            <span>第 ${t.pomodoroCount} 个番茄 · ${formatTime(t.remainingSeconds)}</span>
          </div>
        </div>
        <div class="timer-card-actions">
          <button class="btn-delete" data-delete="${t.id}" title="删除">&times;</button>
        </div>
      </div>
    `).join('');

    // 点击卡片进入计时器
    timerListEl.querySelectorAll('.timer-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.btn-delete')) return;
        const id = Number(card.dataset.id);
        showTimerView(id);
      });
    });

    // 点击删除
    timerListEl.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = Number(btn.dataset.delete);
        deleteTimer(id);
      });
    });
  }

  function showListView() {
    // 如果当前有查看的计时器，保存任务输入
    if (activeTimerId) {
      const t = getTimer(activeTimerId);
      if (t) t.task = taskInput.value.trim();
      saveTimers();
    }
    activeTimerId = null;
    listView.classList.remove('hidden');
    timerView.classList.add('hidden');
    renderList();
    document.title = '番茄钟';
  }

  function showTimerView(id) {
    const t = getTimer(id);
    if (!t) return;

    activeTimerId = id;
    listView.classList.add('hidden');
    timerView.classList.remove('hidden');
    refreshTimerUI();
    updateTitle(t);
  }

  function refreshTimerUI() {
    const t = getTimer(activeTimerId);
    if (!t) return;

    taskInput.value = t.task || '';
    modeLabel.textContent = t.isWork ? '工作时间' : '休息时间';
    modeLabel.className = `mode-label${t.isWork ? '' : ' break'}`;
    progressCircle.className = `progress-ring__circle${t.isWork ? '' : ' break'}`;
    cycleInfo.textContent = `第 ${t.pomodoroCount} 个番茄`;

    display.textContent = formatTime(t.remainingSeconds);
    const progress = 1 - t.remainingSeconds / t.totalSeconds;
    progressCircle.style.strokeDashoffset = circumference * (1 - progress);

    btnStart.disabled = t.status === 'running';
    btnPause.disabled = t.status !== 'running';
  }

  function updateTitle(t) {
    const task = (t.task || '').trim();
    document.title = task
      ? `${formatTime(t.remainingSeconds)} - ${task}`
      : `${formatTime(t.remainingSeconds)} - 番茄钟`;
  }

  // ── 计时器操作 ──
  function createTimer() {
    const t = {
      id: Date.now(),
      task: '',
      status: 'pending',
      isWork: true,
      totalSeconds: WORK_MINUTES * 60,
      remainingSeconds: WORK_MINUTES * 60,
      pomodoroCount: 1,
    };
    timers.push(t);
    saveTimers();
    showTimerView(t.id);
  }

  function deleteTimer(id) {
    timers = timers.filter(t => t.id !== id);
    saveTimers();
    if (activeTimerId === id) {
      showListView();
    } else {
      renderList();
    }
  }

  function startTimer() {
    const t = getTimer(activeTimerId);
    if (!t || t.status === 'running') return;

    // 暂停其他正在运行的计时器
    timers.forEach(item => {
      if (item.id !== t.id && item.status === 'running') {
        item.status = 'paused';
      }
    });

    t.status = 'running';
    saveTimers();
    refreshTimerUI();
    ensureTick();
  }

  function pauseTimer() {
    const t = getTimer(activeTimerId);
    if (!t || t.status !== 'running') return;

    t.status = 'paused';
    saveTimers();
    refreshTimerUI();
    stopTickIfIdle();
  }

  function resetTimer() {
    const t = getTimer(activeTimerId);
    if (!t) return;

    t.status = 'pending';
    t.isWork = true;
    t.pomodoroCount = 1;
    t.totalSeconds = WORK_MINUTES * 60;
    t.remainingSeconds = t.totalSeconds;
    saveTimers();
    refreshTimerUI();
    stopTickIfIdle();
  }

  function switchMode(t) {
    t.isWork = !t.isWork;
    t.totalSeconds = t.isWork ? WORK_MINUTES * 60 : BREAK_MINUTES * 60;
    t.remainingSeconds = t.totalSeconds;

    if (t.isWork) t.pomodoroCount++;

    const task = (t.task || '').trim();
    const title = t.isWork ? '开始工作！' : '休息一下！';
    let body = t.isWork
      ? `第 ${t.pomodoroCount} 个番茄开始，专注 25 分钟！`
      : '休息 5 分钟，放松一下。';
    if (task) body += `\n当前任务：${task}`;
    sendNotification(title, body);
  }

  // ── tick 循环 ──
  function ensureTick() {
    if (tickId) return;
    tickId = setInterval(tick, 1000);
  }

  function stopTickIfIdle() {
    const anyRunning = timers.some(t => t.status === 'running');
    if (!anyRunning && tickId) {
      clearInterval(tickId);
      tickId = null;
    }
  }

  function tick() {
    let changed = false;
    timers.forEach(t => {
      if (t.status !== 'running') return;
      t.remainingSeconds--;
      changed = true;

      if (t.remainingSeconds <= 0) {
        t.status = 'paused';
        switchMode(t);
      }
    });

    if (changed) saveTimers();

    // 更新当前查看的计时器
    if (activeTimerId) {
      const t = getTimer(activeTimerId);
      if (t) {
        refreshTimerUI();
        updateTitle(t);
      }
    }

    stopTickIfIdle();
  }

  // ── 事件绑定 ──
  btnNew.addEventListener('click', createTimer);
  btnBack.addEventListener('click', showListView);
  btnStart.addEventListener('click', startTimer);
  btnPause.addEventListener('click', pauseTimer);
  btnReset.addEventListener('click', resetTimer);

  taskInput.addEventListener('input', () => {
    const t = getTimer(activeTimerId);
    if (t) {
      t.task = taskInput.value;
      saveTimers();
    }
  });

  // 如果有正在运行的计时器，恢复 tick
  if (timers.some(t => t.status === 'running')) {
    ensureTick();
  }

  // 请求通知权限
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }

  // 初始化
  renderList();
})();
