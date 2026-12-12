import { prisma } from "../db/prisma.js";

export const read_users = async () => {
  const result = await prisma.users.findMany();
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
    where: { id: Number(user_id) },
  });
  return result;
};

export const update_user = async ({ user_id, updated_user }) => {
  const result = await prisma.users.update({
    where: { id: Number(user_id) },
    data: { ...updated_user },
  });
  return result;
};

export const delete_user = async ({ user_id }) => {
  const result = await prisma.users.delete({
    where: { id: Number(user_id) },
  });
  return result;
};

export const read_posts = async () => {
  const result = await prisma.posts.findMany();
  return result;
};

export const create_post = async ({ post }) => {
  const result = await prisma.posts.create({
    data: { ...post },
  });
  return result;
};

export const read_post = async ({ post_id }) => {
  const result = await prisma.posts.findFirst({
    where: { id: Number(post_id) },
  });
  return result;
};

export const update_post = async ({ post_id, updated_post }) => {
  const result = await prisma.posts.update({
    where: { id: Number(post_id) },
    data: { ...updated_post },
  });
  return result;
};

export const delete_post = async ({ post_id }) => {
  const result = await prisma.posts.delete({
    where: { id: Number(post_id) },
  });
  return result;
};

export const read_post_comments = async ({ post_id }) => {
  const result = await prisma.comments.findMany({
    where: { post_id: Number(post_id) },
  });
  return result;
};

export const create_post_comment = async ({ post_id, post_comment }) => {
  const result = await prisma.posts.update({
    where: { id: Number(post_id) },
    data: {
      comments: {
        create: [{ ...post_comment }],
      },
    },
  });
  return result;
};

export const update_post_comment = async ({
  post_id,
  comment_id,
  updated_post_comment,
}) => {
  const result = await prisma.posts.update({
    where: { id: Number(post_id) },
    data: {
      comments: {
        update: {
          where: { id: Number(comment_id) },
          data: { ...updated_post_comment },
        },
      },
    },
  });
  return result;
};

export const delete_post_comment = async ({ post_id, comment_id }) => {
  const result = await prisma.posts.update({
    where: { id: Number(post_id) },
    data: {
      comments: {
        delete: { id: Number(comment_id) },
      },
    },
  });
  return result;
};
