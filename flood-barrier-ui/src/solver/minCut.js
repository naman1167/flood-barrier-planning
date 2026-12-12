export const PRESETS = {
  default: {
    name: "Default 6-Node",
    n: 6,
    source: 0,
    sink: 5,
    edgesText: "0 1 16\n0 2 13\n1 2 10\n1 3 12\n2 4 14\n3 5 20\n4 5 4",
  },
  diamond: {
    name: "Diamond Bottleneck",
    n: 4,
    source: 0,
    sink: 3,
    edgesText: "0 1 10\n0 2 8\n1 2 5\n1 3 4\n2 3 9",
  },
  parallel: {
    name: "Parallel Channels",
    n: 5,
    source: 0,
    sink: 4,
    edgesText: "0 1 7\n0 2 6\n1 3 5\n2 3 8\n3 4 9\n1 4 3",
  },
};

export function parseNetworkInputs(nVal, sourceVal, sinkVal, edgesText) {
  const n = parseInt(nVal, 10);
  const source = parseInt(sourceVal, 10);
  const sink = parseInt(sinkVal, 10);

  if (isNaN(n) || n < 2 || n > 20) {
    throw new Error("Number of nodes (N) must be between 2 and 20.");
  }
  if (isNaN(source) || source < 0 || source >= n || isNaN(sink) || sink < 0 || sink >= n) {
    throw new Error(`Source and Sink must be between 0 and ${n - 1}.`);
  }
  if (source === sink) {
    throw new Error("Source and Sink cannot be the same node.");
  }

  const lines = edgesText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const edges = [];
  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split(/\s+/);
    if (parts.length !== 3) {
      throw new Error(`Line ${i + 1}: expected "<from> <to> <cost>".`);
    }
    const u = parseInt(parts[0], 10);
    const v = parseInt(parts[1], 10);
    const cost = parseInt(parts[2], 10);
    if (isNaN(u) || isNaN(v) || isNaN(cost) || u < 0 || u >= n || v < 0 || v >= n || cost < 0) {
      throw new Error(`Line ${i + 1}: invalid node index or negative cost.`);
    }
    edges.push({ u, v, cost });
  }

  return { n, source, sink, edges };
}

function bfs(residual, source, sink, parent) {
  const n = residual.length;
  const visited = new Array(n).fill(false);
  const queue = [source];
  visited[source] = true;
  parent[source] = -1;

  while (queue.length > 0) {
    const u = queue.shift();
    for (let v = 0; v < n; v++) {
      if (!visited[v] && residual[u][v] > 0) {
        parent[v] = u;
        visited[v] = true;
        if (v === sink) return true;
        queue.push(v);
      }
    }
  }
  return false;
}

export function solveFloodBarrier(n, edges, source, sink) {
  const originalCap = Array.from({ length: n }, () => new Array(n).fill(0));
  const residual = Array.from({ length: n }, () => new Array(n).fill(0));

  for (const e of edges) {
    originalCap[e.u][e.v] += e.cost;
    residual[e.u][e.v] += e.cost;
  }

  const parent = new Array(n).fill(-1);
  let maxFlow = 0;

  while (bfs(residual, source, sink, parent)) {
    let pathFlow = Infinity;
    for (let v = sink; v !== source; v = parent[v]) {
      pathFlow = Math.min(pathFlow, residual[parent[v]][v]);
    }
    for (let v = sink; v !== source; v = parent[v]) {
      const u = parent[v];
      residual[u][v] -= pathFlow;
      residual[v][u] += pathFlow;
    }
    maxFlow += pathFlow;
  }

  const reachable = new Array(n).fill(false);
  const queue = [source];
  reachable[source] = true;
  while (queue.length > 0) {
    const u = queue.shift();
    for (let v = 0; v < n; v++) {
      if (!reachable[v] && residual[u][v] > 0) {
        reachable[v] = true;
        queue.push(v);
      }
    }
  }

  const cutEdges = edges.filter(
    (e) => reachable[e.u] && !reachable[e.v] && originalCap[e.u][e.v] > 0
  );

  const testGraph = originalCap.map((row) => [...row]);
  for (const e of cutEdges) {
    testGraph[e.u][e.v] = 0;
  }
  const verified = !bfs(testGraph, source, sink, new Array(n).fill(-1));

  return { n, source, sink, edges, maxFlow, cutEdges, reachable, verified };
}
