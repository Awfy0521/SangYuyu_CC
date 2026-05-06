(() => {
  const WORK_MINUTES = 25;
  const BREAK_MINUTES = 5;

  let totalSeconds = WORK_MINUTES * 60;
  let remainingSeconds = totalSeconds;
  let timerId = null;
  let isRunning = false;
  let isWork = true;
  let pomodoroCount = 1;

  const display = document.getElementById('timer-display');
  const modeLabel = document.getElementById('mode-label');
  const progressCircle = document.getElementById('progress-circle');
  const btnStart = document.getElementById('btn-start');
  const btnPause = document.getElementById('btn-pause');
  const btnReset = document.getElementById('btn-reset');
  const cycleInfo = document.getElementById('cycle-info');

  const circumference = 2 * Math.PI * 90;
  progressCircle.style.strokeDasharray = circumference;

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  function updateDisplay() {
    display.textContent = formatTime(remainingSeconds);
    const progress = 1 - remainingSeconds / totalSeconds;
    progressCircle.style.strokeDashoffset = circumference * (1 - progress);
    document.title = `${formatTime(remainingSeconds)} - 番茄钟`;
  }

  function sendNotification(title, body) {
    if (Notification.permission === 'granted') {
      new Notification(title, { body });
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then((perm) => {
        if (perm === 'granted') {
          new Notification(title, { body });
        }
      });
    }
  }

  function switchMode() {
    isWork = !isWork;
    totalSeconds = isWork ? WORK_MINUTES * 60 : BREAK_MINUTES * 60;
    remainingSeconds = totalSeconds;

    if (isWork) {
      pomodoroCount++;
    }

    modeLabel.textContent = isWork ? '工作时间' : '休息时间';
    modeLabel.className = `mode-label${isWork ? '' : ' break'}`;
    progressCircle.className = `progress-ring__circle${isWork ? '' : ' break'}`;
    cycleInfo.textContent = `第 ${pomodoroCount} 个番茄`;

    updateDisplay();

    const title = isWork ? '开始工作！' : '休息一下！';
    const body = isWork
      ? `第 ${pomodoroCount} 个番茄开始，专注 25 分钟！`
      : '休息 5 分钟，放松一下。';
    sendNotification(title, body);
  }

  function tick() {
    remainingSeconds--;
    updateDisplay();

    if (remainingSeconds <= 0) {
      stop();
      switchMode();
    }
  }

  function start() {
    if (isRunning) return;
    isRunning = true;
    timerId = setInterval(tick, 1000);
    btnStart.disabled = true;
    btnPause.disabled = false;
  }

  function stop() {
    isRunning = false;
    clearInterval(timerId);
    timerId = null;
    btnStart.disabled = false;
    btnPause.disabled = true;
  }

  function reset() {
    stop();
    isWork = true;
    pomodoroCount = 1;
    totalSeconds = WORK_MINUTES * 60;
    remainingSeconds = totalSeconds;
    modeLabel.textContent = '工作时间';
    modeLabel.className = 'mode-label';
    progressCircle.className = 'progress-ring__circle';
    cycleInfo.textContent = `第 ${pomodoroCount} 个番茄`;
    updateDisplay();
  }

  btnStart.addEventListener('click', start);
  btnPause.addEventListener('click', stop);
  btnReset.addEventListener('click', reset);

  // Request notification permission on load
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }

  updateDisplay();
})();
