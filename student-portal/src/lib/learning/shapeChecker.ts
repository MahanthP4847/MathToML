import { TopicId } from '@/types/portal';

export type TensorOp = 'matmul' | 'elementwise' | 'transpose';

export interface ShapeCheckResult {
  valid: boolean;
  expression: string;
  outputShape: [number, number] | null;
  explanation: string;
  ruleLatex: string;
}

/**
 * Deterministic 2D matrix/tensor shape validator (#11 Visual block-size checker).
 * Clearly distinguishes matrix multiplication (@) from elementwise multiplication (*).
 */
export function checkMatrixOperation(
  aRows: number,
  aCols: number,
  bRows: number,
  bCols: number,
  op: TensorOp
): ShapeCheckResult {
  const safeAR = Math.max(1, Math.floor(aRows));
  const safeAC = Math.max(1, Math.floor(aCols));
  const safeBR = Math.max(1, Math.floor(bRows));
  const safeBC = Math.max(1, Math.floor(bCols));

  if (op === 'transpose') {
    return {
      valid: true,
      expression: `A(${safeAR}, ${safeAC}).T -> (${safeAC}, ${safeAR})`,
      outputShape: [safeAC, safeAR],
      explanation: `Transposing swaps rows (${safeAR}) and columns (${safeAC}), producing shape (${safeAC}, ${safeAR}).`,
      ruleLatex: String.raw`(A^T)_{ji} = A_{ij}, \quad (m, n)^T \to (n, m)`,
    };
  }

  if (op === 'matmul') {
    const valid = safeAC === safeBR;
    return {
      valid,
      expression: `(${safeAR}, ${safeAC}) @ (${safeBR}, ${safeBC})`,
      outputShape: valid ? [safeAR, safeBC] : null,
      explanation: valid
        ? `Inner dimensions match (${safeAC} == ${safeBR}). Each of the ${safeAR} rows of A takes a dot product with each of the ${safeBC} columns of B, producing (${safeAR}, ${safeBC}).`
        : `Shape mismatch for @: columns of A (${safeAC}) must equal rows of B (${safeBR}). Try transposing one matrix or adjusting inner dimensions.`,
      ruleLatex: String.raw`(m, k) \;@\; (k, p) \to (m, p)`,
    };
  }

  // Elementwise multiplication (*) with standard NumPy broadcasting check
  const rowsCompatible = safeAR === safeBR || safeAR === 1 || safeBR === 1;
  const colsCompatible = safeAC === safeBC || safeAC === 1 || safeBC === 1;
  const valid = rowsCompatible && colsCompatible;
  const outRows = Math.max(safeAR, safeBR);
  const outCols = Math.max(safeAC, safeBC);

  return {
    valid,
    expression: `(${safeAR}, ${safeAC}) * (${safeBR}, ${safeBC})`,
    outputShape: valid ? [outRows, outCols] : null,
    explanation: valid
      ? safeAR === safeBR && safeAC === safeBC
        ? `Exact match for elementwise *: multiplies each entry (i, j) pair-by-pair to produce (${outRows}, ${outCols}).`
        : `Broadcast-compatible for elementwise *: singleton dimension(s) stretch to produce (${outRows}, ${outCols}). Note: * is NOT matrix multiplication (@).`
      : `Shape mismatch for elementwise *: dimensions (${safeAR}, ${safeAC}) and (${safeBR}, ${safeBC}) must match or have size 1 along each axis.`,
    ruleLatex: String.raw`(A \odot B)_{ij} = A_{ij} \cdot B_{ij}`,
  };
}

export interface UnderTheHoodStep {
  stepNumber: number;
  codeLine: string;
  operation: string;
  shapeFlow: string;
  numericExample: string;
  mathMeaning: string;
}

export interface UnderTheHoodTrace {
  topicId: TopicId;
  callTitle: string;
  libraryCall: string;
  inputsSummary: string;
  steps: UnderTheHoodStep[];
}

export const UNDER_THE_HOOD_TRACES: Record<TopicId, UnderTheHoodTrace> = {
  'gradient-descent': {
    topicId: 'gradient-descent',
    callTitle: 'Mean-Squared Error Gradient Step',
    libraryCall: 'grad = (2 / N) * (X.T @ (X @ w - y)); w_next = w - lr * grad',
    inputsSummary:
      'Linear batch example: N=2 samples, d=2 features -> X: (2, 2), w: (2, 1), y: (2, 1), lr=0.1. Scalar fixture: L(w)=(w-3)^2 at w=0, lr=0.1 -> grad=-6, w_next=0.6, next_loss=5.76.',
    steps: [
      {
        stepNumber: 1,
        codeLine: 'y_hat = X @ w',
        operation: 'Linear forward prediction',
        shapeFlow: '(N, d) @ (d, 1) -> (N, 1)',
        numericExample: '[[1, 2], [3, 1]] @ [[0.5], [1.0]] = [[2.5], [2.5]]',
        mathMeaning: 'Computes model prediction for all N rows simultaneously via row-column dot products.',
      },
      {
        stepNumber: 2,
        codeLine: 'err = y_hat - y',
        operation: 'Signed residual vector',
        shapeFlow: '(N, 1) - (N, 1) -> (N, 1)',
        numericExample: '[[2.5], [2.5]] - [[3.0], [2.0]] = [[-0.5], [0.5]]',
        mathMeaning: 'Positive entry means over-prediction; negative entry means under-prediction.',
      },
      {
        stepNumber: 3,
        codeLine: 'accum = X.T @ err',
        operation: 'Transpose-aligned gradient sum',
        shapeFlow: '(d, N) @ (N, 1) -> (d, 1)',
        numericExample: '[[1, 3], [2, 1]] @ [[-0.5], [0.5]] = [[1.0], [-0.5]]',
        mathMeaning: 'Multiplies each sample error by its feature value and sums across all N samples.',
      },
      {
        stepNumber: 4,
        codeLine: 'grad = (2 / N) * accum',
        operation: 'Batch-averaged MSE gradient',
        shapeFlow: 'scalar * (d, 1) -> (d, 1)',
        numericExample: '(2 / 2) * [[1.0], [-0.5]] = [[1.0], [-0.5]]',
        mathMeaning: 'Applies the factor 2 from d/du(u^2) and averages over N so step size stays independent of batch size.',
      },
      {
        stepNumber: 5,
        codeLine: 'w_next = w - lr * grad',
        operation: 'Downhill parameter update',
        shapeFlow: '(d, 1) - scalar * (d, 1) -> (d, 1)',
        numericExample: '[[0.5], [1.0]] - 0.1 * [[1.0], [-0.5]] = [[0.4], [1.05]]',
        mathMeaning: 'Subtracting the gradient moves opposite to the uphill slope, reducing the loss.',
      },
    ],
  },
  'eigenvalues-pca': {
    topicId: 'eigenvalues-pca',
    callTitle: 'PCA Covariance & Projection Pipeline',
    libraryCall: 'X_c = X - X.mean(axis=0); cov = (X_c.T @ X_c) / (N - 1); vals, vecs = np.linalg.eigh(cov); Z = X_c @ V_k',
    inputsSummary: 'N=4 samples, d=2 features -> X: (4, 2), k=1 principal component -> Z: (4, 1).',
    steps: [
      {
        stepNumber: 1,
        codeLine: 'X_c = X - X.mean(axis=0)',
        operation: 'Column-wise mean centering',
        shapeFlow: '(N, d) - (d,) -> (N, d)',
        numericExample: 'mean = [2.0, 4.0] subtracted from every row -> column means become [0.0, 0.0]',
        mathMeaning: 'Shifts the data cloud to the origin so variance is measured around the mean, not (0, 0).',
      },
      {
        stepNumber: 2,
        codeLine: 'cov = (X_c.T @ X_c) / (N - 1)',
        operation: 'Symmetric sample covariance matrix',
        shapeFlow: '(d, N) @ (N, d) -> (d, d)',
        numericExample: '[[2.67, 2.33], [2.33, 2.67]] (symmetric 2x2)',
        mathMeaning: 'Diagonals hold feature variances; off-diagonals hold pairwise redundancy.',
      },
      {
        stepNumber: 3,
        codeLine: 'vals, vecs = np.linalg.eigh(cov)',
        operation: 'Symmetric eigendecomposition',
        shapeFlow: '(d, d) -> vals: (d,), vecs: (d, d)',
        numericExample: 'vals = [0.34, 5.00] -> reversed to [5.00, 0.34] (93.6% variance on PC1)',
        mathMeaning: 'Finds orthogonal directions of maximum variance (eigenvector sign +/-v represents the same axis).',
      },
      {
        stepNumber: 4,
        codeLine: 'Z = X_c @ V_k',
        operation: 'Orthogonal projection onto top-k axes',
        shapeFlow: '(N, d) @ (d, k) -> (N, k)',
        numericExample: '(4, 2) @ (2, 1) -> (4, 1) compressed coordinates',
        mathMeaning: 'Projects each centered point onto the principal axes via dot products.',
      },
    ],
  },
  'softmax-cross-entropy': {
    topicId: 'softmax-cross-entropy',
    callTitle: 'Numerically Stable Softmax & Cross-Entropy',
    libraryCall: 'z_shift = z - np.max(z, axis=1, keepdims=True); probs = np.exp(z_shift) / np.sum(np.exp(z_shift), axis=1, keepdims=True); loss = -np.log(probs[0, y] + 1e-12)',
    inputsSummary: 'Single sample N=1, C=3 classes -> logits z = [[2.0, 1.0, 0.1]], true class y = 0.',
    steps: [
      {
        stepNumber: 1,
        codeLine: 'z_shift = z - np.max(z, axis=1, keepdims=True)',
        operation: 'Row-wise max subtraction',
        shapeFlow: '(N, C) - (N, 1) -> (N, C)',
        numericExample: '[[2.0, 1.0, 0.1]] - [[2.0]] = [[0.0, -1.0, -1.9]]',
        mathMeaning: 'Guarantees max exponent is 0 (exp(0)=1), preventing float64 overflow without altering ratios.',
      },
      {
        stepNumber: 2,
        codeLine: 'exps = np.exp(z_shift)',
        operation: 'Positive unnormalized weights',
        shapeFlow: '(N, C) -> (N, C)',
        numericExample: '[[1.000, 0.368, 0.150]] (all strictly in (0, 1])',
        mathMeaning: 'Exponentiation amplifies larger logits and ensures strictly positive weights.',
      },
      {
        stepNumber: 3,
        codeLine: 'probs = exps / np.sum(exps, axis=1, keepdims=True)',
        operation: 'Row-wise probability normalization',
        shapeFlow: '(N, C) / (N, 1) -> (N, C)',
        numericExample: 'sum = 1.518 -> probs = [[0.659, 0.242, 0.099]] (sums to 1.000)',
        mathMeaning: 'Dividing by the partition sum converts weights into a valid probability distribution.',
      },
      {
        stepNumber: 4,
        codeLine: 'loss = -np.log(probs[0, y] + 1e-12)',
        operation: 'Negative log-likelihood penalty',
        shapeFlow: 'scalar -> scalar >= 0',
        numericExample: '-ln(0.659) = 0.417',
        mathMeaning: 'Small penalty when true-class probability is high; explodes toward +infinity as p_y approaches 0.',
      },
    ],
  },
  'partial-derivatives': {
    topicId: 'partial-derivatives',
    callTitle: 'Multi-Weight Gradient Vector Computation',
    libraryCall: 'grad_w = (2 / N) * (X.T @ (X @ w - y))',
    inputsSummary: 'L(w1, w2) = 3*w1^2 + 2*w2 evaluated at (w1=2, w2=5).',
    steps: [
      {
        stepNumber: 1,
        codeLine: 'g1 = 6 * w1  # hold w2 constant',
        operation: 'Partial derivative along w1',
        shapeFlow: 'scalar -> scalar',
        numericExample: '6 * 2 = 12',
        mathMeaning: 'Measures error sensitivity to nudging w1 alone.',
      },
      {
        stepNumber: 2,
        codeLine: 'g2 = 2       # hold w1 constant',
        operation: 'Partial derivative along w2',
        shapeFlow: 'scalar -> scalar',
        numericExample: '2',
        mathMeaning: 'Measures error sensitivity to nudging w2 alone.',
      },
      {
        stepNumber: 3,
        codeLine: 'grad = np.array([g1, g2])',
        operation: 'Assemble gradient vector',
        shapeFlow: '(2,)',
        numericExample: '[12, 2]',
        mathMeaning: 'Packages all partial derivatives into one vector pointing in steepest ascent.',
      },
    ],
  },
  'chain-rule': {
    topicId: 'chain-rule',
    callTitle: 'Backward Chain Rule Multiplication',
    libraryCall: 'dL_dyhat = (2 / N) * (y_hat - y); dL_dw = X.T @ dL_dyhat',
    inputsSummary: 'Scalar composition: y_hat = 3*w, L = (y_hat - 6)^2 at w = 1.',
    steps: [
      {
        stepNumber: 1,
        codeLine: 'y_hat = 3 * w',
        operation: 'Forward pass (cache input x=3)',
        shapeFlow: 'scalar -> scalar',
        numericExample: 'y_hat = 3 * 1 = 3',
        mathMeaning: 'Forward activation needed later for inner derivative.',
      },
      {
        stepNumber: 2,
        codeLine: 'dL_dyhat = 2 * (y_hat - 6)',
        operation: 'Outer loss derivative',
        shapeFlow: 'scalar -> scalar',
        numericExample: '2 * (3 - 6) = -6',
        mathMeaning: 'Sensitivity of loss to prediction error.',
      },
      {
        stepNumber: 3,
        codeLine: 'dL_dw = dL_dyhat * 3',
        operation: 'Chain outer * inner derivative',
        shapeFlow: 'scalar * scalar -> scalar',
        numericExample: '(-6) * 3 = -18',
        mathMeaning: 'Multiplying local slopes gives exact sensitivity of L with respect to w.',
      },
    ],
  },
  'matrix-mult-transpose': {
    topicId: 'matrix-mult-transpose',
    callTitle: 'Transpose Alignment for Batch Accumulation',
    libraryCall: 'grad = X.T @ err',
    inputsSummary: 'X: (4, 3) batch of 4 samples with 3 features; err: (4, 1).',
    steps: [
      {
        stepNumber: 1,
        codeLine: 'Xt = X.T',
        operation: 'Swap batch and feature axes',
        shapeFlow: '(4, 3) -> (3, 4)',
        numericExample: 'Rows are now the 3 features; columns are the 4 samples.',
        mathMeaning: 'Aligns the sample dimension N=4 as the inner dimension.',
      },
      {
        stepNumber: 2,
        codeLine: 'grad = Xt @ err',
        operation: 'Inner-dimension dot product',
        shapeFlow: '(3, 4) @ (4, 1) -> (3, 1)',
        numericExample: 'Produces 1 summed gradient per feature (3 total).',
        mathMeaning: 'Accumulates sample error contributions across the batch without Python loops.',
      },
    ],
  },
  'dot-product-projections': {
    topicId: 'dot-product-projections',
    callTitle: 'Orthogonal Projection onto Unit Axis',
    libraryCall: 'coord = x @ u_hat; x_proj = coord * u_hat',
    inputsSummary: 'x = [3, 4], unit axis u_hat = [0.6, 0.8].',
    steps: [
      {
        stepNumber: 1,
        codeLine: 'coord = x @ u_hat',
        operation: 'Scalar projection coordinate',
        shapeFlow: '(2,) @ (2,) -> scalar',
        numericExample: '3*0.6 + 4*0.8 = 1.8 + 3.2 = 5.0',
        mathMeaning: 'Measures how far x extends along unit direction u_hat.',
      },
      {
        stepNumber: 2,
        codeLine: 'x_proj = coord * u_hat',
        operation: 'Reconstructed projection vector',
        shapeFlow: 'scalar * (2,) -> (2,)',
        numericExample: '5.0 * [0.6, 0.8] = [3.0, 4.0]',
        mathMeaning: 'Maps the 1D compressed coordinate back into the original feature space.',
      },
    ],
  },
  'variance-covariance': {
    topicId: 'variance-covariance',
    callTitle: 'Sample Covariance Matrix Construction',
    libraryCall: 'X_c = X - X.mean(axis=0); Sigma = (X_c.T @ X_c) / (N - 1)',
    inputsSummary: 'N=3 samples, d=2 features.',
    steps: [
      {
        stepNumber: 1,
        codeLine: 'X_c = X - X.mean(axis=0)',
        operation: 'Center each feature column',
        shapeFlow: '(3, 2) - (2,) -> (3, 2)',
        numericExample: 'Subtracts column mean so each feature averages 0.',
        mathMeaning: 'Removes offset so products measure deviation from the mean.',
      },
      {
        stepNumber: 2,
        codeLine: 'Sigma = (X_c.T @ X_c) / (N - 1)',
        operation: 'Unbiased pairwise covariance',
        shapeFlow: '(2, 3) @ (3, 2) -> (2, 2)',
        numericExample: 'Divides by N - 1 = 2 (Bessel correction).',
        mathMeaning: 'Diagonal entries are variances; off-diagonals capture co-movement.',
      },
    ],
  },
  'eigen-basics': {
    topicId: 'eigen-basics',
    callTitle: 'Symmetric Eigendecomposition',
    libraryCall: 'vals, vecs = np.linalg.eigh(A)',
    inputsSummary: 'Symmetric matrix A = [[4, 0], [0, 1]].',
    steps: [
      {
        stepNumber: 1,
        codeLine: 'vals, vecs = np.linalg.eigh(A)',
        operation: 'Solve A v = lambda v',
        shapeFlow: '(2, 2) -> vals: (2,), vecs: (2, 2)',
        numericExample: 'vals = [1.0, 4.0], columns of vecs are [0, 1] and [1, 0]',
        mathMeaning: 'Eigenvectors keep their direction under A; eigenvalues give the stretch factor.',
      },
    ],
  },
  'log-probability': {
    topicId: 'log-probability',
    callTitle: 'Guarded Negative Log-Likelihood',
    libraryCall: 'nll = -np.log(p + 1e-12)',
    inputsSummary: 'Compare confident correct p=0.9 vs confident wrong p=0.01.',
    steps: [
      {
        stepNumber: 1,
        codeLine: 'p_safe = p + 1e-12',
        operation: 'Epsilon stability guard',
        shapeFlow: 'scalar -> scalar > 0',
        numericExample: 'Prevents log(0) = -inf NaN gradients.',
        mathMeaning: 'Keeps numerical evaluation finite even when probability underflows.',
      },
      {
        stepNumber: 2,
        codeLine: 'nll = -np.log(p_safe)',
        operation: 'Negative natural logarithm',
        shapeFlow: 'scalar -> scalar >= 0',
        numericExample: '-ln(0.9) = 0.105 vs -ln(0.01) = 4.605 (44x larger penalty)',
        mathMeaning: 'Penalizes low probability on the true class sharply.',
      },
    ],
  },
};
