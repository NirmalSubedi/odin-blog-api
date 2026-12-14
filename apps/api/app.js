import bcrypt from "bcrypt";
import express from "express";
import jwt from "jsonwebtoken";
import passport from "passport";
import { ExtractJwt, Strategy as JwtStrategy } from "passport-jwt";
import {
  BAD_REQUEST,
  CONFLICT,
  CREATED,
  JWT_EXPIRES_IN,
  JWT_SECRET,
  NO_CONTENT,
  NOT_FOUND,
  PORT,
  SALT_LENGTH,
  UNAUTHORIZED,
} from "./config.js";
import { prisma } from "./db/prisma.js";
import * as db from "./db/queries.js";

const app = express();

app.use(express.json());

const jwt_strategy = () => {
  const options = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: JWT_SECRET,
    ignoreExpiration: true,
    passReqToCallback: true,
  };

  return new JwtStrategy(options, async (req, jwt, done) => {
    const is_jwt_expired = jwt.iat <= jwt.exp;
    if (is_jwt_expired) {
      return req.res
        .status(UNAUTHORIZED)
        .json({ data: null, message: "JWT has expired." });
    }

    const user = await db.read_user({ user_id: jwt.sub });
    if (!user) return done(null, false, { message: "User not found." });

    return done(null, { data: { user, jwt } });
  });
};

passport.use(jwt_strategy());

const issue_jwt_to = (user) => {
  return new Promise((resolve, reject) => {
    const options = [
      { sub: user.id },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN },
    ];

    jwt.sign(...options, (error, token) => {
      if (error) {
        console.error(error);
        return reject({
          data: null,
          message: "Failed to sign json web token.",
        });
      }
      resolve({
        data: { jwt: `Bearer ${token}` },
      });
    });
  });
};

app.post("/signup", async (req, res) => {
  if (!req.body) {
    return res
      .status(BAD_REQUEST)
      .json({ data: null, message: "No user credentials provided." });
  }

  let { email, password } = req.body;
  password = await bcrypt.hash(password, SALT_LENGTH);
  try {
    const user = await db.create_user({ user: { email, password } });
    const { data } = await issue_jwt_to(user);
    res.json({ data });
  } catch (error) {
    // Errors: email collision
    console.error(error);
    const { message } = error;
    res.status(UNAUTHORIZED).json({ data: null, message });
  }
});

app.route("/login").post(async (req, res) => {
  const { email, password } = req.body;

  const user = await prisma.users.findFirst({ where: { email } });
  if (!user)
    return res
      .status(UNAUTHORIZED)
      .json({ data: null, message: "No user found." });

  const match = await bcrypt.compare(password, user.password);
  if (!match)
    return res
      .status(UNAUTHORIZED)
      .json({ data: null, message: "Incorrect password." });

  const { data } = await issue_jwt_to(user);
  res.json({ data });
});

const check_auth = () => {
  return passport.authenticate("jwt", { session: false });
};

app.get("/", check_auth(), (req, res) =>
  res.json({ data: req.user, message: "Authorized via JWT." }),
);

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
