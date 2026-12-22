import express from "express";
import { post__login, post__signup } from "../controllers/auth_controller.js";

export const auth_router = express.Router();

auth_router.route("/signup").post(post__signup);
auth_router.route("/login").post(post__login);
