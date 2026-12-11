 class Node {
    constructor(value) {
        this.value = value;
        this.next = null;
    }
}

export class waitlistQueue {
    #head = null;
    #tail = null;
    #size = 0;
    enqueue(value) {
        const node = new Node(value);
        if (!this.#tail) {
            this.#head = node;
            this.#tail = node;
        }
        else {
            this.#tail.next = node;
            this.#tail = node;
        }
        this.#size++;

    }
    dequeue() {
        if (!this.#head) return null;
        const value = this.#head.value;
        //this.#head = this.#head.next;
        if (!this.#head) this.#tail = null;
        this.#size--;
        return value;
    }
    peek() {
        return this.#head ? this.#head.value : null;
    }
    get size() {
        return this.#size
    }
    isEmpty() {
        return this.#size === 0;
    }
}