import { PrismaPg } from "@prisma/adapter-pg";
import { connectionString } from "../config.js";
import { Prisma, PrismaClient } from "./generated/prisma/client.js";

const adapter = new PrismaPg({ connectionString });
export const prisma = new PrismaClient({ adapter });

const findManyAndCount = Prisma.defineExtension({
  name: "findManyAndCount",
  model: {
    $allModels: {
      async findManyAndCount(args) {
        // Context is an alias for prisma model
        const context = Prisma.getExtensionContext(this);

        // Note that count is the total count of records post-filter - independent of pagination
        const [count_promise, data_promise] = await Promise.allSettled([
          context.count({ where: args?.where }),
          context.findMany(args),
        ]);

        if (count_promise.status === "rejected")
          console.log(
            context.$name,
            "count_promise rejected reason: ",
            count_promise.reason,
          );
        if (data_promise.status === "rejected")
          console.log(
            context.$name,
            "data_promise rejected reason: ",
            data_promise.reason,
          );

        const count = count_promise.value ?? null;
        const data = data_promise.value ?? [];

        return { count, data };
      },
    },
  },
});

const paginate = Prisma.defineExtension({
  name: "paginate",
  client: {
    paginate(take, skip) {
      const result = {};

      if (take) {
        take = Number(take);
        // Passing in Infinity to prisma client raises the following error: Argument `take` is missing.
        if (Number.isFinite(take)) {
          result.take = take;
        }
      }

      if (skip) {
        skip = Number(skip);
        if (Number.isFinite(skip)) {
          result.skip = skip;
        }
      }

      return result;
    },
  },
});

export const prisma_x = prisma.$extends(findManyAndCount).$extends(paginate);
