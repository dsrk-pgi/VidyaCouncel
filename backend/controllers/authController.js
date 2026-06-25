import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Candidate } from '../models/Candidate.js';
import { JWT_SECRET } from '../middleware/auth.js';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'abc123@';

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

function sanitizeCandidate(candidate) {
  const obj = candidate.toObject ? candidate.toObject() : { ...candidate };
  delete obj.passwordHash;
  return obj;
}

export async function adminLogin(req, res) {
  try {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ error: 'Password is required' });
    }
    if (password !== ADMIN_PASSWORD) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    const token = signToken({ role: 'admin' });
    res.json({ token, role: 'admin' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function candidateRegister(req, res) {
  try {
    const { email, mobile, password } = req.body;

    if (!email?.trim() || !mobile?.trim() || !password) {
      return res.status(400).json({ error: 'Email, mobile, and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await Candidate.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const candidate = await Candidate.create({
      email: normalizedEmail,
      mobile: mobile.trim(),
      passwordHash,
    });

    const token = signToken({ role: 'candidate', id: candidate._id.toString() });
    res.status(201).json({
      token,
      role: 'candidate',
      candidate: sanitizeCandidate(candidate),
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

export async function candidateLogin(req, res) {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const candidate = await Candidate.findOne({ email: email.trim().toLowerCase() }).select(
      '+passwordHash'
    );
    if (!candidate) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await bcrypt.compare(password, candidate.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signToken({ role: 'candidate', id: candidate._id.toString() });
    res.json({
      token,
      role: 'candidate',
      candidate: sanitizeCandidate(candidate),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function getMe(req, res) {
  try {
    if (req.user.role === 'admin') {
      return res.json({ role: 'admin' });
    }

    const candidate = await Candidate.findById(req.user.id);
    if (!candidate) {
      return res.status(404).json({ error: 'Candidate not found' });
    }
    res.json({ role: 'candidate', candidate: sanitizeCandidate(candidate) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
