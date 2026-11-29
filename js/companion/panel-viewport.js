export function getCompanionViewportMetrics(viewport) {
  if (!viewport) return null;
  return {
    height: `${Math.round(viewport.height)}px`,
    bottom: `${Math.round(viewport.offsetTop + viewport.height)}px`,
  };
}
