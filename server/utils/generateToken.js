/**
 * JSON Web Token (JWT) generator utility
 */
const jwt = require("jsonwebtoken");

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || "supersecret_helpunity_key_12345", {
    expiresIn: "30d"
  });
};

module.exports = generateToken;
