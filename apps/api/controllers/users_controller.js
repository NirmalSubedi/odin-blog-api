import { prisma, prisma_x } from "../db/prisma.js";
import { NotFoundError } from "../errors/NotFoundError.js";

export const get__users = async (req, res) => {
  const { take, skip, include_count } = req.query;
  const payload = { data: null };
  const options = {
    omit: { password: true },
    ...prisma_x.paginate(take, skip),
  };

  if (include_count === "true") {
    const { count, data } = await prisma_x.users.findManyAndCount({
      ...options,
    });
    payload.data = data;
    payload.count = count;
  } else {
    payload.data = await prisma.users.findMany({ ...options });
  }

  res.json(payload);
};

export const get__user = async (req, res, next) => {
  const { user_id } = req.params;
  const payload = { data: null };

  payload.data = await prisma.users.findFirst({
    where: { id: user_id },
    omit: { password: true },
  });

  const is_user_missing = !payload.data;
  if (is_user_missing) {
    return next(
      new NotFoundError("The user you are looking for could not be found."),
    );
  }

  res.json(payload);
};
