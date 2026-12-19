import express from "express";
import { matchedData } from "express-validator";
import {
  CREATED,
  JSON_MAX_LIMIT,
  MISSING_REQUIRED_DEPENDENCY_FAIL,
  NO_CONTENT,
  NOT_FOUND,
  PORT,
} from "./config.js";
import {
  auth_user,
  post__login,
  post__signup,
} from "./controllers/auth_controller.js";
import {
  bad_request_handler,
  conflict_handler,
  expired_jwt_handler,
  json_limit_handler,
  json_parse_fail_handler,
  jwt_handler,
  not_found_handler,
  server_error_handler,
  unauthorized_handler,
} from "./controllers/error_controller.js";
import { missing_resource_response } from "./controllers/global_controller.js";
import {
  check_comment,
  check_login,
  check_new_blog,
  check_signup,
  check_signup_email_collision,
  check_updated_blog,
  reject_errors_for,
} from "./controllers/validate_controller.js";
import { prisma } from "./db/prisma.js";
import { BadRequestError } from "./errors/BadRequestError.js";
import { NotFoundError } from "./errors/NotFoundError.js";

const app = express();

app.use(express.json({ limit: JSON_MAX_LIMIT }));

app
  .route("/signup")
  .post(
    check_signup,
    check_signup_email_collision,
    reject_errors_for("signup"),
    post__signup,
  );

app.route("/login").post(check_login, reject_errors_for("login"), post__login);

app.get("/", auth_user, (req, res) =>
  res.json({ data: req.user, message: "Authenticated via json web token." }),
);

app.route("/users").get(async (req, res) => {
  const payload = { data: null };

  payload.data = await prisma.users.findMany({
    omit: { password: true },
  });

  res.json(payload);
});

app
  .route("/blogs")
  .get(
    (req, res, next) => {
      req.is_private = req.query.is_private === "true";
      if (req.is_private) {
        auth_user(req, res, next);
      } else {
        next();
      }
    },
    async (req, res) => {
      const payload = { data: null };
      const { is_private } = req;

      if (is_private) {
        payload.data = await prisma.blogs.findMany({
          where: { author_id: req.user.id },
        });
      } else {
        payload.data = await prisma.blogs.findMany({
          where: { posted_at: { not: null } },
        });
      }

      res.json(payload);
    },
  )
  .post(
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
  );

app
  .route("/blogs/:blog_id")
  .get(
    (req, res, next) => {
      req.is_private = req.query.is_private === "true";
      if (req.is_private) {
        auth_user(req, res, next);
      } else {
        next();
      }
    },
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
        return next(new NotFoundError("Blog not found."));
      }

      res.json(payload);
    },
  )
  .put(
    auth_user,
    check_updated_blog,
    reject_errors_for("blog update"),
    async (req, res, next) => {
      const updated_blog = matchedData(req);
      const { blog_id } = req.params;
      const { post_blog } = req.query;
      const payload = { data: null };

      try {
        payload.data = await prisma.blogs.update({
          where: { id: Number(blog_id), author_id: req.user.id },
          data: {
            ...updated_blog,
            edited_at: new Date(),
            posted_at: post_blog === "true" ? new Date() : null,
          },
        });

        res.json(payload);
      } catch (error) {
        const is_blog_missing = error.code === MISSING_REQUIRED_DEPENDENCY_FAIL;
        if (is_blog_missing) {
          next(new NotFoundError("Blog not found."));
        } else {
          next(error);
        }
      }
    },
  )
  .delete(auth_user, async (req, res, next) => {
    const { blog_id } = req.params;
    const payload = { data: { delete_blog_id: null } };

    try {
      await prisma.blogs.delete({
        where: { id: Number(blog_id), author_id: req.user.id },
      });

      payload.data.delete_blog_id = blog_id;
      res.json(payload);
    } catch (error) {
      const is_blog_missing = error.code === MISSING_REQUIRED_DEPENDENCY_FAIL;
      if (is_blog_missing) {
        next(new NotFoundError("Blog not found."));
      } else {
        next(error);
      }
    }
  });

const paginate = (take, skip) => {
  const result = {};

  if (take) {
    take = Number(take);
    // Passing in Infinity to prisma client raises the following error: Argument `take` is missing.
    if (Number.isFinite(take)) {
      result.take = take;
    }
  }

  if (skip) {
    skip = Number(skip);
    if (Number.isFinite(skip)) {
      result.skip = skip;
    }
  }

  return result;
};

// Note that count is the total count of records post-filter - independent of pagination
const findManyAndCount = async (model, { where, ...rest }) => {
  const [count_promise, data_promise] = await Promise.allSettled([
    prisma[model].count({ where }),
    prisma[model].findMany({ where, ...rest }),
  ]);

  if (count_promise.status === "rejected")
    console.log(model, "count_promise rejected reason: ", count_promise.reason);
  if (data_promise.status === "rejected")
    console.log(model, "data_promise rejected reason: ", data_promise.reason);

  const count =
    count_promise.status === "fulfilled" ? count_promise.value : null;
  const data = data_promise.status === "fulfilled" ? data_promise.value : [];

  return { count, data };
};

app
  .route("/:blog_id/comments")
  .get(async (req, res) => {
    const { blog_id } = req.params;
    const { take, skip, include_count } = req.query;
    const payload = { data: null };
    const options = {
      where: { blog_id: Number(blog_id) },
      ...paginate(take, skip),
    };

    if (include_count === "true") {
      const { count, data } = await findManyAndCount("comments", {
        ...options,
      });
      payload.data = data;
      payload.count = count;
    } else {
      payload.data = await prisma.comments.findMany({ ...options });
    }

    res.json(payload);
  })
  .post(
    auth_user,
    check_comment,
    reject_errors_for("creating comment"),
    async (req, res, next) => {
      const { blog_id } = req.params;
      const blog_comment = req.body;
      const payload = { data: null };

      try {
        payload.data = await prisma.comments.create({
          data: {
            ...blog_comment,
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
          return next(new NotFoundError("Blog not found."));
        }

        const is_user_missing =
          error.meta?.model === "users" &&
          error.code === MISSING_REQUIRED_DEPENDENCY_FAIL;
        if (is_user_missing) {
          return next(new NotFoundError("User not found."));
        }

        next(error);
      }
    },
  );

app
  .route("/comments/:comment_id")
  .put(async (req, res) => {
    const { blog_id, comment_id } = req.params;
    const updated_blog_comment = req.body;
    const payload = { data: null };

    try {
      payload.data = await prisma.blogs.update({
        where: { id: Number(blog_id) },
        data: {
          comments: {
            update: {
              where: { id: Number(comment_id) },
              data: { ...updated_blog_comment },
            },
          },
        },
      });
    } catch (error) {
      console.error(error);

      const is_blog_missing = error.message === "";
      if (is_blog_missing) {
        payload.message = "Blog not found.";
        res.status(NOT_FOUND);
      }

      const is_comment_missing = error.message === "";
      if (is_comment_missing) {
        payload.message = "Comment not found.";
        res.status(NOT_FOUND);
      }
    } finally {
      res.json(payload);
    }
  })
  .delete(async (req, res) => {
    const { blog_id, comment_id } = req.params;
    const payload = { data: null };

    try {
      payload.data = await prisma.blogs.update({
        where: { id: Number(blog_id) },
        data: {
          comments: {
            delete: { id: Number(comment_id) },
          },
        },
      });
      res.status(NO_CONTENT);
    } catch (error) {
      console.error(error);

      const is_blog_missing = error.message === "";
      if (is_blog_missing) {
        payload.message = "Blog not found.";
        res.status(NOT_FOUND);
      }

      const is_comment_missing = error.message === "";
      if (is_comment_missing) {
        payload.message = "Comment not found.";
        res.status(NOT_FOUND);
      }
    } finally {
      res.json(payload);
    }
  });

app
  .route("users/:user_email")
  .get(async (req, res, next) => {
    const { user_email } = req.params;
    const payload = { data: null };

    payload.data = await prisma.users.findFirst({
      where: { email: user_email },
      omit: { password: true },
    });

    const is_user_missing = !payload.data;
    if (is_user_missing) {
      return next(new NotFoundError("User not found."));
    }

    res.json(payload);
  })
  .put(async (req, res, next) => {
    const { user_email } = req.params;
    const updated_user = req.body;

    if (!updated_user) {
      return next(new BadRequestError("Missing new user information."));
    }

    try {
      const data = await prisma.users.update({
        where: { email: user_email },
        data: { ...updated_user },
        omit: { password: true },
      });
      res.json({ data });
    } catch (error) {
      // Users record filter keyword not provided.
      const is_user_missing = error.code === MISSING_REQUIRED_DEPENDENCY_FAIL;
      if (is_user_missing) {
        next(new NotFoundError("User not found."));
      } else {
        next(error);
      }
    }
  })
  .delete(async (req, res, next) => {
    const { user_email } = req.params;

    try {
      const user = await prisma.users.delete({
        where: { email: user_email },
        omit: { password: true },
      });
      res.json({ data: user });
    } catch (error) {
      const is_user_missing = error.code === MISSING_REQUIRED_DEPENDENCY_FAIL;
      if (is_user_missing) {
        next(new NotFoundError("User not found."));
      } else {
        next(error);
      }
    }
  });

app.use(missing_resource_response);

app.use(expired_jwt_handler);
app.use(jwt_handler);
app.use(json_parse_fail_handler);
app.use(json_limit_handler);
app.use(not_found_handler);
app.use(unauthorized_handler);
app.use(bad_request_handler);
app.use(conflict_handler);
app.use(server_error_handler);

app.listen(PORT, (error) => {
  if (error) throw error;

  console.log(`App listening on port ${PORT}`);
});
