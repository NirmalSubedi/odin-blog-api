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

// Server values
export const SALT_LENGTH = 10;
export const JWT_EXPIRES_IN = "30 seconds";
export const JSON_MAX_LIMIT = "100kb"; // Default value of express

// Prisma error codes
export const UNIQUE_CONSTRAINT_FAIL = "P2002";
export const MISSING_REQUIRED_DEPENDENCY_FAIL = "P2025";
