import { createCommentsControl } from '../../../components/comments/comments-control.js';

export function createCommentsTemplate(vm) {
  const control = createCommentsControl({
    onInput: vm.setDraft,
    onSubmit: vm.submit,
    onCancel: () => vm.setDraft(''),
    onRetry: vm.load,
  });
  control.update(vm.state.value);
  const unsubscribe = vm.state.subscribe(control.update);
  return { element: control.element, dispose() { unsubscribe(); vm.dispose(); } };
}
