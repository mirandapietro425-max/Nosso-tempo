const ENABLED_MOTION_MODES = new Set(['normal', 'soft']);

export function shouldStartSosoFlight({
  areaId,
  previousAreaId,
  motionMode = 'normal',
  prefersReducedMotion = false,
  busy = false,
} = {}) {
  const next = typeof areaId === 'string' ? areaId.trim() : '';
  const previous = typeof previousAreaId === 'string' ? previousAreaId.trim() : '';

  return Boolean(
    next &&
    previous &&
    next !== previous &&
    ENABLED_MOTION_MODES.has(motionMode) &&
    !prefersReducedMotion &&
    !busy
  );
}
