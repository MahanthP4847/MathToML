import { TOPIC_NODES } from '@/data/curriculum';
import { PrerequisiteEdge, TopicId, TopicNode } from '@/types/portal';

/**
 * Reviewed prerequisite dependency edges with explicit learning reasons.
 * Direction: prerequisiteId -> targetId ("prerequisite is used in target").
 */
export const PREREQUISITE_EDGES: PrerequisiteEdge[] = [
  {
    prerequisiteId: 'partial-derivatives',
    targetId: 'gradient-descent',
    why: 'Gradient Descent computes one partial derivative per model weight to find the uphill direction of the loss surface.',
    conceptIds: ['Gradient Sign & Update Direction', 'Partial Derivative Sensitivity'],
  },
  {
    prerequisiteId: 'chain-rule',
    targetId: 'gradient-descent',
    why: 'Differentiating composite loss functions L(y_hat(w)) requires multiplying outer error slopes by inner weight sensitivities.',
    conceptIds: ['Chain Rule for MSE', 'Backpropagation Flow'],
  },
  {
    prerequisiteId: 'matrix-mult-transpose',
    targetId: 'gradient-descent',
    why: 'Vectorized batch updates use X.T @ (X @ w - y), aligning sample dimension N so every feature accumulates its gradient in one pass.',
    conceptIds: ['Vectorized Gradient Shapes', 'Transpose Alignment'],
  },
  {
    prerequisiteId: 'dot-product-projections',
    targetId: 'eigenvalues-pca',
    why: 'PCA compresses high-dimensional points by taking dot-product projections onto the top-k unit eigenvectors (Z = X_centered @ V_k).',
    conceptIds: ['Orthogonal Projection', 'Dimensionality Reduction'],
  },
  {
    prerequisiteId: 'variance-covariance',
    targetId: 'eigenvalues-pca',
    why: 'PCA builds the centered covariance matrix Sigma = (X_c.T @ X_c) / (N - 1) to measure feature spread and pairwise redundancy.',
    conceptIds: ['Mean Centering', 'Covariance Matrix Construction'],
  },
  {
    prerequisiteId: 'eigen-basics',
    targetId: 'eigenvalues-pca',
    why: 'Eigenvectors of the covariance matrix identify uncorrelated principal axes, and eigenvalues measure the variance captured along each axis.',
    conceptIds: ['Spectral Decomposition', 'Explained Variance Ratio'],
  },
  {
    prerequisiteId: 'log-probability',
    targetId: 'softmax-cross-entropy',
    why: 'Cross-Entropy applies -log(p_y) to turn class probabilities into an unbounded penalty that punishes confident wrong predictions.',
    conceptIds: ['Log-Loss Penalty', 'Numerical Stability'],
  },
  {
    prerequisiteId: 'matrix-mult-transpose',
    targetId: 'softmax-cross-entropy',
    why: 'Linear classifiers compute class logits Z = X @ W + b across N samples and C classes before applying row-wise Softmax.',
    conceptIds: ['Logit Matrix Shapes', 'Batch Matrix Multiplication'],
  },
];

/**
 * Searchable aliases (symbols, plain terms, Python operators) for each topic.
 */
export const TOPIC_SEARCH_ALIASES: Record<TopicId, string[]> = {
  'partial-derivatives': ['partial', 'dL/dw', 'slope', 'nabla', 'gradient', 'multivariable', 'calculus'],
  'chain-rule': ['chain', 'backprop', 'backpropagation', 'composite', 'dy/dx', 'outer', 'inner', 'autograd'],
  'matrix-mult-transpose': ['matrix', 'transpose', '.T', '@', 'matmul', 'shape', 'dimension', 'inner dimension', 'batch'],
  'dot-product-projections': ['dot', 'projection', 'inner product', 'cosine', 'orthogonal', 'unit vector'],
  'variance-covariance': ['variance', 'covariance', 'mean centering', 'sigma', 'spread', 'correlation', 'centered'],
  'eigen-basics': ['eigenvalue', 'eigenvector', 'lambda', 'characteristic', 'det', 'eigh', 'symmetric'],
  'log-probability': ['log', 'ln', 'logarithm', 'probability', 'likelihood', 'epsilon', 'underflow', 'exp'],
  'gradient-descent': ['gradient', 'descent', 'learning rate', 'eta', 'alpha', 'lr', 'mse', 'loss', 'step size', 'optimization', 'w_next'],
  'eigenvalues-pca': ['pca', 'principal component', 'compression', 'dimensionality', 'variance ratio', 'eigenface', 'svd'],
  'softmax-cross-entropy': ['softmax', 'cross-entropy', 'cross entropy', 'logits', 'classification', 'max-shift', 'overflow', 'probabilities'],
};

const NODE_MAP = new Map<TopicId, TopicNode>(TOPIC_NODES.map((n) => [n.id, n]));

export function getDirectPrerequisiteEdges(topicId: TopicId): PrerequisiteEdge[] {
  return PREREQUISITE_EDGES.filter((edge) => edge.targetId === topicId);
}

export function getDirectUsedInEdges(foundationId: TopicId): PrerequisiteEdge[] {
  return PREREQUISITE_EDGES.filter((edge) => edge.prerequisiteId === foundationId);
}

/**
 * Traverse prerequisites (forward: "What do I need?") or dependents (reverse: "Where is this used?").
 * Returns direct and indirect topic IDs separately while guarding against cycles.
 */
export function traverseTopicGraph(
  startId: TopicId,
  direction: 'prerequisites' | 'used-in',
  maxDepth = 5
): { direct: PrerequisiteEdge[]; indirect: PrerequisiteEdge[] } {
  const visited = new Set<TopicId>([startId]);
  const direct: PrerequisiteEdge[] = [];
  const indirect: PrerequisiteEdge[] = [];

  const getNeighbors = (id: TopicId) =>
    direction === 'prerequisites' ? getDirectPrerequisiteEdges(id) : getDirectUsedInEdges(id);

  let frontier: TopicId[] = [startId];
  let depth = 0;

  while (frontier.length > 0 && depth < maxDepth) {
    const nextFrontier: TopicId[] = [];
    for (const current of frontier) {
      const edges = getNeighbors(current);
      for (const edge of edges) {
        const nextId = direction === 'prerequisites' ? edge.prerequisiteId : edge.targetId;
        if (depth === 0) {
          direct.push(edge);
        } else if (!visited.has(nextId)) {
          indirect.push(edge);
        }
        if (!visited.has(nextId)) {
          visited.add(nextId);
          nextFrontier.push(nextId);
        }
      }
    }
    frontier = nextFrontier;
    depth += 1;
  }

  return { direct, indirect };
}

/**
 * Verifies the prerequisite graph is a valid DAG (acyclic) and all referenced IDs exist.
 */
export function validatePrerequisiteGraph(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  for (const edge of PREREQUISITE_EDGES) {
    if (!NODE_MAP.has(edge.prerequisiteId)) {
      errors.push(`Unknown prerequisiteId: ${edge.prerequisiteId}`);
    }
    if (!NODE_MAP.has(edge.targetId)) {
      errors.push(`Unknown targetId: ${edge.targetId}`);
    }
    if (edge.prerequisiteId === edge.targetId) {
      errors.push(`Self-loop detected on ${edge.targetId}`);
    }
  }

  // DFS cycle detection
  const visiting = new Set<TopicId>();
  const visited = new Set<TopicId>();

  const hasCycle = (nodeId: TopicId): boolean => {
    if (visiting.has(nodeId)) return true;
    if (visited.has(nodeId)) return false;
    visiting.add(nodeId);
    for (const edge of getDirectPrerequisiteEdges(nodeId)) {
      if (hasCycle(edge.prerequisiteId)) return true;
    }
    visiting.delete(nodeId);
    visited.add(nodeId);
    return false;
  };

  for (const node of TOPIC_NODES) {
    if (hasCycle(node.id)) {
      errors.push(`Cycle detected involving ${node.id}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Search topics by title, summary, semesterTag, symbols, or curated math aliases.
 * Pure client-side search — never sends keystrokes to an LLM.
 */
export function searchTopics(query: string): TopicNode[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return TOPIC_NODES;

  return TOPIC_NODES.filter((topic) => {
    const aliases = TOPIC_SEARCH_ALIASES[topic.id] ?? [];
    const symbolText = topic.mathSymbols
      .map((s) => `${s.plainEnglish} ${s.sem1Equivalent} ${s.meaningInCode}`)
      .join(' ');
    const haystack = [
      topic.title,
      topic.shortTitle,
      topic.summary,
      topic.semesterTag,
      ...aliases,
      symbolText,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized);
  });
}
