import { Router } from 'express';
import { getSeatMatrix, checkSeatAvailability } from '../controllers/seatMatrixController.js';

const router = Router();

router.get('/', getSeatMatrix);
router.get('/availability', checkSeatAvailability);

export default router;
