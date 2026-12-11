import { FacultyMappingRow, LostSignalEvent } from '@/types/portal';

export const FACULTY_MAPPINGS: FacultyMappingRow[] = [
  {
    id: 'map-grad-slope',
    topicId: 'gradient-descent',
    category: 'Calculus',
    sem1Term: 'Partial Derivative / Directional Slope',
    sem1Latex: String.raw`\frac{\partial f}{\partial x}, \; \frac{\partial f}{\partial y}`,
    mlTerm: 'Weight Gradient Vector',
    mlLatex: String.raw`\nabla_{\mathbf{w}} \mathcal{L}(\mathbf{w})`,
    plainBridge:
      'Same multi-variable slope from foundational calculus — ML simply packages all partial derivatives with respect to every model weight into one NumPy array.',
    classroomExample:
      'Ask students: "If increasing weight w_2 raises MSE error, which sign should -alpha * dL/dw_2 have?"',
  },
  {
    id: 'map-chain-backprop',
    topicId: 'gradient-descent',
    category: 'Calculus',
    sem1Term: 'Composite Function Chain Rule',
    sem1Latex: String.raw`\frac{dy}{dx} = \frac{dy}{du}\cdot\frac{du}{dx}`,
    mlTerm: 'Backpropagation Error Signal',
    mlLatex: String.raw`\frac{\partial \mathcal{L}}{\partial \mathbf{w}} = \frac{\partial \mathcal{L}}{\partial \hat{y}} \cdot \frac{\partial \hat{y}}{\partial \mathbf{w}}`,
    plainBridge:
      'Backpropagation is literally foundational Chain Rule multiplied backward from the loss scalar to each parameter matrix, caching forward activations.',
    classroomExample:
      'Trace MSE loss L=(y_hat - y)^2 -> y_hat = Xw: outer derivative 2(y_hat - y)/N times inner derivative X^T.',
  },
  {
    id: 'map-transpose-align',
    topicId: 'gradient-descent',
    category: 'Linear Algebra',
    sem1Term: 'Matrix Transpose & Inner Dimension Match',
    sem1Latex: String.raw`A^T B, \; (m \times n)^T(m \times k) \to n \times k`,
    mlTerm: 'Batch Gradient Accumulation (X.T @ err)',
    mlLatex: String.raw`\mathbf{X}^T (\hat{\mathbf{y}} - \mathbf{y}) \in \mathbb{R}^{d \times 1}`,
    plainBridge:
      'Transposing the N×d feature matrix X into d×N sums every sample’s error contribution for each feature in one vectorized dot product.',
    classroomExample:
      'Write (100, 3).T @ (100, 1) -> (3, 1) on the board before calling np.dot so students see why .T is mandatory.',
  },
  {
    id: 'map-eigen-pca',
    topicId: 'eigenvalues-pca',
    category: 'Linear Algebra',
    sem1Term: 'Characteristic Equation & Eigenvectors',
    sem1Latex: String.raw`A\mathbf{v} = \lambda\mathbf{v}, \; \det(A - \lambda I) = 0`,
    mlTerm: 'Principal Components & Explained Variance',
    mlLatex: String.raw`\Sigma \mathbf{v}_k = \lambda_k \mathbf{v}_k`,
    plainBridge:
      'In foundational Linear Algebra, A is an abstract matrix. In PCA, A is the centered feature covariance matrix Sigma, so eigenvectors point along maximum data spread.',
    classroomExample:
      'Show a tilted 2D ellipse of height vs. weight points: v_1 runs along the spine, and lambda_1 is the spread along that spine.',
  },
  {
    id: 'map-proj-dot',
    topicId: 'eigenvalues-pca',
    category: 'Linear Algebra',
    sem1Term: 'Orthogonal Vector Projection',
    sem1Latex: String.raw`\text{proj}_{\mathbf{u}}(\mathbf{x}) = (\mathbf{x}\cdot\hat{\mathbf{u}})\hat{\mathbf{u}}`,
    mlTerm: 'Latent Feature Embedding / Compression',
    mlLatex: String.raw`\mathbf{Z} = \mathbf{X}_{\text{centered}} \mathbf{V}_k`,
    plainBridge:
      'Dimensionality reduction is just taking dot products of every data point against k unit eigenvectors to read off new compressed coordinates.',
    classroomExample:
      'Demo 64x64 face image (4096 dims) compressed to 32 eigenface weights via X @ V_32.',
  },
  {
    id: 'map-cov-var',
    topicId: 'eigenvalues-pca',
    category: 'Probability',
    sem1Term: 'Sample Variance & Covariance',
    sem1Latex: String.raw`\text{Cov}(X,Y) = \frac{1}{N-1}\sum (x_i-\bar{x})(y_i-\bar{y})`,
    mlTerm: 'Feature Covariance Matrix',
    mlLatex: String.raw`\Sigma = \frac{1}{N-1}\tilde{\mathbf{X}}^T \tilde{\mathbf{X}}`,
    plainBridge:
      'Mean-centering each column first turns X^T X / (N-1) into the exact pairwise covariance table across all features.',
    classroomExample:
      'Contrast diagonal entries (feature variances) with off-diagonals (redundant correlated features PCA removes).',
  },
  {
    id: 'map-softmax-exp',
    topicId: 'softmax-cross-entropy',
    category: 'Probability',
    sem1Term: 'Normalized Exponential & Log-Likelihood',
    sem1Latex: String.raw`\frac{e^{z_i}}{\sum_j e^{z_j}}, \; -\ln(p_y)`,
    mlTerm: 'Softmax Probabilities & Cross-Entropy Loss',
    mlLatex: String.raw`\mathcal{L}_{\text{CE}} = -\sum_c y_c \log \hat{p}_c`,
    plainBridge:
      'Exponentiating turns arbitrary real logits into positive weights; dividing by the sum makes them a valid distribution; -log penalizes low confidence on the true class.',
    classroomExample:
      'Compare true-class probability p=0.9 (-log=0.105) vs p=0.01 (-log=4.605) to show why log penalty explodes on confident errors.',
  },
];

export const SEEDED_LOST_SIGNALS: LostSignalEvent[] = [
  { id: 'seed-1', topicId: 'gradient-descent', stepId: 'chain-rule-step', symbol: 'X.T @ error', timestamp: '2026-12-08T09:10:00Z' },
  { id: 'seed-2', topicId: 'gradient-descent', stepId: 'chain-rule-step', symbol: 'X.T @ error', timestamp: '2026-12-08T09:15:00Z' },
  { id: 'seed-3', topicId: 'gradient-descent', stepId: 'chain-rule-step', symbol: 'X.T @ error', timestamp: '2026-12-08T09:22:00Z' },
  { id: 'seed-4', topicId: 'gradient-descent', stepId: 'chain-rule-step', symbol: 'X.T @ error', timestamp: '2026-12-08T09:30:00Z' },
  { id: 'seed-5', topicId: 'gradient-descent', stepId: 'lr-step', symbol: 'alpha * grad', timestamp: '2026-12-08T09:34:00Z' },
  { id: 'seed-6', topicId: 'gradient-descent', stepId: 'lr-step', symbol: 'alpha * grad', timestamp: '2026-12-08T09:40:00Z' },
  { id: 'seed-7', topicId: 'eigenvalues-pca', stepId: 'cov-step', symbol: 'X_c.T @ X_c / (N-1)', timestamp: '2026-12-08T10:05:00Z' },
  { id: 'seed-8', topicId: 'eigenvalues-pca', stepId: 'cov-step', symbol: 'X_c.T @ X_c / (N-1)', timestamp: '2026-12-08T10:12:00Z' },
  { id: 'seed-9', topicId: 'eigenvalues-pca', stepId: 'cov-step', symbol: 'X_c.T @ X_c / (N-1)', timestamp: '2026-12-08T10:19:00Z' },
  { id: 'seed-10', topicId: 'eigenvalues-pca', stepId: 'eig-sort-step', symbol: 'argsort(eigvals)[::-1]', timestamp: '2026-12-08T10:25:00Z' },
  { id: 'seed-11', topicId: 'eigenvalues-pca', stepId: 'proj-step', symbol: 'X_c @ V_k', timestamp: '2026-12-08T10:33:00Z' },
  { id: 'seed-12', topicId: 'softmax-cross-entropy', stepId: 'max-shift-step', symbol: 'z - max(z)', timestamp: '2026-12-08T11:02:00Z' },
  { id: 'seed-13', topicId: 'softmax-cross-entropy', stepId: 'ce-log-step', symbol: '-log(p_y)', timestamp: '2026-12-08T11:14:00Z' },
];
