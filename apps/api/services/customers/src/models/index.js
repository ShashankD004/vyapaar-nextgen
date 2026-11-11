import { sequelize } from '../config/database.js';
import { Customer } from './Customer.js';
import { CustomerContact } from './CustomerContact.js';
import { CustomerAddress } from './CustomerAddress.js';
import { CustomerTag } from './CustomerTag.js';
import { CustomerTagAssignment } from './CustomerTagAssignment.js';
import { CustomerNote } from './CustomerNote.js';
import { CustomerActivity } from './CustomerActivity.js';
import { CustomerCodeSequence } from './CustomerCodeSequence.js';
import { OutboxEvent } from './OutboxEvent.js';

// Customer <-> CustomerContact
Customer.hasMany(CustomerContact, {
  foreignKey: 'customer_id',
  as: 'contacts'
});
CustomerContact.belongsTo(Customer, {
  foreignKey: 'customer_id',
  as: 'customer'
});

// Customer <-> CustomerAddress
Customer.hasMany(CustomerAddress, {
  foreignKey: 'customer_id',
  as: 'addresses'
});
CustomerAddress.belongsTo(Customer, {
  foreignKey: 'customer_id',
  as: 'customer'
});

// Customer <-> CustomerTag (Many-to-Many via CustomerTagAssignment)
Customer.belongsToMany(CustomerTag, {
  through: CustomerTagAssignment,
  foreignKey: 'customer_id',
  otherKey: 'tag_id',
  as: 'tags'
});
CustomerTag.belongsToMany(Customer, {
  through: CustomerTagAssignment,
  foreignKey: 'tag_id',
  otherKey: 'customer_id',
  as: 'customers'
});

Customer.hasMany(CustomerTagAssignment, {
  foreignKey: 'customer_id',
  as: 'tagAssignments'
});
CustomerTagAssignment.belongsTo(Customer, {
  foreignKey: 'customer_id',
  as: 'customer'
});

CustomerTag.hasMany(CustomerTagAssignment, {
  foreignKey: 'tag_id',
  as: 'tagAssignments'
});
CustomerTagAssignment.belongsTo(CustomerTag, {
  foreignKey: 'tag_id',
  as: 'tag'
});

// Customer <-> CustomerNote
Customer.hasMany(CustomerNote, {
  foreignKey: 'customer_id',
  as: 'notesList'
});
CustomerNote.belongsTo(Customer, {
  foreignKey: 'customer_id',
  as: 'customer'
});

// Customer <-> CustomerActivity
Customer.hasMany(CustomerActivity, {
  foreignKey: 'customer_id',
  as: 'activities'
});
CustomerActivity.belongsTo(Customer, {
  foreignKey: 'customer_id',
  as: 'customer'
});

export {
  sequelize,
  Customer,
  CustomerContact,
  CustomerAddress,
  CustomerTag,
  CustomerTagAssignment,
  CustomerNote,
  CustomerActivity,
  CustomerCodeSequence,
  OutboxEvent
};
