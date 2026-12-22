import express from "express";
import {
  delete__blog,
  get__blog,
  get__blogs,
  post__blog,
  put__blog,
} from "../controllers/blogs_controller.js";

export const blogs_router = express.Router();

blogs_router.route("/blogs").get(get__blogs).post(post__blog);
blogs_router
  .route("/blogs/:blog_id")
  .get(get__blog)
  .put(put__blog)
  .delete(delete__blog);
