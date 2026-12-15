import { BAD_REQUEST } from "../config.js";

export class BadRequestError extends Error {
  constructor(message, options) {
    super(message, options);
    this.status_code = BAD_REQUEST;
    this.name = this.constructor.name;
  }
}
