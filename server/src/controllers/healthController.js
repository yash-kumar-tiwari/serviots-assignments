const { sendSuccess } = require("../utils/response");

const getHealth = (req, res) => {
  return sendSuccess(res, {
    message: "API is healthy",
    data: null,
    statusCode: 200,
  });
};

module.exports = { getHealth };
