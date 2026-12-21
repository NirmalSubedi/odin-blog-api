import bcrypt from "bcrypt";
import { body, matchedData, validationResult } from "express-validator";
import {
  BAD_REQUEST,
  BLOG_CONTENT_MAX_LENGTH,
  BLOG_TITLE_MAX_LENGTH,
  COMMENT_TEXT_MAX_LENGTH,
  SALT_LENGTH,
  UNIQUE_CONSTRAINT_FAIL,
  USER_BIO_MAX_LENGTH,
  USER_EMAIL_MAX_LENGTH,
  USER_NAME_MAX_LENGTH,
  USER_PASSWORD_MAX_LENGTH,
  USER_PASSWORD_MIN_LENGTH,
  USER_PASSWORD_MIN_LOWER_CASE,
  USER_PASSWORD_MIN_NUMBERS,
  USER_PASSWORD_MIN_SYMBOLS,
  USER_PASSWORD_MIN_UPPER_CASE,
} from "../config.js";
import { prisma } from "../db/prisma.js";
import { ConflictError } from "../errors/ConflictError.js";

const empty_error = "must be filled.";

export const reject_errors_for = (action) => (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const { errors_format, only_first_error } = req.query;
    const first_only = only_first_error === "true";

    res.status(BAD_REQUEST).json({
      data: null,
      message: `Errors encountered during ${action}.`,
      errors:
        errors_format === "map"
          ? errors.mapped()
          : errors.array({ onlyFirstError: first_only }),
    });
  } else {
    next();
  }
};

const get_email_field_chain = () =>
  body("email")
    .trim()
    .notEmpty()
    .withMessage(`Email ${empty_error}`)
    .isLength({ max: USER_EMAIL_MAX_LENGTH })
    .withMessage(`Email must not exceed ${USER_EMAIL_MAX_LENGTH} characters.`)
    .isEmail()
    .withMessage(
      "Email must be formatted correctly (e.g., johndoe@example.com).",
    );

const get_password_field_chain = () =>
  body("password")
    .trim()
    .notEmpty()
    .withMessage(`Password ${empty_error}`)
    .isLength({ max: USER_PASSWORD_MAX_LENGTH })
    .withMessage(
      `Password must not exceed ${USER_PASSWORD_MAX_LENGTH} characters.`,
    )
    .isStrongPassword({
      minLength: USER_PASSWORD_MIN_LENGTH,
      minLowerCase: USER_PASSWORD_MIN_LOWER_CASE,
      minUppercase: USER_PASSWORD_MIN_UPPER_CASE,
      minNumbers: USER_PASSWORD_MIN_NUMBERS,
      minSymbols: USER_PASSWORD_MIN_SYMBOLS,
    })
    .withMessage(
      `Password must at least be ${USER_PASSWORD_MIN_LENGTH} characters long with ${USER_PASSWORD_MIN_UPPER_CASE} uppercase character, ${USER_PASSWORD_MIN_LOWER_CASE} lowercase character, ${USER_PASSWORD_MIN_NUMBERS} number, and ${USER_PASSWORD_MIN_SYMBOLS} symbol.`,
    );

const get_blog_title_field_chain = () =>
  body("title")
    .trim()
    .notEmpty()
    .withMessage(`Title ${empty_error}`)
    .isLength({ max: BLOG_TITLE_MAX_LENGTH })
    .withMessage(`Title must not exceed ${BLOG_TITLE_MAX_LENGTH} characters.`);

const get_blog_content_field_chain = () =>
  body("content")
    .trim()
    .notEmpty()
    .withMessage(`Content ${empty_error}`)
    .isLength({ max: BLOG_CONTENT_MAX_LENGTH })
    .withMessage(
      `Content must not exceed ${BLOG_CONTENT_MAX_LENGTH} characters.`,
    );

export const check_new_blog = [
  get_blog_title_field_chain(),
  get_blog_content_field_chain(),
];

export const check_updated_blog = [
  get_blog_title_field_chain(),
  get_blog_content_field_chain(),
];

export const check_comment = [
  body("text")
    .trim()
    .notEmpty()
    .withMessage(`Comment ${empty_error}`)
    .isLength({ max: COMMENT_TEXT_MAX_LENGTH })
    .withMessage(
      `Content must not exceed ${COMMENT_TEXT_MAX_LENGTH} characters.`,
    ),
];

export const check_signup = [
  get_email_field_chain(),
  get_password_field_chain(),
  body("confirm_password")
    .trim()
    .notEmpty()
    .withMessage(`Confirm password ${empty_error}`)
    .custom(
      (confirm_password, { req }) => req.body.password === confirm_password,
    )
    .withMessage("Confirm password must match password."),
];

export const check_signup_email_collision = [
  body("email").custom(async (_, { req }) => {
    const errors = validationResult(req);
    const has_errors = !errors.isEmpty();
    if (has_errors) return true; // Optimization: skipping heavy tasks (e.g., db query & cryptographic hash) below to speed up response time.

    let { email, password } = matchedData(req);
    password = await bcrypt.hash(password, SALT_LENGTH);

    try {
      const user = await prisma.users.create({
        data: { email, password },
      });
      req.user = user;
    } catch (error) {
      // Email collision
      if (error.code === UNIQUE_CONSTRAINT_FAIL) {
        throw new ConflictError("Email already exists.");
      } else throw error;
    }

    return true;
  }),
];

export const check_login = [
  get_email_field_chain(),
  get_password_field_chain(),
];

export const check_updated_user = [
  body("name")
    .optional()
    .trim()
    .notEmpty()
    .withMessage(`Name ${empty_error}`)
    .isLength({ max: USER_NAME_MAX_LENGTH })
    .withMessage(`Name must not exceed ${USER_NAME_MAX_LENGTH} characters.`),
  body("bio")
    .optional()
    .trim()
    .notEmpty()
    .withMessage(`Bio ${empty_error}`)
    .isLength({ max: USER_BIO_MAX_LENGTH })
    .withMessage(`Bio must not exceed ${USER_BIO_MAX_LENGTH} characters.`),
];
