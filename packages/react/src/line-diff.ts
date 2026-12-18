// Hirschberg's algorithm reconstructs the common lines with two reusable rows,
// without allocating a matrix proportional to the product of both file sizes.
export function diffColumns(before: string, after: string): [string, string] {
  const lines = (text: string) => (text === '' ? [] : text.split(/\r\n?|\n/))
  const a = lines(before),
    b = lines(after)
  const forward = new Uint32Array(b.length + 1),
    backward = new Uint32Array(b.length + 1)
  const left: string[] = [],
    right: string[] = []
  let old = 0,
    next = 0

  function flush(i: number, j: number) {
    // Pair changed lines, padding the shorter side of an insertion or deletion.
    while (old < i || next < j) {
      left.push(old < i ? '- ' + a[old++] : '')
      right.push(next < j ? '+ ' + b[next++] : '')
    }
  }
  function match(i: number, j: number) {
    flush(i, j)
    left.push('  ' + a[old++])
    right.push('  ' + b[next++])
  }

  function align(i: number, end: number, j: number, limit: number) {
    while (i < end && j < limit && a[i] === b[j]) match(i++, j++)
    let tail = 0
    while (i < end && j < limit && a[end - 1] === b[limit - 1]) {
      end--
      limit--
      tail++
    }
    if (i < end && j < limit) {
      if (end - i === 1) {
        for (let k = j; k < limit; k++) {
          if (b[k] === a[i]) {
            match(i, k)
            break
          }
        }
      } else {
        const mid = Math.floor((i + end) / 2)
        // Find the split of b that maximizes the sum of the two LCS lengths.
        forward.fill(0, j, limit + 1)
        backward.fill(0, j, limit + 1)
        for (let x = i; x < mid; x++) {
          let diagonal = 0
          for (let y = j; y < limit; y++) {
            const prev = forward[y + 1]
            forward[y + 1] = a[x] === b[y] ? diagonal + 1 : Math.max(prev, forward[y])
            diagonal = prev
          }
        }
        for (let x = end - 1; x >= mid; x--) {
          let diagonal = 0
          for (let y = limit - 1; y >= j; y--) {
            const prev = backward[y]
            backward[y] = a[x] === b[y] ? diagonal + 1 : Math.max(prev, backward[y + 1])
            diagonal = prev
          }
        }
        let split = j
        for (let k = j + 1; k <= limit; k++) {
          if (forward[k] + backward[k] > forward[split] + backward[split]) split = k
        }
        align(i, mid, j, split)
        align(mid, end, split, limit)
      }
    }
    for (let k = 0; k < tail; k++) match(end + k, limit + k)
  }
  align(0, a.length, 0, b.length)
  flush(a.length, b.length)
  return [left.join('\n'), right.join('\n')]
}
