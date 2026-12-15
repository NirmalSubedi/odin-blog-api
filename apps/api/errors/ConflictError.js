import { CONFLICT } from "../config.js";

export class ConflictError extends Error {
  constructor(message, options) {
    super(message, options);
    this.status_code = CONFLICT;
    this.name = this.constructor.name;
  }
}
