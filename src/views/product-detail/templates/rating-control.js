import { createRatingControl } from '../../../components/rating/rating-control.js';

/** Binds the rating component to its ViewModel. */
export function createRatingTemplate(vm) {
  const control = createRatingControl({
    onSelect: (rating) => vm.submit(rating),
    onOpen: () => vm.load(),
  });
  control.update(vm.state.value);
  const unsubscribe = vm.state.subscribe(control.update);
  return {
    element: control.element,
    dispose() {
      unsubscribe();
      vm.dispose?.();
    },
  };
}
