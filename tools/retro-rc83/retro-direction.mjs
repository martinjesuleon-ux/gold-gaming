// Pure frame selection: no global orientation overrides or forced rotations.
export function createRetroDirectionSelector(manifest, {allowCandidates=false}={}) {
  const groups = new Map();
  for (const entry of [...manifest.previously_verified, ...(allowCandidates ? manifest.additional_visual_candidates : [])]) {
    if (!Number.isFinite(entry.baseDeg) || !Number.isFinite(entry.stepDeg) || entry.stepDeg <= 0 || !Number.isInteger(entry.frameCount) || entry.frameCount <= 0 || entry.frames.length !== entry.frameCount || Math.abs(entry.stepDeg * entry.frameCount - 360) > 1e-6) throw new Error(`Invalid frame calibration: ${entry.id}`);
    if (groups.has(entry.id)) throw new Error(`Duplicate calibration: ${entry.id}`);
    groups.set(entry.id, entry);
  }
  return (id, headingRadians) => {
    const entry = groups.get(id);
    if (!entry || !Number.isFinite(headingRadians)) return null;
    // Reduce radians before converting to degrees to avoid overflow.
    const heading = (headingRadians % (2*Math.PI))*180/Math.PI;
    const relative = ((heading-entry.baseDeg)%360+360)%360;
    const index = Math.floor(relative/entry.stepDeg + 0.5)%entry.frameCount;
    const frame = entry.frames[index];
    return {index, ...frame};
  };
}
