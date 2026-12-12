const MODES = new Set(['review', 'new', 'mix']);

function mixStudyIds(newIds, reviewIds) {
  const next = [...newIds];
  const review = [...reviewIds];
  if (!next.length) return review;
  if (!review.length) return next;
  const longer = next.length >= review.length ? next : review;
  const shorter = next.length >= review.length ? review : next;
  const groupSize = Math.floor(longer.length / shorter.length);
  const remainder = longer.length % shorter.length;
  const ordered = [];
  let cursor = 0;
  for (let index = 0; index < shorter.length; index += 1) {
    const count = groupSize + (index < remainder ? 1 : 0);
    ordered.push(...longer.slice(cursor, cursor + count));
    cursor += count;
    ordered.push(shorter[index]);
  }
  return ordered;
}

function orderStudyIds(newIds, reviewIds, mode) {
  const normalized = MODES.has(mode) ? mode : 'review';
  if (normalized === 'new') return [...newIds, ...reviewIds];
  if (normalized === 'mix') return mixStudyIds(newIds, reviewIds);
  return [...reviewIds, ...newIds];
}

globalThis.ShanbeiStudyOrder = Object.freeze({ orderStudyIds, mixStudyIds, modes: [...MODES] });
