import { prisma } from "../db/prisma.js";

export const read_users = async () => {
  const result = await prisma.users.findMany({ omit: { password: true } });
  return result;
};

export const create_user = async ({ user }) => {
  const result = await prisma.users.create({
    data: { ...user },
  });
  return result;
};

export const read_user = async ({ user_id }) => {
  const result = await prisma.users.findFirst({
    where: { id: user_id },
    omit: { password: true },
  });
  return result;
};

export const update_user = async ({ user_id, updated_user }) => {
  const result = await prisma.users.update({
    where: { id: user_id },
    data: { ...updated_user },
  });
  return result;
};

export const delete_user = async ({ user_id }) => {
  const result = await prisma.users.delete({
    where: { id: user_id },
  });
  return result;
};

export const read_blogs = async () => {
  const result = await prisma.blogs.findMany();
  return result;
};

export const create_blog = async ({ blog }) => {
  const result = await prisma.blogs.create({
    data: { ...blog },
  });
  return result;
};

export const read_blog = async ({ blog_id }) => {
  const result = await prisma.blogs.findFirst({
    where: { id: Number(blog_id) },
  });
  return result;
};

export const update_blog = async ({ blog_id, updated_blog }) => {
  const result = await prisma.blogs.update({
    where: { id: Number(blog_id) },
    data: { ...updated_blog },
  });
  return result;
};

export const delete_blog = async ({ blog_id }) => {
  const result = await prisma.blogs.delete({
    where: { id: Number(blog_id) },
  });
  return result;
};

export const read_blog_comments = async ({ blog_id }) => {
  const result = await prisma.comments.findMany({
    where: { blog_id: Number(blog_id) },
  });
  return result;
};

export const create_blog_comment = async ({ blog_id, blog_comment }) => {
  const result = await prisma.blogs.update({
    where: { id: Number(blog_id) },
    data: {
      comments: {
        create: [{ ...blog_comment }],
      },
    },
  });
  return result;
};

export const update_blog_comment = async ({
  blog_id,
  comment_id,
  updated_blog_comment,
}) => {
  const result = await prisma.blogs.update({
    where: { id: Number(blog_id) },
    data: {
      comments: {
        update: {
          where: { id: Number(comment_id) },
          data: { ...updated_blog_comment },
        },
      },
    },
  });
  return result;
};

export const delete_blog_comment = async ({ blog_id, comment_id }) => {
  const result = await prisma.blogs.update({
    where: { id: Number(blog_id) },
    data: {
      comments: {
        delete: { id: Number(comment_id) },
      },
    },
  });
  return result;
};
