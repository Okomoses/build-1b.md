export function mergeSort(arr, compare) {
    if (arr.length <= 1) return [...arr];
        const mid = Math.floor(arr.length / 2);
        const left = mergeSort(arr.slice(0, mid), compare);
        const right = mergeSort(arr.slice(mid), compare);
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
return mergeSort(events, (a, b) => new Date(a.date) - new Date(b.date));
}
