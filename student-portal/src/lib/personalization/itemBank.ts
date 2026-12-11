import type { ItemDifficulty, PublicQuestionItem, QuestionItem } from './types';

/**
 * Initial-profile item bank (version `init-1`).
 *
 * Review status: every key below was recomputed by the author and is asserted by unit tests
 * (see `itemBank.test.ts`). `review: 'author-checked'` means NO second-person review has happened yet.
 * This is a rule-based screening bank, not a psychometrically calibrated instrument.
 *
 * The existing per-topic Quick Check (quiz1Bank) and Independent Check (quiz2Bank) banks are NOT reused here,
 * so the initial profile is a distinct, cross-topic instrument.
 */
export const BANK_VERSION = 'init-1';

type Spec = {
  id: string;
  concept: string;
  difficulty: ItemDifficulty;
  prompt: string;
  latex?: string;
  options: [string, string, string, string];
  correct: 0 | 1 | 2 | 3;
  explanation: string;
  skills?: string[];
  broad?: boolean;
  group?: string;
  misconceptions?: string[];
};

const LETTERS = ['a', 'b', 'c', 'd'] as const;

function mk(s: Spec): QuestionItem {
  return {
    id: s.id,
    version: BANK_VERSION,
    primaryConceptId: s.concept,
    skillTags: s.skills ?? [],
    difficulty: s.difficulty,
    objectiveId: `obj-${s.concept}`,
    allowedKinds: ['initial_profile', 'practice'],
    prompt: s.prompt,
    latexPrompt: s.latex,
    options: s.options.map((label, i) => ({ id: LETTERS[i], label })),
    correctOptionId: LETTERS[s.correct],
    explanation: s.explanation,
    misconceptionTags: s.misconceptions,
    broad: s.broad,
    equivalenceGroup: s.group ?? s.id,
    review: 'author-checked',
  };
}

const SPECS: Spec[] = [
  // ───────── Broad screening: exactly one per knowledge area ─────────
  {
    id: 'b-fn',
    concept: 'functions-basics',
    difficulty: 'foundation',
    broad: true,
    prompt: 'Which function has a graph that is NOT a straight line?',
    options: ['f(x) = 3x + 2', 'f(x) = x²', 'f(x) = −5x', 'f(x) = 0.5x − 1'],
    correct: 1,
    explanation: 'x² grows faster as |x| grows, so its graph is a curve. The other three have a constant slope.',
  },
  {
    id: 'b-la',
    concept: 'matrix-mult-transpose',
    difficulty: 'foundation',
    broad: true,
    prompt: 'A has shape 2×3 and B has shape 3×4. What is the shape of A @ B?',
    options: ['3×3', '2×4', '2×3', '4×2'],
    correct: 1,
    explanation: 'The inner dimensions (3 and 3) match and disappear; the outer dimensions give 2×4.',
  },
  {
    id: 'b-calc',
    concept: 'gradient-descent',
    difficulty: 'foundation',
    broad: true,
    prompt: 'The derivative of the loss at w is +3. With a positive learning rate, a gradient-descent step moves w:',
    options: ['Up (w increases)', 'Down (w decreases)', 'Not at all', 'It cannot be known without the loss value'],
    correct: 1,
    explanation: 'The update is w ← w − α·(derivative). A positive derivative makes the subtracted term positive, so w decreases.',
    misconceptions: ['gradient-sign'],
  },
  {
    id: 'b-prob',
    concept: 'conditional-probability',
    difficulty: 'foundation',
    broad: true,
    prompt: 'Among 10 samples that have feature A, 3 are positive. What is P(positive | A) in this sample?',
    options: ['7/10', '3/7', '3/10', '1/3'],
    correct: 2,
    explanation: 'Conditioning on A restricts attention to the 10 samples with A; 3 of them are positive, so 3/10.',
  },
  {
    id: 'b-stat',
    concept: 'variance-covariance',
    difficulty: 'foundation',
    broad: true,
    prompt: 'Two variables tend to be above their own means together and below their means together. The sign of their covariance is most likely:',
    options: ['Negative', 'Zero', 'Positive', 'Undefined'],
    correct: 2,
    explanation: 'Paired deviations then usually share a sign, so their products are mostly positive.',
  },
  {
    id: 'b-ml',
    concept: 'overfitting-basics',
    difficulty: 'foundation',
    broad: true,
    prompt: 'A model has 1% error on its training data but 25% error on held-out data. The most likely explanation is that it is:',
    options: ['Underfitting', 'Overfitting', 'Generalizing well', 'Using a learning rate of zero'],
    correct: 1,
    explanation: 'A large gap between training and held-out error is the signature of overfitting.',
  },
  {
    id: 'b-not',
    concept: 'notation-reading',
    difficulty: 'foundation',
    broad: true,
    group: 'sum-eval',
    prompt: 'What is the value of the sum below?',
    latex: String.raw`\sum_{i=1}^{3} i^2`,
    options: ['6', '9', '14', '36'],
    correct: 2,
    explanation: '1² + 2² + 3² = 1 + 4 + 9 = 14.',
  },
  {
    id: 'b-code',
    concept: 'code-shapes',
    difficulty: 'foundation',
    broad: true,
    prompt: 'X has shape (N, d) and r has shape (N, 1). What is the shape of X.T @ r?',
    options: ['(N, 1)', '(d, 1)', '(N, d)', '(d, N)'],
    correct: 1,
    explanation: 'X.T has shape (d, N). Multiplying (d, N) @ (N, 1) matches the inner N and gives (d, 1).',
  },

  // ───────── Targeted follow-ups ─────────
  {
    id: 'f-fn-1',
    concept: 'functions-basics',
    difficulty: 'foundation',
    prompt: 'If f(x) = 2x + 1, what is f(3)?',
    options: ['6', '7', '5', '9'],
    correct: 1,
    explanation: '2·3 + 1 = 7.',
  },
  {
    id: 'f-fn-2',
    concept: 'functions-basics',
    difficulty: 'intermediate',
    prompt: 'A function is a straight line with f(2) = 5 and f(3) = 7. What is f(4)?',
    options: ['8', '9', '10', '11'],
    correct: 1,
    explanation: 'The slope is (7 − 5)/(3 − 2) = 2, so f(4) = 7 + 2 = 9.',
  },
  {
    id: 'f-not-1',
    concept: 'notation-reading',
    difficulty: 'intermediate',
    group: 'sum-eval',
    prompt: 'What is the value of the sum below?',
    latex: String.raw`\sum_{i=1}^{4} 2i`,
    options: ['10', '20', '24', '8'],
    correct: 1,
    explanation: '2(1 + 2 + 3 + 4) = 2·10 = 20.',
  },
  {
    id: 'f-not-2',
    concept: 'notation-reading',
    difficulty: 'intermediate',
    skills: ['dot-product'],
    prompt: 'For column vectors x and y, each of length 3, the expression xᵀy is:',
    options: ['A 3×3 matrix', 'A single number (scalar)', 'A vector of length 3', 'Undefined'],
    correct: 1,
    explanation: 'Transposing x gives a 1×3 row; (1×3) @ (3×1) is 1×1, a scalar — the dot product.',
  },
  {
    id: 'f-der-1',
    concept: 'derivative-basics',
    difficulty: 'foundation',
    prompt: 'For f(x) = x², what is the slope of the graph at x = 3?',
    options: ['3', '6', '9', '2'],
    correct: 1,
    explanation: 'The derivative is 2x, which equals 6 at x = 3.',
  },
  {
    id: 'f-der-2',
    concept: 'derivative-basics',
    difficulty: 'intermediate',
    prompt: 'For f(x) = −2x + 5, as x increases, f(x):',
    options: ['Increases', 'Decreases', 'Stays constant', 'Cannot be determined'],
    correct: 1,
    explanation: 'The slope is −2, which is negative, so f decreases as x increases.',
  },
  {
    id: 'f-pd-1',
    concept: 'partial-derivatives',
    difficulty: 'foundation',
    prompt: 'For f(x, y) = x²y, what is ∂f/∂x at (x, y) = (2, 3)?',
    options: ['4', '12', '6', '18'],
    correct: 1,
    explanation: 'Hold y fixed: ∂f/∂x = 2xy = 2·2·3 = 12.',
  },
  {
    id: 'f-pd-2',
    concept: 'partial-derivatives',
    difficulty: 'intermediate',
    prompt: 'For f(x, y) = 3x + y², what is ∂f/∂y at y = 4?',
    options: ['3', '8', '16', '11'],
    correct: 1,
    explanation: 'Hold x fixed: the 3x term is constant, and ∂(y²)/∂y = 2y = 8.',
  },
  {
    id: 'f-cr-1',
    concept: 'chain-rule',
    difficulty: 'foundation',
    prompt: 'Let u = 2x and y = u². What is dy/dx at x = 1?',
    options: ['4', '8', '2', '16'],
    correct: 1,
    explanation: 'dy/du = 2u = 4 at u = 2, and du/dx = 2. Multiply: 4·2 = 8.',
  },
  {
    id: 'f-cr-2',
    concept: 'chain-rule',
    difficulty: 'intermediate',
    prompt: 'For y = (3x + 1)², what is dy/dx at x = 0?',
    options: ['2', '6', '3', '18'],
    correct: 1,
    explanation: 'Outer derivative 2(3x + 1) = 2 at x = 0; inner derivative 3. Product: 6.',
  },
  {
    id: 'f-gd-1',
    concept: 'gradient-descent',
    difficulty: 'foundation',
    prompt: 'Start at w = 2 with gradient +3 and learning rate 0.1. After one gradient-descent step, w is:',
    options: ['2.3', '1.7', '0.3', '1.9'],
    correct: 1,
    explanation: 'w ← 2 − 0.1·3 = 1.7.',
  },
  {
    id: 'f-gd-2',
    concept: 'gradient-descent',
    difficulty: 'advanced',
    prompt: 'For L(w) = w², start at w = 1 with learning rate 1.5. After one step the loss is:',
    options: ['Smaller than before (0.25)', 'Larger than before (4)', 'Exactly 0', 'Unchanged at 1'],
    correct: 1,
    explanation: 'The gradient is 2w = 2, so w ← 1 − 1.5·2 = −2 and the loss becomes 4 > 1: the step overshoots.',
  },
  {
    id: 'f-mm-1',
    concept: 'matrix-mult-transpose',
    difficulty: 'intermediate',
    prompt: 'A has shape 2×3 and B has shape 2×3. Which expression is NOT defined?',
    options: ['A @ B', 'A.T @ B', 'A @ B.T', 'B.T @ A'],
    correct: 0,
    explanation: 'A @ B needs 3 = 2 for the inner dimensions, which fails. The other three each have matching inner dimensions.',
  },
  {
    id: 'f-mm-2',
    concept: 'matrix-mult-transpose',
    difficulty: 'intermediate',
    prompt: 'For compatible matrices A and B, (A @ B).T equals:',
    options: ['A.T @ B.T', 'B.T @ A.T', 'A @ B', 'B @ A'],
    correct: 1,
    explanation: 'The transpose of a product reverses the order: (AB)ᵀ = BᵀAᵀ.',
  },
  {
    id: 'f-dot-1',
    concept: 'dot-product-projections',
    difficulty: 'foundation',
    prompt: 'What is the dot product of u = (1, 2) and v = (3, −1)?',
    options: ['1', '5', '−1', '3'],
    correct: 0,
    explanation: '1·3 + 2·(−1) = 3 − 2 = 1.',
  },
  {
    id: 'f-dot-2',
    concept: 'dot-product-projections',
    difficulty: 'intermediate',
    prompt: 'Which pair of vectors is orthogonal?',
    options: ['(1, 2) and (2, 1)', '(1, 1) and (1, −1)', '(2, 0) and (3, 0)', '(1, 0) and (1, 1)'],
    correct: 1,
    explanation: 'Orthogonal vectors have dot product 0: (1,1)·(1,−1) = 1 − 1 = 0. The others give 4, 6 and 1.',
  },
  {
    id: 'f-eig-1',
    concept: 'eigen-basics',
    difficulty: 'foundation',
    prompt: 'What are the eigenvalues of the diagonal matrix with entries 2 and 5 (A = [[2, 0], [0, 5]])?',
    options: ['2 and 5', '0 and 7', '7 only', '10 and 1'],
    correct: 0,
    explanation: 'For a diagonal matrix the eigenvalues are the diagonal entries.',
  },
  {
    id: 'f-eig-2',
    concept: 'eigen-basics',
    difficulty: 'intermediate',
    prompt: 'For A = [[2, 1], [0, 3]] and v = (1, 0), A v = λ v. What is λ?',
    options: ['1', '2', '3', '0'],
    correct: 1,
    explanation: 'A v = (2, 0) = 2·(1, 0), so λ = 2.',
  },
  {
    id: 'f-cp-1',
    concept: 'conditional-probability',
    difficulty: 'intermediate',
    prompt: 'If P(A ∩ B) = 0.2 and P(B) = 0.5, then P(A | B) is:',
    options: ['0.1', '0.4', '0.7', '2.5'],
    correct: 1,
    explanation: 'P(A | B) = P(A ∩ B) / P(B) = 0.2 / 0.5 = 0.4.',
  },
  {
    id: 'f-cp-2',
    concept: 'conditional-probability',
    difficulty: 'intermediate',
    prompt: 'Of 20 emails, 8 contain the word "free", and 6 of those 8 are spam. P(spam | contains "free") is:',
    options: ['6/20 = 0.3', '6/8 = 0.75', '8/20 = 0.4', '6/12 = 0.5'],
    correct: 1,
    explanation: 'Restrict to the 8 emails that contain "free"; 6 are spam, so 6/8 = 0.75.',
  },
  {
    id: 'f-log-1',
    concept: 'log-probability',
    difficulty: 'foundation',
    prompt: 'Which probability gives the larger value of −ln p?',
    options: ['p = 0.9', 'p = 0.1', 'They are equal', '−ln p is always 0'],
    correct: 1,
    explanation: 'ln is more negative for smaller p, so −ln(0.1) ≈ 2.30 exceeds −ln(0.9) ≈ 0.105.',
  },
  {
    id: 'f-log-2',
    concept: 'log-probability',
    difficulty: 'intermediate',
    prompt: 'Since 6 = 2 × 3, ln(6) equals ln(2) plus:',
    options: ['ln(4)', 'ln(3)', 'ln(8)', 'ln(12)'],
    correct: 1,
    explanation: 'ln(ab) = ln a + ln b, so ln 6 = ln 2 + ln 3.',
  },
  {
    id: 'f-var-1',
    concept: 'variance-covariance',
    difficulty: 'intermediate',
    prompt: 'What is the sample variance (divide by N − 1) of the data 2, 4, 6?',
    options: ['2', '4', '8/3 ≈ 2.67', '8'],
    correct: 1,
    explanation: 'Mean = 4. Squared deviations: 4, 0, 4 → sum 8. Divide by N − 1 = 2: variance 4.',
    misconceptions: ['population-vs-sample'],
  },
  {
    id: 'f-var-2',
    concept: 'variance-covariance',
    difficulty: 'foundation',
    prompt: 'After mean-centering the data 2, 4, 6, the values are:',
    options: ['−2, 0, 2', '0, 2, 4', '1, 2, 3', '−4, 0, 4'],
    correct: 0,
    explanation: 'The mean is 4; subtracting it gives −2, 0, 2.',
  },
  {
    id: 'f-pca-1',
    concept: 'eigenvalues-pca',
    difficulty: 'intermediate',
    prompt: 'A covariance matrix has eigenvalues 4 and 1. What fraction of the total variance does the first principal component capture?',
    options: ['25%', '50%', '80%', '40%'],
    correct: 2,
    explanation: 'Each eigenvalue is the variance along its component: 4 / (4 + 1) = 80%.',
  },
  {
    id: 'f-pca-2',
    concept: 'eigenvalues-pca',
    difficulty: 'intermediate',
    prompt: 'Why is data mean-centered before PCA?',
    options: [
      'So the covariance measures spread about the mean',
      'To give every feature unit variance',
      'To remove the smallest eigenvalue',
      'To make eigenvectors unit length',
    ],
    correct: 0,
    explanation: 'Covariance is defined around the mean; without centering, the top direction can just point at the data’s offset.',
  },
  {
    id: 'f-sm-1',
    concept: 'softmax-cross-entropy',
    difficulty: 'foundation',
    prompt: 'What is softmax([0, 0])?',
    options: ['[0, 0]', '[0.5, 0.5]', '[1, 0]', '[1, 1]'],
    correct: 1,
    explanation: 'Equal logits give equal probabilities that sum to 1: [0.5, 0.5].',
  },
  {
    id: 'f-sm-2',
    concept: 'softmax-cross-entropy',
    difficulty: 'intermediate',
    prompt: 'The model assigns probability 0.5 to the true class. The cross-entropy loss for that example is:',
    options: ['0.5', '0.693', '1.0', '−0.693'],
    correct: 1,
    explanation: 'Loss = −ln(0.5) ≈ 0.693.',
  },
  {
    id: 'f-of-1',
    concept: 'overfitting-basics',
    difficulty: 'foundation',
    prompt: 'Which practice best reveals overfitting?',
    options: [
      'Comparing error on training data with error on held-out data',
      'Training for more epochs',
      'Looking only at training accuracy',
      'Removing the validation data',
    ],
    correct: 0,
    explanation: 'Overfitting shows up as a gap between training and held-out performance.',
  },
  {
    id: 'f-of-2',
    concept: 'overfitting-basics',
    difficulty: 'intermediate',
    prompt: 'As model complexity keeps increasing, training error typically ____ while validation error eventually ____.',
    options: ['falls; rises', 'rises; falls', 'falls; keeps falling forever', 'stays fixed; stays fixed'],
    correct: 0,
    explanation: 'A very flexible model fits the training data ever better but starts fitting noise, so validation error rises.',
  },
  {
    id: 'f-code-1',
    concept: 'code-shapes',
    difficulty: 'foundation',
    prompt: 'X has shape (5, 3). What is the shape of X.sum(axis=0)?',
    options: ['(5,)', '(3,)', '(5, 3)', '()'],
    correct: 1,
    explanation: 'Summing along axis 0 collapses the 5 rows, leaving one value per column: shape (3,).',
  },
  {
    id: 'f-code-2',
    concept: 'code-shapes',
    difficulty: 'intermediate',
    prompt: 'X has shape (32, 4) and w has shape (4,). What is the shape of X @ w?',
    options: ['(4,)', '(32,)', '(32, 4)', '(4, 32)'],
    correct: 1,
    explanation: '(32, 4) @ (4,) matches the inner 4 and yields shape (32,).',
  },
];

export const ITEM_BANK: QuestionItem[] = SPECS.map(mk);

const ITEM_MAP = new Map(ITEM_BANK.map((i) => [i.id, i]));

export function getItem(id: string): QuestionItem | undefined {
  return ITEM_MAP.get(id);
}

/** Strip the key and explanation: this is the only projection that may reach the browser before submission. */
export function toPublicItem(item: QuestionItem): PublicQuestionItem {
  return {
    id: item.id,
    version: item.version,
    primaryConceptId: item.primaryConceptId,
    difficulty: item.difficulty,
    prompt: item.prompt,
    latexPrompt: item.latexPrompt,
    options: item.options,
  };
}

export function isCorrectOption(item: QuestionItem, optionId: string): boolean {
  return item.correctOptionId === optionId;
}
