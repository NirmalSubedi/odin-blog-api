import { matchedData } from "express-validator";
import { CREATED, MISSING_REQUIRED_DEPENDENCY_FAIL } from "../config.js";
import { prisma, prisma_x } from "../db/prisma.js";
import { NotFoundError } from "../errors/NotFoundError.js";
import { auth_user } from "./auth_controller.js";
import { check_comment, reject_errors_for } from "./validate_controller.js";

export const get__blog_comments = [
  async (req, res) => {
    const { blog_id } = req.params;
    const { take, skip, include_count } = req.query;
    const payload = { data: null };
    const options = {
      where: { blog_id: Number(blog_id) },
      ...prisma_x.paginate(take, skip),
    };

    if (include_count === "true") {
      const { count, data } = await prisma_x.comments.findManyAndCount({
        ...options,
      });
      payload.data = data;
      payload.count = count;
    } else {
      payload.data = await prisma.comments.findMany({ ...options });
    }

    res.json(payload);
  },
];

export const post__blog_comment = [
  auth_user,
  check_comment,
  reject_errors_for("comment creation"),
  async (req, res, next) => {
    const { blog_id } = req.params;
    const blog_comment = matchedData(req);
    const payload = { data: null };

    try {
      payload.data = await prisma.comments.create({
        data: {
          ...blog_comment,
          posted_at: new Date(),
          blog: { connect: { id: Number(blog_id) } },
          reader: { connect: { id: req.user.id } },
        },
      });

      res.status(CREATED).json(payload);
    } catch (error) {
      const is_blog_missing =
        error.meta?.model === "blogs" &&
        error.code === MISSING_REQUIRED_DEPENDENCY_FAIL;
      if (is_blog_missing) {
        return next(
          new NotFoundError(
            "The blog you are commenting on could not be found.",
          ),
        );
      }

      const is_user_missing =
        error.meta?.model === "users" &&
        error.code === MISSING_REQUIRED_DEPENDENCY_FAIL;
      if (is_user_missing) {
        return next(
          new NotFoundError(
            "The user account could not be found to create the comment.",
          ),
        );
      }

      next(error);
    }
  },
];

export const put__blog_comment = [
  auth_user,
  check_comment,
  reject_errors_for("comment update"),
  async (req, res, next) => {
    const { comment_id } = req.params;
    const updated_blog_comment = matchedData(req);
    const payload = { data: null };

    try {
      payload.data = await prisma.comments.update({
        where: { id: Number(comment_id), reader_id: req.user.id },
        data: { ...updated_blog_comment },
      });

      res.json(payload);
    } catch (error) {
      const is_comment_missing =
        error.meta?.modelName === "comments" &&
        error.code === MISSING_REQUIRED_DEPENDENCY_FAIL;
      if (is_comment_missing) {
        next(
          new NotFoundError("The comment you are updating could not be found."),
        );
      } else {
        next(error);
      }
    }
  },
];

export const delete__blog_comment = [
  auth_user,
  async (req, res, next) => {
    const { comment_id } = req.params;
    const payload = { data: { deleted_comment_id: null } };

    try {
      await prisma.comments.delete({
        where: {
          id: Number(comment_id),
          OR: [
            { reader_id: req.user.id },
            { blog: { author_id: req.user.id } },
          ],
        },
      });

      payload.data.deleted_comment_id = comment_id;
      res.json(payload);
    } catch (error) {
      const is_comment_missing =
        error.meta?.modelName === "comments" &&
        error.code === MISSING_REQUIRED_DEPENDENCY_FAIL;
      if (is_comment_missing) {
        next(
          new NotFoundError("The comment you are deleting could not be found."),
        );
      } else {
        next(error);
      }
    }
  },
];
