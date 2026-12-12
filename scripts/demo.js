import { waitlistQueue } from "../src/domain/waitlistsQueue.js";

const q = new waitlistQueue();
q.enqueue("Ada");
q.enqueue("Tunde");
q.enqueue("Chiamaka");

console.log("size:", q.size);
console.log("peek:", q.peek());
console.log("dequeue 1 :", q.dequeue());
console.log("dequeue 2:", q.dequeue());
console.log("peek now:", q.peek());
console.log("size now:", q.size);
console.log("isEmpty:", q.isEmpty());
console.log("SUCCESS - Queue works");