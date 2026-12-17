import express from "express";
import { matchedData, validationResult } from "express-validator";
import {
  BAD_REQUEST,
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
  check_login,
  check_new_blog,
  check_signup,
} from "./controllers/validate_controller.js";
import { prisma } from "./db/prisma.js";
import { BadRequestError } from "./errors/BadRequestError.js";
import { NotFoundError } from "./errors/NotFoundError.js";

const app = express();

app.use(express.json({ limit: JSON_MAX_LIMIT }));

app.route("/signup").post(
  check_signup,
  (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      const { errors_format, only_first_error } = req.query;
      const first_only = only_first_error === "true";

      res.status(BAD_REQUEST).json({
        data: null,
        message: "Errors encountered during signup.",
        errors:
          errors_format === "map"
            ? errors.mapped()
            : errors.array({ onlyFirstError: first_only }),
      });
    } else {
      next();
    }
  },
  post__signup,
);

app.route("/login").post(
  check_login,
  (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      const { errors_format } = req.query;

      res.status(BAD_REQUEST).json({
        data: null,
        message: "Errors encountered during login.",
        errors: errors_format === "map" ? errors.mapped() : errors.array(),
      });
    } else {
      next();
    }
  },
  post__login,
);

app.get("/", auth_user, (req, res) =>
  res.json({ data: req.user, message: "Authenticated via json web token." }),
);

app.route("/users").get(async (req, res, next) => {
  const payload = { data: null };

  payload.data = await prisma.users.findMany({ omit: { password: true } });

  const are_users_missing = payload.data.length === 0;
  if (are_users_missing) {
    return next(new NotFoundError("Users not found."));
  }

  res.json(payload);
});

app
  .route("/blogs")
  .get(async (req, res, next) => {
    const payload = { data: null };

    payload.data = await prisma.blogs.findMany();

    const are_blogs_missing = payload.data.length === 0;
    if (are_blogs_missing) {
      return next(new NotFoundError("Blogs not found."));
    }

    res.json(payload);
  })
  .post(
    auth_user,
    check_new_blog,
    (req, res, next) => {
      const errors = validationResult(req);

      if (!errors.isEmpty()) {
        const { errors_format } = req.query;

        res.status(BAD_REQUEST).json({
          data: null,
          message: "Errors encountered during blog creation.",
          errors: errors_format === "map" ? errors.mapped() : errors.array(),
        });
      } else {
        next();
      }
    },
    async (req, res, next) => {
      const blog = matchedData(req);
      const payload = { data: null };

      payload.data = await prisma.blogs.create({
        data: { ...blog, author_id: req.user.id },
      });

      res.status(CREATED).json(payload);
    },
  );

app
  .route("/:user_email")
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

app
  .route("/blogs/:blog_id")
  .get(async (req, res) => {
    const { blog_id } = req.params;
    const payload = { data: null };

    payload.data = await prisma.blogs.findFirst({
      where: { id: Number(blog_id) },
    });

    const is_blog_missing = !payload.data;
    if (is_blog_missing) {
      payload.message = "Blog not found.";
      res.status(NOT_FOUND);
    }

    res.json(payload);
  })
  .put(async (req, res) => {
    const { blog_id } = req.params;
    const updated_blog = req.body;
    const payload = { data: null };

    try {
      payload.data = await prisma.blogs.update({
        where: { id: Number(blog_id) },
        data: { ...updated_blog },
      });
    } catch (error) {
      console.error(error);

      const is_blog_missing = error.message === "";
      if (is_blog_missing) {
        payload.message = "Blog not found.";
        res.status(NOT_FOUND);
      }
    } finally {
      res.json(payload);
    }
  })
  .delete(async (req, res) => {
    const { blog_id } = req.params;
    const payload = { data: null };

    try {
      await prisma.blogs.delete({ where: { id: Number(blog_id) } });
      payload.data = blog_id;
      res.status(NO_CONTENT);
    } catch (error) {
      console.error(error);

      const is_blog_missing = error.message === "";
      if (is_blog_missing) {
        payload.message = "Blog not found.";
        res.status(NOT_FOUND);
      }
    } finally {
      res.json(payload);
    }
  });

app
  .route("/:blog_id/comments")
  .get(async (req, res) => {
    const { blog_id } = req.params;
    const payload = { data: null };

    payload.data = await prisma.comments.findMany({
      where: { blog_id: Number(blog_id) },
    });

    const are_blog_comments_missing = !payload.data;
    if (are_blog_comments_missing) {
      payload.message = "Blog comments not found.";
      res.status(NOT_FOUND);
    }

    res.json(payload);
  })
  .post(async (req, res) => {
    const { blog_id } = req.params;
    const blog_comment = req.body;
    const payload = { data: null };

    try {
      payload.data = await prisma.blogs.update({
        where: { id: Number(blog_id) },
        data: {
          comments: {
            create: [{ ...blog_comment }],
          },
        },
      });
      res.status(CREATED);
    } catch (error) {
      console.error(error);

      const is_blog_missing = error.message === "";
      if (is_blog_missing) {
        payload.message = "Blog not found.";
        res.status(NOT_FOUND);
      }
    } finally {
      res.json(payload);
    }
  });

app
  .route("/:blog_id/:comment_id")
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
