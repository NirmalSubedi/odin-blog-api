import { prisma, prisma_x } from "../db/prisma.js";
import { assess_privacy } from "./global_controller.js";

export const get__blogs = [
  assess_privacy,
  async (req, res) => {
    const { is_private } = req;
    const { take, skip, include_count } = req.query;
    const payload = { data: null };
    const options = {
      ...{
        where: is_private
          ? { author_id: req.user.id }
          : { posted_at: { not: null } },
      },
      ...prisma_x.paginate(take, skip),
    };

    if (include_count === "true") {
      const { count, data } = await prisma_x.blogs.findManyAndCount({
        ...options,
      });
      payload.data = data;
      payload.count = count;
    } else {
      payload.data = await prisma.blogs.findMany({ ...options });
    }

    res.json(payload);
  },
];
