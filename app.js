'use strict';
(() => {
  const get = id => document.getElementById(id);
  const storage = () => window.localStorage;
  const loaded = TaskStore.load(storage);
  let tasks = loaded.tasks;
  let editing = null;
  let deleted = null;
  let serial = 0;
  const form = get('task-form'), title = get('task-title'), due = get('task-due');
  const submit = get('submit'), cancel = get('cancel'), filter = get('filter');
  const error = get('error'), list = get('tasks'), status = get('status'), undo = get('undo');
  const warning = get('storage-warning');
  warning.textContent = loaded.warning;
  const dates = new Intl.DateTimeFormat(undefined, {dateStyle:'medium',timeStyle:'short'});

  function persist(message) {
    const saved = TaskStore.save(storage, tasks);
    warning.textContent = saved ? '' : 'Browser storage is unavailable. Changes will be lost when the page closes.';
    status.textContent = message;
  }
  function clearError() {
    error.hidden = true; error.textContent = '';
    for (const input of [title, due]) {
      input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby');
    }
  }
  function reset() {
    editing = null; form.reset(); submit.textContent = 'Add task'; cancel.hidden = true; clearError();
  }
  function refreshDue() {
    const now = Date.now();
    let soon = 0;
    for (const task of tasks) if (TaskStore.timing(task, now) === 'Due soon') soon++;
    const reminder = get('reminder');
    const message = soon ? soon + (soon === 1 ? ' task is' : ' tasks are') + ' due in the next 10 minutes.' : '';
    if (reminder.textContent !== message) reminder.textContent = message;
    for (const row of list.children) {
      const task = tasks.find(item => item.id === row.dataset.id);
      if (!task) continue;
      const timing = TaskStore.timing(task, now);
      const badge = row.querySelector('.timing');
      if (badge.textContent !== timing) badge.textContent = timing;
      badge.classList.toggle('overdue', timing === 'Overdue');
    }
  }
  function render() {
    list.replaceChildren();
    const outstanding = tasks.filter(task => !task.completed).length;
    get('summary').textContent = outstanding + ' open · ' + (tasks.length - outstanding) + ' completed';
    const visible = TaskStore.view(tasks, filter.value);
    get('empty').hidden = visible.length > 0;
    get('empty').textContent = tasks.length ? 'No tasks match this filter.' : 'No tasks yet. Add your first one above.';
    for (const task of visible) {
      const row = document.createElement('li'); row.dataset.id = task.id; row.classList.toggle('done', task.completed);
      const details = document.createElement('div'); details.className = 'task-info';
      const name = document.createElement('strong'); name.className = 'title'; name.textContent = task.title;
      const deadline = document.createElement('small'); deadline.className = 'due';
      const time = document.createElement('time'); time.dateTime = task.due; time.textContent = dates.format(new Date(task.due));
      const badge = document.createElement('span'); badge.className = 'timing';
      deadline.append(time, ' · ', badge); details.append(name, deadline);
      const actions = document.createElement('div'); actions.className = 'actions';
      function button(key, label, fn) {
        const b = document.createElement('button'); b.type = 'button'; b.dataset.action = key;
        b.className = 'secondary'; b.textContent = label; b.setAttribute('aria-label', label + ': ' + task.title);
        b.addEventListener('click', fn); actions.append(b);
      }
      button('toggle', task.completed ? 'Reopen' : 'Complete', () => {
        task.completed = !task.completed;
        persist(task.completed ? 'Task completed.' : 'Task reopened.');
        render(); focusRow(task.id, 'toggle');
      });
      button('edit', 'Edit', () => {
        clearError(); editing = task.id; title.value = task.title; due.value = task.due;
        submit.textContent = 'Save task'; cancel.hidden = false; title.focus();
      });
      button('delete', 'Delete', () => {
        const index = tasks.indexOf(task); deleted = { task, index }; tasks.splice(index, 1);
        if (editing === task.id) reset();
        undo.hidden = false; persist('Task deleted. You can undo this deletion.'); render(); undo.focus();
      });
      row.append(details, actions); list.append(row);
    }
    refreshDue();
  }
  function focusRow(id, action) {
    const row = Array.from(list.children).find(item => item.dataset.id === id);
    (row?.querySelector('[data-action="' + action + '"]') ?? title).focus();
  }
  form.addEventListener('input', clearError);
  form.addEventListener('submit', event => {
    event.preventDefault(); clearError();
    const value = TaskStore.validate(title.value, due.value);
    if (value.error) {
      const field = value.field === 'title' ? title : due;
      error.textContent = value.error; error.hidden = false;
      field.setAttribute('aria-invalid','true'); field.setAttribute('aria-describedby','error'); field.focus(); return;
    }
    if (editing !== null) {
      const item = tasks.find(task => task.id === editing); if (item) Object.assign(item, value);
      persist('Task updated.');
    } else {
      let id; do { id = 'task-' + Date.now() + '-' + serial++; } while (tasks.some(task => task.id === id));
      tasks.push({...value,id,completed:false}); if (filter.value === 'completed') filter.value = 'open';
      persist('Task added.');
    }
    reset(); render(); title.focus();
  });
  cancel.addEventListener('click', () => { const id = editing; reset(); focusRow(id, 'edit'); });
  undo.addEventListener('click', () => {
    if (!deleted) return;
    const { task, index } = deleted; tasks.splice(index, 0, task); deleted = null; undo.hidden = true;
    persist('Task restored.'); render(); focusRow(task.id, 'delete');
  });
  filter.addEventListener('change', render);
  setInterval(refreshDue, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshDue(); });
  render();
})();
