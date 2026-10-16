export class Observable {
    #value;
    #subscribers = new Set();

    constructor(initialValue) {
        this.#value = initialValue;
    }

    get value() {
        return this.#value;
    }

    set(newValue) {
        this.#value = newValue;
        this.#subscribers.forEach((fn) => fn(newValue));
    }

    subscribe(fn) {
        this.#subscribers.add(fn);
        return () => this.#subscribers.delete(fn);
    }
}