import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "../create-context";
import { dataStore } from "../../data/store";
import { smsService } from "../../../lib/africas-talking";

export const adminRouter = createTRPCRouter({
  listRequests: publicProcedure
    .input(
      z.object({
        departmentId: z.string().optional(),
        countyId: z.string().optional(),
        status: z.string().optional(),
        priority: z.string().optional(),
        limit: z.number().default(50),
        offset: z.number().default(0),
      }),
    )
    .query(({ input }) => {
      let filtered = [...dataStore.requests];

      if (input.departmentId) {
        filtered = filtered.filter((r) => r.departmentId === input.departmentId);
      }

      if (input.countyId) {
        filtered = filtered.filter((r) => r.countyId === input.countyId);
      }

      if (input.status) {
        filtered = filtered.filter((r) => r.status === input.status);
      }

      if (input.priority) {
        filtered = filtered.filter((r) => r.priority === input.priority);
      }

      filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

      const total = filtered.length;
      const results = filtered.slice(input.offset, input.offset + input.limit);

      return {
        requests: results,
        total,
        offset: input.offset,
        limit: input.limit,
      };
    }),

  updateRequest: publicProcedure
    .input(
      z.object({
        id: z.string(),
        status: z.enum(["open", "in_progress", "resolved", "escalated", "closed"]).optional(),
        departmentId: z.string().optional(),
        priority: z.enum(["normal", "high", "emergency"]).optional(),
        comment: z.string().optional(),
        actorId: z.string().optional(),
      }),
    )
    .mutation(({ input }) => {
      const request = dataStore.requests.find((r) => r.id === input.id);
      if (!request) {
        throw new Error("Request not found");
      }

      const now = new Date();
      let actionType: "status_changed" | "reassigned" | "comment_added" = "comment_added";
      let statusChanged = false;
      let newStatus = "";

      if (input.status && input.status !== request.status) {
        newStatus = input.status;
        request.status = input.status;
        request.updatedAt = now;
        actionType = "status_changed";
        statusChanged = true;
      }

      if (input.departmentId && input.departmentId !== request.departmentId) {
        request.departmentId = input.departmentId;
        request.updatedAt = now;
        actionType = "reassigned";
      }

      if (input.priority && input.priority !== request.priority) {
        request.priority = input.priority;
        request.updatedAt = now;
      }

      dataStore.requestEvents.push({
        id: dataStore.generateId("EVT"),
        requestId: request.id,
        actorId: input.actorId,
        actionType,
        comment: input.comment,
        createdAt: now,
      });

      if (statusChanged && request.citizenPhone) {
        smsService
          .sendStatusUpdate(
            request.citizenPhone,
            request.caseNumber,
            newStatus,
            request.language || "en",
            { userId: request.citizenId, requestId: request.id },
          )
          .then((res) => {
            console.log(`[Admin.UpdateRequest] SMS status update sent: success=${res.success} case=${request.caseNumber} status=${newStatus}`);
          })
          .catch((err) => {
            console.error(`[Admin.UpdateRequest] SMS status update failed:`, err);
          });
      }

      return request;
    }),

  getStats: publicProcedure
    .input(
      z.object({
        countyId: z.string().optional(),
        departmentId: z.string().optional(),
      }),
    )
    .query(({ input }) => {
      let filtered = [...dataStore.requests];

      if (input.countyId) {
        filtered = filtered.filter((r) => r.countyId === input.countyId);
      }

      if (input.departmentId) {
        filtered = filtered.filter((r) => r.departmentId === input.departmentId);
      }

      const total = filtered.length;
      const open = filtered.filter((r) => r.status === "open").length;
      const inProgress = filtered.filter((r) => r.status === "in_progress").length;
      const resolved = filtered.filter((r) => r.status === "resolved").length;
      const closed = filtered.filter((r) => r.status === "closed").length;

      return {
        total,
        open,
        inProgress,
        resolved,
        closed,
      };
    }),
});
