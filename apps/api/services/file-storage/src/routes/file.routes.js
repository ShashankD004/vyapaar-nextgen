import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';
import {
  postUpload,
  postUploadSession,
  postCompleteUpload,
  getFiles,
  getSummary,
  getFileById,
  getDownloadFile,
  getVersions,
  postVersion,
  postVerifyIntegrity,
  postShare,
  deleteShare,
  postArchive,
  postRestore,
  deleteFile
} from '../controllers/file.controller.js';

const router = Router();
router.use(authenticate, organizationContext);

router.get('/summary', requirePermission('files.read'), getSummary);
router.post('/upload', requirePermission('files.upload'), postUpload);
router.post('/upload-session', requirePermission('files.upload'), postUploadSession);
router.post('/:id/complete-upload', requirePermission('files.upload'), postCompleteUpload);

router.get('/', requirePermission('files.read'), getFiles);
router.get('/:id', requirePermission('files.read'), getFileById);
router.get('/:id/download', requirePermission('files.download'), getDownloadFile);
router.get('/:id/versions', requirePermission('files.read'), getVersions);
router.post('/:id/versions', requirePermission('files.upload'), postVersion);
router.post('/:id/verify-integrity', requirePermission('files.verify_integrity'), postVerifyIntegrity);
router.post('/:id/share', requirePermission('files.share'), postShare);
router.delete('/:id/share/:shareId', requirePermission('files.share'), deleteShare);
router.post('/:id/archive', requirePermission('files.archive'), postArchive);
router.post('/:id/restore', requirePermission('files.manage'), postRestore);
router.delete('/:id', requirePermission('files.delete'), deleteFile);

export default router;
