// Environment variables
try {
  process.loadEnvFile(".env");
} catch {}

export const PORT = process.env.PORT || 3000;
export const NODE_ENV = process.env.NODE_ENV || "development";
export const connectionString = process.env.DATABASE_URL;
