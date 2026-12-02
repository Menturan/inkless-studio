/**
 * Slitherlink solver: constraint propagation (clues, vertex degrees, premature loops) with
 * backtracking. The state is one value per edge: -1 unknown, 0 off, 1 on.
 *
 * Vertices are `(rows + 1) × (cols + 1)` points. Horizontal edges come first (`(rows + 1) × cols`),
 * then vertical edges (`rows × (cols + 1)`).
 */
export interface Topology {
  rows: number;
  cols: number;
  edgeCount: number;
  vertexCount: number;
  /** The two vertices of each edge. */
  edgeVertices: [number, number][];
  /** Edges around each vertex. */
  vertexEdges: number[][];
  /** The four edges around each cell: top, bottom, left, right. */
  cellEdges: [number, number, number, number][];
}

const TOPOLOGIES = new Map<string, Topology>();

export function topologyOf(rows: number, cols: number): Topology {
  const key = `${String(rows)}x${String(cols)}`;
  const cached = TOPOLOGIES.get(key);
  if (cached !== undefined) return cached;
  const vertex = (r: number, c: number): number => r * (cols + 1) + c;
  const horizontal = (r: number, c: number): number => r * cols + c;
  const vertical = (r: number, c: number): number => (rows + 1) * cols + r * (cols + 1) + c;
  const edgeCount = (rows + 1) * cols + rows * (cols + 1);
  const edgeVertices: [number, number][] = new Array<[number, number]>(edgeCount);
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c < cols; c++)
      edgeVertices[horizontal(r, c)] = [vertex(r, c), vertex(r, c + 1)];
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c <= cols; c++) edgeVertices[vertical(r, c)] = [vertex(r, c), vertex(r + 1, c)];
  }
  const vertexEdges: number[][] = Array.from({ length: (rows + 1) * (cols + 1) }, () => []);
  edgeVertices.forEach(([a, b], edge) => {
    vertexEdges[a]?.push(edge);
    vertexEdges[b]?.push(edge);
  });
  const cellEdges: [number, number, number, number][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cellEdges.push([horizontal(r, c), horizontal(r + 1, c), vertical(r, c), vertical(r, c + 1)]);
    }
  }
  const topology: Topology = {
    rows,
    cols,
    edgeCount,
    vertexCount: vertexEdges.length,
    edgeVertices,
    vertexEdges,
    cellEdges,
  };
  TOPOLOGIES.set(key, topology);
  return topology;
}

export const UNKNOWN = -1;

/** One clue per cell: 0 to 3 (or 4), -1 for no clue. */
export type Clues = readonly number[];

function setEdge(state: Int8Array, edge: number, value: number): boolean {
  const current = state[edge] ?? UNKNOWN;
  if (current === value) return true;
  if (current !== UNKNOWN) return false;
  state[edge] = value;
  return true;
}

/** -1 contradiction, 0 nothing changed, 1 changed. */
function propagateCells(state: Int8Array, clues: Clues, topology: Topology): number {
  let changed = 0;
  for (let cell = 0; cell < clues.length; cell++) {
    const clue = clues[cell] ?? UNKNOWN;
    if (clue < 0) continue;
    const edges = topology.cellEdges[cell];
    if (edges === undefined) continue;
    let on = 0;
    let unknown = 0;
    for (const edge of edges) {
      const value = state[edge];
      if (value === 1) on++;
      else if (value === UNKNOWN) unknown++;
    }
    if (on > clue || on + unknown < clue) return -1;
    if (unknown === 0) continue;
    if (on === clue || on + unknown === clue) {
      const value = on === clue ? 0 : 1;
      for (const edge of edges) if (state[edge] === UNKNOWN) state[edge] = value;
      changed = 1;
    }
  }
  return changed;
}

function propagateVertices(state: Int8Array, topology: Topology): number {
  let changed = 0;
  for (const edges of topology.vertexEdges) {
    let on = 0;
    let unknown = 0;
    for (const edge of edges) {
      const value = state[edge];
      if (value === 1) on++;
      else if (value === UNKNOWN) unknown++;
    }
    if (on > 2) return -1;
    if (unknown === 0) {
      if (on === 1) return -1;
      continue;
    }
    if (on === 2) {
      for (const edge of edges) if (state[edge] === UNKNOWN) state[edge] = 0;
      changed = 1;
    } else if (on === 1 && unknown === 1) {
      for (const edge of edges) if (state[edge] === UNKNOWN) state[edge] = 1;
      changed = 1;
    } else if (on === 0 && unknown === 1) {
      for (const edge of edges) if (state[edge] === UNKNOWN) state[edge] = 0;
      changed = 1;
    }
  }
  return changed;
}

/**
 * Loop rules: a closed cycle must be the only line, and a path may not be closed into a loop
 * while other lines exist. -1 contradiction, 0 nothing changed, 1 changed.
 */
function propagateLoops(state: Int8Array, topology: Topology): number {
  const { edgeVertices, vertexEdges } = topology;
  const visited = new Uint8Array(topology.vertexCount);
  let totalOn = 0;
  for (let edge = 0; edge < topology.edgeCount; edge++) if (state[edge] === 1) totalOn++;
  if (totalOn === 0) return 0;
  const onDegree = (vertex: number): number => {
    let degree = 0;
    for (const edge of vertexEdges[vertex] ?? []) if (state[edge] === 1) degree++;
    return degree;
  };
  const walk = (start: number): { edges: number; ends: number[] } => {
    // Visit the whole component of `start` through on-edges.
    const stack = [start];
    visited[start] = 1;
    const ends: number[] = [];
    let degreeSum = 0;
    while (stack.length > 0) {
      const vertex = stack.pop() ?? 0;
      const degree = onDegree(vertex);
      degreeSum += degree;
      if (degree === 1) ends.push(vertex);
      for (const edge of vertexEdges[vertex] ?? []) {
        if (state[edge] !== 1) continue;
        const pair = edgeVertices[edge];
        if (pair === undefined) continue;
        const other = pair[0] === vertex ? pair[1] : pair[0];
        if (visited[other] === 0) {
          visited[other] = 1;
          stack.push(other);
        }
      }
    }
    return { edges: degreeSum / 2, ends };
  };
  const components: { edges: number; ends: number[] }[] = [];
  for (let vertex = 0; vertex < topology.vertexCount; vertex++) {
    if (visited[vertex] === 0 && onDegree(vertex) > 0) components.push(walk(vertex));
  }
  let changed = 0;
  const closed = components.find((component) => component.ends.length === 0);
  if (closed !== undefined) {
    if (components.length > 1 || closed.edges !== totalOn) return -1;
    for (let edge = 0; edge < topology.edgeCount; edge++) {
      if (state[edge] === UNKNOWN) {
        state[edge] = 0;
        changed = 1;
      }
    }
    return changed;
  }
  if (components.length > 1) {
    for (const component of components) {
      const [a, b] = component.ends;
      if (a === undefined || b === undefined) continue;
      for (const edge of vertexEdges[a] ?? []) {
        const pair = edgeVertices[edge];
        if (state[edge] !== UNKNOWN || pair === undefined) continue;
        if ((pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a)) {
          state[edge] = 0;
          changed = 1;
        }
      }
    }
  }
  return changed;
}

/** Applies every rule until nothing changes; false on a contradiction. */
export function propagate(state: Int8Array, clues: Clues, topology: Topology): boolean {
  for (;;) {
    const cells = propagateCells(state, clues, topology);
    if (cells < 0) return false;
    const vertices = propagateVertices(state, topology);
    if (vertices < 0) return false;
    if (cells === 1 || vertices === 1) continue;
    const loops = propagateLoops(state, topology);
    if (loops < 0) return false;
    if (loops === 0) return true;
  }
}

/** True when the fully set state is one single loop that satisfies every clue. */
export function isSolution(state: Int8Array, clues: Clues, topology: Topology): boolean {
  if (state.some((value) => value === UNKNOWN)) return false;
  for (const edges of topology.vertexEdges) {
    const degree = edges.reduce((sum, edge) => sum + (state[edge] ?? 0), 0);
    if (degree !== 0 && degree !== 2) return false;
  }
  for (let cell = 0; cell < clues.length; cell++) {
    const clue = clues[cell] ?? UNKNOWN;
    const edges = topology.cellEdges[cell];
    if (clue < 0 || edges === undefined) continue;
    if (edges.reduce((sum, edge) => sum + (state[edge] ?? 0), 0) !== clue) return false;
  }
  // One component: walk from any vertex on the loop.
  const startEdge = state.indexOf(1);
  if (startEdge < 0) return false;
  let onCount = 0;
  for (const value of state) onCount += value === 1 ? 1 : 0;
  const seen = new Set<number>();
  let vertex = topology.edgeVertices[startEdge]?.[0] ?? 0;
  let previous = -1;
  for (;;) {
    seen.add(vertex);
    const next = (topology.vertexEdges[vertex] ?? []).find(
      (edge) => state[edge] === 1 && edge !== previous,
    );
    if (next === undefined) return false;
    const pair = topology.edgeVertices[next];
    if (pair === undefined) return false;
    vertex = pair[0] === vertex ? pair[1] : pair[0];
    previous = next;
    if (vertex === (topology.edgeVertices[startEdge]?.[0] ?? 0)) break;
    if (seen.size > onCount) return false;
  }
  return seen.size === onCount;
}

interface Search {
  limit: number;
  budget: number;
  exhausted: boolean;
  count: number;
  solutions: Int8Array[];
}

/** The branching edge: extends the end of a path first, then any edge beside a clue. */
function pickEdge(state: Int8Array, clues: Clues, topology: Topology): number {
  for (const edges of topology.vertexEdges) {
    let on = 0;
    let candidate = -1;
    for (const edge of edges) {
      if (state[edge] === 1) on++;
      else if (state[edge] === UNKNOWN && candidate < 0) candidate = edge;
    }
    if (on === 1 && candidate >= 0) return candidate;
  }
  for (let cell = 0; cell < clues.length; cell++) {
    if ((clues[cell] ?? UNKNOWN) < 0) continue;
    for (const edge of topology.cellEdges[cell] ?? []) if (state[edge] === UNKNOWN) return edge;
  }
  return state.indexOf(UNKNOWN);
}

function search(state: Int8Array, clues: Clues, topology: Topology, found: Search): void {
  if (found.budget <= 0) {
    found.exhausted = true;
    return;
  }
  found.budget--;
  if (!propagate(state, clues, topology)) return;
  const edge = pickEdge(state, clues, topology);
  if (edge < 0) {
    if (isSolution(state, clues, topology)) {
      found.count++;
      found.solutions.push(state.slice());
    }
    return;
  }
  for (const value of [1, 0]) {
    if (found.count >= found.limit || found.exhausted) return;
    const next = state.slice();
    if (setEdge(next, edge, value)) search(next, clues, topology, found);
  }
}

export interface SolveResult {
  count: number;
  exhausted: boolean;
  solutions: Int8Array[];
}

/** Solutions found (up to `limit`) within `budget` search nodes. */
export function solve(
  clues: Clues,
  topology: Topology,
  limit: number,
  budget = Infinity,
): SolveResult {
  const found: Search = { limit, budget, exhausted: false, count: 0, solutions: [] };
  search(new Int8Array(topology.edgeCount).fill(UNKNOWN), clues, topology, found);
  return { count: found.count, exhausted: found.exhausted, solutions: found.solutions };
}

export function countSolutions(clues: Clues, topology: Topology, limit: number): number {
  return solve(clues, topology, limit).count;
}

/** True when propagation alone (no guessing) finds the one loop. */
export function solvedByRules(clues: Clues, topology: Topology): boolean {
  const state = new Int8Array(topology.edgeCount).fill(UNKNOWN);
  return propagate(state, clues, topology) && isSolution(state, clues, topology);
}
