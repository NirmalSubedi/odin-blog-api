import express from "express";
import {
  JSON_MAX_LIMIT, PORT
} from "./config.js";
import {
  post__login,
  post__signup
} from "./controllers/auth_controller.js";
import {
  delete__blog,
  get__blog,
  get__blogs,
  post__blog,
  put__blog,
} from "./controllers/blogs_controller.js";
import {
  delete__blog_comment,
  get__blog_comments,
  post__blog_comment,
  put__blog_comment,
} from "./controllers/comments_controller.js";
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
import {
  missing_resource_response
} from "./controllers/global_controller.js";
import {
  delete__user,
  get__user,
  get__users,
  put__user,
} from "./controllers/users_controller.js";

const app = express();

app.use(express.json({ limit: JSON_MAX_LIMIT }));

app
  .route("/")
  .get((req, res) => res.json({ data: "Welcome to the blog api!" }));

app.route("/signup").post(post__signup);
app.route("/login").post(post__login);

app.route("/users").get(get__users);
app.route("/users/:user_id").get(get__user).put(put__user).delete(delete__user);

app.route("/blogs").get(get__blogs).post(post__blog);
app.route("/blogs/:blog_id").get(get__blog).put(put__blog).delete(delete__blog);

app
  .route("/:blog_id/comments")
  .get(get__blog_comments)
  .post(post__blog_comment);
app
  .route("/comments/:comment_id")
  .put(put__blog_comment)
  .delete(delete__blog_comment);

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
