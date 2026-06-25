import { Router } from 'express';
import {
  listCandidates,
  getCandidate,
  updateCandidate,
  approveCandidate,
  rejectCandidate,
  validateCandidate,
  getMyProfile,
  updateMyProfile,
  submitMyApplication,
  uploadDocument,
  downloadDocument,
  uploadCnetDocument,
  verifyDocuments,
  confirmPhotoMatch,
  downloadAdminDocument,
  getDocumentRequirements,
} from '../controllers/candidateController.js';
import { authenticate, requireAdmin, requireCandidate } from '../middleware/auth.js';
import { documentUpload, cnetDocumentUpload } from '../middleware/upload.js';

const router = Router();

router.get('/document-requirements', getDocumentRequirements);

router.get('/me', authenticate, requireCandidate, getMyProfile);
router.put('/me', authenticate, requireCandidate, updateMyProfile);
router.post('/me/submit', authenticate, requireCandidate, submitMyApplication);
router.post(
  '/me/documents',
  authenticate,
  requireCandidate,
  (req, res, next) => {
    documentUpload.single('file')(req, res, (err) => {
      if (err) return res.status(400).json({ error: err.message });
      next();
    });
  },
  uploadDocument
);
router.get('/me/documents/:docId', authenticate, requireCandidate, downloadDocument);

router.get('/:id/documents/:docId/download', authenticate, requireAdmin, downloadAdminDocument);
router.post(
  '/:id/cnet-documents',
  authenticate,
  requireAdmin,
  (req, res, next) => {
    cnetDocumentUpload.single('file')(req, res, (err) => {
      if (err) return res.status(400).json({ error: err.message });
      next();
    });
  },
  uploadCnetDocument
);
router.post('/:id/verify-documents', authenticate, requireAdmin, verifyDocuments);
router.post('/:id/confirm-photo-match', authenticate, requireAdmin, confirmPhotoMatch);

router.get('/', authenticate, requireAdmin, listCandidates);
router.get('/:id', authenticate, requireAdmin, getCandidate);
router.put('/:id', authenticate, requireAdmin, updateCandidate);
router.post('/:id/validate', authenticate, requireAdmin, validateCandidate);
router.post('/:id/approve', authenticate, requireAdmin, approveCandidate);
router.post('/:id/reject', authenticate, requireAdmin, rejectCandidate);

export default router;
