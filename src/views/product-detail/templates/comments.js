import { createCommentsControl } from '../../../components/comments/comments-control.js';

export function createCommentsTemplate(vm) {
  const control = createCommentsControl({
    onInput: vm.setDraft,
    onSubmit: vm.submit,
    onCancel: vm.cancel,
    onRating: vm.selectRating,
    onRetry: vm.retry,
    onLoadMore: vm.loadMore,
  });
  control.update(vm.state.value);
  const unsubscribe = vm.state.subscribe(control.update);
  return { element: control.element, dispose() { unsubscribe(); vm.dispose(); } };
}
