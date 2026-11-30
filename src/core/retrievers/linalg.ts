/**
 * Small dense linear algebra for the LSA retriever. Matrices are stored as
 * arrays of columns (Float64Array), which suits Gram–Schmidt and the
 * randomized SVD below. Everything is deterministic for a given seed.
 */

/** Mulberry32: a tiny, fast, seedable PRNG returning values in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal samples (Box–Muller). */
export function gaussian(random: () => number): () => number {
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const value = spare;
      spare = null;
      return value;
    }
    let u = 0;
    while (u === 0) u = random();
    const v = random();
    const radius = Math.sqrt(-2 * Math.log(u));
    spare = radius * Math.sin(2 * Math.PI * v);
    return radius * Math.cos(2 * Math.PI * v);
  };
}

export function dot(a: Float64Array, b: Float64Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) sum += a[i]! * b[i]!;
  return sum;
}

export function norm(a: Float64Array): number {
  return Math.sqrt(dot(a, a));
}

/**
 * Orthonormalises columns in place (modified Gram–Schmidt, applied twice
 * for numerical stability). A column that becomes (numerically) zero is
 * left as zeros, so callers can detect a rank smaller than the column count.
 */
export function orthonormalize(columns: Float64Array[]): void {
  for (let pass = 0; pass < 2; pass += 1) {
    for (let j = 0; j < columns.length; j += 1) {
      const column = columns[j]!;
      for (let i = 0; i < j; i += 1) {
        const previous = columns[i]!;
        const projection = dot(previous, column);
        if (projection !== 0) for (let r = 0; r < column.length; r += 1) column[r]! -= projection * previous[r]!;
      }
      const length = norm(column);
      if (length < 1e-10) column.fill(0);
      else for (let r = 0; r < column.length; r += 1) column[r]! /= length;
    }
  }
}

export interface SymmetricEigen {
  /** Eigenvalues, largest first. */
  readonly values: Float64Array;
  /** Eigenvectors as columns, in the same order as `values`. */
  readonly vectors: Float64Array[];
}

/**
 * Eigen-decomposition of a small symmetric matrix (row-major, n × n) with
 * the cyclic Jacobi method. Accurate and simple; fine for n up to a few
 * hundred, which is all LSA needs here.
 */
export function symmetricEigen(matrix: readonly Float64Array[], maxSweeps = 60): SymmetricEigen {
  const n = matrix.length;
  const a = matrix.map((row) => Float64Array.from(row));
  const v = Array.from({ length: n }, (_, i) => {
    const row = new Float64Array(n);
    row[i] = 1;
    return row;
  });
  for (let sweep = 0; sweep < maxSweeps; sweep += 1) {
    let off = 0;
    for (let p = 0; p < n; p += 1) for (let q = p + 1; q < n; q += 1) off += a[p]![q]! * a[p]![q]!;
    if (off < 1e-22) break;
    for (let p = 0; p < n; p += 1) {
      for (let q = p + 1; q < n; q += 1) {
        const apq = a[p]![q]!;
        if (Math.abs(apq) < 1e-300) continue;
        const theta = (a[q]![q]! - a[p]![p]!) / (2 * apq);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k += 1) {
          const akp = a[k]![p]!;
          const akq = a[k]![q]!;
          a[k]![p] = c * akp - s * akq;
          a[k]![q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k += 1) {
          const apk = a[p]![k]!;
          const aqk = a[q]![k]!;
          a[p]![k] = c * apk - s * aqk;
          a[q]![k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k += 1) {
          const vkp = v[k]![p]!;
          const vkq = v[k]![q]!;
          v[k]![p] = c * vkp - s * vkq;
          v[k]![q] = s * vkp + c * vkq;
        }
      }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((x, y) => a[y]![y]! - a[x]![x]!);
  return {
    values: Float64Array.from(order.map((i) => a[i]![i]!)),
    vectors: order.map((i) => Float64Array.from(v.map((row) => row[i]!))),
  };
}
