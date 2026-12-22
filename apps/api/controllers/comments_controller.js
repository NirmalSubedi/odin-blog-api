import { prisma, prisma_x } from "../db/prisma.js";

export const get__blog_comments = [
  async (req, res) => {
    const { blog_id } = req.params;
    const { take, skip, include_count } = req.query;
    const payload = { data: null };
    const options = {
      where: { blog_id: Number(blog_id) },
      ...prisma_x.paginate(take, skip),
    };

    if (include_count === "true") {
      const { count, data } = await prisma_x.comments.findManyAndCount({
        ...options,
      });
      payload.data = data;
      payload.count = count;
    } else {
      payload.data = await prisma.comments.findMany({ ...options });
    }

    res.json(payload);
  },
];
