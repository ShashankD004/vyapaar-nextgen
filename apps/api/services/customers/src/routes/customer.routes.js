import { Router } from 'express';
import { customerController } from '../controllers/customer.controller.js';
import { contactController } from '../controllers/contact.controller.js';
import { addressController } from '../controllers/address.controller.js';
import { tagController } from '../controllers/tag.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';

const router = Router();

// Apply authentication and tenant organization resolution to all routes
router.use(authenticate, organizationContext);

// --- Dashboard & Analytics ---
router.get('/stats/dashboard', requirePermission('customers.read'), customerController.getDashboardStats);

// --- Duplicate Detection ---
router.post('/duplicates/check', requirePermission('customers.read'), customerController.checkDuplicates);

// --- Bulk Operations ---
router.post('/bulk', requirePermission('customers.create'), customerController.bulkCreate);

// --- Organization Tag Master Management ---
router.get('/tags', requirePermission('customers.read'), tagController.listTags);
router.post('/tags', requirePermission('customers.create'), tagController.createTag);
router.patch('/tags/:tagId', requirePermission('customers.update'), tagController.updateTag);
router.put('/tags/:tagId', requirePermission('customers.update'), tagController.updateTag);
router.delete('/tags/:tagId', requirePermission('customers.archive'), tagController.deleteTag);

// --- Customer Core CRUD ---
router.get('/', requirePermission('customers.read'), customerController.list);
router.post('/', requirePermission('customers.create'), customerController.create);
router.get('/:id', requirePermission('customers.read'), customerController.getById);
router.patch('/:id', requirePermission('customers.update'), customerController.update);
router.put('/:id', requirePermission('customers.update'), customerController.update);
router.delete('/:id', requirePermission('customers.archive'), customerController.archive);
router.post('/:id/archive', requirePermission('customers.archive'), customerController.archive);
router.post('/:id/restore', requirePermission('customers.update'), customerController.restore);

// --- Credit Terms ---
router.get('/:id/credit-terms', requirePermission('customers.read'), customerController.getCreditTerms);
router.patch('/:id/credit-terms', requirePermission('customers.update'), customerController.updateCreditTerms);
router.put('/:id/credit-terms', requirePermission('customers.update'), customerController.updateCreditTerms);

// --- Customer Notes & Activities ---
router.get('/:id/notes', requirePermission('customers.read'), customerController.listNotes);
router.post('/:id/notes', requirePermission('customers.update'), customerController.addNote);
router.get('/:id/activity', requirePermission('customers.read'), customerController.getActivityTimeline);

// --- Customer Contacts ---
router.get('/:customerId/contacts', requirePermission('customers.read'), contactController.list);
router.post('/:customerId/contacts', requirePermission('customers.update'), contactController.create);
router.get('/:customerId/contacts/:contactId', requirePermission('customers.read'), contactController.getById);
router.patch('/:customerId/contacts/:contactId', requirePermission('customers.update'), contactController.update);
router.put('/:customerId/contacts/:contactId', requirePermission('customers.update'), contactController.update);
router.patch('/:customerId/contacts/:contactId/primary', requirePermission('customers.update'), contactController.setPrimary);
router.put('/:customerId/contacts/:contactId/primary', requirePermission('customers.update'), contactController.setPrimary);
router.delete('/:customerId/contacts/:contactId', requirePermission('customers.update'), contactController.delete);

// --- Customer Addresses ---
router.get('/:customerId/addresses', requirePermission('customers.read'), addressController.list);
router.post('/:customerId/addresses', requirePermission('customers.update'), addressController.create);
router.get('/:customerId/addresses/:addressId', requirePermission('customers.read'), addressController.getById);
router.patch('/:customerId/addresses/:addressId', requirePermission('customers.update'), addressController.update);
router.put('/:customerId/addresses/:addressId', requirePermission('customers.update'), addressController.update);
router.patch('/:customerId/addresses/:addressId/default', requirePermission('customers.update'), addressController.setDefault);
router.put('/:customerId/addresses/:addressId/default', requirePermission('customers.update'), addressController.setDefault);
router.delete('/:customerId/addresses/:addressId', requirePermission('customers.update'), addressController.delete);

// --- Customer Tag Assignments ---
router.post('/:customerId/tags', requirePermission('customers.update'), tagController.assignTags);
router.delete('/:customerId/tags/:tagId', requirePermission('customers.update'), tagController.removeTag);

export default router;
