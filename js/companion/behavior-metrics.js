export function evaluateBehaviorClassifier(cases, classify) {
  if (!Array.isArray(cases) || typeof classify !== 'function') {
    throw new TypeError('Casos e classificador são obrigatórios.');
  }
  const labels = [...new Set(cases.map((item) => item.expected))];
  const predictions = cases.map(({ input, expected }) => ({ expected, actual: classify(input).label }));
  const correct = predictions.filter(({ expected, actual }) => expected === actual).length;
  const accepted = predictions.filter(({ actual }) => actual !== 'unknown').length;
  const f1 = labels.map((label) => {
    const tp = predictions.filter(({ expected, actual }) => expected === label && actual === label).length;
    const fp = predictions.filter(({ expected, actual }) => expected !== label && actual === label).length;
    const fn = predictions.filter(({ expected, actual }) => expected === label && actual !== label).length;
    const precision = tp + fp ? tp / (tp + fp) : 0;
    const recall = tp + fn ? tp / (tp + fn) : 0;
    return precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  });
  return {
    total: predictions.length,
    accuracy: predictions.length ? correct / predictions.length : 0,
    macroF1: f1.length ? f1.reduce((sum, value) => sum + value, 0) / f1.length : 0,
    coverage: predictions.length ? accepted / predictions.length : 0,
    abstentionRate: predictions.length ? (predictions.length - accepted) / predictions.length : 0,
  };
}
