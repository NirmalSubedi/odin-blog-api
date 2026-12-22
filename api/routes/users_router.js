import express from "express";
import {
  delete__user,
  get__user,
  get__users,
  put__user,
} from "../controllers/users_controller.js";

export const users_router = express.Router();

users_router.route("/users").get(get__users);
users_router
  .route("/users/:user_id")
  .get(get__user)
  .put(put__user)
  .delete(delete__user);
