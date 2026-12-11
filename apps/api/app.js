import express from "express";
import { PORT } from "./config.js";

const app = express();

app.use(express.json());

app.get("/", (req, res) => res.send("hello world"));

app.route("/login").post((req, res) => {});
app.route("/signup").post((req, res) => {});

app
  .route("/users")
  .get(async (req, res) => {})
  .post(async (req, res) => {});

app
  .route("/:user_id")
  .get(async (req, res) => {})
  .put(async (req, res) => {})
  .delete(async (req, res) => {});

app
  .route("/posts")
  .get(async (req, res) => {})
  .post(async (req, res) => {});

app
  .route("/posts/:post_id")
  .get(async (req, res) => {})
  .put(async (req, res) => {})
  .delete(async (req, res) => {});

app
  .route("/:post_id/comments")
  .get(async (req, res) => {})
  .post(async (req, res) => {});

app
  .route("/:post_id/:comment_id")
  .put(async (req, res) => {})
  .delete(async (req, res) => {});

app.listen(PORT, (error) => {
  if (error) throw error;
  console.log(`App listening on port ${PORT}`);
});
