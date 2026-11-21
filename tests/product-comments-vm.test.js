import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Observable } from '../src/core/observable.js';
import { createProductCommentsVm } from '../src/viewmodels/product-comments-vm.js';

function setup(overrides = {}) {
  const userObservable = new Observable({ id: 'buyer', name: 'Buyer' });
  const service = { list: async () => [], create: async (_, content) => ({ id: 'new', content, authorName: 'Buyer' }) };
  return createProductCommentsVm('product', { userObservable, service, ...overrides });
}

test('requires login before sending a comment', async () => {
  let prompts = 0;
  let requests = 0;
  const vm = setup({ userObservable: new Observable(null), onSignIn: () => prompts++,
    service: { create: async () => { requests++; } } });
  vm.setDraft('A question');
  assert.equal(await vm.submit(), false);
  assert.equal(prompts, 1);
  assert.equal(requests, 0);
  assert.equal(vm.state.value.comments.length, 0);
  vm.dispose();
});

test('limits draft to 500, rejects whitespace, and appends a comment without a rating or list reload', async () => {
  let loads = 0;
  const vm = setup({ service: {
    list: async () => { loads++; return [{ id: 'old', content: 'Existing' }]; },
    create: async (id, content) => {
      assert.equal(id, 'product');
      assert.equal(content, 'Can I choose a color?');
      return { id: 'new', content };
    },
  } });
  await vm.load();
  vm.setDraft('x'.repeat(501));
  assert.equal(vm.state.value.draft.length, 500);
  vm.setDraft('  ');
  assert.equal(await vm.submit(), false);
  vm.setDraft(' Can I choose a color? ');
  assert.equal(await vm.submit(), true);
  assert.deepEqual(vm.state.value.comments.map(c => c.content), ['Existing', 'Can I choose a color?']);
  assert.equal(vm.state.value.draft, '');
  assert.equal(loads, 1);
  assert.equal('rating' in vm.state.value, false);
  vm.dispose();
});

test('retains the draft and list when posting fails', async () => {
  const vm = setup({ service: { create: async () => { throw { status: 500 }; } } });
  vm.setDraft('Question');
  assert.equal(await vm.submit(), false);
  assert.equal(vm.state.value.draft, 'Question');
  assert.equal(vm.state.value.comments.length, 0);
  assert.match(vm.state.value.error, /try again/i);
  vm.dispose();
});

test('blocks duplicate submissions and ignores completion after an account change', async () => {
  let finish;
  let calls = 0;
  const userObservable = new Observable({ id: 'buyer' });
  const vm = setup({ userObservable, service: { create: () => { calls++; return new Promise(resolve => { finish = resolve; }); } } });
  vm.setDraft('Question');
  const pending = vm.submit();
  assert.equal(await vm.submit(), false);
  assert.equal(calls, 1);
  userObservable.set(null);
  finish({ id: 'new', content: 'Question' });
  assert.equal(await pending, false);
  assert.equal(vm.state.value.comments.length, 0);
  assert.equal(vm.state.value.busy, false);
  vm.dispose();
});

test('unavailable endpoint reports an error and late loads after disposal are ignored', async () => {
  const vm = setup({ service: { list: async () => { throw { status: 404 }; } } });
  await vm.load();
  assert.equal(vm.state.value.loadError, 'Comments are not available yet.');
  vm.dispose();
  let finish;
  const other = setup({ service: { list: () => new Promise(resolve => { finish = resolve; }) } });
  const pending = other.load();
  other.dispose();
  finish([{ id: 'late', content: 'Late' }]);
  await pending;
  assert.equal(other.state.value.comments.length, 0);
});
