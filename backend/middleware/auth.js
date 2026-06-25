import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'counselflow-dev-secret';

export function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    req.user = jwt.verify(header.slice(7), JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

export function requireCandidate(req, res, next) {
  if (req.user?.role !== 'candidate') {
    return res.status(403).json({ error: 'Candidate access required' });
  }
  next();
}

export { JWT_SECRET };
