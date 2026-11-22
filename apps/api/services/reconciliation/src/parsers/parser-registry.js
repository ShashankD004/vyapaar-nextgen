import { CsvStatementParser } from './csv-statement.parser.js';

export class ParserRegistry {
  constructor() {
    this.parsers = new Map();
    this.register('csv', new CsvStatementParser());
  }

  register(format, parserInstance) {
    this.parsers.set(format.toLowerCase(), parserInstance);
  }

  get(format = 'csv') {
    const p = this.parsers.get(format.toLowerCase());
    if (!p) {
      throw new Error(`Unsupported statement format: '${format}'. Currently supported: ${Array.from(this.parsers.keys()).join(', ')}`);
    }
    return p;
  }
}

export const parserRegistry = new ParserRegistry();
