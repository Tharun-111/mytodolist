'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const storage = require('../src/storage/local-storage');
const due = '2031-01-03T12:00';

test('migrates legacy text and repairs duplicate IDs while preserving valid records', () => {
  const result = storage.load(() => ({ getItem: () => JSON.stringify([
    { text: 'Legacy', due, completed: true }, { title: 'New', due, id: 'legacy-0' }, { text: 'Invalid' }, null
  ]) }));
  assert.equal(result.tasks.length, 2);
  assert.equal(result.tasks[0].title, 'Legacy');
  assert.equal(result.tasks[0].completed, true);
  assert.notEqual(result.tasks[0].id, result.tasks[1].id);
  assert.match(result.warning, /invalid/i);
});

test('reports malformed, inaccessible and unwritable storage without throwing', () => {
  assert.equal(storage.load(() => ({ getItem: () => null })).warning, '');
  for (const raw of ['{', 'null', '{"not":"array"}'])
    assert.match(storage.load(() => ({ getItem: () => raw })).warning, /could not be read/);
  assert.match(storage.load(() => { throw Error(); }).warning, /could not be read/);
  assert.equal(storage.save(() => ({ setItem() { throw Error(); } }), []), false);
});

test('roundtrips original key and serializes only known task fields', () => {
  let value = null;
  const getStorage = () => ({
    getItem: key => { assert.equal(key, 'tasks'); return value; },
    setItem: (key, input) => { assert.equal(key, 'tasks'); value = input; }
  });
  const task = { id: 'a', title: 'Test', due, completed: false };
  assert.equal(storage.save(getStorage, [{ ...task, irrelevant: true }]), true);
  assert.deepEqual(JSON.parse(value), [task]);
  assert.deepEqual(storage.load(getStorage).tasks, [task]);
});
