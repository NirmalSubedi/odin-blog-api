import { body } from "express-validator";

const empty_error = "must be filled";

const check_new_blog = [
  body("title").trim().notEmpty().withMessage(`title ${empty_error}`),
  body("content").trim().notEmpty().withMessage(`content ${empty_error}`),
];
