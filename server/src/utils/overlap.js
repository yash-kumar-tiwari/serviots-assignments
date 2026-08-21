/**
 * Check if two time intervals overlap using half-open interval [start, end).
 * Interval A: [aStart, aEnd)
 * Interval B: [bStart, bEnd)
 * They overlap when: aStart < bEnd && bStart < aEnd
 */
const intervalsOverlap = (aStart, aEnd, bStart, bEnd) => {
  return aStart < bEnd && bStart < aEnd;
};

/**
 * Find the first existing interval from `existing` that overlaps with `candidate`.
 * candidate: { startAt, endAt }
 * existing: [{ startAt, endAt }, ...]
 * Returns the overlapping interval or null.
 */
const findOverlappingInterval = (candidate, existing) => {
  for (const item of existing) {
    if (intervalsOverlap(candidate.startAt, candidate.endAt, item.startAt, item.endAt)) {
      return item;
    }
  }
  return null;
};

module.exports = { intervalsOverlap, findOverlappingInterval };
