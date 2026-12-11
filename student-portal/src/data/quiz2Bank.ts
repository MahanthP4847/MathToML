import { QuizQuestion, TopicId } from '@/types/portal';

export const QUIZ2_BANK: Record<TopicId, QuizQuestion[]> = {
  'partial-derivatives': [
    {
      id: 'pd-m2-1',
      topicId: 'partial-derivatives',
      conceptTag: 'Multivariable differentiation',
      prompt:
        'For L(w1, w2) = 2w1^3 - 3w1*w2^2 + w2^4, evaluate the partial derivative dL/dw1 at (w1 = 1, w2 = 2).',
      latexPrompt: String.raw`\frac{\partial}{\partial w_1}\left(2w_1^3 - 3w_1 w_2^2 + w_2^4\right)\Big|_{(1, 2)}`,
      options: ['18', '-6', '26', '-12'],
      correctIndex: 1,
      explanation:
        'Treating w2 = 2 as constant, d/dw1(2w1^3 - 3w1*w2^2 + w2^4) = 6w1^2 - 3w2^2 + 0. At (1, 2), this equals 6(1) - 3(4) = -6.',
    },
    {
      id: 'pd-m2-2',
      topicId: 'partial-derivatives',
      conceptTag: 'Gradient sign & descent direction',
      prompt:
        'During training with learning rate alpha > 0, if dL/dw_j < 0 at the current weights, how does w_j change in the update step?',
      latexPrompt: String.raw`w_j \leftarrow w_j - \alpha \frac{\partial \mathcal{L}}{\partial w_j}, \quad \frac{\partial \mathcal{L}}{\partial w_j} < 0`,
      options: [
        'w_j decreases because the derivative is negative',
        'w_j stays unchanged until all other partial derivatives become negative',
        'w_j increases because subtracting a negative slope moves downhill',
        'w_j flips sign to match the sign of the loss',
      ],
      correctIndex: 2,
      explanation:
        'A negative slope means loss drops as w_j grows. Subtracting alpha * (negative) adds a positive delta, increasing w_j.',
    },
    {
      id: 'pd-m2-3',
      topicId: 'partial-derivatives',
      conceptTag: 'Gradient vector shape',
      prompt:
        'In NumPy, X has shape (N, d) and learnable weights w have shape (d, 1). What shape must the gradient array grad_w of scalar loss L(w) have?',
      latexPrompt: String.raw`\mathbf{w} \in \mathbb{R}^{d \times 1} \implies \nabla_{\mathbf{w}}\mathcal{L} \in \; ?`,
      options: ['(d, 1)', '(N, 1)', '(N, d)', '(1, 1)'],
      correctIndex: 0,
      explanation:
        'A gradient stacks one partial derivative dL/dw_j per parameter in w, so grad_w always matches the exact shape of w: (d, 1).',
    },
    {
      id: 'pd-m2-4',
      topicId: 'partial-derivatives',
      conceptTag: 'Stationary points',
      prompt:
        'Given L(w1, w2) = (w1 - 4)^2 + 10(w2 + 1)^2, what is the gradient vector grad_w at (w1 = 4, w2 = -1)?',
      latexPrompt: String.raw`\nabla \mathcal{L}(4, -1) = \begin{bmatrix} 2(w_1 - 4) \\ 20(w_2 + 1) \end{bmatrix}_{(4, -1)}`,
      options: ['[8, -20]', '[2, 20]', '[-4, 1]', '[0, 0]'],
      correctIndex: 3,
      explanation:
        'At (4, -1), both partial derivatives 2(4 - 4) = 0 and 20(-1 + 1) = 0 vanish, marking the global minimum stationary point.',
    },
    {
      id: 'pd-m2-5',
      topicId: 'partial-derivatives',
      conceptTag: 'PyTorch autograd gradients',
      prompt:
        'In PyTorch, after calling loss.backward() on a scalar loss, where are the partial derivatives dL/dw stored for tensor w (requires_grad=True)?',
      latexPrompt: String.raw`\texttt{loss.backward()} \implies \frac{\partial \mathcal{L}}{\partial \mathbf{w}}`,
      options: [
        'Returned directly as the return value of loss.backward()',
        'Accumulated in w.grad with the same shape as w',
        'Stored inside loss.grad as a flattened 1D scalar list',
        'Overwritten directly into w.data without an optimizer step',
      ],
      correctIndex: 1,
      explanation:
        'PyTorch autograd accumulates partial derivatives into each leaf parameter’s .grad attribute (w.grad) matching w.shape.',
    },
  ],

  'chain-rule': [
    {
      id: 'cr-m2-1',
      topicId: 'chain-rule',
      conceptTag: 'Composite derivative evaluation',
      prompt:
        'Let f(u) = ln(u) and u(w) = 1 + e^(2w). Using the Chain Rule, what is df/dw at w = 0?',
      latexPrompt: String.raw`f(w) = \ln\!\left(1 + e^{2w}\right) \implies \frac{df}{dw}\Big|_{w=0}`,
      options: ['0.5', '2.0', '1.0', '0.0'],
      correctIndex: 2,
      explanation:
        'At w = 0, u = 1 + e^0 = 2. Outer df/du = 1/u = 1/2, inner du/dw = 2e^(2w) = 2. Multiplying gives (1/2) * 2 = 1.0.',
    },
    {
      id: 'cr-m2-2',
      topicId: 'chain-rule',
      conceptTag: 'Vanishing gradients',
      prompt:
        'Why can multiplying many sigmoid derivatives sigma(z)*(1 - sigma(z)) across a deep chain cause vanishing gradients?',
      latexPrompt: String.raw`\frac{\partial \mathcal{L}}{\partial w_1} = \frac{\partial \mathcal{L}}{\partial h_L}\prod_{k=1}^{L-1} \frac{\partial h_{k+1}}{\partial h_k}, \quad 0 < \sigma'(z) \le 0.25`,
      options: [
        'Repeatedly multiplying positive fractions <= 0.25 shrinks early-layer gradients exponentially toward 0',
        'The Chain Rule switches signs on every layer, canceling gradients to exact 0',
        'Sigmoid derivatives diverge to infinity when inputs exceed 1',
        'Matrix transpose drops early-layer rows during backward propagation',
      ],
      correctIndex: 0,
      explanation:
        'Because sigma’(z) peaks at 0.25 and nears 0 in saturated regions, chaining L layers multiplies factors <= 0.25, collapsing early gradients.',
    },
    {
      id: 'cr-m2-3',
      topicId: 'chain-rule',
      conceptTag: 'Computational graph differentiation',
      prompt:
        'In a computational graph with a = w * x, b = a + c, and L = b^2, what is the Chain Rule derivative dL/dw?',
      latexPrompt: String.raw`L = (wx + c)^2 \implies \frac{\partial L}{\partial w} = \frac{\partial L}{\partial b}\frac{\partial b}{\partial a}\frac{\partial a}{\partial w}`,
      options: ['2(wx + c)', '2w(wx + c)', '(wx + c)^2 * x', '2(wx + c) * x'],
      correctIndex: 3,
      explanation:
        'dL/db = 2b = 2(wx + c), db/da = 1, and da/dw = x. Multiplying along the path yields 2(wx + c) * 1 * x.',
    },
    {
      id: 'cr-m2-4',
      topicId: 'chain-rule',
      conceptTag: 'Forward activation caching & no_grad',
      prompt:
        'Why does wrapping PyTorch evaluation inside `with torch.no_grad():` substantially reduce GPU/RAM memory usage?',
      latexPrompt: String.raw`\texttt{torch.no\_grad()} \implies \text{skip caching } \frac{\partial h_k}{\partial w_k}`,
      options: [
        'It converts float32 weights into 1-bit integers during inference',
        'It avoids storing intermediate forward activations needed only to compute backward Chain Rule slopes',
        'It skips all matrix multiplications in linear layers',
        'It merges all layers into a single scalar constant',
      ],
      correctIndex: 1,
      explanation:
        'Backpropagation needs forward activations to evaluate local inner derivatives; disabling grad tracking frees PyTorch from retaining them.',
    },
    {
      id: 'cr-m2-5',
      topicId: 'chain-rule',
      conceptTag: 'Two-layer matrix chain rule',
      prompt:
        'For a 2-layer linear chain H = X @ W1 (shape N, h) and Y_hat = H @ W2 (shape N, 1) with upstream gradient dL_dYhat (N, 1), what is dL_dW1?',
      latexPrompt: String.raw`\mathbf{H} = \mathbf{X}\mathbf{W}_1, \; \hat{\mathbf{Y}} = \mathbf{H}\mathbf{W}_2 \implies \frac{\partial \mathcal{L}}{\partial \mathbf{W}_1} = \; ?`,
      options: [
        'X.T @ (dL_dYhat @ W2.T)',
        '(dL_dYhat @ W2) @ X',
        'W2.T @ (X @ dL_dYhat)',
        'H.T @ dL_dYhat',
      ],
      correctIndex: 0,
      explanation:
        'First propagate error back to H: dL_dH = dL_dYhat @ W2.T with shape (N, h). Then chain to W1: X.T @ dL_dH gives (d, N) @ (N, h) -> (d, h).',
    },
  ],

  'matrix-mult-transpose': [
    {
      id: 'mm-m2-1',
      topicId: 'matrix-mult-transpose',
      conceptTag: 'Transpose of matrix product',
      prompt:
        'For any conformable matrices A of shape (m, n) and B of shape (n, p), what does (A @ B).T equal?',
      latexPrompt: String.raw`(\mathbf{A}\mathbf{B})^T = \; ?`,
      options: ['A.T @ B.T', 'A @ B.T', 'B.T @ A.T', 'B @ A'],
      correctIndex: 2,
      explanation:
        'Transposing a matrix product reverses multiplication order: (p, n) @ (n, m) -> (p, m), matching (A @ B).T.',
    },
    {
      id: 'mm-m2-2',
      topicId: 'matrix-mult-transpose',
      conceptTag: 'Batched attention transpose',
      prompt:
        'In batched Transformer attention, queries Q and keys K both have shape (B, T, d_k). Which expression yields all pairwise token scores of shape (B, T, T)?',
      latexPrompt: String.raw`\mathbf{Q}, \mathbf{K} \in \mathbb{R}^{B \times T \times d_k} \implies \text{Scores} \in \mathbb{R}^{B \times T \times T}`,
      options: [
        'Q.T @ K',
        'Q @ K.transpose(-2, -1)',
        'K @ Q',
        'Q.reshape(B, d_k, T) @ K',
      ],
      correctIndex: 1,
      explanation:
        'Swapping the last two axes of K turns (B, T, d_k) into (B, d_k, T), so batched matmul produces (B, T, T).',
    },
    {
      id: 'mm-m2-3',
      topicId: 'matrix-mult-transpose',
      conceptTag: 'Broadcasting bias with matmul',
      prompt:
        'In `Y = X @ W + b` where X is (N, d), W is (d, k), and b is a 1D bias vector of shape (k,), how does NumPy broadcast b?',
      latexPrompt: String.raw`\mathbf{X}\mathbf{W} + \mathbf{b}, \quad \mathbf{X}\mathbf{W} \in \mathbb{R}^{N \times k}, \; \mathbf{b} \in \mathbb{R}^{k}`,
      options: [
        'Copies b across all N rows so every sample adds the same k-element bias',
        'Raises a ValueError because (N, k) and (k,) differ in rank',
        'Sums b across columns and adds a single scalar to every entry',
        'Transposes X @ W to (k, N) before adding b',
      ],
      correctIndex: 0,
      explanation:
        'NumPy aligns trailing axis k and broadcasts a 1D (k,) vector across the leading batch axis N.',
    },
    {
      id: 'mm-m2-4',
      topicId: 'matrix-mult-transpose',
      conceptTag: 'Associativity & FLOP optimization',
      prompt:
        'Given X (10000, 64), W1 (64, 16), and W2 (16, 4), why is `X @ (W1 @ W2)` much faster than `(X @ W1) @ W2` while giving the same result?',
      latexPrompt: String.raw`(\mathbf{X}\mathbf{W}_1)\mathbf{W}_2 = \mathbf{X}(\mathbf{W}_1\mathbf{W}_2)`,
      options: [
        'Matrix multiplication is commutative so W1 @ W2 eliminates X',
        'Parentheses change the mathematical output to a 1D vector',
        'W1 @ W2 avoids using floating-point arithmetic',
        'Grouping the small matrices (64, 16) @ (16, 4) first avoids creating an intermediate (10000, 16) matrix',
      ],
      correctIndex: 3,
      explanation:
        'Matrix multiplication is associative. Computing W1 @ W2 first collapses 16 to 4 before multiplying the 10,000 rows, cutting FLOPs ~4x.',
    },
    {
      id: 'mm-m2-5',
      topicId: 'matrix-mult-transpose',
      conceptTag: '1D vs 2D NumPy transpose',
      prompt:
        'What is the subtle trap when calling `.T` on a 1D NumPy array `v` of shape `(5,)` vs a 2D column array of shape `(5, 1)`?',
      latexPrompt: String.raw`\texttt{v.shape == (5,)} \implies \texttt{v.T.shape} = \; ?`,
      options: [
        'v.T converts a (5,) array into a (1, 5) row matrix',
        'v.T raises a DimensionError on 1D arrays',
        'v.T is a no-op on 1D arrays and still has shape (5,), unlike (5, 1).T -> (1, 5)',
        'v.T turns (5,) into a scalar float',
      ],
      correctIndex: 2,
      explanation:
        'Transpose reverses axes; a 1D array has only one axis, so v.T leaves shape (5,) unchanged. Use v[:, None] or reshape(-1, 1) when column orientation matters.',
    },
  ],

  'dot-product-projections': [
    {
      id: 'dp-m2-1',
      topicId: 'dot-product-projections',
      conceptTag: 'Unit vector projection length',
      prompt:
        'Given vector x = [6, -2] and unit direction u = [0.6, 0.8], what is the scalar projection coordinate z = x · u?',
      latexPrompt: String.raw`z = \begin{bmatrix} 6 \\ -2 \end{bmatrix} \cdot \begin{bmatrix} 0.6 \\ 0.8 \end{bmatrix}`,
      options: ['5.2', '2.0', '3.6', '-2.0'],
      correctIndex: 1,
      explanation:
        'Compute elementwise products and sum: 6 * 0.6 + (-2) * 0.8 = 3.6 - 1.6 = 2.0. Notice 0.6^2 + 0.8^2 = 1 so u is unit length.',
    },
    {
      id: 'dp-m2-2',
      topicId: 'dot-product-projections',
      conceptTag: 'Orthogonal residual decomposition',
      prompt:
        'When projecting x onto unit vector u via p = (x · u) * u, what is the geometric relationship between residual r = x - p and direction u?',
      latexPrompt: String.raw`\mathbf{r} = \mathbf{x} - (\mathbf{x}\cdot\hat{\mathbf{u}})\hat{\mathbf{u}} \implies \mathbf{r} \cdot \hat{\mathbf{u}} = \; ?`,
      options: [
        'r is orthogonal (perpendicular) to u, so r · u = 0',
        'r is parallel to u with twice its length',
        'r always has unit norm ||r|| = 1',
        'r equals the negative of projection p',
      ],
      correctIndex: 0,
      explanation:
        'Subtracting the u-component removes all alignment along u: r · u = (x · u) - (x · u)(u · u) = 0.',
    },
    {
      id: 'dp-m2-3',
      topicId: 'dot-product-projections',
      conceptTag: 'Cosine similarity scale invariance',
      prompt:
        'How does cosine similarity cos(theta) = (a · b) / (||a|| ||b||) change if vector `a` is scaled to `5 * a`?',
      latexPrompt: String.raw`\frac{(5\mathbf{a})\cdot\mathbf{b}}{\|5\mathbf{a}\|\|\mathbf{b}\|} = \; ?`,
      options: [
        'It becomes 5 times larger',
        'It shrinks by a factor of 1/5',
        'It stays identical because positive scaling cancels in numerator and denominator',
        'It flips sign if ||a|| > 1',
      ],
      correctIndex: 2,
      explanation:
        'Positive scaling factors out of both a · b and ||a||, leaving angle alignment unchanged.',
    },
    {
      id: 'dp-m2-4',
      topicId: 'dot-product-projections',
      conceptTag: 'Vectorized embedding search',
      prompt:
        'If matrix E (N, d) stores N unit-normalized document embeddings and q (d,) is a query embedding, what does `scores = E @ q` compute?',
      latexPrompt: String.raw`\mathbf{E} \in \mathbb{R}^{N \times d}, \; \|\mathbf{e}_i\|=1 \implies (\mathbf{E}\mathbf{q})_i = \; ?`,
      options: [
        'The Euclidean distance squared between q and each row',
        'The covariance matrix across all d embedding features',
        'A single scalar average across all N documents',
        'The dot product alignment (||q|| cos theta_i) of q with every document simultaneously',
      ],
      correctIndex: 3,
      explanation:
        'Each row i of E @ q computes e_i · q = ||q|| cos(theta_i), ranking all N documents in one vectorized operation.',
    },
    {
      id: 'dp-m2-5',
      topicId: 'dot-product-projections',
      conceptTag: 'Orthogonality & zero covariance',
      prompt:
        'Suppose two mean-centered feature columns a and b in R^N satisfy a · b = 0. What is their sample covariance?',
      latexPrompt: String.raw`\tilde{\mathbf{a}} \cdot \tilde{\mathbf{b}} = 0 \implies \text{Cov}(a, b) = \frac{\tilde{\mathbf{a}}^T \tilde{\mathbf{b}}}{N - 1} = \; ?`,
      options: ['1', '0', '-1', 'N - 1'],
      correctIndex: 1,
      explanation:
        'Sample covariance of centered columns is literally their dot product divided by (N - 1), so orthogonal centered features have zero covariance.',
    },
  ],

  'variance-covariance': [
    {
      id: 'vc-m2-1',
      topicId: 'variance-covariance',
      conceptTag: 'Linear scaling of covariance',
      prompt:
        'For mean-centered features where x2 = -3 * x1 and Var(x1) = 4, what are Cov(x1, x2) and Var(x2)?',
      latexPrompt: String.raw`x_2 = -3x_1, \; \text{Var}(x_1) = 4 \implies \text{Cov}(x_1, x_2), \; \text{Var}(x_2)`,
      options: [
        'Cov = 12, Var(x2) = 12',
        'Cov = -12, Var(x2) = -36',
        'Cov = -12, Var(x2) = 36',
        'Cov = 4, Var(x2) = 9',
      ],
      correctIndex: 2,
      explanation:
        'Cov(x1, -3x1) = -3 * Var(x1) = -12, while Var(-3x1) = (-3)^2 * Var(x1) = 9 * 4 = 36 (variance is always non-negative).',
    },
    {
      id: 'vc-m2-2',
      topicId: 'variance-covariance',
      conceptTag: 'Bessel correction (N - 1)',
      prompt:
        'Why does sample covariance divide X_c.T @ X_c by (N - 1) instead of N by default in `np.cov(X, rowvar=False)`?',
      latexPrompt: String.raw`\Sigma = \frac{1}{N - 1}\tilde{\mathbf{X}}^T \tilde{\mathbf{X}}`,
      options: [
        'Dividing by N - 1 corrects downward bias from estimating the sample mean from the same N points',
        'Dividing by N causes complex eigenvalues in NumPy',
        'Dividing by N - 1 forces all off-diagonal covariances to zero',
        'Because N is always odd in tabular datasets',
      ],
      correctIndex: 0,
      explanation:
        'Using the sample mean consumes 1 degree of freedom; dividing by N - 1 (Bessel’s correction) gives an unbiased estimator of true covariance.',
    },
    {
      id: 'vc-m2-3',
      topicId: 'variance-covariance',
      conceptTag: 'Total variance & matrix trace',
      prompt:
        'What does the trace of the covariance matrix (sum of its diagonal entries) represent?',
      latexPrompt: String.raw`\text{tr}(\Sigma) = \sum_{j=1}^d \Sigma_{jj} = \sum_{j=1}^d \lambda_j`,
      options: [
        'The correlation between the first and last feature',
        'The determinant volume of the dataset',
        'The average prediction error of linear regression',
        'Total variance summed across all features (which also equals the sum of all eigenvalues)',
      ],
      correctIndex: 3,
      explanation:
        'Diagonal entries are individual feature variances, so tr(Sigma) is total variance; orthogonal rotation in PCA preserves trace = sum of eigenvalues.',
    },
    {
      id: 'vc-m2-4',
      topicId: 'variance-covariance',
      conceptTag: 'Rank deficiency & zero eigenvalues',
      prompt:
        'Suppose centered X_c has shape (50, 8) and 3 columns are exact linear combinations of the other 5. What is true about Sigma = (X_c.T @ X_c)/49?',
      latexPrompt: String.raw`\text{rank}(\tilde{\mathbf{X}}) = 5 < d = 8 \implies \Sigma \in \mathbb{R}^{8 \times 8}`,
      options: [
        'Sigma shrinks to shape (5, 5)',
        'Sigma is 8x8 symmetric positive semi-definite with at least 3 zero eigenvalues',
        'Sigma has negative diagonal variances on those 3 columns',
        'X_c.T @ X_c raises a singular matrix error',
      ],
      correctIndex: 1,
      explanation:
        'Redundant linear combinations create null-space directions with zero spread, yielding 3 zero eigenvalues while Sigma stays 8x8 PSD.',
    },
    {
      id: 'vc-m2-5',
      topicId: 'variance-covariance',
      conceptTag: 'Standardization to correlation matrix',
      prompt:
        'If you standardize every column to mean 0 and standard deviation 1 before computing (Z.T @ Z) / (N - 1), what matrix do you obtain?',
      latexPrompt: String.raw`\mathbf{Z}_{:,j} = \frac{\mathbf{X}_{:,j} - \mu_j}{\sigma_j} \implies \frac{1}{N-1}\mathbf{Z}^T\mathbf{Z} = \; ?`,
      options: [
        'The Pearson correlation matrix with 1.0 on the diagonal and entries in [-1, 1]',
        'The identity matrix I_d regardless of feature relationships',
        'The inverse covariance (precision) matrix',
        'A diagonal matrix of sample means',
      ],
      correctIndex: 0,
      explanation:
        'Dividing covariance by sigma_i * sigma_j yields Pearson correlation; every feature has variance 1.0 with itself.',
    },
  ],

  'eigen-basics': [
    {
      id: 'eb-m2-1',
      topicId: 'eigen-basics',
      conceptTag: 'Eigenvalue trace & orthogonal eigenvector',
      prompt:
        'Matrix A = [[3, 1], [1, 3]] has eigenvector v1 = [1, 1] with eigenvalue lambda1 = 4. Using tr(A) = lambda1 + lambda2, what are lambda2 and v2?',
      latexPrompt: String.raw`A = \begin{bmatrix} 3 & 1 \\ 1 & 3 \end{bmatrix}, \quad \lambda_1 = 4, \; \mathbf{v}_1 = \begin{bmatrix}1\\1\end{bmatrix}`,
      options: [
        'lambda2 = 4, v2 = [1, 0]',
        'lambda2 = 2, v2 = [1, -1]',
        'lambda2 = -1, v2 = [0, 1]',
        'lambda2 = 6, v2 = [-1, -1]',
      ],
      correctIndex: 1,
      explanation:
        'tr(A) = 3 + 3 = 6 = 4 + lambda2, so lambda2 = 2. Since A is symmetric, v2 is orthogonal to [1, 1], giving [1, -1]: A[1, -1] = [2, -2] = 2[1, -1].',
    },
    {
      id: 'eb-m2-2',
      topicId: 'eigen-basics',
      conceptTag: 'Spectral power of symmetric matrix',
      prompt:
        'If symmetric matrix Sigma has eigendecomposition Q Lambda Q^T, what is Sigma^2?',
      latexPrompt: String.raw`\Sigma = \mathbf{Q}\Lambda \mathbf{Q}^T \implies \Sigma^2 = \; ?`,
      options: [
        'Q^2 Lambda Q',
        'Q (2 * Lambda) Q^T',
        'Q Lambda^2 Q^T (same eigenvectors, squared eigenvalues)',
        'Lambda Q^T Q',
      ],
      correctIndex: 2,
      explanation:
        'Because Q is orthonormal (Q^T Q = I), Sigma^2 = Q Lambda (Q^T Q) Lambda Q^T = Q Lambda^2 Q^T.',
    },
    {
      id: 'eb-m2-3',
      topicId: 'eigen-basics',
      conceptTag: 'Positive definiteness & invertibility',
      prompt:
        'What does it guarantee if every eigenvalue of a symmetric matrix Sigma is strictly positive (lambda_i > 0)?',
      latexPrompt: String.raw`\forall i, \; \lambda_i > 0 \implies \det(\Sigma) = \prod_i \lambda_i > 0`,
      options: [
        'Sigma is positive definite and invertible with no collapsed dimensions',
        'All entries inside Sigma are strictly positive numbers',
        'Sigma equals a diagonal matrix with zero off-diagonals',
        'All eigenvectors point along the standard coordinate axes',
      ],
      correctIndex: 0,
      explanation:
        'Determinant equals the product of eigenvalues; all lambda_i > 0 implies det(Sigma) > 0, so Sigma is invertible and positive definite.',
    },
    {
      id: 'eb-m2-4',
      topicId: 'eigen-basics',
      conceptTag: 'NumPy eigh column layout',
      prompt:
        'After calling `vals, vecs = np.linalg.eigh(cov)` on a (d, d) covariance matrix, how do you access the eigenvector corresponding to the largest eigenvalue?',
      latexPrompt: String.raw`\texttt{vals, vecs = np.linalg.eigh(cov)} \implies \mathbf{v}_{\max} = \; ?`,
      options: [
        'vecs[0, :] (first row)',
        'vecs[:, 0] (first column)',
        'vecs[-1, :] (last row)',
        'vecs[:, -1] (last column, since eigh returns eigenvalues ascending)',
      ],
      correctIndex: 3,
      explanation:
        'np.linalg.eigh stores eigenvectors as columns vecs[:, i] and sorts eigenvalues in ascending order, so the largest is at index -1.',
    },
    {
      id: 'eb-m2-5',
      topicId: 'eigen-basics',
      conceptTag: 'Symmetric eigh vs general eig',
      prompt:
        'Why can `np.linalg.eig(cov)` return tiny imaginary parts like `1e-17j` on a real covariance matrix whereas `np.linalg.eigh(cov)` never does?',
      latexPrompt: String.raw`\Sigma = \Sigma^T \implies \lambda_i \in \mathbb{R}`,
      options: [
        'eig automatically computes complex Fourier transforms',
        'eig uses a general non-symmetric solver subject to floating-point rounding, while eigh enforces symmetry',
        'eigh discards negative eigenvalues by taking absolute values',
        'eig divides by N instead of N - 1',
      ],
      correctIndex: 1,
      explanation:
        'General eig allows complex eigenvalues and can leak 1e-17j floating-point noise; eigh exploits symmetry to guarantee real eigenvalues and orthonormal columns.',
    },
  ],

  'log-probability': [
    {
      id: 'lp-m2-1',
      topicId: 'log-probability',
      conceptTag: 'Joint negative log-likelihood',
      prompt:
        'For two independent predictions with true-class probabilities p1 = 0.5 and p2 = 0.25, what is the total negative log-likelihood -ln(p1 * p2)?',
      latexPrompt: String.raw`-\ln(0.5 \times 0.25) = -\ln(0.5) - \ln(0.25)`,
      options: ['ln(2)', 'ln(0.75)', 'ln(8) ≈ 2.079', '1 / 8 = 0.125'],
      correctIndex: 2,
      explanation:
        'p1 * p2 = 1/8, so -ln(1/8) = ln(8) = ln(2) + ln(4) ≈ 2.079.',
    },
    {
      id: 'lp-m2-2',
      topicId: 'log-probability',
      conceptTag: 'Monotonic invariance of MLE',
      prompt:
        'Why does maximizing log-likelihood sum_i ln(p_i) yield the exact same optimal parameters theta* as maximizing raw likelihood prod_i p_i?',
      latexPrompt: String.raw`\arg\max_\theta \prod_i p_i(\theta) = \arg\max_\theta \sum_i \ln p_i(\theta)`,
      options: [
        'ln(x) is strictly monotonically increasing on (0, inf), so it preserves the location of maxima',
        'Logarithm makes all probabilities sum to 1',
        'Taking ln sets all second derivatives to zero',
        'Logarithm turns non-convex losses into linear functions',
      ],
      correctIndex: 0,
      explanation:
        'Any strictly increasing transform preserves argmax order while converting numerically unstable products into well-conditioned sums.',
    },
    {
      id: 'lp-m2-3',
      topicId: 'log-probability',
      conceptTag: 'Uniform baseline cross-entropy',
      prompt:
        'If a 10-class classifier outputs a uniform distribution p_k = 0.1 for every class, what is its cross-entropy loss on any sample?',
      latexPrompt: String.raw`\mathcal{L}_{\text{uniform}} = -\ln\!\left(\frac{1}{10}\right)`,
      options: ['0.10', '1.00', '0.90', 'ln(10) ≈ 2.303'],
      correctIndex: 3,
      explanation:
        'Cross-entropy of a uniform 10-class guess is -ln(0.1) = ln(10) ≈ 2.303; seeing loss near ln(K) signals an untrained random baseline.',
    },
    {
      id: 'lp-m2-4',
      topicId: 'log-probability',
      conceptTag: 'Cross-entropy vs MSE gradient',
      prompt:
        'For binary sigmoid prediction p = sigma(z) when true label y = 1 and model is confidently wrong (p = 0.001), why does Cross-Entropy train much faster than MSE (p - y)^2?',
      latexPrompt: String.raw`\frac{\partial \mathcal{L}_{\text{BCE}}}{\partial z} = p - y \quad \text{vs.} \quad \frac{\partial \mathcal{L}_{\text{MSE}}}{\partial z} = 2(p - y)p(1 - p)`,
      options: [
        'Cross-Entropy skips the backward pass on wrong examples',
        'Cross-Entropy’s -1/p derivative cancels the tiny sigmoid slope p(1 - p), avoiding gradient saturation',
        'MSE cannot be differentiated with respect to z',
        'Cross-Entropy forces p to jump directly to 1.0 in one step',
      ],
      correctIndex: 1,
      explanation:
        'When p = 0.001, sigmoid’s derivative p(1-p) ≈ 0.001 stalls MSE; BCE cancels p in the denominator leaving a strong gradient p - 1 = -0.999.',
    },
    {
      id: 'lp-m2-5',
      topicId: 'log-probability',
      conceptTag: 'Log-Sum-Exp stability identity',
      prompt:
        'In the numerically stable Log-Sum-Exp formula `M + log(sum(exp(z - M)))` with M = max(z), why must `M` be added back outside the log?',
      latexPrompt: String.raw`\ln\!\left(\sum_j e^{z_j}\right) = M + \ln\!\left(\sum_j e^{z_j - M}\right)`,
      options: [
        'To ensure the output is always positive',
        'To convert natural log into base-10 log',
        'Because subtracting M inside exp factored out e^M, whose logarithm is +M',
        'To clamp probabilities above 1e-12',
      ],
      correctIndex: 2,
      explanation:
        'sum_j exp(z_j) = e^M * sum_j exp(z_j - M); taking ln gives ln(e^M) + ln(sum_j exp(z_j - M)) = M + logsumexp(z - M).',
    },
  ],

  'gradient-descent': [
    {
      id: 'gd-m2-1',
      topicId: 'gradient-descent',
      conceptTag: 'Learning rate stability bound',
      prompt:
        'For 1D quadratic L(w) = 5(w - 2)^2 with gradient 10(w - 2), which range of learning rates alpha guarantees convergence for w <- w - alpha * 10(w - 2)?',
      latexPrompt: String.raw`w_{t+1} - 2 = (1 - 10\alpha)(w_t - 2), \quad |1 - 10\alpha| < 1`,
      options: [
        'alpha > 0.2',
        '0 < alpha < 0.2',
        '0.2 < alpha < 1.0',
        'Any positive alpha converges for quadratics',
      ],
      correctIndex: 1,
      explanation:
        'Contraction requires |1 - 10*alpha| < 1, i.e., -1 < 1 - 10*alpha < 1 -> 0 < alpha < 2/10 = 0.2. Above 0.2, steps diverge.',
    },
    {
      id: 'gd-m2-2',
      topicId: 'gradient-descent',
      conceptTag: 'Mini-batch SGD efficiency',
      prompt:
        'Why does Mini-Batch SGD (batch size 64) usually reduce loss much faster per second than Full-Batch GD on 50,000 samples?',
      latexPrompt: String.raw`\mathbf{w} \leftarrow \mathbf{w} - \alpha \nabla_{\mathbf{w}}\mathcal{L}_{\mathcal{B}}, \quad |\mathcal{B}| = 64 \ll 50000`,
      options: [
        'It performs ~781 weight updates per epoch using cheap 64-row matmuls instead of waiting for 50,000 rows per step',
        'Mini-batch gradients have zero variance',
        'Full-batch GD cannot compute X.T @ err',
        'Mini-batch SGD never requires a learning rate',
      ],
      correctIndex: 0,
      explanation:
        'Early in training, noisy 64-sample gradients already point roughly downhill, allowing hundreds of parameter updates in the time of one full pass.',
    },
    {
      id: 'gd-m2-3',
      topicId: 'gradient-descent',
      conceptTag: 'Feature scaling & ill-conditioning',
      prompt:
        'When feature x1 ranges in [0, 1] and x2 ranges in [0, 10000], how does unscaled Gradient Descent behave on the elongated MSE valley?',
      latexPrompt: String.raw`\kappa(\mathbf{X}^T\mathbf{X}) = \frac{\lambda_{\max}}{\lambda_{\min}} \gg 1`,
      options: [
        'It converges in a single step along both axes',
        'It automatically normalizes x2 during X.T @ err',
        'It ignores x1 completely because its variance is smaller',
        'It zig-zags violently across the steep w2 direction while crawling slowly along w1',
      ],
      correctIndex: 3,
      explanation:
        'Large feature scale disparities stretch the loss contours into a narrow ravine, forcing small learning rates that creep along the flat axis.',
    },
    {
      id: 'gd-m2-4',
      topicId: 'gradient-descent',
      conceptTag: 'PyTorch optimizer lifecycle',
      prompt:
        'In a PyTorch loop, what happens if a developer accidentally calls `optimizer.zero_grad()` AFTER `loss.backward()` and BEFORE `optimizer.step()`?',
      latexPrompt: String.raw`\texttt{loss.backward()} \to \texttt{optimizer.zero\_grad()} \to \texttt{optimizer.step()}`,
      options: [
        'Training runs twice as fast with momentum',
        'PyTorch throws a shape mismatch error',
        'All gradients are wiped to zero right before step(), so weights never update',
        'The loss becomes negative log-likelihood automatically',
      ],
      correctIndex: 2,
      explanation:
        'optimizer.step() reads param.grad to update weights. Zeroing gradients between backward() and step() erases the computed slopes before they are applied.',
    },
    {
      id: 'gd-m2-5',
      topicId: 'gradient-descent',
      conceptTag: 'Momentum dynamics',
      prompt:
        'In SGD with Momentum (v_t = beta * v_{t-1} + g_t; w <- w - alpha * v_t), what effect does momentum have across consecutive steps?',
      latexPrompt: String.raw`\mathbf{v}_t = \beta \mathbf{v}_{t-1} + \nabla\mathcal{L}(\mathbf{w}_t), \quad \mathbf{w}_{t+1} = \mathbf{w}_t - \alpha \mathbf{v}_t`,
      options: [
        'Amplifies velocity along consistent downhill directions while damping opposing zig-zag oscillations',
        'Resets weights to zero whenever gradient norm shrinks',
        'Replaces the gradient with the Hessian inverse',
        'Guarantees zero training loss in 1 epoch',
      ],
      correctIndex: 0,
      explanation:
        'Exponential averaging reinforces persistent gradient components and cancels alternating back-and-forth oscillations.',
    },
  ],

  'eigenvalues-pca': [
    {
      id: 'pca-m2-1',
      topicId: 'eigenvalues-pca',
      conceptTag: 'PCA inverse reconstruction',
      prompt:
        'After compressing centered data (N, 10) via Z = X_c @ V_k where V_k has shape (10, 3), how do you reconstruct approximate 10D samples X_hat?',
      latexPrompt: String.raw`\mathbf{Z} = (\mathbf{X} - \boldsymbol{\mu})\mathbf{V}_k \implies \hat{\mathbf{X}} = \; ?`,
      options: [
        'Z @ V_k - X.mean(axis=0)',
        'Z @ V_k.T + X.mean(axis=0)',
        'V_k @ Z.T',
        'Z @ np.linalg.inv(cov)',
      ],
      correctIndex: 1,
      explanation:
        'Because V_k has orthonormal columns, V_k.T maps (N, 3) back to (N, 10), and adding back the stored training mean restores original coordinates.',
    },
    {
      id: 'pca-m2-2',
      topicId: 'eigenvalues-pca',
      conceptTag: 'Explained variance threshold',
      prompt:
        'A 4D covariance matrix has sorted eigenvalues [5.0, 3.0, 1.5, 0.5]. What is the minimum k needed to retain at least 80% of total variance?',
      latexPrompt: String.raw`\frac{\sum_{i=1}^k \lambda_i}{\sum_{j=1}^4 \lambda_j} \ge 0.80, \quad \boldsymbol{\lambda} = [5.0, 3.0, 1.5, 0.5]`,
      options: ['k = 1', 'k = 3', 'k = 2', 'k = 4'],
      correctIndex: 2,
      explanation:
        'Total variance = 5.0 + 3.0 + 1.5 + 0.5 = 10.0. Top 1 explains 50%; top 2 explain (5.0 + 3.0) / 10.0 = 80%, meeting the 80% threshold.',
    },
    {
      id: 'pca-m2-3',
      topicId: 'eigenvalues-pca',
      conceptTag: 'Train/test PCA hygiene',
      prompt:
        'When transforming an unseen test set X_test with a fitted PCA model, which mean and eigenvectors must be applied?',
      latexPrompt: String.raw`\mathbf{Z}_{\text{test}} = (\mathbf{X}_{\text{test}} - \boldsymbol{\mu}_{\text{train}})\mathbf{V}_{k,\text{train}}`,
      options: [
        'Subtract the training mean mu_train and project with V_k from training data',
        'Compute a brand-new mean and new eigenvectors on X_test alone',
        'Skip mean subtraction on X_test and multiply directly by V_k',
        'Sort X_test columns descending before projecting',
      ],
      correctIndex: 0,
      explanation:
        'Using X_test’s own mean or eigenvectors leaks test statistics and projects test points onto different coordinate axes than the model was trained on.',
    },
    {
      id: 'pca-m2-4',
      topicId: 'eigenvalues-pca',
      conceptTag: 'Uncorrelated latent covariance',
      prompt:
        'For projected coordinates Z = X_c @ V_k (shape N, k), what does the k x k covariance matrix of Z look like?',
      latexPrompt: String.raw`\Sigma_Z = \frac{1}{N-1}\mathbf{Z}^T\mathbf{Z} = \mathbf{V}_k^T \Sigma \mathbf{V}_k = \; ?`,
      options: [
        'A dense matrix full of equal off-diagonal correlations',
        'The k x k identity matrix with 1s on the diagonal',
        'An all-zero matrix',
        'A diagonal matrix diag(lambda_1, ..., lambda_k) with zero off-diagonal covariances',
      ],
      correctIndex: 3,
      explanation:
        'PCA eigenvectors diagonalize Sigma: each projected component has variance lambda_i and zero covariance with every other component.',
    },
    {
      id: 'pca-m2-5',
      topicId: 'eigenvalues-pca',
      conceptTag: 'SVD equivalence for wide data',
      prompt:
        'For N = 50 samples with d = 2,000 features, building a (2000, 2000) covariance matrix is costly. Which decomposition yields the exact same PCA axes directly from X_c?',
      latexPrompt: String.raw`\tilde{\mathbf{X}} = \mathbf{U}\mathbf{S}\mathbf{V}^T \implies \tilde{\mathbf{X}}^T\tilde{\mathbf{X}} = \mathbf{V}\mathbf{S}^2\mathbf{V}^T`,
      options: [
        'LU decomposition of X_c',
        'Economy SVD of X_c, where rows of V^T are principal axes and lambda_i = S_i^2 / (N - 1)',
        'Cholesky decomposition of X_c',
        'Elementwise square root of X_c',
      ],
      correctIndex: 1,
      explanation:
        'Right singular vectors V of centered X_c equal the eigenvectors of X_c.T @ X_c without forming the d x d matrix, avoiding O(d^3) cost.',
    },
  ],

  'softmax-cross-entropy': [
    {
      id: 'sm-m2-1',
      topicId: 'softmax-cross-entropy',
      conceptTag: 'Uniform logit probability & loss',
      prompt:
        'Given 3-class logits z = [1.0, 1.0, 1.0], what are the Softmax probabilities and Cross-Entropy loss for any true class?',
      latexPrompt: String.raw`\mathbf{z} = [1, 1, 1] \implies \hat{\mathbf{p}} = \text{softmax}(\mathbf{z}), \; \mathcal{L} = -\ln(\hat{p}_y)`,
      options: [
        'p = [1, 0, 0], loss = 0',
        'p = [0.5, 0.25, 0.25], loss = ln(2)',
        'p = [1/3, 1/3, 1/3], loss = ln(3) ≈ 1.099',
        'p = [e, e, e], loss = 1.0',
      ],
      correctIndex: 2,
      explanation:
        'Equal logits yield equal exponentials, normalizing to 1/3 each. Negative log of 1/3 is ln(3) ≈ 1.099.',
    },
    {
      id: 'sm-m2-2',
      topicId: 'softmax-cross-entropy',
      conceptTag: 'Temperature scaling',
      prompt:
        'In temperature-scaled Softmax `softmax(z / T)`, what happens to the probability distribution as temperature T becomes very small (e.g., T = 0.1)?',
      latexPrompt: String.raw`\hat{p}_k(T) = \frac{e^{z_k / T}}{\sum_j e^{z_j / T}}, \quad T \to 0^+`,
      options: [
        'It sharpens into a near one-hot spike concentrating mass on the largest logit',
        'It flattens toward a uniform distribution 1/K',
        'Probabilities become negative for negative logits',
        'Cross-entropy gradient disappears everywhere',
      ],
      correctIndex: 0,
      explanation:
        'Dividing by small T magnifies differences between logits before exponentiating, pushing the maximum logit toward probability 1.',
    },
    {
      id: 'sm-m2-3',
      topicId: 'softmax-cross-entropy',
      conceptTag: 'Shift invariance of Softmax',
      prompt:
        'If you add +50 to every logit in vector z (z_new = z + 50), how do the resulting Softmax probabilities change?',
      latexPrompt: String.raw`\text{softmax}(\mathbf{z} + c\mathbf{1}) = \; ?`,
      options: [
        'All probabilities shift upward by 50',
        'The largest class probability increases toward 1.0',
        'Every probability scales by e^50',
        'They remain completely unchanged in exact arithmetic (shift-invariant)',
      ],
      correctIndex: 3,
      explanation:
        'Factoring e^50 out of both numerator and denominator cancels completely, leaving probabilities invariant to constant shifts.',
    },
    {
      id: 'sm-m2-4',
      topicId: 'softmax-cross-entropy',
      conceptTag: 'Combined Softmax-CE logit gradient',
      prompt:
        'Suppose Softmax outputs p = [0.84, 0.11, 0.05] for a single sample whose true class is index 1 (y_onehot = [0, 1, 0]). What is dL/dz?',
      latexPrompt: String.raw`\frac{\partial \mathcal{L}}{\partial \mathbf{z}} = \hat{\mathbf{p}} - \mathbf{y}_{\text{onehot}}`,
      options: [
        '[-0.84, 0.89, -0.05]',
        '[0.84, -0.89, 0.05]',
        '[0.16, 0.89, 0.95]',
        '[-0.11, -0.11, -0.11]',
      ],
      correctIndex: 1,
      explanation:
        'p - y_onehot = [0.84 - 0, 0.11 - 1, 0.05 - 0] = [0.84, -0.89, 0.05]. Stepping opposite (-grad) lowers wrong logits 0 & 2 and raises logit 1.',
    },
    {
      id: 'sm-m2-5',
      topicId: 'softmax-cross-entropy',
      conceptTag: 'PyTorch F.cross_entropy pitfall',
      prompt:
        'Why is passing `torch.softmax(logits, dim=-1)` into `F.cross_entropy(preds, targets)` a bug in PyTorch?',
      latexPrompt: String.raw`\texttt{F.cross\_entropy} \equiv \texttt{NLLLoss}(\texttt{log\_softmax}(\mathbf{z}))`,
      options: [
        'F.cross_entropy already applies log_softmax internally, so pre-applying softmax applies softmax twice and breaks calibration/gradients',
        'F.cross_entropy only accepts binary 0/1 integer inputs',
        'torch.softmax returns non-differentiable integer indices',
        'F.cross_entropy multiplies targets by 100 internally',
      ],
      correctIndex: 0,
      explanation:
        'PyTorch’s F.cross_entropy expects raw unnormalized logits so it can compute log-softmax stably in one fused kernel.',
    },
  ],
};

export function getQuiz2ForTopic(topicId: TopicId): QuizQuestion[] {
  return QUIZ2_BANK[topicId] ?? [];
}
