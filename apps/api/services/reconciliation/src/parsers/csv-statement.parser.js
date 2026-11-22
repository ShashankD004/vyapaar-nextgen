import crypto from 'node:crypto';
import { StatementParserInterface } from './statement-parser.interface.js';
import { addMoney, subMoney, formatMoney, getCurrencyPrecision } from '@vyapaar/shared';
import { DEFAULT_CURRENCY } from '../constants/reconciliation.constants.js';

export class CsvStatementParser extends StatementParserInterface {
  /**
   * Detects delimiter from common CSV delimiters (comma, semicolon, tab, pipe).
   */
  static detectDelimiter(sample) {
    const delimiters = [',', ';', '\t', '|'];
    let bestDelimiter = ',';
    let maxCount = 0;

    for (const d of delimiters) {
      const count = (sample.match(new RegExp(`\\${d}`, 'g')) || []).length;
      if (count > maxCount) {
        maxCount = count;
        bestDelimiter = d;
      }
    }
    return bestDelimiter;
  }

  /**
   * Robust RFC-4180 compliant CSV line tokenizer.
   */
  static parseCsvLines(text, delimiter = ',') {
    const rows = [];
    let currentRow = [];
    let currentCell = '';
    let insideQuotes = false;
    let i = 0;
    const len = text.length;

    while (i < len) {
      const char = text[i];
      const nextChar = text[i + 1];

      if (char === '"') {
        if (insideQuotes && nextChar === '"') {
          currentCell += '"';
          i += 2;
          continue;
        }
        insideQuotes = !insideQuotes;
        i++;
        continue;
      }

      if (char === delimiter && !insideQuotes) {
        currentRow.push(currentCell.trim());
        currentCell = '';
        i++;
        continue;
      }

      if ((char === '\r' || char === '\n') && !insideQuotes) {
        if (char === '\r' && nextChar === '\n') {
          i++;
        }
        currentRow.push(currentCell.trim());
        if (currentRow.some((c) => c !== '')) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
        i++;
        continue;
      }

      currentCell += char;
      i++;
    }

    if (currentCell !== '' || currentRow.length > 0) {
      currentRow.push(currentCell.trim());
      if (currentRow.some((c) => c !== '')) {
        rows.push(currentRow);
      }
    }

    return rows;
  }

  /**
   * Parses various date formats into standard YYYY-MM-DD.
   */
  static parseDate(dateStr) {
    if (!dateStr) return null;
    const s = String(dateStr).trim();

    // 1. ISO format: YYYY-MM-DD or YYYY/MM/DD
    const isoMatch = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (isoMatch) {
      const yyyy = isoMatch[1];
      const mm = String(isoMatch[2]).padStart(2, '0');
      const dd = String(isoMatch[3]).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }

    // 2. Day-first: DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY
    const dmyMatch = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
    if (dmyMatch) {
      const dd = String(dmyMatch[1]).padStart(2, '0');
      const mm = String(dmyMatch[2]).padStart(2, '0');
      const yyyy = dmyMatch[3];
      return `${yyyy}-${mm}-${dd}`;
    }

    // 3. Native Date parse fallback
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }

    return null;
  }

  /**
   * Parses monetary amounts into standardized decimal strings.
   */
  static parseAmount(amountStr) {
    if (amountStr === null || amountStr === undefined || amountStr === '') return 0;
    let s = String(amountStr).trim();

    // Check for trailing or leading CR / DR
    const isCreditSuffix = /CR$/i.test(s);
    const isDebitSuffix = /DR$/i.test(s);
    s = s.replace(/CR|DR/gi, '').trim();

    // Check for parentheses (e.g. (100.00))
    let isNegative = false;
    if (s.startsWith('(') && s.endsWith(')')) {
      isNegative = true;
      s = s.slice(1, -1).trim();
    } else if (s.startsWith('-')) {
      isNegative = true;
      s = s.slice(1).trim();
    }

    // Remove currency symbols and non-numeric except . and ,
    s = s.replace(/[^0-9.,]/g, '');

    // Handle comma vs dot
    // If both comma and dot exist: e.g. 1,500.50 or 1.500,50
    if (s.includes(',') && s.includes('.')) {
      if (s.lastIndexOf('.') > s.lastIndexOf(',')) {
        s = s.replace(/,/g, ''); // 1,500.50 -> 1500.50
      } else {
        s = s.replace(/\./g, '').replace(',', '.'); // 1.500,50 -> 1500.50
      }
    } else if (s.includes(',')) {
      // If comma is used as decimal separator: e.g. 1500,50
      const parts = s.split(',');
      if (parts.length === 2 && parts[1].length <= 2) {
        s = `${parts[0]}.${parts[1]}`;
      } else {
        s = s.replace(/,/g, ''); // thousands separator
      }
    }

    const num = parseFloat(s);
    if (isNaN(num)) return null;

    let finalAmount = num;
    if (isNegative || isDebitSuffix) {
      finalAmount = -Math.abs(num);
    } else if (isCreditSuffix) {
      finalAmount = Math.abs(num);
    }

    return finalAmount;
  }

  /**
   * Deterministic SHA-256 fingerprint for deduplication.
   */
  static computeTransactionHash(orgId, accountId, date, amount, type, reference, description) {
    const raw = [
      orgId,
      accountId,
      date,
      parseFloat(amount).toFixed(2),
      type,
      (reference || '').trim().toLowerCase(),
      (description || '').trim().toLowerCase().slice(0, 100)
    ].join('|');

    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  async inspectHeaders(content) {
    const text = Buffer.isBuffer(content) ? content.toString('utf-8') : String(content);
    const delimiter = CsvStatementParser.detectDelimiter(text.slice(0, 2048));
    const rows = CsvStatementParser.parseCsvLines(text, delimiter);

    if (rows.length === 0) {
      return { headers: [], previewRows: [], totalRows: 0 };
    }

    const headers = rows[0].map((h, idx) => h || `Column_${idx + 1}`);
    const previewRows = rows.slice(1, 6).map((r) => {
      const rowObj = {};
      headers.forEach((h, idx) => {
        rowObj[h] = r[idx] || '';
      });
      return rowObj;
    });

    return {
      headers,
      previewRows,
      totalRows: Math.max(rows.length - 1, 0),
      detectedDelimiter: delimiter
    };
  }

  async parse(content, options = {}) {
    const {
      organizationId,
      bankAccountId,
      statementId,
      currency = DEFAULT_CURRENCY,
      columnMapping = {}
    } = options;

    const text = Buffer.isBuffer(content) ? content.toString('utf-8') : String(content);
    const delimiter = options.delimiter || CsvStatementParser.detectDelimiter(text.slice(0, 2048));
    const rows = CsvStatementParser.parseCsvLines(text, delimiter);

    if (rows.length < 2) {
      return {
        transactions: [],
        invalidRows: [],
        summary: {
          totalRows: 0,
          importedRows: 0,
          invalidRows: 0,
          totalCredit: '0.00',
          totalDebit: '0.00'
        }
      };
    }

    const rawHeaders = rows[0];
    const headerIndexMap = new Map();
    rawHeaders.forEach((h, idx) => {
      headerIndexMap.set(h.trim().toLowerCase(), idx);
    });

    // Resolve column index helper
    const getIdx = (logicalName, fallbacks = []) => {
      if (columnMapping[logicalName]) {
        const mapped = columnMapping[logicalName].trim().toLowerCase();
        if (headerIndexMap.has(mapped)) return headerIndexMap.get(mapped);
      }
      for (const fb of fallbacks) {
        const lower = fb.toLowerCase();
        if (headerIndexMap.has(lower)) return headerIndexMap.get(lower);
      }
      return -1;
    };

    const dateIdx = getIdx('transaction_date', ['date', 'txn date', 'transaction date', 'posting date', 'value date']);
    const valueDateIdx = getIdx('value_date', ['value date', 'val date']);
    const descIdx = getIdx('description', ['description', 'particulars', 'narration', 'transaction remarks', 'details']);
    const refIdx = getIdx('reference_number', ['ref', 'reference', 'ref no', 'chq/ref no', 'cheque no', 'utr', 'transaction id']);
    const debitIdx = getIdx('debit', ['debit', 'dr', 'withdrawal', 'debit amount', 'withdrawal amount']);
    const creditIdx = getIdx('credit', ['credit', 'cr', 'deposit', 'credit amount', 'deposit amount']);
    const amountIdx = getIdx('amount', ['amount', 'txn amount', 'net amount']);
    const typeIdx = getIdx('transaction_type', ['type', 'cr/dr', 'txn type', 'transaction type']);
    const counterpartyIdx = getIdx('counterparty_name', ['beneficiary', 'payer', 'party', 'counterparty', 'customer']);
    const extIdIdx = getIdx('external_transaction_id', ['id', 'txn id', 'transaction id', 'external id']);

    const transactions = [];
    const invalidRows = [];
    let totalCredit = '0.00';
    let totalDebit = '0.00';

    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const rowNum = r + 1;

      // Extract Date
      const rawDate = dateIdx >= 0 ? row[dateIdx] : null;
      const parsedDate = CsvStatementParser.parseDate(rawDate);
      if (!parsedDate) {
        invalidRows.push({
          rowNumber: rowNum,
          reason: 'Invalid or missing transaction date',
          rawValues: row
        });
        continue;
      }

      // Extract Description
      const rawDesc = descIdx >= 0 ? row[descIdx] : '';
      const description = rawDesc || `Transaction on ${parsedDate}`;
      const normalizedDescription = description
        .replace(/[^\w\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      // Extract Reference
      const reference = refIdx >= 0 ? (row[refIdx] || '').trim() : '';

      // Determine amounts & type
      let creditVal = 0;
      let debitVal = 0;
      let txnType = 'credit';

      if (debitIdx >= 0 || creditIdx >= 0) {
        const rawDebit = debitIdx >= 0 ? row[debitIdx] : null;
        const rawCredit = creditIdx >= 0 ? row[creditIdx] : null;

        const dParsed = CsvStatementParser.parseAmount(rawDebit);
        const cParsed = CsvStatementParser.parseAmount(rawCredit);

        debitVal = dParsed ? Math.abs(dParsed) : 0;
        creditVal = cParsed ? Math.abs(cParsed) : 0;

        if (creditVal > 0 && debitVal === 0) {
          txnType = 'credit';
        } else if (debitVal > 0 && creditVal === 0) {
          txnType = 'debit';
        } else if (creditVal > 0 && debitVal > 0) {
          // Both positive - treat as invalid unless designated
          invalidRows.push({
            rowNumber: rowNum,
            reason: 'Row has both positive credit and debit amounts',
            rawValues: row
          });
          continue;
        } else {
          invalidRows.push({
            rowNumber: rowNum,
            reason: 'Row has zero amount for both credit and debit',
            rawValues: row
          });
          continue;
        }
      } else if (amountIdx >= 0) {
        const rawAmt = row[amountIdx];
        const parsedAmt = CsvStatementParser.parseAmount(rawAmt);

        if (parsedAmt === null || parsedAmt === 0) {
          invalidRows.push({
            rowNumber: rowNum,
            reason: 'Invalid or zero amount',
            rawValues: row
          });
          continue;
        }

        const rawType = typeIdx >= 0 ? (row[typeIdx] || '').trim().toLowerCase() : '';
        if (parsedAmt > 0) {
          if (rawType.includes('dr') || rawType === 'debit') {
            txnType = 'debit';
            debitVal = Math.abs(parsedAmt);
          } else {
            txnType = 'credit';
            creditVal = Math.abs(parsedAmt);
          }
        } else {
          txnType = 'debit';
          debitVal = Math.abs(parsedAmt);
        }
      } else {
        invalidRows.push({
          rowNumber: rowNum,
          reason: 'No debit/credit or amount columns mapped',
          rawValues: row
        });
        continue;
      }

      const netAmount = txnType === 'credit' ? creditVal : debitVal;
      const precision = getCurrencyPrecision(currency);
      const formattedAmount = formatMoney(netAmount, precision);
      const formattedCredit = formatMoney(creditVal, precision);
      const formattedDebit = formatMoney(debitVal, precision);

      if (txnType === 'credit') {
        totalCredit = addMoney(totalCredit, formattedCredit, precision);
      } else {
        totalDebit = addMoney(totalDebit, formattedDebit, precision);
      }

      const counterparty = counterpartyIdx >= 0 ? (row[counterpartyIdx] || '').trim() : '';
      const extId = extIdIdx >= 0 ? (row[extIdIdx] || '').trim() : '';
      const rawValDate = valueDateIdx >= 0 ? row[valueDateIdx] : null;
      const parsedValDate = CsvStatementParser.parseDate(rawValDate);

      const hash = CsvStatementParser.computeTransactionHash(
        organizationId,
        bankAccountId,
        parsedDate,
        formattedAmount,
        txnType,
        reference,
        description
      );

      transactions.push({
        organization_id: organizationId,
        statement_id: statementId,
        bank_account_id: bankAccountId,
        external_transaction_id: extId || null,
        transaction_date: parsedDate,
        value_date: parsedValDate,
        description,
        normalized_description: normalizedDescription,
        transaction_reference: reference || null,
        counterparty_name: counterparty || null,
        credit_amount: formattedCredit,
        debit_amount: formattedDebit,
        amount: formattedAmount,
        currency,
        transaction_type: txnType,
        transaction_hash: hash,
        matching_status: 'unmatched'
      });
    }

    return {
      transactions,
      invalidRows,
      summary: {
        totalRows: rows.length - 1,
        importedRows: transactions.length,
        invalidRows: invalidRows.length,
        totalCredit,
        totalDebit
      }
    };
  }
}
