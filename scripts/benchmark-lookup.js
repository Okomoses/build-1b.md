const map = new Map();
const arr = [];
for (let i = 0; i < 50000; i++) {
const b = { reference: "BK-" + i };
map.set(b.reference, b);
arr.push(b);
}
const target = "BK-49999";

console.time("Map.get 0(1 )");
map.get(target);
console.timeEnd("Map.get 0(1 )");
console.time("Array.find O(n)");
arr.find(b => b.reference === target);
console.timeEnd("Array.find O(n)");
