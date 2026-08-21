function getPaginationParams(page, limit) {
  const safePage = Math.max(1, page || 1);
  const safeLimit = Math.max(1, limit || 12);
  return {
    page: safePage,
    limit: safeLimit,
    skip: (safePage - 1) * safeLimit,
  };
}

function buildPaginationMeta(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 0,
  };
}

module.exports = { getPaginationParams, buildPaginationMeta };
