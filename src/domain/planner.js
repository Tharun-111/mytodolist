'use strict';
(function (root, factory) {
  const commonJS = typeof module === 'object' && module.exports;
  const api = factory(commonJS ? require('./tasks') : root.TodoDomain);
  if (commonJS) module.exports = api;
  else root.TodoPlanner = api;
})(globalThis, function (domain) {
  // All mutations live here. UI and persistence use independent snapshots.
  function create(initialTasks = [], clock = Date.now) {
    const tasks = initialTasks.map(task => ({ ...task }));
    let serial = 0;
    let deleted = null;
    const find = id => tasks.find(task => task.id === id);
    const snapshot = () => tasks.map(task => ({ ...task }));

    function add(title, due) {
      const value = domain.validate(title, due);
      if (value.error) return value;
      let id;
      do { id = 'task-' + clock() + '-' + serial++; }
      while (find(id) || deleted?.task.id === id);
      const task = { ...value, id, completed: false };
      tasks.push(task);
      return { task: { ...task } };
    }

    function edit(id, title, due) {
      const value = domain.validate(title, due);
      if (value.error) return value;
      const task = find(id);
      if (!task) return { error: 'That task no longer exists.', field: 'title' };
      Object.assign(task, value);
      return { task: { ...task } };
    }

    function toggle(id) {
      const task = find(id);
      if (!task) return null;
      task.completed = !task.completed;
      return { ...task };
    }

    function remove(id) {
      const index = tasks.findIndex(task => task.id === id);
      if (index < 0) return null;
      const [task] = tasks.splice(index, 1);
      deleted = { task, index };
      return { ...task };
    }

    function undo() {
      if (!deleted) return null;
      const { task, index } = deleted;
      tasks.splice(index, 0, task);
      deleted = null;
      return { ...task };
    }

    return { snapshot, add, edit, toggle, remove, undo };
  }

  return { create };
});
