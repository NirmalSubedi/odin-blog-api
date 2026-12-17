import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import passport from "passport";
import { ExtractJwt, Strategy as JwtStrategy } from "passport-jwt";
import { Strategy as LocalStrategy } from "passport-local";
import {
  JWT_EXPIRES_IN,
  JWT_SECRET,
  SALT_LENGTH,
  UNIQUE_CONSTRAINT_FAIL,
} from "../config.js";
import { prisma } from "../db/prisma.js";
import { BadRequestError } from "../errors/BadRequestError.js";
import { ConflictError } from "../errors/ConflictError.js";
import { JwtError } from "../errors/JwtError.js";
import { JwtExpiredError } from "../errors/JwtExpiredError.js";
import { NotFoundError } from "../errors/NotFoundError.js";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";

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
        return reject(new UnauthorizedError("Failed to sign json web token."));
      }
      resolve({
        data: { jwt: `Bearer ${token}`, expiresIn: JWT_EXPIRES_IN },
      });
    });
  });
};

const jwt_strategy = () => {
  const options = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: JWT_SECRET,
    ignoreExpiration: true,
  };

  return new JwtStrategy(options, async (jwt, done) => {
    const now = new Date() / 1000; // unit: seconds
    const is_expired_jwt = jwt.exp <= now;
    if (is_expired_jwt) {
      return done(new JwtExpiredError("Json web token has expired."));
    }

    const user = await prisma.users.findFirst({
      where: { id: jwt.sub },
      omit: { password: true },
    });
    if (!user) {
      return done(new NotFoundError("User not found."));
    }

    return done(null, user);
  });
};

passport.use(jwt_strategy());

export const auth_user = (req, res, next) => {
  passport.authenticate("jwt", { session: false }, (error, user, info) => {
    if (error) {
      return next(error);
    }

    // Passport-jwt passes jsonwebtoken package errors in info for some reason.
    if (info?.name?.endsWith("Error")) {
      return next(new JwtError(info.message));
    }

    if (info) {
      console.log("Unaccounted info: ", { info });
    }

    if (user) {
      req.user = user;
      next();
    } else {
      next(new UnauthorizedError("User account could not be authenticated."));
    }
  })(req, res, next);
};

export const post__signup = async (req, res, next) => {
  if (!req.body) {
    return next(new BadRequestError("No user credentials provided."));
  }

  let { email, password } = req.body;
  password = await bcrypt.hash(password, SALT_LENGTH);
  try {
    const user = await prisma.users.create({
      data: { email, password },
    });

    const { data } = await issue_jwt_to(user);
    res.json({ data });
  } catch (error) {
    // Email collision
    if (error.code === UNIQUE_CONSTRAINT_FAIL) {
      next(new ConflictError("Email already exists."));
    } else {
      next(error);
    }
  }
};

const local_strategy = () => {
  const config = { usernameField: "email" };

  return new LocalStrategy(config, async (email, password, done) => {
    try {
      const user = await prisma.users.findFirst({ where: { email } });
      if (!user) {
        return done(new UnauthorizedError("User account does not exist."));
      }

      const match = await bcrypt.compare(password, user.password);
      if (!match) {
        return done(new UnauthorizedError("Incorrect password."));
      }

      done(null, user);
    } catch (error) {
      done(error);
    }
  });
};

passport.use(local_strategy());

export const post__login = (req, res, next) => {
  passport.authenticate(
    "local",
    { session: false },
    async (error, user, info) => {
      if (error) {
        return next(error);
      }

      if (!user) {
        return next(new BadRequestError("User credentials not provided."));
      }

      const { data } = await issue_jwt_to(user);
      res.json({ data });
    },
  )(req, res, next);
};
