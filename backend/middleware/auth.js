const {
  protect,
  optionalProtect,
  adminOnly
} = require("./authMiddleware");

module.exports = {
  authMiddleware: protect,
  optionalAuthMiddleware: optionalProtect,
  protect,
  optionalProtect,
  adminOnly
};