'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const s = require('./task-store');
const due = '2031-01-03T12:00';
test('validates trimmed titles and real local deadlines', () => {
  assert.deepEqual(s.validate(' task ', due), { title:'task', due });
  for (const v of ['', null, 'x'.repeat(121)]) assert.equal(s.validate(v,due).field,'title');
  for (const v of ['', '2031-02-30T12:00','2031-01-01T25:00','2031-01-01']) assert.equal(s.validate('task',v).field,'due');
});
test('migrates existing tasks, preserves valid records and repairs ID collisions', () => {
  const r = s.load(() => ({getItem: () => JSON.stringify([
    {text:'Legacy',due,completed:true},{title:'New',due,id:'legacy-0'},{text:'Invalid'}
  ])}));
  assert.equal(r.tasks.length,2); assert.equal(r.tasks[0].title,'Legacy'); assert.equal(r.tasks[0].completed,true);
  assert.notEqual(r.tasks[0].id,r.tasks[1].id); assert.match(r.warning,/invalid/i);
});
test('reports unreadable, malformed and unwritable storage without throwing', () => {
  assert.equal(s.load(() => ({getItem: () => null})).warning,'');
  assert.match(s.load(() => ({getItem: () => '{'})).warning,/could not be read/);
  assert.match(s.load(() => { throw Error(); }).warning,/could not be read/);
  assert.equal(s.save(() => ({setItem(){throw Error();}}), []),false);
});
test('round-trips browser storage key without serializing extra metadata', () => {
  let value = null; const storage = () => ({getItem:key=>{assert.equal(key,'tasks');return value;},setItem:(key,v)=>{assert.equal(key,'tasks');value=v;}});
  const input = [{id:'a',title:'Test',due,completed:false}];
  assert.equal(s.save(storage,input),true); assert.deepEqual(s.load(storage).tasks,input);
});
test('filters, sorts open first, and does not mutate the original order', () => {
  const a={id:'a',completed:true,due}, b={id:'b',completed:false,due:'2031-01-04T12:00'}, c={id:'c',completed:false,due};
  const tasks=[a,b,c]; assert.deepEqual(s.view(tasks,'all'),[c,b,a]);
  assert.deepEqual(s.view(tasks,'open'),[c,b]); assert.deepEqual(s.view(tasks,'completed'),[a]); assert.deepEqual(tasks,[a,b,c]);
});
test('recognizes due-soon boundary and does not remind for completed tasks', () => {
  const at=new Date(due).getTime(); const task={due,completed:false};
  assert.equal(s.timing(task,at-600001),'Upcoming'); assert.equal(s.timing(task,at-600000),'Due soon');
  assert.equal(s.timing(task,at),'Due soon'); assert.equal(s.timing(task,at+1),'Overdue');
  assert.equal(s.timing({...task,completed:true},at+1),'Done');
});
