const sendSuccess = (res, { message = "Success", data = null, statusCode = 200 } = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

const sendError = (res, { message = "Error", code = "ERROR", errors = [], statusCode = 500 } = {}) => {
  return res.status(statusCode).json({
    success: false,
    message,
    code,
    errors,
  });
};

module.exports = { sendSuccess, sendError };
