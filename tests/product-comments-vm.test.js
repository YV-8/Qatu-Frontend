import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Observable } from '../src/core/observable.js';
import { createProductCommentsVm } from '../src/viewmodels/product-comments-vm.js';

function setup(overrides = {}) {
  const userObservable = new Observable({ id: 'buyer', name: 'Buyer' });
  const service = { list: async () => [], create: async (_, payload) => ({ id: 'new', content: payload.body, rating: payload.rating, authorName: 'Buyer' }) };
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

test('limits draft to 500, rejects whitespace, and sends body and rating together and appends without reloading', async () => {
  let loads = 0;
  const vm = setup({ service: {
    list: async () => { loads++; return [{ id: 'old', content: 'Existing' }]; },
    create: async (id, payload) => {
      assert.equal(id, 'product');
      assert.deepEqual(payload, { body: 'Can I choose a color?', rating: 4 });
      return { id: 'new', content: payload.body, rating: payload.rating };
    },
  } });
  await vm.load();
  vm.setDraft('x'.repeat(501));
  assert.equal(vm.state.value.draft.length, 500);
  vm.setDraft('  ');
  assert.equal(await vm.submit(), false);
  vm.setDraft(' Can I choose a color? ');
  vm.selectRating(4);
  assert.equal(await vm.submit(), true);
  assert.deepEqual(vm.state.value.comments.map(c => c.content), ['Existing', 'Can I choose a color?']);
  assert.equal(vm.state.value.draft, '');
  assert.equal(loads, 1);
  assert.equal(vm.state.value.rating, null);
  assert.equal(vm.state.value.alreadySubmitted, true);
  assert.equal(await vm.submit(), false);
  vm.dispose();
});

test('retains the draft and list when posting fails', async () => {
  const vm = setup({ service: { create: async () => { throw { status: 500 }; } } });
  vm.setDraft('Question');
  vm.selectRating(5);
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
  vm.selectRating(5);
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

test('requires an explicit rating, validates the range, and cancel clears both inputs', async () => {
  const vm = setup();
  vm.setDraft('A review');
  assert.equal(await vm.submit(), false);
  assert.match(vm.state.value.error, /Select a rating/);
  for (const rating of [0, 6, 2.5, '5']) vm.selectRating(rating);
  assert.equal(vm.state.value.rating, null);
  vm.selectRating(3);
  vm.cancel();
  assert.equal(vm.state.value.rating, null);
  assert.equal(vm.state.value.draft, '');
  vm.dispose();
});

test('purchase rejection keeps draft and stars and shows a dedicated notice', async () => {
  const vm = setup({ service: { create: async () => { throw { status: 403, code: 'PURCHASE_REQUIRED' }; } } });
  vm.setDraft('My experience');
  vm.selectRating(4);
  assert.equal(await vm.submit(), false);
  assert.equal(vm.state.value.purchaseRequired, true);
  assert.match(vm.state.value.error, /purchase this product/);
  assert.equal(vm.state.value.draft, 'My experience');
  assert.equal(vm.state.value.rating, 4);
  assert.deepEqual(vm.state.value.comments, []);
  vm.dispose();
});

test('handles duplicate reviews and rate limiting without fabricating a saved comment', async () => {
  for (const error of [{ status: 409, code: 'COMMENT_ALREADY_EXISTS' }, { status: 429 }]) {
    const vm = setup({ service: { create: async () => { throw error; } } });
    vm.setDraft('My review');
    vm.selectRating(5);
    assert.equal(await vm.submit(), false);
    assert.equal(vm.state.value.alreadySubmitted, error.status === 409);
    assert.equal(vm.state.value.draft, 'My review');
    assert.equal(vm.state.value.comments.length, 0);
    vm.dispose();
  }
});

test('recognizes an existing submission from the list after reload or session restoration', async () => {
  const userObservable = new Observable(null);
  const vm = setup({ userObservable, service: { list: async () => [{ id: 1, content: 'Saved', rating: 4, authorId: 'buyer' }] } });
  await vm.load();
  assert.equal(vm.state.value.alreadySubmitted, false);
  userObservable.set({ id: 'buyer', name: 'Buyer' });
  assert.equal(vm.state.value.alreadySubmitted, true);
  assert.equal(await vm.submit(), false);
  userObservable.set(null);
  assert.equal(vm.state.value.alreadySubmitted, false);
  vm.dispose();
});
