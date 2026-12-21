// Environment variables
try {
  process.loadEnvFile(".env");
} catch {}

export const PORT = process.env.PORT || 3000;
export const NODE_ENV = process.env.NODE_ENV || "development";
export const JWT_SECRET = process.env.JWT_SECRET || "cats";
export const connectionString = process.env.DATABASE_URL;

// HTTP status codes
export const CREATED = 201;
export const NO_CONTENT = 204;
export const BAD_REQUEST = 400;
export const UNAUTHORIZED = 401;
export const FORBIDDEN = 403;
export const NOT_FOUND = 404;
export const CONFLICT = 409;
export const INTERNAL_SERVER_ERROR = 500;

// Prisma error codes
export const UNIQUE_CONSTRAINT_FAIL = "P2002";
export const MISSING_REQUIRED_DEPENDENCY_FAIL = "P2025";

// Server values
export const SALT_LENGTH = 10;
export const JWT_EXPIRES_IN = "1 day";
export const JSON_MAX_LIMIT = "100kb"; // Default value of express

// Form constraints
export const USER_EMAIL_MAX_LENGTH = 254;
export const USER_PASSWORD_MAX_LENGTH = 18;
export const USER_PASSWORD_MIN_LENGTH = 8;
export const USER_PASSWORD_MIN_LOWER_CASE = 1;
export const USER_PASSWORD_MIN_UPPER_CASE = 1;
export const USER_PASSWORD_MIN_NUMBERS = 1;
export const USER_PASSWORD_MIN_SYMBOLS = 1;
export const BLOG_TITLE_MAX_LENGTH = 250;
export const BLOG_CONTENT_MAX_LENGTH = 5000;
export const COMMENT_TEXT_MAX_LENGTH = 5000;
export const USER_BIO_MAX_LENGTH = 500;
export const USER_NAME_MAX_LENGTH = 100;
