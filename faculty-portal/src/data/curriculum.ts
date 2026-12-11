import { DiagnosticQuiz, RealLifeHookDemo, TopicNode } from '@/types/portal';

export const TOPIC_NODES: TopicNode[] = [
  // =========================================================================
  // 7 SEM 1/2 FOUNDATION NODES (Left & Middle Columns in Math Family Tree)
  // =========================================================================
  {
    id: 'partial-derivatives',
    title: 'Partial Derivatives',
    shortTitle: 'Partial Derivatives',
    kind: 'math-foundation',
    depth: 'full',
    semesterTag: 'Sem 1 • Multivariable Calculus',
    prerequisites: [],
    position: { x: 40, y: 30 },
    summary: 'Measure how a loss function changes when you nudge one weight while freezing all other weights.',
    mathSymbols: [
      {
        id: 'pd-sym',
        latex: String.raw`\frac{\partial \mathcal{L}}{\partial w_j}`,
        plainEnglish: 'Sensitivity of total error to weight j alone',
        sem1Equivalent: 'df/dx treating other variables as constants',
        meaningInCode: 'grad[j] in NumPy gradient vector',
      },
    ],
    expandableSteps: [
      {
        id: 'pd-expand-1',
        label: 'Partial derivative of squared error',
        collapsedLatex: String.raw`\frac{\partial}{\partial w_j}(w_1 x_1 + w_2 x_2 - y)^2`,
        expandedStepsLatex: [
          String.raw`\text{Freeze } w_1 x_1 \text{ as a constant } c`,
          String.raw`\frac{\partial}{\partial w_2}(c + w_2 x_2 - y)^2 = 2(c + w_2 x_2 - y)\cdot x_2`,
          String.raw`= 2(\hat{y} - y)x_2`,
        ],
        explanation: 'Every term not multiplied by w_j vanishes because its derivative with respect to w_j is zero.',
      },
    ],
    pipelineSteps: [
      { stepNumber: 1, title: 'Freeze Other Weights', latex: String.raw`w_k = \text{const} \; (\forall k \ne j)`, plainEnglish: 'Hold every parameter except w_j fixed.', linkedTokenId: 'pd-vec' },
      { stepNumber: 2, title: 'Differentiate Along Axis j', latex: String.raw`\frac{\partial \mathcal{L}}{\partial w_j}`, plainEnglish: 'Compute single-axis sensitivity slope.', linkedTokenId: 'pd-vec' },
      { stepNumber: 3, title: 'Stack Into Gradient Vector', latex: String.raw`\nabla_{\mathbf{w}}\mathcal{L} = [\partial_{w_1}, \dots, \partial_{w_d}]^T`, plainEnglish: 'Collect every slope into one NumPy array.' },
    ],
    explainBack: {
      prompt: 'In plain English, explain how a partial derivative handles multiple weights and why ML packs them into one gradient vector.',
      checkpoints: [
        { id: 'pd-c1', label: 'Freeze all other weights as constants', keywords: ['freeze', 'constant', 'hold', 'fixed'] },
        { id: 'pd-c2', label: 'Measure how loss responds to nudging one weight', keywords: ['nudge', 'change', 'slope', 'sensitivity'] },
        { id: 'pd-c3', label: 'Stack all slopes into one gradient array', keywords: ['stack', 'vector', 'array', 'gradient'] },
      ],
    },
    ladder: {
      simpleRule: {
        title: 'Hold everything else still, differentiate one knob',
        latex: String.raw`\nabla f = \begin{bmatrix} \frac{\partial f}{\partial w_1} & \frac{\partial f}{\partial w_2} \end{bmatrix}^T`,
        summary: 'A gradient is just a list of partial derivatives — one slope number per adjustable model weight.',
      },
      numericalExample: {
        title: '2-weight error surface',
        input: 'L(w1, w2) = 3*w1^2 + 2*w2 at (w1=2, w2=5)',
        calculationLatex: String.raw`\frac{\partial L}{\partial w_1} = 6w_1 = 12, \quad \frac{\partial L}{\partial w_2} = 2`,
        output: 'grad = [12, 2] -> nudge w1 6x harder than w2',
      },
      visualIntuition: {
        title: 'Slice a 3D valley with a flat plane',
        caption: 'Slicing a hill North-South gives one tangent slope; slicing East-West gives the other.',
        takeaway: 'Steep partial slope means small weight edits move the loss dramatically.',
      },
      realWorldAI: {
        title: 'Credit Risk Scoring Weights',
        domain: 'FinTech ML',
        summary: 'Tells a model whether income weight or debt-ratio weight is driving prediction error more strongly.',
      },
    },
    audioRecap: {
      id: 'audio-pd',
      title: 'Partial Derivatives in 90 Seconds',
      durationLabel: '01:30',
      segments: [
        { id: 'pd-a1', text: 'Imagine tuning two volume knobs at once while watching an error meter.', visualCue: 'Loss surface L(w1, w2)' },
        { id: 'pd-a2', text: 'A partial derivative freezes knob two and asks: if I nudge knob one by a hair, how fast does error jump?', visualCue: 'Hold w2 constant -> dL/dw1' },
        { id: 'pd-a3', text: 'Stacking every knob’s sensitivity into a single array creates the gradient vector np.array([g1, g2]).', visualCue: 'grad = [dL/dw1, dL/dw2]' },
      ],
    },
    videoCards: [
      {
        id: 'vid-pd-1',
        title: 'Partial Derivatives & Gradients Visually',
        creator: '3Blue1Brown',
        duration: '08:40',
        url: 'https://www.youtube.com/watch?v=GkB4vW16QHI',
        timestamps: [
          { time: '01:20', label: 'Slicing surfaces along one axis' },
          { time: '04:55', label: 'Why gradients point uphill' },
        ],
      },
    ],
    mathCodePairs: [
      {
        tokenId: 'pd-vec',
        label: 'Partial Derivative Vector',
        katexFragment: String.raw`\frac{\partial \mathcal{L}}{\partial \mathbf{w}}`,
        pythonLines: [2],
        accentHex: '#2563EB',
        plainEnglish: 'Computes slope along every weight dimension simultaneously.',
        sem1Bridge: 'Packs dL/dw_1, dL/dw_2, ... into one NumPy array.',
      },
    ],
    numpyCode: [
      '# Partial slope for each feature weight j',
      'grad_w = (2 / N) * (X.T @ (X @ w - y))',
    ],
    vivaCards: [
      {
        id: 'viva-pd-1',
        question: 'If partial derivative dL/dw_j is negative, should w_j increase or decrease to lower loss?',
        trapAnswer: 'Decrease w_j because the derivative is negative.',
        intuitionAnswer: 'Increase w_j! A negative slope means going right (+w_j) goes downhill. The minus sign in w_j - alpha * (-slope) makes the update positive.',
      },
    ],
    recheckQuestion: {
      prompt: 'For L(w1, w2) = w1^2 + 4*w1*w2, what is the partial derivative dL/dw1 at (w1=1, w2=3)?',
      latexPrompt: String.raw`\frac{\partial}{\partial w_1}(w_1^2 + 4w_1 w_2) \Big|_{(1,3)}`,
      options: ['2 + 12 = 14', '2 + 4 = 6', '4*w1 = 4'],
      correctIndex: 0,
      explanation: 'Treat w2=3 as a constant: d/dw1(w1^2) + d/dw1(12*w1) = 2(1) + 12 = 14.',
    },
  },
  {
    id: 'chain-rule',
    title: 'Chain Rule',
    shortTitle: 'Chain Rule',
    kind: 'math-foundation',
    depth: 'full',
    semesterTag: 'Sem 1 • Differential Calculus',
    prerequisites: [],
    position: { x: 40, y: 165 },
    summary: 'Multiply local derivatives through composed functions — the exact engine behind backpropagation.',
    mathSymbols: [
      {
        id: 'cr-outer',
        latex: String.raw`\frac{\partial \mathcal{L}}{\partial \hat{y}}`,
        plainEnglish: 'How fast loss changes per unit prediction error',
        sem1Equivalent: 'Outer derivative df/du',
        meaningInCode: 'err = (y_hat - y)',
      },
      {
        id: 'cr-inner',
        latex: String.raw`\frac{\partial \hat{y}}{\partial \mathbf{w}}`,
        plainEnglish: 'How prediction changes when weights move',
        sem1Equivalent: 'Inner derivative du/dx',
        meaningInCode: 'X.T (feature sensitivity)',
      },
    ],
    expandableSteps: [
      {
        id: 'cr-expand-1',
        label: 'Unroll MSE Chain Rule',
        collapsedLatex: String.raw`\frac{\partial \mathcal{L}}{\partial w} = \frac{\partial \mathcal{L}}{\partial \hat{y}} \cdot \frac{\partial \hat{y}}{\partial w}`,
        expandedStepsLatex: [
          String.raw`\text{Let } \hat{y} = xw, \quad \mathcal{L} = \frac{1}{N}(\hat{y} - y)^2`,
          String.raw`\frac{\partial \mathcal{L}}{\partial \hat{y}} = \frac{2}{N}(\hat{y} - y)`,
          String.raw`\frac{\partial \hat{y}}{\partial w} = x \implies \frac{\partial \mathcal{L}}{\partial w} = \frac{2}{N}(\hat{y} - y)x`,
        ],
        explanation: 'Multiplying the outer loss slope by the inner linear sensitivity prevents expanding huge polynomials.',
      },
    ],
    pipelineSteps: [
      { stepNumber: 1, title: 'Outer Loss Slope', latex: String.raw`\frac{\partial \mathcal{L}}{\partial \hat{y}} = \frac{2}{N}(\hat{y} - y)`, plainEnglish: 'Measure how sensitive error is to prediction.', linkedTokenId: 'cr-pair' },
      { stepNumber: 2, title: 'Inner Weight Slope', latex: String.raw`\frac{\partial \hat{y}}{\partial \mathbf{w}} = \mathbf{X}`, plainEnglish: 'Measure how prediction moves with weights.', linkedTokenId: 'cr-pair' },
      { stepNumber: 3, title: 'Multiply Backward', latex: String.raw`\mathbf{X}^T \cdot \frac{\partial \mathcal{L}}{\partial \hat{y}}`, plainEnglish: 'Chain local rates together into weight gradients.' },
    ],
    explainBack: {
      prompt: 'Explain why Backpropagation is just the Chain Rule and why forward inputs must be remembered.',
      checkpoints: [
        { id: 'cr-c1', label: 'Multiply outer loss derivative by inner derivative', keywords: ['multiply', 'outer', 'inner', 'product'] },
        { id: 'cr-c2', label: 'Error signal flows backward from loss to weights', keywords: ['backward', 'error', 'loss', 'backprop'] },
        { id: 'cr-c3', label: 'Forward inputs (X) are reused as inner slope', keywords: ['forward', 'cache', 'input', 'x'] },
      ],
    },
    ladder: {
      simpleRule: {
        title: 'Rates of change multiply down a pipeline',
        latex: String.raw`\frac{d\mathcal{L}}{dw} = \frac{d\mathcal{L}}{d\hat{y}} \cdot \frac{d\hat{y}}{dw}`,
        summary: 'If gear A spins gear B 3x faster, and gear B moves meter C 2x faster, gear A moves C 6x faster.',
      },
      numericalExample: {
        title: '1-sample chain pass',
        input: 'x = 3, w = 2, y = 10 -> y_hat = 6, err = -4',
        calculationLatex: String.raw`\frac{\partial L}{\partial \hat{y}} = 2(-4) = -8, \quad \frac{\partial \hat{y}}{\partial w} = 3 \implies \text{grad} = -24`,
        output: 'grad = -24 (nudging w up reduces squared error rapidly)',
      },
      visualIntuition: {
        title: 'Forward values, backward sensitivities',
        caption: 'Data flows left-to-right to compute loss; local slopes multiply right-to-left.',
        takeaway: 'Every layer only needs its own local derivative and the incoming upstream error.',
      },
      realWorldAI: {
        title: 'Neural Network Backpropagation',
        domain: 'Deep Learning',
        summary: 'Training a 50-layer ResNet is the Chain Rule applied recursively across 50 cached local Jacobians.',
      },
    },
    audioRecap: {
      id: 'audio-cr',
      title: 'Chain Rule = Backprop in 2 Minutes',
      durationLabel: '01:50',
      segments: [
        { id: 'cr-a1', text: 'Students often fear backpropagation as mysterious neural magic, yet it is purely Sem 1 Chain Rule.', visualCue: 'dL/dw = (dL/dy_hat) * (dy_hat/dw)' },
        { id: 'cr-a2', text: 'First, compute how sensitive the loss is to the final prediction: that is simply 2 times prediction minus truth.', visualCue: 'Outer slope: 2*(y_hat - y)/N' },
        { id: 'cr-a3', text: 'Next, multiply by how sensitive the prediction is to the weights, which is your input matrix X transposed.', visualCue: 'Inner slope: X.T @ outer_slope' },
      ],
    },
    videoCards: [
      {
        id: 'vid-cr-1',
        title: 'What is Backpropagation Really Doing?',
        creator: '3Blue1Brown',
        duration: '13:54',
        url: 'https://www.youtube.com/watch?v=Ilg3gGewQ5U',
        timestamps: [
          { time: '02:14', label: 'Chain rule intuition with nudges' },
          { time: '07:45', label: 'Accumulating weight sensitivities' },
        ],
      },
    ],
    mathCodePairs: [
      {
        tokenId: 'cr-pair',
        label: 'Outer × Inner Derivative',
        katexFragment: String.raw`\frac{2}{N}(\hat{y} - y) \cdot x`,
        pythonLines: [2, 3],
        accentHex: '#059669',
        plainEnglish: 'First compute prediction error, then scale by input feature values.',
        sem1Bridge: 'Directly implements df/du * du/dx without symbolic expansion.',
      },
    ],
    numpyCode: [
      '# Chain rule split into outer and inner slopes',
      'dL_dyhat = (2.0 / N) * (y_hat - y)',
      'dL_dw = X.T @ dL_dyhat',
    ],
    vivaCards: [
      {
        id: 'viva-cr-1',
        question: 'Why must forward pass activations (X or hidden layers) stay in memory until the backward pass?',
        trapAnswer: 'To recompute the loss value again.',
        intuitionAnswer: 'Because the inner derivative dy_hat/dw equals the forward input X! Without caching forward inputs, the backward Chain Rule product cannot be evaluated.',
      },
    ],
    recheckQuestion: {
      prompt: 'If z = 3w and L = z^2, what is dL/dw via the Chain Rule when w = 2?',
      latexPrompt: String.raw`L(w) = (3w)^2 \implies \frac{dL}{dw}\Big|_{w=2} = \; ?`,
      options: ['36', '12', '18'],
      correctIndex: 0,
      explanation: 'At w=2, z=6. Outer dL/dz = 2z = 12, inner dz/dw = 3. Product = 12 * 3 = 36.',
    },
  },
  {
    id: 'matrix-mult-transpose',
    title: 'Matrix Multiplication & Transpose',
    shortTitle: 'Matrix Mult & .T',
    kind: 'math-foundation',
    depth: 'full',
    semesterTag: 'Sem 1 • Linear Algebra',
    prerequisites: [],
    position: { x: 40, y: 300 },
    summary: 'Align inner tensor shapes so N data samples batch-multiply cleanly in one vectorized CPU/GPU op.',
    mathSymbols: [
      {
        id: 'mm-t',
        latex: String.raw`\mathbf{X}^T`,
        plainEnglish: 'Flip rows and columns so features become rows',
        sem1Equivalent: 'Transpose swapping (N × d) into (d × N)',
        meaningInCode: 'X.T in NumPy',
      },
    ],
    expandableSteps: [
      {
        id: 'mm-expand-1',
        label: 'Why X.T @ error has shape (d, 1)',
        collapsedLatex: String.raw`\mathbf{X}^T \mathbf{e} \in \mathbb{R}^{d \times 1}`,
        expandedStepsLatex: [
          String.raw`\mathbf{X} \in \mathbb{R}^{N \times d} \implies \mathbf{X}^T \in \mathbb{R}^{d \times N}`,
          String.raw`\mathbf{e} = (\hat{\mathbf{y}} - \mathbf{y}) \in \mathbb{R}^{N \times 1}`,
          String.raw`(d \times \cancel{N}) \cdot (\cancel{N} \times 1) \longrightarrow (d \times 1)`,
        ],
        explanation: 'Matching the inner N dimension sums across all N training examples automatically.',
      },
    ],
    pipelineSteps: [
      { stepNumber: 1, title: 'Verify Inner Dimensions', latex: String.raw`(N \times d) \cdot (d \times 1)`, plainEnglish: 'Confirm columns of left match rows of right.', linkedTokenId: 'mm-dot' },
      { stepNumber: 2, title: 'Transpose When Summing Batch', latex: String.raw`\mathbf{X}^T : (d \times N)`, plainEnglish: 'Flip X so sample dimension N sits inside.' },
      { stepNumber: 3, title: 'Emit Aligned Output', latex: String.raw`(d \times \cancel{N})(\cancel{N} \times 1) \to (d \times 1)`, plainEnglish: 'Inner N cancels leaving one value per feature.' },
    ],
    explainBack: {
      prompt: 'Explain the inner-dimension rule for matrix multiplication and why gradients require X.T.',
      checkpoints: [
        { id: 'mm-c1', label: 'Inner dimensions must match to multiply', keywords: ['inner', 'match', 'middle', 'dimension'] },
        { id: 'mm-c2', label: 'Outer dimensions define the output shape', keywords: ['outer', 'output', 'shape'] },
        { id: 'mm-c3', label: 'X.T flips (N,d) to (d,N) to sum across N samples', keywords: ['transpose', 'flip', 'sum', 'batch'] },
      ],
    },
    ladder: {
      simpleRule: {
        title: 'Inner dimensions must match; outer dimensions survive',
        latex: String.raw`(A \in \mathbb{R}^{m \times n})(B \in \mathbb{R}^{n \times p}) \to \mathbb{R}^{m \times p}`,
        summary: 'Check the middle two numbers before multiplying any two NumPy arrays.',
      },
      numericalExample: {
        title: 'Batch prediction shape check',
        input: 'X shape (100, 4), w shape (4, 1)',
        calculationLatex: String.raw`(100 \times 4) \cdot (4 \times 1) \to (100 \times 1)`,
        output: '100 predictions in one @ operation instead of a Python loop',
      },
      visualIntuition: {
        title: 'Domino connector rule',
        caption: 'Rows of the left matrix sweep across columns of the right matrix.',
        takeaway: 'Whenever NumPy throws ValueError: matmul mismatch, print .shape and check .T.',
      },
      realWorldAI: {
        title: 'Transformer Attention Q @ K.T',
        domain: 'LLMs',
        summary: 'Computing all token-to-token similarity scores is one transposed matrix multiply: (T, d) @ (d, T) -> (T, T).',
      },
    },
    audioRecap: {
      id: 'audio-mm',
      title: 'Shape Arithmetic & Why .T Matters',
      durationLabel: '01:40',
      segments: [
        { id: 'mm-a1', text: 'Half of beginner NumPy bugs are shape mismatches, not wrong math.', visualCue: 'ValueError: matmul input operand' },
        { id: 'mm-a2', text: 'Always write the shape tuple next to every variable: X is N by d, weights w are d by 1.', visualCue: 'X:(N,d) @ w:(d,1)' },
        { id: 'mm-a3', text: 'When computing gradients, you need a d by 1 vector, so flipping X to X.T turns N by d into d by N to cancel the N in error.', visualCue: '(d, N) @ (N, 1) -> (d, 1)' },
      ],
    },
    videoCards: [
      {
        id: 'vid-mm-1',
        title: 'Matrix Multiplication as Composition',
        creator: '3Blue1Brown',
        duration: '10:03',
        url: 'https://www.youtube.com/watch?v=XkY2DOUCWMU',
        timestamps: [
          { time: '01:45', label: 'Row-by-column dot products' },
          { time: '06:10', label: 'Geometric meaning of transformations' },
        ],
      },
    ],
    mathCodePairs: [
      {
        tokenId: 'mm-dot',
        label: 'Vectorized Batch Multiply',
        katexFragment: String.raw`\mathbf{X}\mathbf{w}`,
        pythonLines: [2],
        accentHex: '#D97706',
        plainEnglish: 'Predicts all N examples simultaneously using @.',
        sem1Bridge: 'Row i of X dot-multiplies weight column w.',
      },
    ],
    numpyCode: [
      '# X: (N, d), w: (d, 1) -> y_hat: (N, 1)',
      'y_hat = X @ w',
    ],
    vivaCards: [
      {
        id: 'viva-mm-1',
        question: 'Why does X @ w work while w @ X crashes for X of shape (64, 3) and w of shape (3, 1)?',
        trapAnswer: 'Because @ is only defined for square matrices.',
        intuitionAnswer: '(64, 3) @ (3, 1) matches inner dimension 3, while (3, 1) @ (64, 3) fails because 1 != 64.',
      },
    ],
    recheckQuestion: {
      prompt: 'Given X with shape (120, 5) and error e with shape (120, 1), what is the output shape of X.T @ e?',
      options: ['(5, 1)', '(120, 120)', '(1, 5)'],
      correctIndex: 0,
      explanation: 'X.T has shape (5, 120). Multiplying (5, 120) @ (120, 1) cancels 120 and yields (5, 1).',
    },
  },
  {
    id: 'dot-product-projections',
    title: 'Dot Product & Projections',
    shortTitle: 'Dot Product & Proj',
    kind: 'math-foundation',
    depth: 'full',
    semesterTag: 'Sem 1 • Vector Geometry',
    prerequisites: [],
    position: { x: 40, y: 435 },
    summary: 'Measure directional alignment and project high-dimensional points onto a chosen unit axis.',
    mathSymbols: [
      {
        id: 'dp-proj',
        latex: String.raw`\mathbf{x} \cdot \hat{\mathbf{u}}`,
        plainEnglish: 'Shadow length of vector x along unit direction u',
        sem1Equivalent: '|x||u|cos(theta) with |u| = 1',
        meaningInCode: 'x @ u_hat in NumPy',
      },
    ],
    expandableSteps: [
      {
        id: 'dp-expand-1',
        label: 'Algebraic vs. Geometric Dot Product',
        collapsedLatex: String.raw`\mathbf{a} \cdot \mathbf{b} = \sum_i a_i b_i = \|\mathbf{a}\|\|\mathbf{b}\|\cos\theta`,
        expandedStepsLatex: [
          String.raw`\text{If } \|\mathbf{u}\| = 1, \text{ then } \mathbf{x}\cdot\mathbf{u} = \|\mathbf{x}\|\cos\theta`,
          String.raw`\text{Projected vector } = (\mathbf{x}\cdot\mathbf{u})\mathbf{u}`,
        ],
        explanation: 'Normalizing the direction vector turns the dot product directly into signed shadow length.',
      },
    ],
    pipelineSteps: [
      { stepNumber: 1, title: 'Normalize Direction Axis', latex: String.raw`\hat{\mathbf{u}} = \frac{\mathbf{u}}{\|\mathbf{u}\|}`, plainEnglish: 'Ensure direction vector has unit length 1.', linkedTokenId: 'dp-code' },
      { stepNumber: 2, title: 'Elementwise Multiply & Sum', latex: String.raw`z = \sum_i x_i \hat{u}_i`, plainEnglish: 'Compute scalar alignment / shadow length.', linkedTokenId: 'dp-code' },
    ],
    explainBack: {
      prompt: 'Explain the geometric meaning of dot product x · u when u is a unit vector.',
      checkpoints: [
        { id: 'dp-c1', label: 'Measures shadow / projection length along u', keywords: ['shadow', 'projection', 'length', 'align'] },
        { id: 'dp-c2', label: 'Perpendicular vectors give dot product 0', keywords: ['perpendicular', 'orthogonal', '90', 'zero'] },
        { id: 'dp-c3', label: 'Unit length prevents artificial scale distortion', keywords: ['unit', 'scale', 'length', 'norm'] },
      ],
    },
    ladder: {
      simpleRule: {
        title: 'Dot product = alignment score + shadow length',
        latex: String.raw`z = \mathbf{x}^T \mathbf{u}`,
        summary: 'Parallel vectors give maximum score; perpendicular (90 deg) vectors give zero.',
      },
      numericalExample: {
        title: 'Projecting [4, 2] onto x-axis [1, 0]',
        input: 'x = [4, 2], u = [1, 0]',
        calculationLatex: String.raw`[4, 2] \cdot [1, 0] = 4(1) + 2(0) = 4`,
        output: 'Shadow length along axis u is 4 (dropping vertical component 2)',
      },
      visualIntuition: {
        title: 'Shining a flashlight perpendicular to axis u',
        caption: 'The shadow cast on the line u is the compressed 1D PCA coordinate.',
        takeaway: 'PCA simply rotates the flashlight axis u to maximize the spread of shadows.',
      },
      realWorldAI: {
        title: 'Music & Embedding Cosine Similarity',
        domain: 'Recommender Systems',
        summary: 'Spotify matches listener taste vectors to song embeddings via normalized dot products.',
      },
    },
    audioRecap: {
      id: 'audio-dp',
      title: 'Dot Products as Shadows in 90 Seconds',
      durationLabel: '01:30',
      segments: [
        { id: 'dp-a1', text: 'Multiply pairs of numbers and add them up: that arithmetic is the dot product.', visualCue: 'sum(x_i * u_i)' },
        { id: 'dp-a2', text: 'Geometrically, when u has length 1, x dot u measures how far x reaches in direction u.', visualCue: '||x|| cos(theta)' },
        { id: 'dp-a3', text: 'In PCA, projecting 100 features onto 2 eigenvectors is literally 2 dot products per student or image.', visualCue: 'Z = X_centered @ V_k' },
      ],
    },
    videoCards: [
      {
        id: 'vid-dp-1',
        title: 'Dot Products and Duality',
        creator: '3Blue1Brown',
        duration: '12:04',
        url: 'https://www.youtube.com/watch?v=LyGKycYT2v0',
        timestamps: [
          { time: '00:55', label: 'Projection shadow interpretation' },
          { time: '05:30', label: 'Why sign flips past 90 degrees' },
        ],
      },
    ],
    mathCodePairs: [
      {
        tokenId: 'dp-code',
        label: 'Unit Vector Projection',
        katexFragment: String.raw`\mathbf{X}\mathbf{v}_1`,
        pythonLines: [2],
        accentHex: '#2563EB',
        plainEnglish: 'Projects every row of X onto eigenvector v1.',
        sem1Bridge: 'Vectorized form of x dot v_1 for N samples.',
      },
    ],
    numpyCode: [
      '# Project centered samples onto unit direction v1',
      'z = X_centered @ v1',
    ],
    vivaCards: [
      {
        id: 'viva-dp-1',
        question: 'Why must PCA eigenvectors have unit length ||v|| = 1 before projecting?',
        trapAnswer: 'To keep eigenvalues positive.',
        intuitionAnswer: 'If ||v|| = 10, the dot product X @ v artificially inflates coordinates 10x without changing direction, distorting variance.',
      },
    ],
    recheckQuestion: {
      prompt: 'If vectors a = [3, 4] and b = [-4, 3], what is their dot product and geometric relationship?',
      options: ['0 — they are orthogonal (90° apart)', '24 — they point the same way', '-1 — they are opposite'],
      correctIndex: 0,
      explanation: '3*(-4) + 4*(3) = -12 + 12 = 0, meaning cos(theta) = 0 and they are perpendicular.',
    },
  },
  {
    id: 'variance-covariance',
    title: 'Variance & Covariance Matrix',
    shortTitle: 'Covariance Matrix',
    kind: 'math-foundation',
    depth: 'full',
    semesterTag: 'Sem 2 • Probability & Stats',
    prerequisites: [],
    position: { x: 40, y: 570 },
    summary: 'Capture spread per feature on the diagonal and pairwise redundancy off the diagonal.',
    mathSymbols: [
      {
        id: 'vc-sigma',
        latex: String.raw`\Sigma = \frac{1}{N-1}\tilde{\mathbf{X}}^T \tilde{\mathbf{X}}`,
        plainEnglish: 'Symmetric table showing how every feature moves with every other feature',
        sem1Equivalent: 'Pairwise sample covariance matrix',
        meaningInCode: 'np.cov(X_centered, rowvar=False)',
      },
    ],
    expandableSteps: [
      {
        id: 'vc-expand-1',
        label: 'Why centering X - mean(X) comes first',
        collapsedLatex: String.raw`\tilde{\mathbf{X}} = \mathbf{X} - \boldsymbol{\mu}`,
        expandedStepsLatex: [
          String.raw`\text{Cov}(X_a, X_b) = \frac{1}{N-1}\sum_{i=1}^N (x_{ia} - \bar{x}_a)(x_{ib} - \bar{x}_b)`,
          String.raw`\text{Substituting } \tilde{x}_{ia} = x_{ia} - \bar{x}_a \implies \Sigma_{ab} = \frac{1}{N-1}(\tilde{\mathbf{X}}^T \tilde{\mathbf{X}})_{ab}`,
        ],
        explanation: 'Forgetting to subtract the column mean makes the first eigenvector point toward the dataset centroid instead of the direction of spread.',
      },
    ],
    pipelineSteps: [
      { stepNumber: 1, title: 'Center Every Feature Column', latex: String.raw`\tilde{\mathbf{X}} = \mathbf{X} - \boldsymbol{\mu}`, plainEnglish: 'Shift data cloud centroid to the origin.', linkedTokenId: 'vc-code' },
      { stepNumber: 2, title: 'Cross-Product Feature Columns', latex: String.raw`\tilde{\mathbf{X}}^T \tilde{\mathbf{X}}`, plainEnglish: 'Sum pairwise co-movements across N samples.', linkedTokenId: 'vc-code' },
      { stepNumber: 3, title: 'Normalize by N - 1', latex: String.raw`\Sigma = \frac{1}{N-1}\tilde{\mathbf{X}}^T \tilde{\mathbf{X}}`, plainEnglish: 'Form symmetric d × d covariance table.' },
    ],
    explainBack: {
      prompt: 'Explain what diagonal vs. off-diagonal entries in Σ mean and why centering X comes first.',
      checkpoints: [
        { id: 'vc-c1', label: 'Diagonal holds individual feature variances', keywords: ['diagonal', 'variance', 'spread'] },
        { id: 'vc-c2', label: 'Off-diagonal captures pairwise feature correlation', keywords: ['off-diagonal', 'correlation', 'pair', 'redundant'] },
        { id: 'vc-c3', label: 'Subtracting mean centers spread around origin', keywords: ['mean', 'center', 'subtract', 'origin'] },
      ],
    },
    ladder: {
      simpleRule: {
        title: 'Diagonal = individual spread; Off-diagonal = co-movement',
        latex: String.raw`\Sigma = \begin{bmatrix} \text{Var}(x_1) & \text{Cov}(x_1, x_2) \\ \text{Cov}(x_2, x_1) & \text{Var}(x_2) \end{bmatrix}`,
        summary: 'If two features always rise together, their off-diagonal covariance is large and positive.',
      },
      numericalExample: {
        title: 'Centered 2-feature covariance',
        input: 'X_c = [[-2, -2], [0, 0], [2, 2]] (N=3)',
        calculationLatex: String.raw`\Sigma = \frac{1}{2}\begin{bmatrix} 8 & 8 \\ 8 & 8 \end{bmatrix} = \begin{bmatrix} 4 & 4 \\ 4 & 4 \end{bmatrix}`,
        output: 'Perfectly correlated features: off-diagonal 4 equals diagonal variance 4',
      },
      visualIntuition: {
        title: 'Measuring the tilt of a point cloud',
        caption: 'Circular cloud -> zero off-diagonal; stretched diagonal cigar -> large covariance.',
        takeaway: 'PCA diagonalizes this matrix so off-diagonal redundancy becomes zero.',
      },
      realWorldAI: {
        title: 'Portfolio Risk & Sensor Fusion',
        domain: 'Quant & Robotics',
        summary: 'Identifies correlated sensors or stocks that carry duplicate information.',
      },
    },
    audioRecap: {
      id: 'audio-vc',
      title: 'Covariance Matrix Without Memorizing',
      durationLabel: '01:45',
      segments: [
        { id: 'vc-a1', text: 'Variance tells you how wide one column spreads around its average.', visualCue: 'Diagonal of Sigma' },
        { id: 'vc-a2', text: 'Covariance asks whether two columns rise and fall together — like height in cm and shoe size.', visualCue: 'Off-diagonal entries' },
        { id: 'vc-a3', text: 'Subtract the mean from every column first, then X_c.T @ X_c divided by N minus 1 builds the whole table in one line.', visualCue: 'Sigma = (X_c.T @ X_c)/(N-1)' },
      ],
    },
    videoCards: [
      {
        id: 'vid-vc-1',
        title: 'Covariance Matrices Explained Clearly',
        creator: 'StatQuest with Josh Starmer',
        duration: '07:50',
        url: 'https://www.youtube.com/watch?v=0GzMcUy7MsU',
        timestamps: [
          { time: '01:15', label: 'Variance vs Covariance sign' },
          { time: '05:10', label: 'Why the matrix is symmetric' },
        ],
      },
    ],
    mathCodePairs: [
      {
        tokenId: 'vc-code',
        label: 'Sample Covariance',
        katexFragment: String.raw`\frac{1}{N-1}\tilde{\mathbf{X}}^T \tilde{\mathbf{X}}`,
        pythonLines: [2, 3],
        accentHex: '#059669',
        plainEnglish: 'Centers each feature column, then computes pairwise dot products.',
        sem1Bridge: 'Matches Cov(X_i, X_j) sum divided by N-1.',
      },
    ],
    numpyCode: [
      'X_c = X - X.mean(axis=0)',
      'cov = (X_c.T @ X_c) / (X.shape[0] - 1)',
    ],
    vivaCards: [
      {
        id: 'viva-vc-1',
        question: 'Why is the covariance matrix always symmetric (Sigma == Sigma.T) with real eigenvalues?',
        trapAnswer: 'Because we normalize features to mean zero.',
        intuitionAnswer: 'Cov(A, B) equals Cov(B, A), and X_c.T @ X_c is symmetric positive semi-definite by construction — guaranteeing orthogonal real eigenvectors.',
      },
    ],
    recheckQuestion: {
      prompt: 'What happens to PCA if you forget to subtract the feature mean (X - X.mean(axis=0)) before forming X.T @ X?',
      options: [
        'PC1 skews toward the data center of mass instead of true variance spread',
        'Eigenvalues become complex numbers',
        'NumPy raises a shape mismatch error',
      ],
      correctIndex: 0,
      explanation: 'Without centering, X.T @ X captures raw second moments around the origin, pulling PC1 toward the mean vector.',
    },
  },
  {
    id: 'eigen-basics',
    title: 'Eigenvalues & Eigenvectors',
    shortTitle: 'Eigenvalues & Vectors',
    kind: 'math-foundation',
    depth: 'full',
    semesterTag: 'Sem 2 • Linear Algebra',
    prerequisites: [],
    position: { x: 40, y: 705 },
    summary: 'Find the special invariant axes a matrix only stretches without rotating.',
    mathSymbols: [
      {
        id: 'eb-eq',
        latex: String.raw`A\mathbf{v} = \lambda\mathbf{v}`,
        plainEnglish: 'Multiplying matrix A by vector v only scales v by lambda',
        sem1Equivalent: 'Characteristic equation det(A - lambda I) = 0',
        meaningInCode: 'eigvals, eigvecs = np.linalg.eigh(cov)',
      },
    ],
    expandableSteps: [
      {
        id: 'eb-expand-1',
        label: 'Why det(A - λI) = 0 finds λ',
        collapsedLatex: String.raw`(A - \lambda I)\mathbf{v} = \mathbf{0}`,
        expandedStepsLatex: [
          String.raw`A\mathbf{v} - \lambda I\mathbf{v} = \mathbf{0} \implies (A - \lambda I)\mathbf{v} = \mathbf{0}`,
          String.raw`\text{For non-zero } \mathbf{v}, \; (A - \lambda I) \text{ must squish space: } \det(A - \lambda I) = 0`,
        ],
        explanation: 'A non-zero vector can map to zero only if the matrix collapses at least one dimension (determinant = 0).',
      },
    ],
    pipelineSteps: [
      { stepNumber: 1, title: 'Decompose Symmetric Matrix', latex: String.raw`\Sigma \mathbf{v}_i = \lambda_i \mathbf{v}_i`, plainEnglish: 'Find invariant stretch axes and variance scales.', linkedTokenId: 'eb-eigh' },
      { stepNumber: 2, title: 'Sort Descending by λ', latex: String.raw`\lambda_1 \ge \lambda_2 \ge \dots \ge \lambda_d`, plainEnglish: 'Rank principal axes from strongest signal to noise.', linkedTokenId: 'eb-eigh' },
    ],
    explainBack: {
      prompt: 'Explain what an eigenvector and eigenvalue represent geometrically on a data cloud.',
      checkpoints: [
        { id: 'eb-c1', label: 'Eigenvector direction only stretches, never rotates', keywords: ['direction', 'stretch', 'rotate', 'axis'] },
        { id: 'eb-c2', label: 'Eigenvalue equals variance captured along that axis', keywords: ['eigenvalue', 'variance', 'spread', 'amount'] },
        { id: 'eb-c3', label: 'Symmetric covariance guarantees perpendicular real axes', keywords: ['symmetric', 'perpendicular', 'orthogonal', 'eigh'] },
      ],
    },
    ladder: {
      simpleRule: {
        title: 'Directions that stay on their own span',
        latex: String.raw`\Sigma \mathbf{v} = \lambda \mathbf{v}`,
        summary: 'Eigenvector v gives the axis direction; eigenvalue lambda measures how much variance lies along it.',
      },
      numericalExample: {
        title: 'Diagonal stretch matrix',
        input: 'A = [[5, 0], [0, 2]]',
        calculationLatex: String.raw`A\begin{bmatrix}1\\0\end{bmatrix} = 5\begin{bmatrix}1\\0\end{bmatrix}, \quad A\begin{bmatrix}0\\1\end{bmatrix} = 2\begin{bmatrix}0\\1\end{bmatrix}`,
        output: 'lambda_1 = 5 (dominant axis), lambda_2 = 2',
      },
      visualIntuition: {
        title: 'Spinning globe axis',
        caption: 'When a globe rotates, every point moves except the North-South axis itself.',
        takeaway: 'In PCA, sorting eigenvectors by largest lambda keeps the strongest signal axes and drops noise.',
      },
      realWorldAI: {
        title: 'Eigenfaces & PageRank',
        domain: 'Computer Vision & Search',
        summary: 'Google’s original PageRank vector is the top eigenvector of the web link transition matrix.',
      },
    },
    audioRecap: {
      id: 'audio-eb',
      title: 'Eigenvalues in Plain English',
      durationLabel: '01:45',
      segments: [
        { id: 'eb-a1', text: 'Most vectors get knocked off their line when multiplied by a matrix.', visualCue: 'A*x changes angle' },
        { id: 'eb-a2', text: 'Eigenvectors are the rare stubborn directions that only stretch or shrink, staying on the exact same line.', visualCue: 'A*v = lambda*v' },
        { id: 'eb-a3', text: 'For a symmetric covariance matrix, np.linalg.eigh returns guaranteed perpendicular eigenvectors sorted ascending, so always reverse with [::-1].', visualCue: 'idx = np.argsort(vals)[::-1]' },
      ],
    },
    videoCards: [
      {
        id: 'vid-eb-1',
        title: 'Eigenvectors and Eigenvalues',
        creator: '3Blue1Brown',
        duration: '17:15',
        url: 'https://www.youtube.com/watch?v=PFDu9oVAE-g',
        timestamps: [
          { time: '03:20', label: 'Vectors knocked off their span' },
          { time: '11:05', label: 'Eigenbasis makes matrices diagonal' },
        ],
      },
    ],
    mathCodePairs: [
      {
        tokenId: 'eb-eigh',
        label: 'Symmetric Eigendecomposition',
        katexFragment: String.raw`\Sigma \mathbf{v}_i = \lambda_i \mathbf{v}_i`,
        pythonLines: [2, 3],
        accentHex: '#D97706',
        plainEnglish: 'Uses eigh (optimized for symmetric matrices) and sorts largest variance first.',
        sem1Bridge: 'Replaces manual det(A - lambda I) = 0 polynomial solving.',
      },
    ],
    numpyCode: [
      'vals, vecs = np.linalg.eigh(cov)',
      'order = np.argsort(vals)[::-1]',
    ],
    vivaCards: [
      {
        id: 'viva-eb-1',
        question: 'Why prefer np.linalg.eigh over np.linalg.eig for PCA covariance matrices?',
        trapAnswer: 'Because eigh computes the inverse automatically.',
        intuitionAnswer: 'eigh exploits matrix symmetry: it is faster, guarantees real eigenvalues without tiny imaginary rounding artifacts (1e-17j), and yields orthonormal eigenvectors.',
      },
    ],
    recheckQuestion: {
      prompt: 'If a 2D covariance matrix has eigenvalues lambda_1 = 9.0 and lambda_2 = 1.0, how much variance does PC1 explain?',
      options: ['90% (9 / 10)', '50%', '81%'],
      correctIndex: 0,
      explanation: 'Explained variance ratio = lambda_1 / (lambda_1 + lambda_2) = 9 / (9 + 1) = 0.90 (90%).',
    },
  },
  {
    id: 'log-probability',
    title: 'Logarithms & Probability Distributions',
    shortTitle: 'Logs & Probability',
    kind: 'math-foundation',
    depth: 'preview',
    semesterTag: 'Sem 2 • Probability & Calculus',
    prerequisites: [],
    position: { x: 40, y: 840 },
    summary: 'Turn products of probabilities into numerically stable sums via log-likelihood.',
    mathSymbols: [
      {
        id: 'lp-log',
        latex: String.raw`-\log(p_y)`,
        plainEnglish: 'Surprise penalty when true class gets probability p_y',
        sem1Equivalent: 'Natural log ln(x) monotonic transform',
        meaningInCode: '-np.log(probs[y] + 1e-12)',
      },
    ],
    expandableSteps: [
      {
        id: 'lp-expand-1',
        label: 'Why log turns products into sums',
        collapsedLatex: String.raw`-\log \prod_{i=1}^N p_i = -\sum_{i=1}^N \log(p_i)`,
        expandedStepsLatex: [
          String.raw`\text{Multiplying 1000 numbers like } 0.4^{1000} \text{ underflows float64 to } 0.0`,
          String.raw`\log(ab) = \log(a) + \log(b) \implies \text{stable sum of losses}`,
        ],
        explanation: 'Maximizing likelihood product is equivalent to minimizing negative log-likelihood sum.',
      },
    ],
    pipelineSteps: [
      { stepNumber: 1, title: 'Clamp Near-Zero Probabilities', latex: String.raw`p_{\text{safe}} = p_y + 10^{-12}`, plainEnglish: 'Prevent log(0) = -infinity NaN crash.', linkedTokenId: 'lp-code' },
      { stepNumber: 2, title: 'Apply Negative Log', latex: String.raw`-\ln(p_{\text{safe}})`, plainEnglish: 'Penalize confident wrong guesses steeply.', linkedTokenId: 'lp-code' },
    ],
    explainBack: {
      prompt: 'Explain why ML minimizes -log(p) instead of multiplying raw probabilities.',
      checkpoints: [
        { id: 'lp-c1', label: 'Log turns probability products into stable sums', keywords: ['sum', 'product', 'underflow', 'add'] },
        { id: 'lp-c2', label: 'Minus sign converts reward into minimizable loss', keywords: ['minus', 'negative', 'minimize', 'loss'] },
        { id: 'lp-c3', label: 'Loss spikes sharply when p nears 0', keywords: ['spike', 'penalty', 'zero', 'confident'] },
      ],
    },
    ladder: {
      simpleRule: {
        title: 'Logarithm converts tiny products into clean sums',
        latex: String.raw`\mathcal{L} = -\ln(p_{\text{true}})`,
        summary: 'Confident & right (p=0.99) -> loss ~ 0.01; confident & wrong (p=0.01) -> loss ~ 4.61.',
      },
      numericalExample: {
        title: 'Classifier confidence penalty',
        input: 'True class probability p = 0.8 vs p = 0.1',
        calculationLatex: String.raw`-\ln(0.8) = 0.223, \quad -\ln(0.1) = 2.303`,
        output: '10x steeper penalty forces model to fix wrong confident predictions first',
      },
      visualIntuition: {
        title: 'Log-curve cliff near zero',
        caption: 'As predicted probability approaches 0, -log(p) shoots toward infinity.',
        takeaway: 'Never pass raw 0 into np.log without epsilon clipping or log-sum-exp.',
      },
      realWorldAI: {
        title: 'LLM Next-Token Cross-Entropy',
        domain: 'Generative AI',
        summary: 'Language models minimize negative log probability of the next human word across millions of tokens.',
      },
    },
    audioRecap: {
      id: 'audio-lp',
      title: 'Why ML Loves Negative Log Probabilities',
      durationLabel: '01:25',
      segments: [
        { id: 'lp-a1', text: 'Multiplying probabilities across thousands of samples collapses computers to zero.', visualCue: 'p1 * p2 * ... -> underflow' },
        { id: 'lp-a2', text: 'Taking the logarithm turns every multiplication into addition and keeps numbers well-scaled.', visualCue: 'log(a*b) = log(a)+log(b)' },
        { id: 'lp-a3', text: 'Adding a minus sign flips high-probability rewards into low-loss goals for gradient descent.', visualCue: '-np.log(p_true)' },
      ],
    },
    videoCards: [
      {
        id: 'vid-lp-1',
        title: 'Cross Entropy & Information Theory Intuition',
        creator: 'StatQuest with Josh Starmer',
        duration: '09:42',
        url: 'https://www.youtube.com/watch?v=6ArSys5qHAU',
        timestamps: [
          { time: '02:05', label: 'Why -log measures surprise' },
          { time: '06:30', label: 'Cross-entropy vs Entropy' },
        ],
      },
    ],
    mathCodePairs: [
      {
        tokenId: 'lp-code',
        label: 'Negative Log-Likelihood',
        katexFragment: String.raw`-\log(\hat{p}_y)`,
        pythonLines: [1],
        accentHex: '#DB2777',
        plainEnglish: 'Clips probabilities to avoid log(0) NaN crashes.',
        sem1Bridge: 'Natural log penalty monotonically decreases as p -> 1.',
      },
    ],
    numpyCode: [
      'loss = -np.mean(np.log(probs[np.arange(N), y] + 1e-12))',
    ],
    vivaCards: [
      {
        id: 'viva-lp-1',
        question: 'Why do we add 1e-12 or use log-sum-exp inside cross-entropy code?',
        trapAnswer: 'To make training faster on GPUs.',
        intuitionAnswer: 'Because log(0) evaluates to -inf and immediately poisons gradients with NaN.',
      },
    ],
    recheckQuestion: {
      prompt: 'What happens to cross-entropy loss -ln(p) as the true class predicted probability p drops from 0.5 toward 0.0?',
      options: [
        'It grows rapidly toward +infinity',
        'It shrinks toward 0',
        'It stays linear between 0 and 1',
      ],
      correctIndex: 0,
      explanation: 'Since ln(p) becomes deeply negative near 0, -ln(p) spikes sharply upward.',
    },
  },

  // =========================================================================
  // 3 ML TARGET NODES (Right Column in Math Family Tree)
  // =========================================================================
  {
    id: 'gradient-descent',
    title: 'Gradient Descent',
    shortTitle: 'Gradient Descent',
    kind: 'ml-target',
    depth: 'full',
    semesterTag: 'Sem 3 • Optimization & Core ML',
    prerequisites: ['partial-derivatives', 'chain-rule', 'matrix-mult-transpose'],
    position: { x: 460, y: 120 },
    summary:
      'Iteratively nudge model weights opposite the loss gradient — chaining partial derivatives and transposed batch matrix multiplies.',
    mathSymbols: [
      {
        id: 'gd-sym-w',
        latex: String.raw`\mathbf{w}`,
        plainEnglish: 'Learnable parameter vector (model knobs)',
        sem1Equivalent: 'Independent variables (x, y) being optimized',
        meaningInCode: 'w = np.zeros((d, 1))',
      },
      {
        id: 'gd-sym-alpha',
        latex: String.raw`\alpha`,
        plainEnglish: 'Step size (Learning Rate) controlling jump magnitude',
        sem1Equivalent: 'Step scalar h in numerical methods',
        meaningInCode: 'lr = 0.05',
      },
      {
        id: 'gd-sym-grad',
        latex: String.raw`\nabla_{\mathbf{w}}\mathcal{L}`,
        plainEnglish: 'Uphill slope vector computed via Chain Rule',
        sem1Equivalent: 'Gradient vector [dL/dw_1, ..., dL/dw_d]',
        meaningInCode: 'grad = (2/N) * (X.T @ err)',
      },
      {
        id: 'gd-sym-err',
        latex: String.raw`(\mathbf{X}\mathbf{w} - \mathbf{y})`,
        plainEnglish: 'Signed prediction residual for all N samples',
        sem1Equivalent: 'Outer derivative factor (f(x) - y)',
        meaningInCode: 'err = (X @ w) - y',
      },
    ],
    expandableSteps: [
      {
        id: 'gd-exp-1',
        label: 'Derive vectorized gradient from scalar MSE',
        collapsedLatex: String.raw`\nabla_{\mathbf{w}} \left[\frac{1}{N}\|\mathbf{X}\mathbf{w} - \mathbf{y}\|_2^2\right] = \frac{2}{N}\mathbf{X}^T(\mathbf{X}\mathbf{w} - \mathbf{y})`,
        expandedStepsLatex: [
          String.raw`\mathcal{L}(\mathbf{w}) = \frac{1}{N}\sum_{i=1}^N (\hat{y}_i - y_i)^2, \quad \hat{\mathbf{y}} = \mathbf{X}\mathbf{w}`,
          String.raw`\text{Outer slope: } \frac{\partial \mathcal{L}}{\partial \hat{\mathbf{y}}} = \frac{2}{N}(\hat{\mathbf{y}} - \mathbf{y}) \in \mathbb{R}^{N \times 1}`,
          String.raw`\text{Inner Jacobian: } \frac{\partial \hat{\mathbf{y}}}{\partial \mathbf{w}} = \mathbf{X} \implies \text{Chain Rule aligns shapes as } \mathbf{X}^T \frac{\partial \mathcal{L}}{\partial \hat{\mathbf{y}}}`,
          String.raw`\therefore \mathbf{w}_{t+1} = \mathbf{w}_t - \alpha \cdot \frac{2}{N}\mathbf{X}^T(\mathbf{X}\mathbf{w}_t - \mathbf{y})`,
        ],
        explanation: 'Expanding reveals that X.T is not an arbitrary trick — it is the exact Chain Rule inner derivative aligning (d, N) with (N, 1).',
      },
      {
        id: 'gd-exp-2',
        label: 'Why the minus sign guarantees descent',
        collapsedLatex: String.raw`\Delta \mathcal{L} \approx \nabla\mathcal{L}^T (-\alpha \nabla\mathcal{L}) = -\alpha \|\nabla\mathcal{L}\|_2^2 \le 0`,
        expandedStepsLatex: [
          String.raw`\text{First-order Taylor approximation: } \mathcal{L}(\mathbf{w} + \Delta\mathbf{w}) \approx \mathcal{L}(\mathbf{w}) + \nabla\mathcal{L}^T \Delta\mathbf{w}`,
          String.raw`\text{Set } \Delta\mathbf{w} = -\alpha \nabla\mathcal{L} \implies \nabla\mathcal{L}^T \Delta\mathbf{w} = -\alpha \|\nabla\mathcal{L}\|_2^2`,
          String.raw`\text{Since } \alpha > 0 \text{ and } \|\nabla\mathcal{L}\|_2^2 \ge 0, \; \mathcal{L} \text{ strictly decreases for small } \alpha`,
        ],
        explanation: 'Stepping opposite the gradient gives the steepest local drop in squared norm.',
      },
    ],
    pipelineSteps: [
      { stepNumber: 1, title: 'Linear Projection', latex: String.raw`\hat{\mathbf{y}} = \mathbf{X}\mathbf{w}`, plainEnglish: 'Multiply (N, d) inputs by (d, 1) weights for batch predictions.', linkedTokenId: 'gd-forward' },
      { stepNumber: 2, title: 'Residual Error', latex: String.raw`\mathbf{e} = \hat{\mathbf{y}} - \mathbf{y}`, plainEnglish: 'Measure signed overshoot or undershoot per sample.', linkedTokenId: 'gd-forward' },
      { stepNumber: 3, title: 'Chain Rule & Transpose Scaling', latex: String.raw`\mathbf{g} = \frac{2}{N}\mathbf{X}^T \mathbf{e}`, plainEnglish: 'Align (d, N) @ (N, 1) to sum error responsibility per weight.', linkedTokenId: 'gd-chain' },
      { stepNumber: 4, title: 'Downhill Step Update', latex: String.raw`\mathbf{w} \leftarrow \mathbf{w} - \alpha \mathbf{g}`, plainEnglish: 'Nudge weights opposite uphill slope scaled by α.', linkedTokenId: 'gd-lr' },
    ],
    explainBack: {
      prompt: 'Summarize the 4-stage Gradient Descent loop in plain English as if explaining to a Sem 2 student.',
      checkpoints: [
        { id: 'gd-c1', label: 'Predict with X @ w and subtract truth y for residual error', keywords: ['predict', 'error', 'residual', 'subtract'] },
        { id: 'gd-c2', label: 'Use Chain Rule & X.T to accumulate each weight’s slope', keywords: ['chain', 'transpose', 'x.t', 'gradient', 'slope'] },
        { id: 'gd-c3', label: 'Step opposite the gradient using learning rate alpha', keywords: ['opposite', 'minus', 'alpha', 'learning rate', 'downhill'] },
        { id: 'gd-c4', label: 'Too large alpha overshoots and diverges', keywords: ['overshoot', 'diverge', 'oscillate', 'large'] },
      ],
    },
    ladder: {
      simpleRule: {
        title: 'New Weight = Old Weight − Step Size × Slope',
        latex: String.raw`\mathbf{w} \leftarrow \mathbf{w} - \alpha \nabla_{\mathbf{w}}\mathcal{L}`,
        summary: 'Compute where the error hill rises steepest, then take one calibrated step in the opposite direction.',
      },
      numericalExample: {
        title: '1-step update on L(w) = (w - 3)^2',
        input: 'Start w = 0.0, learning rate alpha = 0.2',
        calculationLatex: String.raw`\nabla L(0) = 2(0 - 3) = -6 \implies w_1 = 0 - 0.2(-6) = 1.2`,
        output: 'Loss drops from 9.00 -> 3.24 in a single step toward w* = 3',
      },
      visualIntuition: {
        title: 'Blindfolded hiker walking down a valley',
        caption: 'Feel the ground slope beneath your boots (gradient) and step downhill proportional to steepness.',
        takeaway: 'Too small alpha crawls forever; too large alpha overshoots the opposite wall and explodes.',
      },
      realWorldAI: {
        title: 'Training Linear, Logistic & Deep Neural Models',
        domain: 'Every Modern AI Stack',
        summary: 'Adam, SGD, and AdamW inside PyTorch and JAX are direct momentum/adaptive descendants of this exact update equation.',
      },
    },
    audioRecap: {
      id: 'audio-gd',
      title: '3-Min Commute Recap: Gradient Descent Under the Hood',
      durationLabel: '02:55',
      segments: [
        {
          id: 'gd-a1',
          text: 'Welcome to your 3-minute commute recap on Gradient Descent — the loop running underneath almost every machine learning library.',
          visualCue: 'w <- w - alpha * grad',
        },
        {
          id: 'gd-a2',
          text: 'First, forward pass: multiply your N by d input table X by weights w to get predictions y_hat, then subtract true targets y to measure residuals.',
          visualCue: 'err = (X @ w) - y',
        },
        {
          id: 'gd-a3',
          text: 'Second, Chain Rule backward: take the outer MSE slope 2 over N times error, and multiply by X transposed so every feature collects its exact responsibility.',
          visualCue: 'grad = (2/N) * (X.T @ err)',
        },
        {
          id: 'gd-a4',
          text: 'Third, update: subtract learning rate alpha times grad. If alpha is tiny, training stalls; if alpha is too large, weights bounce across the valley and diverge.',
          visualCue: 'w = w - alpha * grad',
        },
      ],
    },
    videoCards: [
      {
        id: 'vid-gd-1',
        title: 'Gradient Descent, How Neural Networks Learn',
        creator: '3Blue1Brown',
        duration: '21:00',
        url: 'https://www.youtube.com/watch?v=IHZwWFHWa-w',
        timestamps: [
          { time: '03:18', label: 'Cost function valley intuition' },
          { time: '08:42', label: 'Negative gradient vector direction' },
          { time: '14:10', label: 'Why step size matters' },
        ],
      },
      {
        id: 'vid-gd-2',
        title: 'Gradient Descent Step-by-Step in Python',
        creator: 'StatQuest with Josh Starmer',
        duration: '15:46',
        url: 'https://www.youtube.com/watch?v=sDv4f4s2SB8',
        timestamps: [
          { time: '02:05', label: 'Derivative on residual curve' },
          { time: '09:30', label: 'Shrinking steps near minimum' },
        ],
      },
    ],
    mathCodePairs: [
      {
        tokenId: 'gd-forward',
        label: 'Forward Prediction & Residual',
        katexFragment: String.raw`(\mathbf{X}\mathbf{w} - \mathbf{y})`,
        pythonLines: [4, 5],
        pytorchLines: [4, 5],
        accentHex: '#2563EB',
        plainEnglish: 'Computes model predictions X @ w and subtracts target vector y to get signed errors.',
        sem1Bridge: 'Outer factor (y_hat - y) from squared-error differentiation.',
      },
      {
        tokenId: 'gd-chain',
        label: 'Chain Rule + Matrix Transpose',
        katexFragment: String.raw`\frac{2}{N}\mathbf{X}^T`,
        pythonLines: [6],
        pytorchLines: [6],
        accentHex: '#059669',
        plainEnglish: 'Propagates residual error back to every weight via transposed feature matrix X.T.',
        sem1Bridge: 'Sem 1 Chain Rule inner derivative (d y_hat / dw = X) aligned via .T.',
      },
      {
        tokenId: 'gd-lr',
        label: 'Learning Rate Step Size',
        katexFragment: String.raw`-\alpha`,
        pythonLines: [7],
        pytorchLines: [7],
        accentHex: '#D97706',
        plainEnglish: 'Scales the downhill step; subtracting moves opposite the uphill gradient.',
        sem1Bridge: 'Step multiplier controlling convergence vs. overshoot oscillation.',
      },
      {
        tokenId: 'gd-update',
        label: 'Weight Vector Assignment',
        katexFragment: String.raw`\mathbf{w}_{t+1} \leftarrow \mathbf{w}_t`,
        pythonLines: [3, 7],
        pytorchLines: [3, 8],
        accentHex: '#DB2777',
        plainEnglish: 'Updates weight array in-place every epoch until gradient norm approaches zero.',
        sem1Bridge: 'Iterative fixed-point update on R^d parameter space.',
      },
    ],
    numpyCode: [
      'import numpy as np',
      'N = X.shape[0]',
      'for epoch in range(epochs):',
      '    y_hat = X @ w                      # (N, d) @ (d, 1) -> (N, 1)',
      '    err = y_hat - y                    # Outer MSE residual (N, 1)',
      '    grad = (2.0 / N) * (X.T @ err)     # Chain rule: (d, N) @ (N, 1) -> (d, 1)',
      '    w = w - alpha * grad               # Step downhill in weight space',
    ],
    pytorchCode: [
      'import torch',
      'optimizer = torch.optim.SGD([w], lr=alpha)',
      'for epoch in range(epochs):',
      '    y_hat = X @ w',
      '    loss = torch.mean((y_hat - y) ** 2)',
      '    loss.backward()        # Hides (2/N) * (X.T @ err) inside autograd',
      '    optimizer.step()       # Hides w = w - alpha * grad',
      '    optimizer.zero_grad()',
    ],
    vivaCards: [
      {
        id: 'gd-viva-1',
        question: 'Why does loss suddenly spike to NaN when learning rate alpha is set too high?',
        trapAnswer: 'Because the computer runs out of floating-point precision for small numbers.',
        intuitionAnswer: 'Each step overshoots past the minimum onto a steeper wall of the parabola, making the next gradient even larger until weights diverge exponentially.',
      },
      {
        id: 'gd-viva-2',
        question: 'Why do we divide by N inside grad = (2/N) * (X.T @ err)?',
        trapAnswer: 'To normalize features between 0 and 1.',
        intuitionAnswer: 'Averaging over batch size N keeps gradient magnitude independent of dataset size, so the same learning rate works for 100 or 100,000 rows.',
      },
      {
        id: 'gd-viva-3',
        question: 'In PyTorch, what happens if you omit optimizer.zero_grad() inside the training loop?',
        trapAnswer: 'PyTorch throws a runtime shape error.',
        intuitionAnswer: 'Gradients accumulate (+=) across epochs instead of resetting, effectively multiplying the step size unpredictably.',
      },
    ],
  },
  {
    id: 'eigenvalues-pca',
    title: 'Eigenvalues & PCA',
    shortTitle: 'Eigenvalues & PCA',
    kind: 'ml-target',
    depth: 'full',
    semesterTag: 'Sem 4 • Dimensionality Reduction',
    prerequisites: ['dot-product-projections', 'variance-covariance', 'eigen-basics'],
    position: { x: 460, y: 490 },
    summary:
      'Rotate centered data onto orthogonal covariance eigenvectors so the top k axes retain maximum variance.',
    mathSymbols: [
      {
        id: 'pca-xc',
        latex: String.raw`\tilde{\mathbf{X}}`,
        plainEnglish: 'Mean-centered data matrix (origin moved to data cloud center)',
        sem1Equivalent: 'Shifted coordinates (x - x_bar)',
        meaningInCode: 'X_c = X - X.mean(axis=0)',
      },
      {
        id: 'pca-cov',
        latex: String.raw`\Sigma`,
        plainEnglish: 'd × d feature covariance matrix',
        sem1Equivalent: 'Symmetric bilinear matrix A = X_c^T X_c / (N-1)',
        meaningInCode: 'cov = (X_c.T @ X_c) / (N - 1)',
      },
      {
        id: 'pca-vk',
        latex: String.raw`\mathbf{V}_k`,
        plainEnglish: 'Top k unit eigenvectors ranked by descending eigenvalue',
        sem1Equivalent: 'Orthonormal basis columns [v_1, ..., v_k]',
        meaningInCode: 'V_k = vecs[:, order[:k]]',
      },
      {
        id: 'pca-z',
        latex: String.raw`\mathbf{Z}`,
        plainEnglish: 'Compressed k-dimensional latent coordinates',
        sem1Equivalent: 'Dot product projections onto new basis',
        meaningInCode: 'Z = X_c @ V_k',
      },
    ],
    expandableSteps: [
      {
        id: 'pca-exp-1',
        label: 'Why maximizing projected variance yields Σv = λv',
        collapsedLatex: String.raw`\max_{\|\mathbf{v}\|=1} \mathbf{v}^T \Sigma \mathbf{v} \implies \Sigma \mathbf{v} = \lambda \mathbf{v}`,
        expandedStepsLatex: [
          String.raw`\text{Projected variance along } \mathbf{v}: \; \frac{1}{N-1}\|\tilde{\mathbf{X}}\mathbf{v}\|^2 = \mathbf{v}^T \left(\frac{1}{N-1}\tilde{\mathbf{X}}^T \tilde{\mathbf{X}}\right)\mathbf{v} = \mathbf{v}^T \Sigma \mathbf{v}`,
          String.raw`\text{Lagrangian with unit constraint } \mathbf{v}^T\mathbf{v}=1: \; \mathcal{J}(\mathbf{v}) = \mathbf{v}^T \Sigma \mathbf{v} - \lambda(\mathbf{v}^T\mathbf{v} - 1)`,
          String.raw`\nabla_{\mathbf{v}} \mathcal{J} = 2\Sigma\mathbf{v} - 2\lambda\mathbf{v} = \mathbf{0} \implies \Sigma \mathbf{v} = \lambda \mathbf{v}`,
        ],
        explanation: 'The eigenvector of the covariance matrix is mathematically guaranteed to maximize spread while keeping axes orthogonal.',
      },
    ],
    pipelineSteps: [
      { stepNumber: 1, title: 'Mean-Center Features', latex: String.raw`\tilde{\mathbf{X}} = \mathbf{X} - \boldsymbol{\mu}`, plainEnglish: 'Shift data cloud centroid to (0, 0).', linkedTokenId: 'pca-center' },
      { stepNumber: 2, title: 'Build Covariance Matrix', latex: String.raw`\Sigma = \frac{1}{N-1}\tilde{\mathbf{X}}^T \tilde{\mathbf{X}}`, plainEnglish: 'Capture pairwise feature variance in symmetric (d, d) matrix.', linkedTokenId: 'pca-cov-pair' },
      { stepNumber: 3, title: 'Eigendecompose & Sort', latex: String.raw`\Sigma \mathbf{V} = \mathbf{V}\Lambda, \; \lambda_1 \ge \dots \ge \lambda_k`, plainEnglish: 'Extract orthogonal axes and keep top k.', linkedTokenId: 'pca-eig-pair' },
      { stepNumber: 4, title: 'Dot-Project to Subspace', latex: String.raw`\mathbf{Z} = \tilde{\mathbf{X}}\mathbf{V}_k`, plainEnglish: 'Compress (N, d) samples down to (N, k) coordinates.', linkedTokenId: 'pca-proj-pair' },
    ],
    explainBack: {
      prompt: 'Walk through the 4 PCA stages in plain English—why center, why covariance, why eigenvectors, and how projection compresses data.',
      checkpoints: [
        { id: 'pca-c1', label: 'Mean-center columns before measuring covariance', keywords: ['center', 'mean', 'subtract'] },
        { id: 'pca-c2', label: 'Covariance matrix measures pairwise feature spread', keywords: ['covariance', 'spread', 'correlation'] },
        { id: 'pca-c3', label: 'Top eigenvectors sorted by largest eigenvalue become new axes', keywords: ['eigenvector', 'eigenvalue', 'sort', 'largest'] },
        { id: 'pca-c4', label: 'Dot product X_c @ V_k projects data to k dimensions', keywords: ['project', 'dot', 'compress', 'dimension'] },
      ],
    },
    ladder: {
      simpleRule: {
        title: 'Center → Covariance → Eigenvectors → Project',
        latex: String.raw`\mathbf{Z} = \tilde{\mathbf{X}}\mathbf{V}_k`,
        summary: 'Find the orthogonal axes of widest data spread and drop axes that mostly hold noise.',
      },
      numericalExample: {
        title: 'Compressing 2D correlated data to 1D',
        input: '100 samples in R^2 with lambda_1 = 4.6, lambda_2 = 0.4',
        calculationLatex: String.raw`\text{Explained Ratio} = \frac{4.6}{4.6 + 0.4} = 92\%`,
        output: 'Dropping PC2 cuts storage in half while keeping 92% of signal variance',
      },
      visualIntuition: {
        title: 'Rotating your camera to catch the widest silhouette',
        caption: 'PC1 aligns with the longest stretch of the scatter ellipse; PC2 sits strictly 90 degrees across.',
        takeaway: 'Higher correlation between features lets PCA compress more aggressively without losing information.',
      },
      realWorldAI: {
        title: 'Face Unlock Eigenfaces & Genomics Viz',
        domain: 'Vision & Bioinformatics',
        summary: 'Compresses 4,096-pixel face portraits or 20,000 gene counts into clean 2D/32D coordinates.',
      },
    },
    audioRecap: {
      id: 'audio-pca',
      title: '3-Min Commute Recap: How PCA Finds Principal Axes',
      durationLabel: '02:45',
      segments: [
        {
          id: 'pca-a1',
          text: 'Suppose you have fifty correlated sensors, and half of them measure overlapping motion. PCA compresses them into a few independent summary axes.',
          visualCue: 'X (N, d) -> Z (N, k)',
        },
        {
          id: 'pca-a2',
          text: 'Step one: center every column by subtracting its mean, then multiply X_c transposed by X_c over N minus 1 to get the covariance matrix Sigma.',
          visualCue: 'cov = (X_c.T @ X_c) / (N - 1)',
        },
        {
          id: 'pca-a3',
          text: 'Step two: run np.linalg.eigh on Sigma. The eigenvectors are perpendicular directions in data space, and each eigenvalue tells you the variance along that axis.',
          visualCue: 'vals, vecs = np.linalg.eigh(cov)',
        },
        {
          id: 'pca-a4',
          text: 'Step three: sort eigenvalues descending, keep the top k eigenvector columns V_k, and dot-project X_c @ V_k to get your compressed embeddings.',
          visualCue: 'Z = X_c @ V_k',
        },
      ],
    },
    videoCards: [
      {
        id: 'vid-pca-1',
        title: 'StatQuest: Principal Component Analysis (PCA)',
        creator: 'StatQuest with Josh Starmer',
        duration: '21:57',
        url: 'https://www.youtube.com/watch?v=FgakZw6K1QQ',
        timestamps: [
          { time: '02:14', label: 'Centering around origin' },
          { time: '06:45', label: 'Maximizing projected squared distances' },
          { time: '14:20', label: 'Scree plot & explained variance' },
        ],
      },
    ],
    mathCodePairs: [
      {
        tokenId: 'pca-center',
        label: 'Column Mean Centering',
        katexFragment: String.raw`\tilde{\mathbf{X}} = \mathbf{X} - \boldsymbol{\mu}`,
        pythonLines: [2],
        pytorchLines: [2],
        accentHex: '#2563EB',
        plainEnglish: 'Shifts data cloud center to (0, 0) so variance is measured around the centroid.',
        sem1Bridge: 'Subtracts sample mean x_bar from every feature column.',
      },
      {
        tokenId: 'pca-cov-pair',
        label: 'Feature Covariance Matrix',
        katexFragment: String.raw`\Sigma = \frac{1}{N-1}\tilde{\mathbf{X}}^T \tilde{\mathbf{X}}`,
        pythonLines: [3],
        pytorchLines: [3],
        accentHex: '#059669',
        plainEnglish: 'Builds the symmetric d × d pairwise covariance matrix.',
        sem1Bridge: 'Vectorized sample covariance across all d features.',
      },
      {
        tokenId: 'pca-eig-pair',
        label: 'Ranked Top-k Eigenvectors',
        katexFragment: String.raw`\mathbf{V}_k = [\mathbf{v}_1, \dots, \mathbf{v}_k]`,
        pythonLines: [4, 5, 6],
        pytorchLines: [4, 5],
        accentHex: '#D97706',
        plainEnglish: 'Computes eigendecomposition and sorts eigenvectors from highest to lowest eigenvalue.',
        sem1Bridge: 'Solves Sigma * v = lambda * v and orders basis axes by spread.',
      },
      {
        tokenId: 'pca-proj-pair',
        label: 'Orthogonal Subspace Projection',
        katexFragment: String.raw`\mathbf{Z} = \tilde{\mathbf{X}}\mathbf{V}_k`,
        pythonLines: [7],
        pytorchLines: [6],
        accentHex: '#DB2777',
        plainEnglish: 'Takes dot product of every centered sample with the top k eigenvectors.',
        sem1Bridge: 'Orthogonal projection coordinates onto unit basis V_k.',
      },
    ],
    numpyCode: [
      'import numpy as np',
      'X_c = X - X.mean(axis=0)                  # Center (N, d)',
      'cov = (X_c.T @ X_c) / (X.shape[0] - 1)    # Symmetric covariance (d, d)',
      'vals, vecs = np.linalg.eigh(cov)          # Real eigendecomposition',
      'order = np.argsort(vals)[::-1]            # Rank descending by variance',
      'V_k = vecs[:, order[:k]]                  # Top k eigenvectors (d, k)',
      'Z = X_c @ V_k                             # Compressed (N, d)@(d, k)->(N, k)',
    ],
    pytorchCode: [
      'import torch',
      'X_c = X - X.mean(dim=0)',
      'cov = (X_c.T @ X_c) / (X.shape[0] - 1)',
      'vals, vecs = torch.linalg.eigh(cov)       # Ascending order by default',
      'V_k = vecs[:, -k:].flip(dims=[1])         # Slice last k & reverse',
      'Z = X_c @ V_k',
    ],
    vivaCards: [
      {
        id: 'pca-viva-1',
        question: 'Why should features with different units (e.g. age in years vs salary in INR) be standardized before PCA?',
        trapAnswer: 'Because covariance fails if numbers exceed 1000.',
        intuitionAnswer: 'Unscaled salary has variance 10^10 while age has variance 10^2 — PCA would blindly assign 99.9% of PC1 to salary simply due to currency units.',
      },
      {
        id: 'pca-viva-2',
        question: 'What does an eigenvalue equal to 0 mean in PCA?',
        trapAnswer: 'That all data points equal zero.',
        intuitionAnswer: 'Zero variance along that eigenvector — meaning at least one feature is an exact linear combination of the others (100% redundant).',
      },
    ],
  },
  {
    id: 'softmax-cross-entropy',
    title: 'Softmax & Cross-Entropy',
    shortTitle: 'Softmax & Cross-Entropy',
    kind: 'ml-target',
    depth: 'preview',
    semesterTag: 'Sem 4 • Classification & Deep Learning (Preview)',
    prerequisites: ['log-probability', 'partial-derivatives', 'chain-rule'],
    position: { x: 460, y: 780 },
    summary:
      'Convert raw classifier scores (logits) into calibrated probabilities and backpropagate clean probability errors.',
    mathSymbols: [
      {
        id: 'sm-z',
        latex: String.raw`z_k - \max(\mathbf{z})`,
        plainEnglish: 'Max-shifted logit preventing exp() overflow',
        sem1Equivalent: 'Factoring out e^M from numerator & denominator',
        meaningInCode: 'z_shift = z - np.max(z, axis=1, keepdims=True)',
      },
      {
        id: 'sm-p',
        latex: String.raw`\hat{p}_k = \frac{e^{z_k}}{\sum_j e^{z_j}}`,
        plainEnglish: 'Normalized probability vector summing to 1.0',
        sem1Equivalent: 'Positive exponential weights normalized by total',
        meaningInCode: 'probs = exp_z / np.sum(exp_z, axis=1, keepdims=True)',
      },
      {
        id: 'sm-grad',
        latex: String.raw`\frac{\partial \mathcal{L}}{\partial \mathbf{z}} = \hat{\mathbf{p}} - \mathbf{y}`,
        plainEnglish: 'Elegant gradient: predicted probability minus one-hot truth',
        sem1Equivalent: 'Chain rule cancellation between log and exp',
        meaningInCode: 'dz = (probs - y_onehot) / N',
      },
    ],
    expandableSteps: [
      {
        id: 'sm-exp-1',
        label: 'Why shifting by max(z) never changes Softmax',
        collapsedLatex: String.raw`\frac{e^{z_k - c}}{\sum_j e^{z_j - c}} = \frac{e^{z_k}}{\sum_j e^{z_j}}`,
        expandedStepsLatex: [
          String.raw`\frac{e^{z_k - c}}{\sum_j e^{z_j - c}} = \frac{e^{-c}e^{z_k}}{e^{-c}\sum_j e^{z_j}} = \frac{e^{z_k}}{\sum_j e^{z_j}}`,
          String.raw`\text{Choosing } c = \max(\mathbf{z}) \text{ forces every exponent } \le 0, \text{ so } e^{z_k - c} \in (0, 1]`,
        ],
        explanation: 'Factoring out e^{-c} cancels algebraically while eliminating float64 overflow when logits exceed 709.',
      },
    ],
    pipelineSteps: [
      { stepNumber: 1, title: 'Stabilize Logits', latex: String.raw`\tilde{\mathbf{z}} = \mathbf{z} - \max(\mathbf{z})`, plainEnglish: 'Shift largest score to 0 so exp() stays ≤ 1.', linkedTokenId: 'sm-shift' },
      { stepNumber: 2, title: 'Normalize Exponentials', latex: String.raw`\hat{p}_k = \frac{e^{\tilde{z}_k}}{\sum_j e^{\tilde{z}_j}}`, plainEnglish: 'Turn positive weights into probabilities summing to 1.' },
      { stepNumber: 3, title: 'Cross-Entropy & Gradient', latex: String.raw`\nabla_{\mathbf{z}}\mathcal{L} = \hat{\mathbf{p}} - \mathbf{y}`, plainEnglish: 'Chain rule yields clean prediction-minus-truth error.', linkedTokenId: 'sm-grad-pair' },
    ],
    explainBack: {
      prompt: 'Explain how Softmax turns logits into probabilities safely and why its Cross-Entropy gradient becomes (p_hat - y).',
      checkpoints: [
        { id: 'sm-c1', label: 'Subtract max(z) to prevent exponential overflow', keywords: ['max', 'overflow', 'stable', 'shift'] },
        { id: 'sm-c2', label: 'Exponentiate and divide by sum so outputs sum to 1', keywords: ['exp', 'sum', 'probability', 'normalize'] },
        { id: 'sm-c3', label: 'Cross-entropy gradient simplifies to p_hat - y', keywords: ['gradient', 'p_hat', 'minus', 'chain'] },
      ],
    },
    ladder: {
      simpleRule: {
        title: 'Exponentiate, normalize, then penalize with −log',
        latex: String.raw`\mathcal{L} = -\sum_k y_k \log\left(\frac{e^{z_k}}{\sum_j e^{z_j}}\right)`,
        summary: 'Softmax turns arbitrary scores into probabilities summing to 1; Cross-Entropy rewards high confidence on the right class.',
      },
      numericalExample: {
        title: '3-class logits [2.0, 1.0, 0.1] for true class 0',
        input: 'logits = [2.0, 1.0, 0.1], true class = 0',
        calculationLatex: String.raw`e^{[2, 1, 0.1]} = [7.39, 2.72, 1.11] \implies \hat{p}_0 = \frac{7.39}{11.22} = 0.659`,
        output: 'Cross-Entropy loss = -ln(0.659) = 0.417',
      },
      visualIntuition: {
        title: 'Winner-take-most amplifier',
        caption: 'Exponentiation amplifies gaps between top logits while keeping runner-ups non-zero for gradient flow.',
        takeaway: 'Combined Softmax + Cross-Entropy gradient simplifies cleanly to (p_hat - y).',
      },
      realWorldAI: {
        title: 'ImageNet Classifiers & Next-Token Prediction',
        domain: 'Vision & LLMs',
        summary: 'Every token prediction in ChatGPT/Gemini applies Softmax over 50k–250k vocabulary logits.',
      },
    },
    audioRecap: {
      id: 'audio-sm',
      title: 'Softmax & Cross-Entropy in 2 Minutes',
      durationLabel: '02:00',
      segments: [
        { id: 'sm-a1', text: 'Raw neural layers output arbitrary positive or negative numbers called logits.', visualCue: 'z = [2.0, 1.0, -0.5]' },
        { id: 'sm-a2', text: 'To turn them into probabilities without crashing on large exponents, subtract max(z) first, take exp, and divide by the row sum.', visualCue: 'probs = exp(z - max) / sum' },
        { id: 'sm-a3', text: 'When paired with negative log-likelihood, the Chain Rule cancels messiness and leaves the cleanest gradient in ML: predicted probability minus truth.', visualCue: 'dL/dz = probs - y_onehot' },
      ],
    },
    videoCards: [
      {
        id: 'vid-sm-1',
        title: 'Softmax & Cross-Entropy Derivative Clearly Explained',
        creator: 'StatQuest with Josh Starmer',
        duration: '14:18',
        url: 'https://www.youtube.com/watch?v=6ArSys5qHAU',
        timestamps: [
          { time: '01:50', label: 'Why Softmax beats raw division' },
          { time: '08:12', label: 'Cross-entropy derivative simplification' },
        ],
      },
    ],
    mathCodePairs: [
      {
        tokenId: 'sm-shift',
        label: 'Max-Shift Numerical Stability',
        katexFragment: String.raw`z - \max(z)`,
        pythonLines: [2],
        accentHex: '#2563EB',
        plainEnglish: 'Prevents exp(1000) -> inf NaN overflow without altering output probabilities.',
        sem1Bridge: 'Algebraic cancellation of common exponential factor e^c.',
      },
      {
        tokenId: 'sm-grad-pair',
        label: 'Combined Softmax-CE Gradient',
        katexFragment: String.raw`\hat{\mathbf{p}} - \mathbf{y}`,
        pythonLines: [5],
        accentHex: '#059669',
        plainEnglish: 'Exact gradient with respect to logits via Chain Rule.',
        sem1Bridge: 'Derivative of -ln(softmax(z)) simplifies to probability error.',
      },
    ],
    numpyCode: [
      'import numpy as np',
      'z_shift = z - np.max(z, axis=1, keepdims=True)',
      'probs = np.exp(z_shift) / np.sum(np.exp(z_shift), axis=1, keepdims=True)',
      'loss = -np.mean(np.sum(y_onehot * np.log(probs + 1e-12), axis=1))',
      'dz = (probs - y_onehot) / z.shape[0]',
    ],
    pytorchCode: [
      'import torch.nn.functional as F',
      '# Combines log-softmax + NLLLoss stably in one call',
      'loss = F.cross_entropy(logits, targets)',
      'loss.backward()',
    ],
    vivaCards: [
      {
        id: 'sm-viva-1',
        question: 'Why does F.cross_entropy take raw logits instead of Softmax probabilities?',
        trapAnswer: 'Because PyTorch prefers smaller arrays.',
        intuitionAnswer: 'Combining log and softmax via the Log-Sum-Exp trick prevents underflow/overflow precision loss when probabilities are tiny.',
      },
    ],
  },
];

export const DIAGNOSTIC_QUIZZES: DiagnosticQuiz[] = [
  {
    id: 'quiz-gradient-descent',
    topicId: 'gradient-descent',
    estimatedMinutes: 5,
    questions: [
      {
        id: 'gd-q1',
        prerequisiteNodeId: 'partial-derivatives',
        prompt: 'For loss L(w1, w2) = 3w1^2 + 5w2, what is the partial derivative dL/dw1 at (w1 = 2, w2 = 10)?',
        latexPrompt: String.raw`\frac{\partial}{\partial w_1}\left(3w_1^2 + 5w_2\right)\Big|_{(2,10)}`,
        options: ['12 (treats 5w2 as constant 0)', '17 (adds 5w2 derivative)', '6 (forgets w1 = 2)'],
        correctIndex: 0,
        remediationSummary:
          'When taking a partial derivative with respect to w1, freeze every other variable (5w2) as a constant whose derivative is 0.',
      },
      {
        id: 'gd-q2',
        prerequisiteNodeId: 'chain-rule',
        prompt: 'Given prediction y_hat = x * w and loss L = (y_hat - y)^2, what does the Chain Rule yield for dL/dw?',
        latexPrompt: String.raw`\frac{\partial \mathcal{L}}{\partial w} = \frac{\partial \mathcal{L}}{\partial \hat{y}} \cdot \frac{\partial \hat{y}}{\partial w}`,
        options: [
          '2(y_hat - y) * x',
          '2(y_hat - y) (missing inner derivative x)',
          '(y_hat - y)^2 * x',
        ],
        correctIndex: 0,
        remediationSummary:
          'Backpropagation multiplies the outer loss derivative 2(y_hat - y) by the inner slope dy_hat/dw = x.',
      },
      {
        id: 'gd-q3',
        prerequisiteNodeId: 'matrix-mult-transpose',
        prompt: 'If X has shape (128, 6) and residual error e = (y_hat - y) has shape (128, 1), which NumPy op gives weight gradient shape (6, 1)?',
        options: ['X.T @ e', 'X @ e', 'e @ X.T'],
        correctIndex: 0,
        remediationSummary:
          'Transposing X from (128, 6) to (6, 128) aligns the batch dimension 128 with error (128, 1), producing gradient shape (6, 1).',
      },
    ],
  },
  {
    id: 'quiz-eigenvalues-pca',
    topicId: 'eigenvalues-pca',
    estimatedMinutes: 5,
    questions: [
      {
        id: 'pca-q1',
        prerequisiteNodeId: 'dot-product-projections',
        prompt: 'To project a centered sample x = [3, 4] onto unit eigenvector u = [1, 0], what is its compressed 1D coordinate?',
        latexPrompt: String.raw`z = \mathbf{x} \cdot \mathbf{u} = [3, 4] \cdot [1, 0]`,
        options: ['3', '5', '4'],
        correctIndex: 0,
        remediationSummary:
          'Projecting onto a unit vector u is simply the dot product x dot u, reading off the shadow length along u.',
      },
      {
        id: 'pca-q2',
        prerequisiteNodeId: 'variance-covariance',
        prompt: 'Why must you compute X_c = X - X.mean(axis=0) before forming the covariance matrix X_c.T @ X_c / (N - 1)?',
        options: [
          'Without centering, PC1 points toward the dataset mean instead of the axis of maximum spread',
          'To ensure all matrix entries are positive integers',
          'Because NumPy cannot multiply uncentered matrices',
        ],
        correctIndex: 0,
        remediationSummary:
          'Covariance measures spread around the mean; skipping centering skews the top eigenvector toward the origin offset.',
      },
      {
        id: 'pca-q3',
        prerequisiteNodeId: 'eigen-basics',
        prompt: 'A 2D covariance matrix has eigenvalues [0.5, 4.5] returned in ascending order by np.linalg.eigh. Which eigenvector is PC1?',
        options: [
          'The eigenvector paired with 4.5 (largest eigenvalue)',
          'The eigenvector paired with 0.5 (first column)',
          'The average of both eigenvectors',
        ],
        correctIndex: 0,
        remediationSummary:
          'PC1 always corresponds to the largest eigenvalue because eigenvalues measure captured variance along each principal axis.',
      },
    ],
  },
  {
    id: 'quiz-softmax-cross-entropy',
    topicId: 'softmax-cross-entropy',
    estimatedMinutes: 5,
    questions: [
      {
        id: 'sm-q1',
        prerequisiteNodeId: 'log-probability',
        prompt: 'Why do classifiers minimize -log(p_true) rather than raw (1 - p_true)?',
        options: [
          '-log(p) stays numerically stable in sums and explodes steeply when confident predictions are wrong',
          '-log(p) bounds all loss values strictly below 1.0',
          '-log(p) eliminates the need for learning rates',
        ],
        correctIndex: 0,
        remediationSummary:
          'Negative log-likelihood turns probability products into stable sums and applies heavy gradients when p_true nears 0.',
      },
      {
        id: 'sm-q2',
        prerequisiteNodeId: 'partial-derivatives',
        prompt: 'When differentiating Softmax sum_j exp(z_j) with respect to a single logit z_k, how many terms in the denominator depend on z_k?',
        options: [
          'Only the k-th term exp(z_k); all other exp(z_j) act as constants',
          'Every term in the sum changes with z_k',
          'Zero terms depend on z_k',
        ],
        correctIndex: 0,
        remediationSummary:
          'For j != k, exp(z_j) is constant with respect to z_k, so its partial derivative is 0.',
      },
      {
        id: 'sm-q3',
        prerequisiteNodeId: 'chain-rule',
        prompt: 'When applying the Chain Rule across Cross-Entropy L = -log(p_y) and Softmax p = softmax(z), what does dL/dz simplify to?',
        latexPrompt: String.raw`\frac{\partial \mathcal{L}}{\partial \mathbf{z}} = \frac{\partial \mathcal{L}}{\partial \mathbf{p}} \cdot \frac{\partial \mathbf{p}}{\partial \mathbf{z}}`,
        options: [
          'p_hat - y_onehot (predicted probability minus target)',
          'exp(z) * y_onehot',
          'log(p_hat) / N',
        ],
        correctIndex: 0,
        remediationSummary:
          'The outer -1/p derivative and Softmax Jacobian cancel cleanly via Chain Rule into (p_hat - y_onehot).',
      },
    ],
  },
];

export const REAL_LIFE_HOOKS: RealLifeHookDemo[] = [
  {
    id: 'hook-face-unlock',
    topicId: 'eigenvalues-pca',
    title: 'Face Unlock Eigenfaces',
    domain: 'Biometric Security',
    hookMinutes: '3-Min Hook',
    question: 'Why does your phone compare 32 numbers instead of 12,000,000 raw camera pixels?',
    takeaway: 'PCA projects aligned facial geometry onto top eigenvectors, cutting comparison cost by >99%.',
  },
  {
    id: 'hook-music-rec',
    topicId: 'eigenvalues-pca',
    title: 'Music Mood Vector Matcher',
    domain: 'Audio Streaming',
    hookMinutes: '3-Min Hook',
    question: 'How does a playlist queue spot tracks matching your late-night vibe?',
    takeaway: 'Audio features are centered and scored with normalized dot products (cosine similarity).',
  },
  {
    id: 'hook-braking-loss',
    topicId: 'gradient-descent',
    title: 'Autonomous Braking Calibration',
    domain: 'ADAS / Robotics',
    hookMinutes: '3-Min Hook',
    question: 'What happens if an adaptive braking controller sets its learning step alpha too high?',
    takeaway: 'Overshooting the minimum braking distance causes harsh oscillation — identical to gradient divergence.',
  },
];

export function getTopicById(id: string): TopicNode {
  return TOPIC_NODES.find((node) => node.id === id) ?? TOPIC_NODES[7]; // default to gradient-descent
}

export function getQuizForTopic(topicId: string): DiagnosticQuiz | undefined {
  return DIAGNOSTIC_QUIZZES.find((q) => q.topicId === topicId);
}
