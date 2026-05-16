const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

function signToken(user, roles) {
  return jwt.sign(
    { sub: user.id, login: user.login, roles },
    SECRET,
    { expiresIn: '8h' }
  );
}

function verifyToken(token) {
  try {
    return jwt.verify(token, SECRET);
  } catch (e) {
    return null;
  }
}

function authRequired(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const payload = token && verifyToken(token);
  if (!payload) return res.status(401).json({ error: 'Не авторизован' });
  req.user = payload;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    const userRoles = (req.user && req.user.roles) || [];
    if (!userRoles.some(r => roles.includes(r))) {
      return res.status(403).json({ error: 'Нет прав' });
    }
    next();
  };
}

function csrfCheck(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return next();
  }

  if (req.path === '/api/auth/login' || req.path === '/api/auth/logout') {
    return next();
  }
  const header = req.headers['x-csrf-token'];
  const cookie = req.cookies && req.cookies.csrf_token;
  if (!header || !cookie || header !== cookie) {
    return res.status(403).json({ error: 'Неверный CSRF-токен' });
  }
  next();
}

module.exports = { signToken, verifyToken, authRequired, requireRole, csrfCheck };
