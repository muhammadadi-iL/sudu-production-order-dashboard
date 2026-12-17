const jwt = require('jsonwebtoken');
const { UnauthorizedError } = require('../utils/errors');

function signToken(username, { jwtSecret, jwtExpiresIn }) {
  return jwt.sign({ sub: username }, jwtSecret, { expiresIn: jwtExpiresIn });
}

/** Bearer-token guard. When auth is disabled it is a no-op so the API can be explored with curl. */
function requireAuth(authConfig) {
  return (req, _res, next) => {
    if (!authConfig.enabled) return next();

    const header = req.get('authorization') || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) return next(new UnauthorizedError());

    try {
      req.user = jwt.verify(token, authConfig.jwtSecret);
      return next();
    } catch {
      return next(new UnauthorizedError('Invalid or expired token'));
    }
  };
}

module.exports = { signToken, requireAuth };
