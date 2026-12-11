import type { ConceptDef, KnowledgeArea } from './types';

/**
 * Canonical concept registry.
 *
 * - Concepts whose id equals an existing lesson topic id keep that id (stable IDs; `topicId` is set).
 * - Concepts without `topicId` have NO published lesson. They can be assessed and explained as blockers,
 *   but the recommender never routes a learner into a lesson that does not exist.
 * - `prerequisites` are reviewed direct edges. They are author-inferred (not extracted from a source).
 */
export const CONCEPTS: ConceptDef[] = [
  {
    id: 'functions-basics',
    name: 'Functions and linearity',
    area: 'algebra-functions',
    blurb: 'Reading a function as an input-output rule and telling linear from nonlinear behavior.',
    aliases: ['function', 'linear', 'nonlinear', 'input output', 'algebra'],
    symbols: ['f(x)', 'y = mx + b'],
    operators: [],
    prerequisites: [],
  },
  {
    id: 'notation-reading',
    name: 'Reading summation and index notation',
    area: 'notation',
    blurb: 'Interpreting sums, indices and subscripts the way they are used in ML formulas.',
    aliases: ['sigma', 'summation', 'index', 'subscript', 'notation'],
    symbols: ['Σ', 'x_i', 'x^T'],
    operators: [],
    prerequisites: [],
  },
  {
    id: 'derivative-basics',
    name: 'Derivatives and slope',
    area: 'calculus-optimization',
    blurb: 'The derivative as the slope of a one-variable function and what its sign tells you.',
    aliases: ['derivative', 'slope', 'rate of change', 'd/dx'],
    symbols: ['d/dx', "f'(x)"],
    operators: [],
    prerequisites: ['functions-basics'],
  },
  {
    id: 'partial-derivatives',
    name: 'Partial derivatives',
    area: 'calculus-optimization',
    blurb: 'Changing one variable while holding the others fixed.',
    aliases: ['partial', 'dL/dw', 'multivariable', 'nabla', 'gradient vector'],
    symbols: ['∂', '∇'],
    operators: [],
    topicId: 'partial-derivatives',
    prerequisites: ['derivative-basics'],
  },
  {
    id: 'chain-rule',
    name: 'Chain rule',
    area: 'calculus-optimization',
    blurb: 'Differentiating a function of a function by multiplying local slopes.',
    aliases: ['chain', 'backprop', 'backpropagation', 'composite', 'dy/dx', 'autograd'],
    symbols: ['dy/du · du/dx'],
    operators: ['loss.backward()'],
    topicId: 'chain-rule',
    prerequisites: ['derivative-basics'],
  },
  {
    id: 'gradient-descent',
    name: 'Gradient descent',
    area: 'calculus-optimization',
    blurb: 'Repeatedly stepping a parameter opposite to the gradient to reduce a loss.',
    aliases: ['gradient', 'descent', 'learning rate', 'loss', 'optimization', 'step size'],
    symbols: ['w - α∇L', 'α', 'η'],
    operators: ['@', '.T'],
    topicId: 'gradient-descent',
    prerequisites: ['partial-derivatives', 'chain-rule', 'matrix-mult-transpose'],
  },
  {
    id: 'matrix-mult-transpose',
    name: 'Matrix multiplication and transpose',
    area: 'linear-algebra',
    blurb: 'Multiplying matrices, matching inner dimensions, and transposing.',
    aliases: ['matrix', 'matmul', 'transpose', 'shape', 'dimension', 'inner dimension'],
    symbols: ['AB', 'A^T'],
    operators: ['@', '.T'],
    topicId: 'matrix-mult-transpose',
    prerequisites: [],
  },
  {
    id: 'dot-product-projections',
    name: 'Dot product and projections',
    area: 'linear-algebra',
    blurb: 'Measuring alignment between vectors and projecting one onto another.',
    aliases: ['dot', 'inner product', 'projection', 'orthogonal', 'cosine', 'unit vector'],
    symbols: ['u·v', '‖v‖'],
    operators: ['@', 'np.dot'],
    topicId: 'dot-product-projections',
    prerequisites: [],
  },
  {
    id: 'eigen-basics',
    name: 'Eigenvalues and eigenvectors',
    area: 'linear-algebra',
    blurb: 'Directions a matrix only stretches, and the stretch factors.',
    aliases: ['eigenvalue', 'eigenvector', 'lambda', 'characteristic', 'eigh'],
    symbols: ['Av = λv', 'λ'],
    operators: ['np.linalg.eigh'],
    topicId: 'eigen-basics',
    prerequisites: ['matrix-mult-transpose'],
  },
  {
    id: 'conditional-probability',
    name: 'Conditional probability',
    area: 'probability',
    blurb: 'The probability of an event given that another event is known to have happened.',
    aliases: ['conditional', 'bayes', 'given', 'joint probability'],
    symbols: ['P(A|B)', 'P(A∩B)'],
    operators: [],
    prerequisites: [],
  },
  {
    id: 'log-probability',
    name: 'Logarithms and probability',
    area: 'probability',
    blurb: 'Why ML works with log-probabilities and how -log p behaves.',
    aliases: ['log', 'ln', 'logarithm', 'likelihood', 'underflow', 'exp'],
    symbols: ['log p', '-ln p', 'e^x'],
    operators: ['np.log', 'np.exp'],
    topicId: 'log-probability',
    prerequisites: ['functions-basics'],
  },
  {
    id: 'variance-covariance',
    name: 'Variance and covariance',
    area: 'statistics',
    blurb: 'How spread out one variable is and how two variables move together.',
    aliases: ['variance', 'covariance', 'mean centering', 'sigma', 'spread', 'correlation'],
    symbols: ['Var(X)', 'Cov(X,Y)', 'Σ'],
    operators: ['.mean', 'np.cov'],
    topicId: 'variance-covariance',
    prerequisites: ['notation-reading'],
  },
  {
    id: 'eigenvalues-pca',
    name: 'Principal component analysis',
    area: 'ml-foundations',
    blurb: 'Compressing data along the directions of greatest variance.',
    aliases: ['pca', 'principal component', 'dimensionality reduction', 'explained variance'],
    symbols: ['Z = X_c V_k'],
    operators: ['np.linalg.eigh', '@'],
    topicId: 'eigenvalues-pca',
    prerequisites: ['variance-covariance', 'eigen-basics', 'dot-product-projections'],
  },
  {
    id: 'softmax-cross-entropy',
    name: 'Softmax and cross-entropy',
    area: 'ml-foundations',
    blurb: 'Turning scores into probabilities and measuring the loss on the true class.',
    aliases: ['softmax', 'cross entropy', 'logits', 'classification', 'probabilities'],
    symbols: ['softmax(z)', '-log p_y'],
    operators: ['np.exp', 'np.sum', 'np.log'],
    topicId: 'softmax-cross-entropy',
    prerequisites: ['log-probability', 'matrix-mult-transpose'],
  },
  {
    id: 'overfitting-basics',
    name: 'Overfitting and validation',
    area: 'ml-foundations',
    blurb: 'Why a model can look perfect on training data yet fail on new data.',
    aliases: ['overfitting', 'validation', 'generalization', 'train test'],
    symbols: [],
    operators: [],
    prerequisites: ['functions-basics'],
  },
  {
    id: 'code-shapes',
    name: 'Array shapes in code',
    area: 'math-to-code',
    blurb: 'Predicting the shape of array expressions such as X.T @ r or X.sum(axis=0).',
    aliases: ['shape', 'numpy', 'array', 'axis', 'broadcast'],
    symbols: [],
    operators: ['@', '.T', 'np.sum'],
    prerequisites: ['matrix-mult-transpose'],
  },
];

const CONCEPT_MAP = new Map(CONCEPTS.map((c) => [c.id, c]));

export function getConcept(id: string): ConceptDef | undefined {
  return CONCEPT_MAP.get(id);
}

export function getConceptName(id: string): string {
  return CONCEPT_MAP.get(id)?.name ?? id;
}

export const KNOWLEDGE_AREAS: KnowledgeArea[] = [
  'algebra-functions',
  'linear-algebra',
  'calculus-optimization',
  'probability',
  'statistics',
  'ml-foundations',
  'notation',
  'math-to-code',
];

export const AREA_LABELS: Record<KnowledgeArea, string> = {
  'algebra-functions': 'Algebra and functions',
  'linear-algebra': 'Linear algebra',
  'calculus-optimization': 'Calculus and optimization',
  probability: 'Probability',
  statistics: 'Statistics',
  'ml-foundations': 'ML foundations',
  notation: 'Mathematical notation',
  'math-to-code': 'Math-to-code',
};

/** Concept → lesson topic (only when a reviewed lesson is published). */
export function getTopicForConcept(conceptId: string): string | undefined {
  return CONCEPT_MAP.get(conceptId)?.topicId;
}

/** All transitive prerequisites (not including the concept itself), deduplicated, cycle-safe. */
export function getTransitivePrerequisites(conceptId: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const visit = (id: string) => {
    const c = CONCEPT_MAP.get(id);
    if (!c) return;
    for (const p of c.prerequisites) {
      if (!seen.has(p)) {
        seen.add(p);
        out.push(p);
        visit(p);
      }
    }
  };
  visit(conceptId);
  return out;
}

/** Concepts that directly depend on this one (reverse lookup: "where is this used?"). */
export function getDependents(conceptId: string): string[] {
  return CONCEPTS.filter((c) => c.prerequisites.includes(conceptId)).map((c) => c.id);
}

/** Validates ids, no self loops, and acyclicity. */
export function validateConceptGraph(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const c of CONCEPTS) {
    if (ids.has(c.id)) errors.push(`Duplicate concept id: ${c.id}`);
    ids.add(c.id);
  }
  for (const c of CONCEPTS) {
    for (const p of c.prerequisites) {
      if (!ids.has(p)) errors.push(`${c.id}: unknown prerequisite ${p}`);
      if (p === c.id) errors.push(`${c.id}: self prerequisite`);
    }
  }
  const state = new Map<string, 'visiting' | 'done'>();
  const dfs = (id: string): boolean => {
    if (state.get(id) === 'visiting') return true;
    if (state.get(id) === 'done') return false;
    state.set(id, 'visiting');
    const c = CONCEPT_MAP.get(id);
    for (const p of c?.prerequisites ?? []) {
      if (dfs(p)) return true;
    }
    state.set(id, 'done');
    return false;
  };
  for (const c of CONCEPTS) {
    if (dfs(c.id)) errors.push(`Cycle involving ${c.id}`);
  }
  return { valid: errors.length === 0, errors };
}
