import { prisma, prisma_x } from "../db/prisma.js";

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
