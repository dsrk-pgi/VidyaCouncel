import { Router } from 'express';
import {
  adminLogin,
  candidateRegister,
  candidateLogin,
  getMe,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.post('/admin/login', adminLogin);
router.post('/candidate/register', candidateRegister);
router.post('/candidate/login', candidateLogin);
router.get('/me', authenticate, getMe);

export default router;
