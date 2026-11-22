/**
 * Abstract Base Class for Statement Parsers
 */
export class StatementParserInterface {
  /**
   * Inspect file headers and sample rows to assist column mapping.
   * @param {Buffer|string} content
   * @returns {Promise<{ headers: string[], previewRows: object[], totalRows: number }>}
   */
  async inspectHeaders(content) {
    throw new Error('inspectHeaders must be implemented by concrete parser');
  }

  /**
   * Parse complete statement content with given column mapping and options.
   * @param {Buffer|string} content
   * @param {object} options
   * @returns {Promise<{
   *   transactions: object[],
   *   invalidRows: object[],
   *   summary: { totalRows: number, importedRows: number, invalidRows: number, totalCredit: string, totalDebit: string }
   * }>}
   */
  async parse(content, options = {}) {
    throw new Error('parse must be implemented by concrete parser');
  }
}
