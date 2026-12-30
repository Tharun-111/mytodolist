'use strict';
(function (root, factory) {
  const commonJS = typeof module === 'object' && module.exports;
  const api = factory(commonJS ? require('../domain/tasks') : root.TodoDomain);
  if (commonJS) module.exports = api;
  else root.TodoStorage = api;
})(globalThis, function (domain) {
  // Retain the existing key and field format for existing browser data.
  const KEY = 'tasks';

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
        const value = domain.validate(entry?.title ?? entry?.text, entry?.due);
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
    try {
      const values = tasks.map(({ title, due, id, completed }) => ({ title, due, id, completed }));
      storage().setItem(KEY, JSON.stringify(values));
      return true;
    } catch { return false; }
  }

  return { load, save };
});
