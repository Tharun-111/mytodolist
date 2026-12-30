'use strict';
(() => {
  const browserStorage = () => window.localStorage;
  const loaded = TodoStorage.load(browserStorage);
  const planner = TodoPlanner.create(loaded.tasks);
  const view = TodoView.create(document, TodoDomain);
  const el = view.el;
  let editing = null;
  el.warning.textContent = loaded.warning;

  function persist(message) {
    const saved = TodoStorage.save(browserStorage, planner.snapshot());
    el.warning.textContent = saved ? '' : 'Browser storage is unavailable. Changes will be lost when the page closes.';
    el.status.textContent = message;
  }

  function reset() {
    editing = null;
    view.reset();
  }

  function render() {
    view.render(planner.snapshot(), actions);
  }

  const actions = {
    toggle(task) {
      const changed = planner.toggle(task.id);
      if (!changed) return;
      persist(changed.completed ? 'Task completed.' : 'Task reopened.');
      render();
      view.focusRow(task.id, 'toggle');
    },
    edit(task) {
      editing = task.id;
      view.edit(task);
    },
    remove(task) {
      if (!planner.remove(task.id)) return;
      if (editing === task.id) reset();
      el.undo.hidden = false;
      persist('Task deleted. You can undo this deletion.');
      render();
      el.undo.focus();
    }
  };

  el.form.addEventListener('input', view.clearError);
  el.form.addEventListener('submit', event => {
    event.preventDefault();
    view.clearError();
    const isEdit = editing !== null;
    const result = isEdit
      ? planner.edit(editing, el.title.value, el.due.value)
      : planner.add(el.title.value, el.due.value);
    if (result.error) {
      view.showError(result.error, result.field);
      return;
    }
    if (!isEdit && el.filter.value === 'completed') el.filter.value = 'open';
    persist(isEdit ? 'Task updated.' : 'Task added.');
    reset();
    render();
    el.title.focus();
  });

  el.cancel.addEventListener('click', () => {
    const id = editing;
    reset();
    view.focusRow(id, 'edit');
  });

  el.undo.addEventListener('click', () => {
    const restored = planner.undo();
    if (!restored) return;
    el.undo.hidden = true;
    persist('Task restored.');
    render();
    view.focusRow(restored.id, 'delete');
  });

  el.filter.addEventListener('change', render);
  const refresh = () => view.refreshDue(planner.snapshot());
  setInterval(refresh, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  render();
})();
