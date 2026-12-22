import { matchedData } from "express-validator";
import { CREATED } from "../config.js";
import { prisma, prisma_x } from "../db/prisma.js";
import { auth_user } from "./auth_controller.js";
import { assess_privacy } from "./global_controller.js";
import { check_new_blog, reject_errors_for } from "./validate_controller.js";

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

export const post__blogs = [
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
