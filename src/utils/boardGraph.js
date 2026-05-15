export const generateGraph = () => {
  const adjacencyList = {};

  const addEdge = (u, v) => {
    if (!adjacencyList[u]) adjacencyList[u] = [];
    if (!adjacencyList[v]) adjacencyList[v] = [];
    // prevent duplicates just in case
    if (!adjacencyList[u].includes(v)) adjacencyList[u].push(v);
    if (!adjacencyList[v].includes(u)) adjacencyList[v].push(u);
  };

  // 1. Hub connects to all spoke-X-0
  for (let i = 0; i < 6; i++) {
    addEdge('hub', `spoke-${i}-0`);
  }

  // 2. Spokes connect internally and to rim
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 4; j++) {
      addEdge(`spoke-${i}-${j}`, `spoke-${i}-${j+1}`);
    }
    // Connect outer spoke to rim HQ
    addEdge(`spoke-${i}-4`, `rim-${i * 6}`);
  }

  // 3. Rim connects circularly
  for (let k = 0; k < 36; k++) {
    const next = (k + 1) % 36;
    addEdge(`rim-${k}`, `rim-${next}`);
  }

  return adjacencyList;
};

const graph = generateGraph();

export const getReachableSpaces = (startNodeId, rollAmount) => {
  const reachable = new Set();
  
  // DFS to find paths of length exactly `rollAmount`
  // We track the path to avoid visiting the same node twice in a single roll
  const dfs = (currentNode, currentLength, pathSet) => {
    if (currentLength === rollAmount) {
      reachable.add(currentNode);
      return;
    }

    const neighbors = graph[currentNode] || [];
    for (const neighbor of neighbors) {
      if (!pathSet.has(neighbor)) {
        // Can't go back to where we've been
        const newPathSet = new Set(pathSet);
        newPathSet.add(neighbor);
        dfs(neighbor, currentLength + 1, newPathSet);
      }
    }
  };

  const initialPath = new Set([startNodeId]);
  dfs(startNodeId, 0, initialPath);

  return Array.from(reachable);
};

export const getCategoryIndexFromSpace = (spaceId) => {
  if (spaceId === 'hub') return Math.floor(Math.random() * 6);
  
  if (spaceId.startsWith('spoke-')) {
    const parts = spaceId.split('-');
    const i = parseInt(parts[1], 10);
    const j = parseInt(parts[2], 10);
    return (i + j + 1) % 6;
  }
  
  if (spaceId.startsWith('rim-')) {
    const k = parseInt(spaceId.split('-')[1], 10);
    const isHQ = k % 6 === 0;
    return isHQ ? (k / 6) : ((k + Math.floor(k / 6)) % 6);
  }
  return 0;
};

export const isHQSpace = (spaceId) => {
  if (spaceId.startsWith('rim-')) {
    const k = parseInt(spaceId.split('-')[1], 10);
    return k % 6 === 0;
  }
  return false;
};

export const getSpecialSpaceType = (spaceId) => {
  if (spaceId.startsWith('rim-')) {
    const k = parseInt(spaceId.split('-')[1], 10);
    if (k % 6 === 3) {
      const segment = Math.floor(k / 6);
      return segment % 2 === 0 ? 'roll-again' : 'duel';
    }
  }
  return null;
};
