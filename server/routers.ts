import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { createFile, getUserFiles, deleteFile } from "./db";
import { storagePut, storageGet } from "./storage";
import { TRPCError } from "@trpc/server";

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // 文件存储路由
  files: router({
    // 列出用户的所有文件
    list: protectedProcedure.query(async ({ ctx }) => {
      try {
        const userFiles = await getUserFiles(ctx.user.id);
        return userFiles;
      } catch (error) {
        console.error("Failed to list files:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to list files",
        });
      }
    }),

    // 上传文件
    upload: protectedProcedure
      .input(
        z.object({
          filename: z.string().min(1).max(255),
          content: z.instanceof(Uint8Array),
          mimeType: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          // 生成唯一的文件键
          const timestamp = Date.now();
          const randomSuffix = Math.random().toString(36).substring(2, 8);
          const fileKey = `${ctx.user.id}-files/${input.filename}-${timestamp}-${randomSuffix}`;

          // 上传到S3
          const { url } = await storagePut(
            fileKey,
            input.content,
            input.mimeType || "application/octet-stream"
          );

          // 保存文件元数据到数据库
          const result = await createFile({
            userId: ctx.user.id,
            filename: input.filename,
            fileKey,
            url,
            mimeType: input.mimeType,
            size: input.content.length,
          });

          return {
            success: true,
            fileKey,
            url,
          };
        } catch (error) {
          console.error("Failed to upload file:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to upload file",
          });
        }
      }),

    // 删除文件
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        try {
          await deleteFile(input.id, ctx.user.id);
          return { success: true };
        } catch (error) {
          console.error("Failed to delete file:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to delete file",
          });
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
