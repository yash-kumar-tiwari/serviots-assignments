/**
 * Parse input with a Zod schema. On failure, throws ZodError
 * so the central errorHandler returns a consistent VALIDATION_ERROR response.
 */
function parseOrThrow(schema, data) {
  return schema.parse(data);
}

module.exports = { parseOrThrow };
