import express from "express";
import { matchedData } from "express-validator";
import {
  CREATED,
  JSON_MAX_LIMIT,
  MISSING_REQUIRED_DEPENDENCY_FAIL,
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
  forbidden_handler,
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
  check_updated_user,
  reject_errors_for,
} from "./controllers/validate_controller.js";
import { prisma, prisma_x } from "./db/prisma.js";
import { ForbiddenError } from "./errors/ForbiddenError.js";
import { NotFoundError } from "./errors/NotFoundError.js";

const app = express();

app.use(express.json({ limit: JSON_MAX_LIMIT }));

app
  .route("/signup")
  .post(
    check_signup,
    check_signup_email_collision,
    reject_errors_for("sign up"),
    post__signup,
  );

app.route("/login").post(check_login, reject_errors_for("log in"), post__login);

app.get("/", auth_user, (req, res) =>
  res.json({ data: req.user, message: "Authenticated via json web token." }),
);

app.route("/users").get(async (req, res) => {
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
});

const assess_privacy = (req, res, next) => {
  req.is_private = req.query.is_private === "true";
  if (req.is_private) {
    auth_user(req, res, next);
  } else {
    next();
  }
};

app
  .route("/blogs")
  .get(assess_privacy, async (req, res) => {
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
  })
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
  .get(assess_privacy, async (req, res, next) => {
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
  })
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
  )
  .delete(auth_user, async (req, res, next) => {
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
  });

app
  .route("/:blog_id/comments")
  .get(async (req, res) => {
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
  })
  .post(
    auth_user,
    check_comment,
    reject_errors_for("comment creation"),
    async (req, res, next) => {
      const { blog_id } = req.params;
      const blog_comment = req.body;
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
  );

app
  .route("/comments/:comment_id")
  .put(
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
            new NotFoundError(
              "The comment you are updating could not be found.",
            ),
          );
        } else {
          next(error);
        }
      }
    },
  )
  .delete(auth_user, async (req, res, next) => {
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
  });

app
  .route("/users/:user_id")
  .get(async (req, res, next) => {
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
  })
  .put(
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
  )
  .delete(auth_user, async (req, res, next) => {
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
app.use(forbidden_handler);
app.use(server_error_handler);

app.listen(PORT, (error) => {
  if (error) throw error;

  console.log(`App listening on port ${PORT}`);
});
