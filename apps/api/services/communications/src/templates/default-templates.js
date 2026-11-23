import { CHANNELS, COMMUNICATION_TYPES, LANGUAGES } from '../constants/communications.constants.js';

/**
 * System default templates across channels and languages:
 * Supports English (en), Kannada (kn), and Hindi (hi).
 * Includes authentic Karnataka / Kannada localization.
 */
export const DEFAULT_TEMPLATES = [
  // --- INVOICE ISSUED (EMAIL, EN) ---
  {
    template_name: 'Invoice Issued Email (English)',
    template_code: 'INVOICE_ISSUED_EMAIL',
    channel: CHANNELS.EMAIL,
    purpose: COMMUNICATION_TYPES.INVOICE_ISSUED,
    subject_template: 'Tax Invoice {{invoice_number}} from {{company_name}}',
    body_template: 'Dear {{customer_name}},\n\nPlease find attached tax invoice {{invoice_number}} for {{currency}} {{invoice_amount}} issued by {{company_name}}. The payment is due on {{due_date}}.\n\nThank you for your business.\n\nBest regards,\n{{company_name}}\nSupport: {{support_contact}}',
    language: LANGUAGES.EN,
    required_variables: ['customer_name', 'company_name', 'invoice_number', 'currency', 'invoice_amount', 'due_date', 'support_contact']
  },

  // --- INVOICE ISSUED (SMS, EN) ---
  {
    template_name: 'Invoice Issued SMS (English)',
    template_code: 'INVOICE_ISSUED_SMS',
    channel: CHANNELS.SMS,
    purpose: COMMUNICATION_TYPES.INVOICE_ISSUED,
    subject_template: null,
    body_template: 'Dear {{customer_name}}, Invoice {{invoice_number}} for {{currency}} {{invoice_amount}} from {{company_name}} is due on {{due_date}}. Thanks.',
    language: LANGUAGES.EN,
    provider_template_id: 'TRAI-DLT-11071600000001',
    required_variables: ['customer_name', 'company_name', 'invoice_number', 'currency', 'invoice_amount', 'due_date']
  },

  // --- INVOICE ISSUED (SMS, KANNADA - KARNATAKA) ---
  {
    template_name: 'Invoice Issued SMS (Kannada)',
    template_code: 'INVOICE_ISSUED_SMS',
    channel: CHANNELS.SMS,
    purpose: COMMUNICATION_TYPES.INVOICE_ISSUED,
    subject_template: null,
    body_template: 'ಗೌರವಾನ್ವಿತ {{customer_name}}, {{company_name}} ವತಿಯಿಂದ ಇನ್‌ವಾಯ್ಸ್ {{invoice_number}} ಮೊತ್ತ {{currency}} {{invoice_amount}} ದಿನಾಂಕ {{due_date}} ರೊಳಗೆ ಪಾವತಿಸಬೇಕಾಗಿದೆ. ಧನ್ಯವಾದಗಳು.',
    language: LANGUAGES.KN,
    provider_template_id: 'TRAI-DLT-11071600000002',
    required_variables: ['customer_name', 'company_name', 'invoice_number', 'currency', 'invoice_amount', 'due_date']
  },

  // --- INVOICE ISSUED (SMS, HINDI) ---
  {
    template_name: 'Invoice Issued SMS (Hindi)',
    template_code: 'INVOICE_ISSUED_SMS',
    channel: CHANNELS.SMS,
    purpose: COMMUNICATION_TYPES.INVOICE_ISSUED,
    subject_template: null,
    body_template: 'प्रिय {{customer_name}}, {{company_name}} से चालान संख्या {{invoice_number}} राशि {{currency}} {{invoice_amount}} देय तिथि {{due_date}} तक भुगतान योग्य है। धन्यवाद।',
    language: LANGUAGES.HI,
    provider_template_id: 'TRAI-DLT-11071600000003',
    required_variables: ['customer_name', 'company_name', 'invoice_number', 'currency', 'invoice_amount', 'due_date']
  },

  // --- INVOICE ISSUED (WHATSAPP, KANNADA - KARNATAKA) ---
  {
    template_name: 'Invoice Issued WhatsApp (Kannada)',
    template_code: 'INVOICE_ISSUED_WHATSAPP',
    channel: CHANNELS.WHATSAPP,
    purpose: COMMUNICATION_TYPES.INVOICE_ISSUED,
    subject_template: null,
    body_template: 'ನಮಸ್ಕಾರ {{customer_name}},\n\n{{company_name}} ನಿಂದ {{currency}} {{invoice_amount}} ಮೊತ್ತದ ಇನ್‌ವಾಯ್ಸ್ {{invoice_number}} ಸಿದ್ಧವಾಗಿದೆ.\n\nಪಾವತಿ ಅಂತಿಮ ದಿನಾಂಕ: {{due_date}}\nಸಹಾಯವಾಣಿ: {{support_contact}}\n\nಧನ್ಯವಾದಗಳು!',
    language: LANGUAGES.KN,
    provider_template_id: 'meta_wa_inv_kn_01',
    required_variables: ['customer_name', 'company_name', 'invoice_number', 'currency', 'invoice_amount', 'due_date', 'support_contact']
  },

  // --- INVOICE ISSUED (WHATSAPP, EN) ---
  {
    template_name: 'Invoice Issued WhatsApp (English)',
    template_code: 'INVOICE_ISSUED_WHATSAPP',
    channel: CHANNELS.WHATSAPP,
    purpose: COMMUNICATION_TYPES.INVOICE_ISSUED,
    subject_template: null,
    body_template: 'Hello {{customer_name}},\n\nYour invoice {{invoice_number}} from {{company_name}} for {{currency}} {{invoice_amount}} has been generated.\n\nDue Date: {{due_date}}\nSupport: {{support_contact}}\n\nThank you for your business.',
    language: LANGUAGES.EN,
    provider_template_id: 'meta_wa_inv_en_01',
    required_variables: ['customer_name', 'company_name', 'invoice_number', 'currency', 'invoice_amount', 'due_date', 'support_contact']
  },

  // --- PAYMENT CONFIRMATION (SMS, EN) ---
  {
    template_name: 'Payment Confirmation SMS (English)',
    template_code: 'PAYMENT_CONFIRMATION_SMS',
    channel: CHANNELS.SMS,
    purpose: COMMUNICATION_TYPES.PAYMENT_CONFIRMATION,
    subject_template: null,
    body_template: 'Dear {{customer_name}}, payment of {{currency}} {{payment_amount}} against Ref {{payment_reference}} received with thanks by {{company_name}}.',
    language: LANGUAGES.EN,
    provider_template_id: 'TRAI-DLT-11071600000004',
    required_variables: ['customer_name', 'company_name', 'payment_reference', 'currency', 'payment_amount']
  },

  // --- PAYMENT CONFIRMATION (SMS, KANNADA - KARNATAKA) ---
  {
    template_name: 'Payment Confirmation SMS (Kannada)',
    template_code: 'PAYMENT_CONFIRMATION_SMS',
    channel: CHANNELS.SMS,
    purpose: COMMUNICATION_TYPES.PAYMENT_CONFIRMATION,
    subject_template: null,
    body_template: 'ಗೌರವಾನ್ವಿತ {{customer_name}}, {{company_name}} ವತಿಯಿಂದ {{currency}} {{payment_amount}} ಪಾವತಿ ಸ್ವೀಕರಿಸಲಾಗಿದೆ. ರಶೀದಿ ಸಂಖ್ಯೆ {{payment_reference}}. ಧನ್ಯವಾದಗಳು.',
    language: LANGUAGES.KN,
    provider_template_id: 'TRAI-DLT-11071600000005',
    required_variables: ['customer_name', 'company_name', 'payment_reference', 'currency', 'payment_amount']
  },

  // --- COLLECTION REMINDER (SMS, KANNADA - KARNATAKA) ---
  {
    template_name: 'Collection Reminder SMS (Kannada)',
    template_code: 'COLLECTION_REMINDER_SMS',
    channel: CHANNELS.SMS,
    purpose: COMMUNICATION_TYPES.COLLECTION_REMINDER,
    subject_template: null,
    body_template: 'ಗೌರವಾನ್ವಿತ {{customer_name}}, {{company_name}} ಗೆ ಪಾವತಿಸಬೇಕಾದ ₹{{invoice_amount}} ಬಾಕಿ ಉಳಿದಿದೆ. ತಕ್ಷಣ ಪಾವತಿಸಲು ವಿನಂತಿ. ಸಂಪರ್ಕಿಸಿ: {{support_contact}}.',
    language: LANGUAGES.KN,
    provider_template_id: 'TRAI-DLT-11071600000006',
    required_variables: ['customer_name', 'company_name', 'invoice_amount', 'support_contact']
  },

  // --- COLLECTION REMINDER (SMS, EN) ---
  {
    template_name: 'Collection Reminder SMS (English)',
    template_code: 'COLLECTION_REMINDER_SMS',
    channel: CHANNELS.SMS,
    purpose: COMMUNICATION_TYPES.COLLECTION_REMINDER,
    subject_template: null,
    body_template: 'Dear {{customer_name}}, friendly reminder that {{currency}} {{invoice_amount}} is overdue for {{company_name}}. Please settle at earliest or call {{support_contact}}.',
    language: LANGUAGES.EN,
    provider_template_id: 'TRAI-DLT-11071600000007',
    required_variables: ['customer_name', 'company_name', 'currency', 'invoice_amount', 'support_contact']
  },

  // --- PROMISE CONFIRMATION (SMS, EN) ---
  {
    template_name: 'Promise Confirmation SMS (English)',
    template_code: 'PROMISE_CONFIRMATION_SMS',
    channel: CHANNELS.SMS,
    purpose: COMMUNICATION_TYPES.PROMISE_CONFIRMATION,
    subject_template: null,
    body_template: 'Dear {{customer_name}}, your payment commitment of {{currency}} {{payment_amount}} on {{promised_payment_date}} is noted by {{company_name}}. Thank you.',
    language: LANGUAGES.EN,
    provider_template_id: 'TRAI-DLT-11071600000008',
    required_variables: ['customer_name', 'company_name', 'currency', 'payment_amount', 'promised_payment_date']
  },

  // --- PROMISE CONFIRMATION (SMS, KANNADA - KARNATAKA) ---
  {
    template_name: 'Promise Confirmation SMS (Kannada)',
    template_code: 'PROMISE_CONFIRMATION_SMS',
    channel: CHANNELS.SMS,
    purpose: COMMUNICATION_TYPES.PROMISE_CONFIRMATION,
    subject_template: null,
    body_template: 'ಗೌರವಾನ್ವಿತ {{customer_name}}, {{promised_payment_date}} ರಂದು ₹{{payment_amount}} ಪಾವತಿಸುವ ನಿಮ್ಮ ಭರವಸೆಯನ್ನು {{company_name}} ದಾಖಲಿಸಿದೆ. ಧನ್ಯವಾದಗಳು.',
    language: LANGUAGES.KN,
    provider_template_id: 'TRAI-DLT-11071600000009',
    required_variables: ['customer_name', 'company_name', 'payment_amount', 'promised_payment_date']
  }
];
