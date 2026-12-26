import { OutboxEvent } from '../models/index.js';

export class OutboxRepository {
  async create(data, options = {}) {
    return OutboxEvent.create(data, options);
  }

  async fetchPending(limit = 50, options = {}) {
    return OutboxEvent.findAll({
      where: {
        status: 'pending',
        aggregate_type: ['organization', 'organization_member', 'organization_invitation']
      },
      order: [['created_at', 'ASC']],
      limit,
      transaction: options.transaction
    });
  }

  async markPublished(id, options = {}) {
    return OutboxEvent.update(
      {
        status: 'published',
        published_at: new Date()
      },
      {
        where: { id },
        transaction: options.transaction
      }
    );
  }

  async markFailed(id, error, options = {}) {
    return OutboxEvent.update(
      {
        status: 'failed',
        error: String(error)
      },
      {
        where: { id },
        transaction: options.transaction
      }
    );
  }
}

export const outboxRepository = new OutboxRepository();

