import {
  BAD_REQUEST,
  CONFLICT,
  FORBIDDEN,
  INTERNAL_SERVER_ERROR,
  JSON_MAX_LIMIT,
  NOT_FOUND,
  UNAUTHORIZED,
} from "../config.js";

export const expired_jwt_handler = (error, req, res, next) => {
  if (error.name !== "JwtExpiredError") return next(error);
  res.status(error.status_code).json({ data: null, message: error.message });
};

export const jwt_handler = (error, req, res, next) => {
  if (error.name !== "JwtError") return next(error);

  let message = error.message;
  switch (error.message) {
    case "No auth token":
      message = "No auth token - Json web token is missing.";
      break;

    case "invalid token":
      message = "invalid token - The header or payload could not be parsed.";
      break;

    case "jwt malformed":
      message =
        "jwt malformed - The token does not have three components (delimited by a .)";
      break;

    case "jwt signature is required":
      message =
        "jwt signature is required - The token is missing its signature.";
      break;

    case "invalid signature":
      message =
        "invalid signature - The token signature does not match the expected signature.";
      break;
  }

  res.status(error.status_code).json({ data: null, message });
};

export const json_parse_fail_handler = (error, req, res, next) => {
  if (error.type !== "entity.parse.failed") return next(error);
  res
    .status(BAD_REQUEST)
    .json({ data: null, message: "Incorrectly formatted json body." });
};

export const json_limit_handler = (error, req, res, next) => {
  if (error.type !== "entity.too.large") return next(error);

  const { length, limit } = error;
  let formatted_length;
  if (length < 1e3) {
    formatted_length = `${length}b`;
  } else if (length < 1e6) {
    formatted_length = `${length}kb`;
  }

  res.status(BAD_REQUEST).json({
    data: null,
    message: `Json body (${formatted_length}) exceeded max limit of ${JSON_MAX_LIMIT}.`,
    length,
    limit,
  });
};

export const not_found_handler = (error, req, res, next) => {
  if (error.status_code !== NOT_FOUND) return next(error);
  res.status(error.status_code).json({ data: null, message: error.message });
};

export const unauthorized_handler = (error, req, res, next) => {
  if (error.status_code !== UNAUTHORIZED) return next(error);
  res.status(error.status_code).json({ data: null, message: error.message });
};

export const bad_request_handler = (error, req, res, next) => {
  if (error.status_code !== BAD_REQUEST) return next(error);
  res.status(error.status_code).json({ data: null, message: error.message });
};

export const conflict_handler = (error, req, res, next) => {
  if (error.status_code !== CONFLICT) return next(error);
  res.status(error.status_code).json({ data: null, message: error.message });
};

export const forbidden_handler = (error, req, res, next) => {
  if (error.status_code !== FORBIDDEN) return next(error);
  res.status(error.status_code).json({ data: null, message: error.message });
};

export const server_error_handler = (error, req, res, next) => {
  console.error(error);
  res
    .status(error.status_code || error.statusCode || INTERNAL_SERVER_ERROR)
    .json({
      data: null,
      message:
        error.statusMessage ||
        "Something is wrong with the server. Try again later.",
    });
};
