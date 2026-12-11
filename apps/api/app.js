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
    const users = await db.read_users();
    if (!users) res.status(NOT_FOUND);
    res.json(users);
  })
  .post(async (req, res) => {
    let user = null;
    try {
      user = await db.create_user({ user: req.body });
      res.status(CREATED);
    } catch (error) {
      console.error(error);
      res.status(CONFLICT);
    } finally {
      res.json(user);
    }
  });

app
  .route("/:user_id")
  .get(async (req, res) => {
    const { user_id } = req.params;
    const user = await db.read_user({ user_id });
    if (!user) res.status(NOT_FOUND);
    res.json(user);
  })
  .put(async (req, res) => {
    const { user_id } = req.params;
    let user = null;
    try {
      user = await db.update_user({ user_id, updated_user: req.body });
    } catch (error) {
      console.error(error);
      res.status(NOT_FOUND);
    } finally {
      res.json(user);
    }
  })
  .delete(async (req, res) => {
    const { user_id } = req.params;
    let user = null;
    try {
      await db.delete_user({ user_id });
      res.status(NO_CONTENT);
      user = user_id;
    } catch (error) {
      console.error(error);
      res.status(NOT_FOUND);
    } finally {
      res.json(user);
    }
  });

app
  .route("/posts")
  .get(async (req, res) => {
    const posts = db.read_posts();
    if (!posts) res.status(NOT_FOUND);
    res.json(posts);
  })
  .post(async (req, res) => {
    const post = await db.create_post({ post: req.body });
    res.status(CREATED).json(post);
  });

app
  .route("/posts/:post_id")
  .get(async (req, res) => {
    const { post_id } = req.params;
    const post = db.read_post({ post_id });
    if (!post) res.status(NOT_FOUND);
    res.json(post);
  })
  .put(async (req, res) => {
    const { post_id } = req.params;
    let post = null;
    try {
      post = await db.update_post({ post_id, updated_post: req.body });
    } catch (error) {
      console.error(error);
      res.status(NOT_FOUND);
    } finally {
      res.json(post);
    }
  })
  .delete(async (req, res) => {
    const { post_id } = req.params;
    let post = null;
    try {
      await db.delete_post({ post_id });
      res.status(NO_CONTENT);
      post = post_id;
    } catch (error) {
      console.error(error);
      res.status(NOT_FOUND);
    } finally {
      res.json(post);
    }
  });

app
  .route("/:post_id/comments")
  .get(async (req, res) => {
    const { post_id } = req.params;
    const comments = await db.read_post_comments({ post_id });
    if (!comments) res.status(NOT_FOUND);
    res.json(comments);
  })
  .post(async (req, res) => {
    let post_comment = null;
    try {
      post_comment = await db.create_post_comment({ post_comment: req.body });
      res.status(CREATED);
    } catch (error) {
      console.error(error);
      res.status(NOT_FOUND);
    } finally {
      res.json(post_comment);
    }
  });

app
  .route("/:post_id/:comment_id")
  .put(async (req, res) => {
    let post_comment = null;
    try {
      post_comment = await db.update_post_comment({ post_comment });
    } catch (error) {
      console.error(error);
      // TODO: handle missing post and missing comment separately by providing reason to narrow down the issue (i.e., check error message to respond appropriately)
      post_comment = { reason: "^" };
      res.status(NOT_FOUND);
    } finally {
      res.json(post_comment);
    }
  })
  .delete(async (req, res) => {
    let post_comment = null;
    try {
      post_comment = await db.delete_post_comment({ post_comment });
      res.status(NO_CONTENT);
    } catch (error) {
      console.error(error);
      // TODO: handle missing post and missing comment separately by providing reason to narrow down the issue (i.e., check error message to respond appropriately)
      post_comment = { reason: "^" };
      res.status(NOT_FOUND);
    } finally {
      res.json(post_comment);
    }
  });

app.listen(PORT, (error) => {
  if (error) throw error;
  console.log(`App listening on port ${PORT}`);
});
