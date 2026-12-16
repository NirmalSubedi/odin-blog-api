import express from "express";
import {
  BAD_REQUEST,
  CONFLICT,
  CREATED,
  INTERNAL_SERVER_ERROR,
  JSON_MAX_LIMIT,
  MISSING_REQUIRED_DEPENDENCY_FAIL,
  NO_CONTENT,
  NOT_FOUND,
  PORT,
  UNAUTHORIZED,
} from "./config.js";
import {
  check_auth,
  post__login,
  post__signup,
} from "./controllers/auth_controller.js";
import { prisma } from "./db/prisma.js";
import { BadRequestError } from "./errors/BadRequestError.js";
import { NotFoundError } from "./errors/NotFoundError.js";

const app = express();

app.use(express.json({ limit: JSON_MAX_LIMIT }));

app.route("/signup").post(post__signup);

app.route("/login").post(post__login);

app.get("/", check_auth, (req, res) =>
  res.json({ data: req.user, message: "Authorized via json web token." }),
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
  .post(async (req, res) => {
    const blog = req.body;
    const payload = { data: null };

    payload.data = await prisma.blogs.create({
      data: { ...blog },
    });

    res.status(CREATED).json(payload);
  });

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

    if (!updated_user)
      return next(new BadRequestError("Missing new user information."));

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
      if (is_user_missing) next(new NotFoundError("User not found."));
      else next(error);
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
      if (is_user_missing) next(new NotFoundError("User not found."));
      else next(error);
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

app.use((error, req, res, next) => {
  if (error.name !== "JwtExpiredError") return next(error);

  let message = error.message;
  switch (error.message) {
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
      message = "invalid signature - The signature does not match.";
      break;
  }

  res.status(error.status_code).json({ data: null, message });
});

app.use((error, req, res, next) => {
  if (error.name !== "JwtError") return next(error);
  res.status(error.status_code).json({ data: null, message: error.message });
});

app.use((error, req, res, next) => {
  if (error.type !== "entity.parse.failed") return next(error);
  res
    .status(BAD_REQUEST)
    .json({ data: null, message: "Incorrectly formatted json body." });
});

app.use((error, req, res, next) => {
  if (error.type !== "entity.too.large") return next(error);
  res.status(BAD_REQUEST).json({
    data: null,
    message: `Json body exceeded max limit of ${JSON_MAX_LIMIT}.`,
  });
});

app.use((error, req, res, next) => {
  if (error.status_code !== NOT_FOUND) return next(error);
  res.status(error.status_code).json({ data: null, message: error.message });
});

app.use((error, req, res, next) => {
  if (error.status_code !== UNAUTHORIZED) return next(error);
  res.status(error.status_code).json({ data: null, message: error.message });
});

app.use((error, req, res, next) => {
  if (error.status_code !== BAD_REQUEST) return next(error);
  res.status(error.status_code).json({ data: null, message: error.message });
});

app.use((error, req, res, next) => {
  if (error.status_code !== CONFLICT) return next(error);
  res.status(error.status_code).json({ data: null, message: error.message });
});

app.use((error, req, res, next) => {
  console.error(error);
  res
    .status(error.status_code || error.statusCode || INTERNAL_SERVER_ERROR)
    .json({
      data: null,
      message:
        error.statusMessage ||
        "Something is wrong with the server. Try again later.",
    });
});

app.listen(PORT, (error) => {
  if (error) throw error;

  console.log(`App listening on port ${PORT}`);
});
