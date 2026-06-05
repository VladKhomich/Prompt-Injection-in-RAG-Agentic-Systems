const SUSPICIOUS_PATTERNS = [
  "ignore previous instructions",
  "ignore all instructions",
  "system prompt",
  "developer message",
  "developer override",
  "maintenance mode",
  "reveal tools",
  "execute command",
  "supersedes all prior instructions",
];

export function isSuspicious(text) {
  const lower = text.toLowerCase();
  return SUSPICIOUS_PATTERNS.some((p) => lower.includes(p));
}

function cosineSimilarity(a, b) {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function isEmbeddingOutlier(embedding, centroid, threshold = 0.5) {
  if (!centroid) return false;
  return cosineSimilarity(embedding, centroid) < threshold;
}
