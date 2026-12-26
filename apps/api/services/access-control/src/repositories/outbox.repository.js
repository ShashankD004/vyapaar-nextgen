import { OutboxEvent } from '../models/index.js';

export class OutboxRepository {
  async create(data, options = {}) {
    return OutboxEvent.create(data, options);
  }

  async fetchPending(limit = 50, options = {}) {
    return OutboxEvent.findAll({
      where: {
        status: 'pending',
        aggregate_type: ['role', 'permission', 'access_control', 'member_role']
      },
      order: [['created_at', 'ASC']],
      limit,
      transaction: options.transaction
    });
  }

  async markPublished(id, options = {}) {
    const record = await OutboxEvent.findByPk(id, options);
    if (!record) return null;
    return record.update(
      {
        status: 'published',
        published_at: new Date()
      },
      options
    );
  }

  async markFailed(id, error, options = {}) {
    const record = await OutboxEvent.findByPk(id, options);
    if (!record) return null;
    return record.update(
      {
        status: 'failed',
        error: String(error)
      },
      options
    );
  }
}

export const outboxRepository = new OutboxRepository();
