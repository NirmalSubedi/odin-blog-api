import { NOT_FOUND } from "../config.js";

export class JwtExpiredError extends Error {
  constructor(message, options) {
    super(message, options);
    this.status_code = NOT_FOUND;
    this.name = this.constructor.name;
  }
}
