import express from "express";
import jwt from "jsonwebtoken";
import {
  BAD_REQUEST,
  CONFLICT,
  CREATED,
  NO_CONTENT,
  NOT_FOUND,
  PORT,
  UNAUTHORIZED,
} from "./config.js";
import * as db from "./db/queries.js";

const app = express();

app.use(express.json());

app.get("/", (req, res) => res.send("hello world"));

const check_jwt = (req, res, next) => {
  const bearer_header = req.get("authorization");
  if (bearer_header === undefined)
    return res.status(UNAUTHORIZED).json({
      data: null,
      message: "Authorization json web token is missing.",
    });

  const token = bearer_header.split(/\s+/).at(1);
  jwt.verify(token, "cats", (error, auth_data) => {
    if (error) {
      return res
        .status(UNAUTHORIZED)
        .json({ data: null, message: "Token verification failed." });
    }

    req.user_id = auth_data.user_id;
    next();
  });
};

app.route("/login").post(async (req, res) => {
  let { email, password } = req;

  const user = await db.login_user({ email });
  if (!user)
    return res
      .status(BAD_REQUEST)
      .json({ data: null, message: "No user exists with that email." });

  const match = await hash.compare(password, user.password);
  if (!match)
    return res
      .status(BAD_REQUEST)
      .json({ data: null, message: "Incorrect password." });

  jwt.sign(
    { data: user.id },
    "cats",
    { expiresIn: "7 days" },
    (error, token) => {
      if (error) {
        console.error(error);
        return res
          .status(UNAUTHORIZED)
          .json({ data: null, message: "Log in failed." });
      }

      res.json({ data: `Bearer ${token}` });
    },
  );
});

app
  .route("/users")
  .get(async (req, res) => {
    const payload = { data: null };

    payload.data = await db.read_users();

    const are_users_missing = !payload.data;
    if (are_users_missing) {
      payload.message = "Users not found.";
      res.status(NOT_FOUND);
    }

    res.json(payload);
  })
  .post(async (req, res) => {
    const user = req.body;
    const payload = { data: null };

    try {
      payload.data = await db.create_user({ user });
      res.status(CREATED);
    } catch (error) {
      console.error(error);

      const is_user_email_collision = error.message === "";
      if (is_user_email_collision) {
        payload.message = "Email already exists.";
        res.status(CONFLICT);
      }
    } finally {
      res.json(payload);
    }
  });

app
  .route("/:user_id")
  .get(async (req, res) => {
    const { user_id } = req.params;
    const payload = { data: null };

    payload.data = await db.read_user({ user_id });

    const is_user_missing = !payload.data;
    if (is_user_missing) {
      payload.message = "User not found.";
      res.status(NOT_FOUND);
    }

    res.json(payload);
  })
  .put(async (req, res) => {
    const { user_id } = req.params;
    const updated_user = req.body;
    const payload = { data: null };

    try {
      payload.data = await db.update_user({ user_id, updated_user });
    } catch (error) {
      console.error(error);

      const is_user_missing = error.message === "";
      if (is_user_missing) {
        payload.message = "User not found.";
        res.status(NOT_FOUND);
      }
    } finally {
      res.json(payload);
    }
  })
  .delete(async (req, res) => {
    const { user_id } = req.params;
    const payload = { data: null };

    try {
      await db.delete_user({ user_id });
      payload.data = user.id;
      res.status(NO_CONTENT);
    } catch (error) {
      console.error(error);

      const is_user_missing = error.message === "";
      if (is_user_missing) {
        payload.message = "User not found.";
        res.status(NOT_FOUND);
      }
    } finally {
      res.json(payload);
    }
  });

app
  .route("/blogs")
  .get(async (req, res) => {
    const payload = { data: null };

    payload.data = await db.read_blogs();

    const are_blogs_missing = !payload.data;
    if (are_blogs_missing) {
      payload.message = "Blogs not found.";
      res.status(NOT_FOUND);
    }

    res.json(payload);
  })
  .post(async (req, res) => {
    const blog = req.body;
    const payload = { data: null };

    payload.data = await db.create_blog({ blog });

    res.status(CREATED).json(payload);
  });

app
  .route("/blogs/:blog_id")
  .get(async (req, res) => {
    const { blog_id } = req.params;
    const payload = { data: null };

    payload.data = await db.read_blog({ blog_id });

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
      payload.data = await db.update_blog({ blog_id, updated_blog });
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
      await db.delete_blog({ blog_id });
      res.status(NO_CONTENT);
      payload.data = blog_id;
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

    payload.data = await db.read_blog_comments({ blog_id });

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
      payload.data = await db.create_blog_comment({
        blog_id,
        blog_comment,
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
      payload.data = await db.update_blog_comment({
        blog_id,
        comment_id,
        updated_blog_comment,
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
      payload.data = await db.delete_blog_comment({
        blog_id,
        comment_id,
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

app.listen(PORT, (error) => {
  if (error) throw error;

  console.log(`App listening on port ${PORT}`);
});
