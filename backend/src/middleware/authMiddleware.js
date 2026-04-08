/**
 * JWT Authentication Middleware
 * Protects routes that require a logged-in user
 *
 * Usage: router.get('/protected', authMiddleware, controller)
 */



const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  // Extract the Authorization header
  const authHeader = req.headers.authorization;

  // Check that it follows the format: "Bearer <token>"
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  // Extract just the token part (after "Bearer ")
  const token = authHeader.split(' ')[1];

  try {
    // Verify the token using our secret key
    // If invalid or expired, this will throw an error
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach user info to request so controllers can access it
    // decoded contains: { id, username, email, iat, exp }
    req.user = decoded;

    next(); // Token is valid, proceed to the route handler
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired. Please login again.' });
    }
    return res.status(401).json({ message: 'Invalid token.' });
  }
};

module.exports = authMiddleware;
