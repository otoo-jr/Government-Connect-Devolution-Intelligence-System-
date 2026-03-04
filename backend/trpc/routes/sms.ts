import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "../create-context";
import { smsService } from "../../../lib/africas-talking";

function toResult(r: { success: boolean; message: string; messageId?: string }) {
  return {
    ok: r.success,
    providerId: r.messageId,
    error: r.success ? undefined : r.message,
  };
}

export const smsRouter = createTRPCRouter({
  sendOtp: publicProcedure
    .input(z.object({ phone: z.string() }))
    .mutation(async ({ input }) => {
      console.log(`[SMS Router] sendOtp called for phone`);
      const otp = smsService.generateOTP();
      const result = await smsService.sendOTP(input.phone, otp);
      console.log(`[SMS Router] OTP result: success=${result.success}`);
      return {
        ok: result.success,
        otp: result.message === "Mocked (no AT credentials)" ? otp : undefined,
        error: result.success ? undefined : result.message,
      };
    }),

  sendRequestCreated: publicProcedure
    .input(
      z.object({
        phone: z.string(),
        caseNumber: z.string(),
        serviceType: z.string(),
        language: z.string().default("en"),
        userId: z.string().optional(),
        requestId: z.string().optional(),
      }),
    )
    .mutation(async ({ input }) => {
      console.log(`[SMS Router] sendRequestCreated case=${input.caseNumber} service=${input.serviceType}`);
      const result = await smsService.sendRequestCreated(
        input.phone,
        input.caseNumber,
        input.serviceType,
        input.language,
        { userId: input.userId, requestId: input.requestId },
      );
      console.log(`[SMS Router] sendRequestCreated result: success=${result.success}`);
      return toResult(result);
    }),

  sendStatusUpdate: publicProcedure
    .input(
      z.object({
        phone: z.string(),
        caseNumber: z.string(),
        newStatus: z.string(),
        language: z.string().default("en"),
        userId: z.string().optional(),
        requestId: z.string().optional(),
      }),
    )
    .mutation(async ({ input }) => {
      console.log(`[SMS Router] sendStatusUpdate case=${input.caseNumber} status=${input.newStatus}`);
      const result = await smsService.sendStatusUpdate(
        input.phone,
        input.caseNumber,
        input.newStatus,
        input.language,
        { userId: input.userId, requestId: input.requestId },
      );
      console.log(`[SMS Router] sendStatusUpdate result: success=${result.success}`);
      return toResult(result);
    }),

  outbox: publicProcedure
    .input(z.object({ userId: z.string().optional(), limit: z.number().default(50) }))
    .query(({ input }) => {
      const entries = input.userId
        ? smsService.getOutboxForUser(input.userId)
        : smsService.getOutbox();
      return entries.slice(0, input.limit);
    }),
});
