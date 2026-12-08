module.exports = function (roles) {
  return function (req, res, next) {
    try {
      if (!req.user) {
        return res.status(401).json({ msg: "Unauthorized" });
      }

      // super_admin has full access across all modules
      if (req.user.role === "super_admin") {
        return next();
      }

      // 🔥 convert to array if single role
      if (!Array.isArray(roles)) {
        roles = [roles];
      }

      if (!roles.includes(req.user.role)) {
        return res.status(403).json({ msg: "Access denied" });
      }

      next();
    } catch (err) {
      res.status(500).json({ msg: "Auth error" });
    }
  };
};