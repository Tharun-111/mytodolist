'use strict';
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TodoDomain = api;
})(globalThis, function () {
  const MAX_TITLE = 120;
  const SOON_MS = 10 * 60 * 1000;

  function validate(text, due) {
    const title = typeof text === 'string' ? text.trim() : '';
    const parts = typeof due === 'string' && /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(due);
    const at = parts && new Date(due);
    const valid = at && Number.isFinite(at.getTime()) &&
      [at.getFullYear(), at.getMonth() + 1, at.getDate(), at.getHours(), at.getMinutes()]
        .every((part, i) => part === Number(parts[i + 1]));
    if (!title || title.length > MAX_TITLE) return { error: 'Enter a task name from 1 to 120 characters.', field: 'title' };
    if (!valid) return { error: 'Enter a valid local due date and time.', field: 'due' };
    return { title, due };
  }

  function view(tasks, filter) {
    return tasks.filter(task => filter === 'all' || task.completed === (filter === 'completed'))
      .sort((a, b) => Number(a.completed) - Number(b.completed) || a.due.localeCompare(b.due));
  }

  function timing(task, now) {
    if (task.completed) return 'Done';
    const left = new Date(task.due).getTime() - now;
    return left < 0 ? 'Overdue' : left <= SOON_MS ? 'Due soon' : 'Upcoming';
  }

  return { validate, view, timing };
});
