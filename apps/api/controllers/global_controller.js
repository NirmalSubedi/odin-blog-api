import { NotFoundError } from "../errors/NotFoundError.js";

export const missing_resource_response = (req, res, next) => {
  next(
    new NotFoundError({
      data: null,
      message: "The resource you are looking for could not be found.",
    }),
  );
};
