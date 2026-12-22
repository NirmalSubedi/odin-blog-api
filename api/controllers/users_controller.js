import { matchedData } from "express-validator";
import { MISSING_REQUIRED_DEPENDENCY_FAIL } from "../config.js";
import { prisma, prisma_x } from "../db/prisma.js";
import { ForbiddenError } from "../errors/ForbiddenError.js";
import { NotFoundError } from "../errors/NotFoundError.js";
import { auth_user } from "./auth_controller.js";
import {
  check_updated_user,
  reject_errors_for,
} from "./validate_controller.js";

export const get__users = async (req, res) => {
  const { take, skip, include_count } = req.query;
  const payload = { data: null };
  const options = {
    omit: { password: true },
    ...prisma_x.paginate(take, skip),
  };

  if (include_count === "true") {
    const { count, data } = await prisma_x.users.findManyAndCount({
      ...options,
    });
    payload.data = data;
    payload.count = count;
  } else {
    payload.data = await prisma.users.findMany({ ...options });
  }

  res.json(payload);
};

export const get__user = async (req, res, next) => {
  const { user_id } = req.params;
  const payload = { data: null };

  payload.data = await prisma.users.findFirst({
    where: { id: user_id },
    omit: { password: true },
  });

  const is_user_missing = !payload.data;
  if (is_user_missing) {
    return next(
      new NotFoundError("The user you are looking for could not be found."),
    );
  }

  res.json(payload);
};

export const put__user = [
  auth_user,
  check_updated_user,
  reject_errors_for("user update"),
  async (req, res, next) => {
    const { user_id } = req.params;
    const updated_user = matchedData(req);

    if (user_id !== req.user.id)
      return next(
        new ForbiddenError("You are forbidden from updating this user."),
      );

    try {
      const data = await prisma.users.update({
        where: { id: user_id },
        data: { ...updated_user },
        omit: { password: true },
      });

      res.json({ data });
    } catch (error) {
      const is_user_missing =
        error.meta?.modelName === "users" &&
        error.code === MISSING_REQUIRED_DEPENDENCY_FAIL;
      if (is_user_missing) {
        next(
          new NotFoundError("The user you are updating could not be found."),
        );
      } else {
        next(error);
      }
    }
  },
];

export const delete__user = [
  auth_user,
  async (req, res, next) => {
    const { user_id } = req.params;
    const payload = { data: { deleted_user_id: null } };

    if (user_id !== req.user.id) {
      return next(
        new ForbiddenError("You are forbidden from deleting this user."),
      );
    }

    try {
      await prisma.users.delete({
        where: { id: user_id },
        omit: { password: true },
      });

      payload.data.deleted_user_id = user_id;
      res.json(payload);
    } catch (error) {
      const is_user_missing =
        error.meta?.modelName === "users" &&
        error.code === MISSING_REQUIRED_DEPENDENCY_FAIL;
      if (is_user_missing) {
        next(
          new NotFoundError("The user you are deleting could not be found."),
        );
      } else {
        next(error);
      }
    }
  },
];
