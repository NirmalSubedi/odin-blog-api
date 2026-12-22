import express from "express";
import {
  delete__blog_comment,
  get__blog_comments,
  post__blog_comment,
  put__blog_comment,
} from "../controllers/comments_controller.js";

export const comments_router = express.Router();

comments_router
  .route("/:blog_id/comments")
  .get(get__blog_comments)
  .post(post__blog_comment);

comments_router
  .route("/comments/:comment_id")
  .put(put__blog_comment)
  .delete(delete__blog_comment);
