import { Router } from 'express';
import {
  exportDailySummary,
  listExports,
  downloadExportDocument,
} from '../controllers/exportController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/document/:token', downloadExportDocument);
router.post('/daily-summary', authenticate, requireAdmin, exportDailySummary);
router.get('/files', authenticate, requireAdmin, listExports);

export default router;
