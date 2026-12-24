import { matchedData } from "express-validator";
import { CREATED, MISSING_REQUIRED_DEPENDENCY_FAIL } from "../config.js";
import { prisma, prisma_x } from "../db/prisma.js";
import { NotFoundError } from "../errors/NotFoundError.js";
import { auth_user } from "./auth_controller.js";
import { assess_privacy } from "./global_controller.js";
import {
  check_new_blog,
  check_updated_blog,
  reject_errors_for,
} from "./validate_controller.js";

export const get__blogs = [
  assess_privacy,
  async (req, res) => {
    const { is_private } = req;
    const { take, skip, include_count } = req.query;
    const payload = { data: null };
    const options = {
      ...{
        where: is_private
          ? { author_id: req.user.id }
          : { posted_at: { not: null } },
      },
      ...prisma_x.paginate(take, skip),
    };

    if (include_count === "true") {
      const { count, data } = await prisma_x.blogs.findManyAndCount({
        ...options,
      });
      payload.data = data;
      payload.count = count;
    } else {
      payload.data = await prisma.blogs.findMany({ ...options });
    }

    res.json(payload);
  },
];

export const post__blog = [
  auth_user,
  check_new_blog,
  reject_errors_for("blog creation"),
  async (req, res, next) => {
    const blog = matchedData(req);
    const { post_blog } = req.query;
    const payload = { data: null };

    payload.data = await prisma.blogs.create({
      data: {
        ...blog,
        author_id: req.user.id,
        posted_at: post_blog === "true" ? new Date() : null,
      },
    });

    res.status(CREATED).json(payload);
  },
];

export const get__blog = [
  assess_privacy,
  async (req, res, next) => {
    const { blog_id } = req.params;
    const { is_private } = req;
    const payload = { data: null };

    if (is_private) {
      payload.data = await prisma.blogs.findFirst({
        where: { id: Number(blog_id), author_id: req.user.id },
      });
    } else {
      payload.data = await prisma.blogs.findFirst({
        where: { id: Number(blog_id), posted_at: { not: null } },
      });
    }

    const is_blog_missing = !payload.data;
    if (is_blog_missing) {
      return next(
        new NotFoundError("The blog you are looking for could not be found."),
      );
    }

    res.json(payload);
  },
];

export const put__blog = [
  auth_user,
  check_updated_blog,
  reject_errors_for("blog update"),
  async (req, res, next) => {
    const updated_blog = matchedData(req);
    const { blog_id } = req.params;
    const { post_blog } = req.query;
    const payload = { data: null };
    const has_blog_update_data = Object.values(updated_blog).length > 0;

    try {
      payload.data = await prisma.blogs.update({
        where: { id: Number(blog_id), author_id: req.user.id },
        data: {
          ...updated_blog,
          ...(has_blog_update_data ? { edited_at: new Date() } : {}),
          posted_at: post_blog === "true" ? new Date() : null,
        },
      });

      res.json(payload);
    } catch (error) {
      const is_blog_missing =
        error.meta?.modelName === "blogs" &&
        error.code === MISSING_REQUIRED_DEPENDENCY_FAIL;
      if (is_blog_missing) {
        next(
          new NotFoundError("The blog you are updating could not be found."),
        );
      } else {
        next(error);
      }
    }
  },
];

export const delete__blog = [
  auth_user,
  async (req, res, next) => {
    const { blog_id } = req.params;
    const payload = { data: { deleted_blog_id: null } };

    try {
      await prisma.blogs.delete({
        where: { id: Number(blog_id), author_id: req.user.id },
      });

      payload.data.deleted_blog_id = blog_id;
      res.json(payload);
    } catch (error) {
      const is_blog_missing =
        error.meta?.modelName === "blogs" &&
        error.code === MISSING_REQUIRED_DEPENDENCY_FAIL;
      if (is_blog_missing) {
        next(
          new NotFoundError("The blog you are deleting could not be found."),
        );
      } else {
        next(error);
      }
    }
  },
];
