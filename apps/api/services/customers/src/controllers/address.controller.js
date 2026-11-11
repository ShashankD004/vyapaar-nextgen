import { customerService } from '../services/customer.service.js';
import {
  createAddressSchema,
  updateAddressSchema
} from '../validators/address.validator.js';
import { sendSuccess } from '../utils/response.js';

export class AddressController {
  async create(req, res, next) {
    try {
      const validated = createAddressSchema.parse(req.body);
      const address = await customerService.addAddress(
        req.organizationId,
        req.params.customerId,
        validated,
        req.user.id
      );
      return sendSuccess(res, address, 201, 'Customer address created successfully');
    } catch (err) {
      next(err);
    }
  }

  async list(req, res, next) {
    try {
      const addresses = await customerService.listAddresses(
        req.organizationId,
        req.params.customerId
      );
      return sendSuccess(res, addresses, 200, 'Customer addresses retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async getById(req, res, next) {
    try {
      const address = await customerService.getAddressById(
        req.organizationId,
        req.params.customerId,
        req.params.addressId
      );
      return sendSuccess(res, address, 200, 'Customer address retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const validated = updateAddressSchema.parse(req.body);
      const address = await customerService.updateAddress(
        req.organizationId,
        req.params.customerId,
        req.params.addressId,
        validated,
        req.user.id
      );
      return sendSuccess(res, address, 200, 'Customer address updated successfully');
    } catch (err) {
      next(err);
    }
  }

  async setDefault(req, res, next) {
    try {
      const address = await customerService.setDefaultAddress(
        req.organizationId,
        req.params.customerId,
        req.params.addressId,
        req.user.id
      );
      return sendSuccess(res, address, 200, 'Customer default address updated successfully');
    } catch (err) {
      next(err);
    }
  }

  async delete(req, res, next) {
    try {
      await customerService.deleteAddress(
        req.organizationId,
        req.params.customerId,
        req.params.addressId,
        req.user.id
      );
      return sendSuccess(res, { deleted: true }, 200, 'Customer address deleted successfully');
    } catch (err) {
      next(err);
    }
  }
}

export const addressController = new AddressController();
