import { NotFoundError } from "../errors/NotFoundError.js";
import { auth_user } from "./auth_controller.js";

export const assess_privacy = (req, res, next) => {
  req.is_private = req.query.is_private === "true";
  if (req.is_private) {
    auth_user(req, res, next);
  } else {
    next();
  }
};

export const missing_resource_response = (req, res, next) => {
  next(
    new NotFoundError("The resource you are looking for could not be found."),
  );
};
