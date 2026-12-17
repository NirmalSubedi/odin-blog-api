import { body } from "express-validator";
import { CONTENT_MAX_LENGTH, TITLE_MAX_LENGTH } from "../config.js";

const empty_error = "must be filled";

export const check_new_blog = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage(`Title ${empty_error}`)
    .isLength({ max: TITLE_MAX_LENGTH })
    .withMessage(`Title must not exceed ${TITLE_MAX_LENGTH} characters.`),
  body("content")
    .trim()
    .notEmpty()
    .withMessage(`Content ${empty_error}`)
    .isLength({ max: CONTENT_MAX_LENGTH })
    .withMessage(`Content must not exceed ${CONTENT_MAX_LENGTH} characters.`),
];
