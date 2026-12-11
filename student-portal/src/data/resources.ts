import { TopicId } from '@/types/portal';

export interface CuratedResourceItem {
  id: string;
  topicId: TopicId;
  conceptIds: string[];
  format: 'visual' | 'video' | 'reference' | 'flashcards' | 'text';
  title: string;
  provider: string;
  url?: string;
  internalAction?: {
    stage: 'studio' | 'teaching-kit';
    studioTab?: 'understand' | 'math' | 'code' | 'experiment' | 'review';
    label: string;
  };
  gapAddressed: string;
  segmentLabel?: string;
  estimatedDuration: string;
  language: string;
  captionsOrTranscript: string;
  followUpQuestion?: string;
  reviewedAt: string;
  published: boolean;
}

/**
 * Curated, human-reviewed resources for the Resources Hub (F3, #08, #09, #25, #27).
 * Note: Audio recaps (#05) are excluded; no synthetic URLs or empty audio players.
 */
export const CURATED_RESOURCES: CuratedResourceItem[] = [
  {
    id: 'res-gd-guide',
    topicId: 'gradient-descent',
    conceptIds: ['Gradient Sign & Update Direction', 'Learning Rate Stability'],
    format: 'visual',
    title: 'Gradient Descent — One-Page Visual Cheat Sheet',
    provider: 'Math-to-ML Authored Guide',
    internalAction: { stage: 'studio', studioTab: 'review', label: 'Open Visual Cheat Sheet' },
    gapAddressed: 'Quick summary of update rule, sign convention, learning-rate regimes, and batch shapes.',
    estimatedDuration: '2 min read',
    language: 'English',
    captionsOrTranscript: 'Accessible HTML + print stylesheet',
    reviewedAt: '2026-12-10',
    published: true,
  },
  {
    id: 'res-gd-video',
    topicId: 'gradient-descent',
    conceptIds: ['Gradient Sign & Update Direction', 'Loss Surface Intuition'],
    format: 'video',
    title: 'Gradient Descent, How Neural Networks Learn',
    provider: '3Blue1Brown (YouTube)',
    url: 'https://www.youtube.com/watch?v=IHZwWFHWa-w',
    gapAddressed: 'Visualizing negative gradient steps on a loss landscape.',
    segmentLabel: '03:15 – 07:30 (Walking downhill with negative gradient)',
    estimatedDuration: '4 min segment',
    language: 'English',
    captionsOrTranscript: 'YouTube captions available; text intuition also in Studio Understand tab',
    followUpQuestion: 'Why does subtracting a negative derivative move the weight to the right?',
    reviewedAt: '2026-12-10',
    published: true,
  },
  {
    id: 'res-gd-kit',
    topicId: 'gradient-descent',
    conceptIds: ['Partial Derivative Sensitivity', 'Chain Rule for MSE', 'Transpose Alignment'],
    format: 'reference',
    title: 'Teacher Cross-Subject Starter Kit: Gradient Descent',
    provider: 'RVCE AIML Cross-Subject Kit (Read-Only)',
    internalAction: { stage: 'teaching-kit', label: 'Open Teaching Kit' },
    gapAddressed: 'Bridges Sem 1 Calculus & Matrix Transpose notation directly to ML optimization.',
    estimatedDuration: '1-page handout',
    language: 'English',
    captionsOrTranscript: 'Accessible HTML + print view',
    reviewedAt: '2026-12-10',
    published: true,
  },
  {
    id: 'res-gd-viva',
    topicId: 'gradient-descent',
    conceptIds: ['Learning Rate Stability', 'Gradient Sign & Update Direction'],
    format: 'flashcards',
    title: 'Gradient Descent — Conceptual Viva & Recall Cards',
    provider: 'Math-to-ML Authored Viva Bank',
    internalAction: { stage: 'studio', studioTab: 'review', label: 'Open Viva Cards' },
    gapAddressed: 'Why/what-if conceptual questions with common traps and intuitive explanations.',
    estimatedDuration: '3 min',
    language: 'English',
    captionsOrTranscript: 'Accessible interactive cards',
    reviewedAt: '2026-12-10',
    published: true,
  },
  {
    id: 'res-pca-guide',
    topicId: 'eigenvalues-pca',
    conceptIds: ['Mean Centering', 'Covariance Matrix Construction', 'Spectral Decomposition'],
    format: 'visual',
    title: 'PCA & Eigenvalues — One-Page Visual Cheat Sheet',
    provider: 'Math-to-ML Authored Guide',
    internalAction: { stage: 'studio', studioTab: 'review', label: 'Open Visual Cheat Sheet' },
    gapAddressed: 'Mean-centering, covariance matrix construction, eigenvalue sorting, and projection shapes.',
    estimatedDuration: '2 min read',
    language: 'English',
    captionsOrTranscript: 'Accessible HTML + print stylesheet',
    reviewedAt: '2026-12-10',
    published: true,
  },
  {
    id: 'res-pca-video',
    topicId: 'eigenvalues-pca',
    conceptIds: ['Spectral Decomposition', 'Explained Variance Ratio'],
    format: 'video',
    title: 'Eigenvectors and Eigenvalues Visually',
    provider: '3Blue1Brown (YouTube)',
    url: 'https://www.youtube.com/watch?v=PFDu9oVAE-g',
    gapAddressed: 'Why eigenvectors stay on their span and represent principal spread axes.',
    segmentLabel: '00:50 – 05:20 (Visualizing invariant directions)',
    estimatedDuration: '4.5 min segment',
    language: 'English',
    captionsOrTranscript: 'YouTube captions available; text equivalent in Studio Understand tab',
    followUpQuestion: 'What happens to PCA principal axes if you forget to subtract the column mean first?',
    reviewedAt: '2026-12-10',
    published: true,
  },
  {
    id: 'res-pca-kit',
    topicId: 'eigenvalues-pca',
    conceptIds: ['Spectral Decomposition', 'Orthogonal Projection'],
    format: 'reference',
    title: 'Teacher Cross-Subject Starter Kit: PCA & Eigenvalues',
    provider: 'RVCE AIML Cross-Subject Kit (Read-Only)',
    internalAction: { stage: 'teaching-kit', label: 'Open Teaching Kit' },
    gapAddressed: 'Maps Sem 2 Characteristic Equations & Projections to dimensionality reduction.',
    estimatedDuration: '1-page handout',
    language: 'English',
    captionsOrTranscript: 'Accessible HTML + print view',
    reviewedAt: '2026-12-10',
    published: true,
  },
  {
    id: 'res-softmax-guide',
    topicId: 'softmax-cross-entropy',
    conceptIds: ['Log-Loss Penalty', 'Numerical Stability'],
    format: 'visual',
    title: 'Softmax & Cross-Entropy — One-Page Visual Cheat Sheet',
    provider: 'Math-to-ML Authored Guide',
    internalAction: { stage: 'studio', studioTab: 'review', label: 'Open Visual Cheat Sheet' },
    gapAddressed: 'Max-shift overflow trick, row-wise normalization, and -log(p_y) penalty curve.',
    estimatedDuration: '2 min read',
    language: 'English',
    captionsOrTranscript: 'Accessible HTML + print stylesheet',
    reviewedAt: '2026-12-10',
    published: true,
  },
  {
    id: 'res-softmax-kit',
    topicId: 'softmax-cross-entropy',
    conceptIds: ['Log-Loss Penalty', 'Logit Matrix Shapes'],
    format: 'reference',
    title: 'Teacher Cross-Subject Starter Kit: Softmax & Cross-Entropy',
    provider: 'RVCE AIML Cross-Subject Kit (Read-Only)',
    internalAction: { stage: 'teaching-kit', label: 'Open Teaching Kit' },
    gapAddressed: 'Bridges exponential normalization and log-likelihood to multi-class classification.',
    estimatedDuration: '1-page handout',
    language: 'English',
    captionsOrTranscript: 'Accessible HTML + print view',
    reviewedAt: '2026-12-10',
    published: true,
  },
  {
    id: 'res-pd-video',
    topicId: 'partial-derivatives',
    conceptIds: ['Partial Derivative Sensitivity'],
    format: 'video',
    title: 'Partial Derivatives & Gradients Visually',
    provider: '3Blue1Brown (YouTube)',
    url: 'https://www.youtube.com/watch?v=GkB4vW16QHI',
    gapAddressed: 'Holding other variables constant while slicing a multivariable surface.',
    segmentLabel: '01:20 – 05:30 (Axis slicing & gradient direction)',
    estimatedDuration: '4 min segment',
    language: 'English',
    captionsOrTranscript: 'YouTube captions available; text equivalent in Studio Understand tab',
    followUpQuestion: 'Why does every term without w_j become zero when differentiating with respect to w_j?',
    reviewedAt: '2026-12-10',
    published: true,
  },
  {
    id: 'res-chain-text',
    topicId: 'chain-rule',
    conceptIds: ['Chain Rule for MSE', 'Backpropagation Flow'],
    format: 'text',
    title: 'Worked Example: Unrolling MSE Backpropagation with Chain Rule',
    provider: 'Math-to-ML Authored Walkthrough',
    internalAction: { stage: 'studio', studioTab: 'math', label: 'Open Step Expansion' },
    gapAddressed: 'Connecting outer loss derivative and inner linear derivative step by step.',
    estimatedDuration: '3 min read',
    language: 'English',
    captionsOrTranscript: 'Accessible HTML + KaTeX MathML',
    reviewedAt: '2026-12-10',
    published: true,
  },
  {
    id: 'res-matmul-visual',
    topicId: 'matrix-mult-transpose',
    conceptIds: ['Transpose Alignment', 'Batch Matrix Multiplication'],
    format: 'visual',
    title: 'Interactive Block-Size & Matrix Shape Checker',
    provider: 'Math-to-ML Interactive Lab',
    internalAction: { stage: 'studio', studioTab: 'code', label: 'Open Shape Checker' },
    gapAddressed: 'Diagnosing inner-dimension mismatches between @ and elementwise *.',
    estimatedDuration: '3 min',
    language: 'English',
    captionsOrTranscript: 'Keyboard-accessible form + text readout',
    reviewedAt: '2026-12-10',
    published: true,
  },
];
