const jwt = require("jsonwebtoken");

const authenticateUser = (req, res, allowedRoles = []) => {
  const token = req.headers.authorization;
  if (!token) {
    if (res) {
      res.status(401).json({ EC: 0, EM: "Unauthorized" });
    }
    return null;
  }

  const accessToken = token.split(" ")[1];
  try {
    const decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_KEY);

    if (
      Array.isArray(allowedRoles) &&
      allowedRoles.length > 0 &&
      !allowedRoles.includes(decoded.user_role)
    ) {
      if (res) {
        res
          .status(403)
          .json({ EC: 0, EM: "Insufficient permissions for this action" });
      }
      return null;
    }

    return {
      id: decoded.id,
      role: decoded.user_role,
      name: decoded.name,
      email: decoded.email,
    };
  } catch (error) {
    if (res) {
      res.status(401).json({ EC: 0, EM: "Invalid token" });
    }
    return null;
  }
};

module.exports = { authenticateUser };
