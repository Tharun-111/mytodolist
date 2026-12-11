'use strict';
(function (root) {
  const KEY = 'tasks';
  const MAX_TITLE = 120;
  function validate(text, due) {
    const title = typeof text === 'string' ? text.trim() : '';
    const parts = typeof due === 'string' && /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(due);
    const at = parts && new Date(due);
    const valid = at && Number.isFinite(at.getTime()) &&
      [at.getFullYear(), at.getMonth()+1, at.getDate(), at.getHours(), at.getMinutes()].every((part, i) => part === Number(parts[i+1]));
    if (!title || title.length > MAX_TITLE) return { error: 'Enter a task name from 1 to 120 characters.', field: 'title' };
    if (!valid) return { error: 'Enter a valid local due date and time.', field: 'due' };
    return { title, due };
  }
  function load(storage) {
    try {
      const raw = storage().getItem(KEY);
      if (raw === null) return { tasks: [], warning: '' };
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw Error('Not an array');
      const seen = new Set();
      const tasks = [];
      let invalid = false;
      for (const [index, entry] of parsed.entries()) {
        const value = validate(entry?.title ?? entry?.text, entry?.due);
        if (value.error) { invalid = true; continue; }
        let id = typeof entry.id === 'string' && entry.id ? entry.id : 'legacy-' + index;
        while (seen.has(id)) id += '-';
        seen.add(id);
        tasks.push({ ...value, id, completed: entry.completed === true });
      }
      return { tasks, warning: invalid ? 'Some invalid saved tasks could not be loaded.' : '' };
    } catch {
      return { tasks: [], warning: 'Saved tasks could not be read. New changes will replace unreadable data if stored.' };
    }
  }
  function save(storage, tasks) {
    try { storage().setItem(KEY, JSON.stringify(tasks)); return true; } catch { return false; }
  }
  function view(tasks, filter) {
    return tasks.filter(task => filter === 'all' || task.completed === (filter === 'completed'))
      .sort((a, b) => Number(a.completed) - Number(b.completed) || a.due.localeCompare(b.due));
  }
  function timing(task, now) {
    if (task.completed) return 'Done';
    const left = new Date(task.due).getTime() - now;
    return left < 0 ? 'Overdue' : left <= 600000 ? 'Due soon' : 'Upcoming';
  }
  const api = { validate, load, save, view, timing };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TaskStore = api;
})(globalThis);
