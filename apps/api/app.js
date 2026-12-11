import express from "express";
import { CONFLICT, CREATED, NO_CONTENT, NOT_FOUND, PORT } from "./config.js";
import * as db from "./db/queries.js";

const app = express();

app.use(express.json());

app.get("/", (req, res) => res.send("hello world"));

app.route("/login").post((req, res) => {});
app.route("/signup").post((req, res) => {});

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
  .route("/posts")
  .get(async (req, res) => {
    const payload = { data: null };

    payload.data = db.read_posts();

    const are_posts_missing = !payload.data;
    if (are_posts_missing) {
      payload.message = "Posts not found.";
      res.status(NOT_FOUND);
    }

    res.json(payload);
  })
  .post(async (req, res) => {
    const post = req.body;
    const payload = { data: null };

    payload.data = await db.create_post({ post });

    res.status(CREATED).json(payload);
  });

app
  .route("/posts/:post_id")
  .get(async (req, res) => {
    const { post_id } = req.params;
    const payload = { data: null };

    payload.data = await db.read_post({ post_id });

    const is_post_missing = !payload.data;
    if (is_post_missing) {
      payload.message = "Post not found.";
      res.status(NOT_FOUND);
    }

    res.json(payload);
  })
  .put(async (req, res) => {
    const { post_id } = req.params;
    const updated_post = req.body;
    const payload = { data: null };

    try {
      payload.data = await db.update_post({ post_id, updated_post });
    } catch (error) {
      console.error(error);

      const is_post_missing = error.message === "";
      if (is_post_missing) {
        payload.message = "Post not found.";
        res.status(NOT_FOUND);
      }
    } finally {
      res.json(payload);
    }
  })
  .delete(async (req, res) => {
    const { post_id } = req.params;
    const payload = { data: null };

    try {
      await db.delete_post({ post_id });
      res.status(NO_CONTENT);
      payload.data = post_id;
    } catch (error) {
      console.error(error);

      const is_post_missing = error.message === "";
      if (is_post_missing) {
        payload.message = "Post not found.";
        res.status(NOT_FOUND);
      }
    } finally {
      res.json(post);
    }
  });

app
  .route("/:post_id/comments")
  .get(async (req, res) => {
    const { post_id } = req.params;
    const payload = { data: null };

    payload.data = await db.read_post_comments({ post_id });

    const are_post_comments_missing = !payload.data;
    if (are_post_comments_missing) {
      payload.message = "Post comments not found.";
      res.status(NOT_FOUND);
    }

    res.json(payload);
  })
  .post(async (req, res) => {
    const { post_id } = req.params;
    const post_comment = req.body;
    const payload = { data: null };

    try {
      payload.data = await db.create_post_comment({
        post_id,
        post_comment,
      });
      res.status(CREATED);
    } catch (error) {
      console.error(error);

      const is_post_missing = error.message === "";
      if (is_post_missing) {
        payload.message = "Post not found.";
        res.status(NOT_FOUND);
      }
    } finally {
      res.json(payload);
    }
  });

app
  .route("/:post_id/:comment_id")
  .put(async (req, res) => {
    const { post_id, comment_id } = req.params;
    const updated_post_comment = req.body;
    const payload = { data: null };

    try {
      payload.data = await db.update_post_comment({
        post_id,
        comment_id,
        updated_post_comment,
      });
    } catch (error) {
      console.error(error);
      // TODO: handle missing post and missing comment separately by providing reason to narrow down the issue (i.e., check error message to respond appropriately)

      const is_post_missing = error.message === "";
      if (is_post_missing) {
        payload.message = "Post not found.";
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
    const { post_id, comment_id } = req.params;
    const payload = { data: null };

    try {
      payload.data = await db.delete_post_comment({
        post_id,
        comment_id,
      });
      res.status(NO_CONTENT);
    } catch (error) {
      console.error(error);
      // TODO: handle missing post and missing comment separately by providing reason to narrow down the issue (i.e., check error message to respond appropriately)

      const is_post_missing = error.message === "";
      if (is_post_missing) {
        payload.message = "Post not found.";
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
