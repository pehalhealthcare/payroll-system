const jwt = require("jsonwebtoken"); // 🔥 MUST

module.exports = (req, res, next) => {
  let token = req.headers.authorization;

  if (!token) return res.status(401).json({ msg: "No token" });

  if (token.startsWith("Bearer "))
    token = token.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // ✅ clean user object
    req.user = {
      id: decoded._id || decoded.id,
      role: decoded.role
    };

    next();
  } catch (err) {
    return res.status(401).json({ msg: "Invalid token" });
  }
};