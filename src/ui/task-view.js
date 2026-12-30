'use strict';
(function (root) {
  function create(document, domain) {
    const get = id => document.getElementById(id);
    const el = {
      form: get('task-form'), title: get('task-title'), due: get('task-due'),
      submit: get('submit'), cancel: get('cancel'), filter: get('filter'),
      error: get('error'), list: get('tasks'), status: get('status'), undo: get('undo'),
      warning: get('storage-warning'), summary: get('summary'), empty: get('empty'),
      reminder: get('reminder')
    };
    const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

    function clearError() {
      el.error.hidden = true;
      el.error.textContent = '';
      for (const input of [el.title, el.due]) {
        input.removeAttribute('aria-invalid');
        input.removeAttribute('aria-describedby');
      }
    }

    function showError(message, field) {
      const input = field === 'title' ? el.title : el.due;
      el.error.textContent = message;
      el.error.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', 'error');
      input.focus();
    }

    function edit(task) {
      clearError();
      el.title.value = task.title;
      el.due.value = task.due;
      el.submit.textContent = 'Save task';
      el.cancel.hidden = false;
      el.title.focus();
    }

    function reset() {
      el.form.reset();
      el.submit.textContent = 'Add task';
      el.cancel.hidden = true;
      clearError();
    }

    function focusRow(id, action) {
      const row = Array.from(el.list.children).find(item => item.dataset.id === id);
      (row?.querySelector('[data-action="' + action + '"]') ?? el.title).focus();
    }

    function refreshDue(tasks, now = Date.now()) {
      const soon = tasks.filter(task => domain.timing(task, now) === 'Due soon').length;
      const message = soon ? soon + (soon === 1 ? ' task is' : ' tasks are') + ' due in the next 10 minutes.' : '';
      if (el.reminder.textContent !== message) el.reminder.textContent = message;
      const byId = new Map(tasks.map(task => [task.id, task]));
      for (const row of el.list.children) {
        const task = byId.get(row.dataset.id);
        if (!task) continue;
        const timing = domain.timing(task, now);
        const badge = row.querySelector('.timing');
        if (badge.textContent !== timing) badge.textContent = timing;
        badge.classList.toggle('overdue', timing === 'Overdue');
      }
    }

    function render(tasks, actions) {
      el.list.replaceChildren();
      const outstanding = tasks.filter(task => !task.completed).length;
      el.summary.textContent = outstanding + ' open · ' + (tasks.length - outstanding) + ' completed';
      const visible = domain.view(tasks, el.filter.value);
      el.empty.hidden = visible.length > 0;
      el.empty.textContent = tasks.length ? 'No tasks match this filter.' : 'No tasks yet. Add your first one above.';
      for (const task of visible) {
        const row = document.createElement('li');
        row.dataset.id = task.id;
        row.classList.toggle('done', task.completed);
        const details = document.createElement('div');
        details.className = 'task-info';
        const name = document.createElement('strong');
        name.className = 'title';
        name.textContent = task.title; // Saved user input is text, never markup.
        const deadline = document.createElement('small');
        deadline.className = 'due';
        const time = document.createElement('time');
        time.dateTime = task.due;
        time.textContent = dates.format(new Date(task.due));
        const badge = document.createElement('span');
        badge.className = 'timing';
        deadline.append(time, ' · ', badge);
        details.append(name, deadline);
        const buttons = document.createElement('div');
        buttons.className = 'actions';

        function button(key, label, fn) {
          const b = document.createElement('button');
          b.type = 'button';
          b.dataset.action = key;
          b.className = 'secondary';
          b.textContent = label;
          b.setAttribute('aria-label', label + ': ' + task.title);
          b.addEventListener('click', () => fn(task));
          buttons.append(b);
        }

        button('toggle', task.completed ? 'Reopen' : 'Complete', actions.toggle);
        button('edit', 'Edit', actions.edit);
        button('delete', 'Delete', actions.remove);
        row.append(details, buttons);
        el.list.append(row);
      }
      refreshDue(tasks);
    }

    return { el, clearError, showError, edit, reset, focusRow, refreshDue, render };
  }
  root.TodoView = { create };
})(globalThis);
