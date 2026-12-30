'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const domain = require('../src/domain/tasks');
const planner = require('../src/domain/planner');
const due = '2031-01-03T12:00';

test('validates trimmed titles and real local deadlines', () => {
  assert.deepEqual(domain.validate(' task ', due), { title: 'task', due });
  for (const value of ['', null, 'x'.repeat(121)]) assert.equal(domain.validate(value, due).field, 'title');
  for (const value of ['', '2031-02-30T12:00', '2031-01-01T25:00', '2031-01-01'])
    assert.equal(domain.validate('task', value).field, 'due');
});

test('sorts open tasks first without modifying original order or filtering incorrectly', () => {
  const a = { id: 'a', completed: true, due };
  const b = { id: 'b', completed: false, due: '2031-01-04T12:00' };
  const c = { id: 'c', completed: false, due };
  const tasks = [a, b, c];
  assert.deepEqual(domain.view(tasks, 'all'), [c, b, a]);
  assert.deepEqual(domain.view(tasks, 'open'), [c, b]);
  assert.deepEqual(domain.view(tasks, 'completed'), [a]);
  assert.deepEqual(tasks, [a, b, c]);
});

test('classifies exact due-soon boundary without reminding for completed tasks', () => {
  const at = new Date(due).getTime();
  const task = { due, completed: false };
  assert.equal(domain.timing(task, at - 600001), 'Upcoming');
  assert.equal(domain.timing(task, at - 600000), 'Due soon');
  assert.equal(domain.timing(task, at), 'Due soon');
  assert.equal(domain.timing(task, at + 1), 'Overdue');
  assert.equal(domain.timing({ ...task, completed: true }, at + 1), 'Done');
});

test('adds, edits, completes and reopens without changing the original task identity', () => {
  const p = planner.create([], () => 1234);
  const a = p.add(' First task ', due).task;
  assert.equal(a.id, 'task-1234-0');
  assert.equal(a.title, 'First task');
  assert.equal(a.completed, false);
  assert.equal(p.edit(a.id, 'Renamed', '2031-01-04T12:00').task.id, a.id);
  assert.equal(p.toggle(a.id).completed, true);
  assert.equal(p.toggle(a.id).completed, false);
  assert.equal(p.snapshot()[0].title, 'Renamed');
});

test('does not mutate caller records or expose its internal state', () => {
  const initial = [{ id: 'a', title: 'A', completed: false, due }];
  const p = planner.create(initial);
  const result = p.toggle('a');
  result.title = 'changed';
  p.snapshot()[0].title = 'again';
  assert.equal(initial[0].completed, false);
  assert.equal(p.snapshot()[0].title, 'A');
  assert.equal(p.snapshot()[0].completed, true);
});

test('undo restores the most recent deleted task and its position only once', () => {
  const p = planner.create([], () => 901);
  const a = p.add('A', due).task; const b = p.add('B', due).task; const c = p.add('C', due).task;
  p.remove(b.id);
  assert.deepEqual(p.snapshot().map(t => t.id), [a.id, c.id]);
  assert.equal(p.undo().id, b.id);
  assert.deepEqual(p.snapshot().map(t => t.id), [a.id, b.id, c.id]);
  assert.equal(p.undo(), null);
  p.remove(a.id); p.remove(c.id);
  assert.equal(p.undo().id, c.id);
  assert.deepEqual(p.snapshot().map(t => t.id), [b.id, c.id]);
});

test('unique IDs are preserved across previously loaded records and pending deletion', () => {
  const p = planner.create([{ id: 'task-9-0', title: 'A', due, completed: false }], () => 9);
  p.remove('task-9-0');
  assert.equal(p.add('B', due).task.id, 'task-9-1');
  p.undo();
  assert.deepEqual(p.snapshot().map(t => t.id), ['task-9-0', 'task-9-1']);
});

test('invalid mutations and unknown task IDs never change existing state', () => {
  const p = planner.create([], () => 1);
  const a = p.add('A', due).task;
  assert.equal(p.add(' ', due).field, 'title');
  assert.equal(p.edit(a.id, 'A', '').field, 'due');
  assert.equal(p.edit('missing', 'A', due).field, 'title');
  assert.equal(p.toggle('missing'), null);
  assert.equal(p.remove('missing'), null);
  assert.deepEqual(p.snapshot(), [a]);
});
