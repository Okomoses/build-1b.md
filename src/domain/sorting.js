export function merqeSort(arr, compare) {
    if (arr.length <= 1) return [...arr];
        const mid = Math.floor(arr.length / 2);
        const left = merqeSort(arr.slice(0, mid), compare);
        const right = merqeSort(arr.slice(mid), compare);
    return merge(left, right, compare);
}
function merge(left, right, compare) {
    const out = [];
        let i = 0, j = 0;
        while (i < left.length &&j < right.length) {
        if (compare(left[i], right[j]) <= 0) out.push(left[i++]);
            else out.push(right[j++]);
            }
return [...out, ...left.slice(i), ...right.slice(j)];
        }
export function sortEventsByDate(events) {
return merqeSort(events, (a, b) => new Date(a.date) - new Date(b.date));
}