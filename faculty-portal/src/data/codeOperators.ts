import { CodeOperatorHelp } from '@/types/portal';

export const CODE_OPERATOR_HELPERS: CodeOperatorHelp[] = [
  {
    token: 'np.linalg.eigh',
    signature: 'np.linalg.eigh(cov)',
    mathRule: 'Eigendecomposition optimized for real symmetric covariance matrices (guaranteed real eigenvalues and orthogonal eigenvectors).',
    latexRule: String.raw`\Sigma \mathbf{v}_i = \lambda_i \mathbf{v}_i`,
    shapeFlow: '(d, d) -> vals: (d,), vecs: (d, d)',
  },
  {
    token: 'np.argsort',
    signature: 'np.argsort(vals)[::-1]',
    mathRule: 'Returns indices sorting variance eigenvalues; [::-1] reverses ascending order so PC1 captures maximum variance first.',
    latexRule: String.raw`\lambda_1 \ge \lambda_2 \ge \dots \ge \lambda_d`,
    shapeFlow: '(d,) -> index permutation (d,)',
  },
  {
    token: '.mean',
    signature: 'X.mean(axis=0)',
    mathRule: 'Computes column-wise sample mean across all N rows so subtracting it centers the data cloud at the origin.',
    latexRule: String.raw`\mu_j = \frac{1}{N}\sum_{i=1}^N X_{ij}`,
    shapeFlow: '(N, d) -> (d,)',
  },
  {
    token: 'np.exp',
    signature: 'np.exp(z_shift)',
    mathRule: 'Maps every shifted real logit strictly into (0, 1] positive weights before normalization.',
    latexRule: String.raw`e^{z_k - \max(\mathbf{z})} \in (0, 1]`,
    shapeFlow: '(N, C) -> (N, C)',
  },
  {
    token: 'np.max',
    signature: 'np.max(z, axis=1, keepdims=True)',
    mathRule: 'Finds each row’s largest logit so subtracting it prevents exp() overflow without changing Softmax probabilities.',
    latexRule: String.raw`c_i = \max_j z_{ij}`,
    shapeFlow: '(N, C) -> (N, 1)',
  },
  {
    token: 'np.sum',
    signature: 'np.sum(arr, axis=1, keepdims=True)',
    mathRule: 'Sums class weights per row to form the normalization denominator Z so probabilities sum to 1.0.',
    latexRule: String.raw`\sum_{j=1}^C e^{z_j}`,
    shapeFlow: '(N, C) -> (N, 1)',
  },
  {
    token: 'np.log',
    signature: 'np.log(probs + 1e-12)',
    mathRule: 'Applies natural log to turn tiny probability products into stable sums; epsilon 1e-12 guards against log(0) = -inf.',
    latexRule: String.raw`-\ln(\hat{p}_y + \epsilon)`,
    shapeFlow: '(N, C) -> (N, C)',
  },
  {
    token: '.T',
    signature: 'X.T',
    mathRule: 'Matrix transpose swapping rows and columns so the batch dimension N becomes inner-aligned for dot-product accumulation.',
    latexRule: String.raw`(\mathbf{X}^T)_{ji} = \mathbf{X}_{ij}`,
    shapeFlow: '(N, d) -> (d, N)',
  },
  {
    token: '@',
    signature: 'A @ B',
    mathRule: 'Matrix multiplication taking dot products of rows of A with columns of B; inner dimensions must match.',
    latexRule: String.raw`(A B)_{ij} = \sum_k A_{ik} B_{kj}`,
    shapeFlow: '(m, n) @ (n, p) -> (m, p)',
  },
  {
    token: 'loss.backward()',
    signature: 'loss.backward()',
    mathRule: 'PyTorch autograd walks the cached forward graph in reverse using the Chain Rule, populating .grad on every weight tensor.',
    latexRule: String.raw`\frac{\partial \mathcal{L}}{\partial \mathbf{w}} = \frac{\partial \mathcal{L}}{\partial \hat{y}} \cdot \frac{\partial \hat{y}}{\partial \mathbf{w}}`,
    shapeFlow: 'scalar () -> fills w.grad (d, 1)',
  },
];
