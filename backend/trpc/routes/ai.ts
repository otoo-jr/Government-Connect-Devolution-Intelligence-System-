import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "../create-context";
import { governmentConnectAI } from "../../ai/government-connect-ai";
import { dataStore } from "../../data/store";
import { smsService } from "../../../lib/africas-talking";

export const aiRouter = createTRPCRouter({
  understand: publicProcedure
    .input(
      z.object({
        text: z.string(),
        channel: z.string(),
        conversationHistory: z.array(z.object({
          role: z.enum(["user", "assistant"]),
          content: z.string(),
        })).optional(),
        citizen: z
          .object({
            id: z.string().optional(),
            phone: z.string(),
          })
          .optional(),
        context: z
          .object({
            preferred_language: z.enum(["en", "sw", "luo", "kikuyu", "kisii", "kalenjin", "meru", "luhya"]).optional(),
            county_id: z.string().optional(),
            location_hint: z.string().optional(),
            pending_action: z.object({
              type: z.string(),
              collected_data: z.record(z.string(), z.any()).optional(),
            }).optional(),
          })
          .optional(),
      }),
    )
    .mutation(async ({ input }) => {
      try {
        console.log("[AI.understand] Processing request:", input.text.substring(0, 50));
        const aiResponse = await governmentConnectAI.understand({
          text: input.text,
          channel: input.channel,
          conversationHistory: input.conversationHistory,
          context: input.context,
        });
        console.log("[AI.understand] Success:", aiResponse.action);
        return aiResponse;
      } catch (error) {
        console.error("[AI.understand] Error:", error);
        throw new Error(`AI processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }),

  reply: publicProcedure
    .input(
      z.object({
        text: z.string(),
        channel: z.string(),
        conversationHistory: z.array(z.object({
          role: z.enum(["user", "assistant"]),
          content: z.string(),
        })).optional(),
        citizen: z
          .object({
            id: z.string().optional(),
            phone: z.string(),
          })
          .optional(),
        context: z
          .object({
            preferred_language: z.enum(["en", "sw", "luo", "kikuyu", "kisii", "kalenjin", "meru", "luhya"]).optional(),
            county_id: z.string().optional(),
            location_hint: z.string().optional(),
            pending_action: z.object({
              type: z.string(),
              collected_data: z.record(z.string(), z.any()).optional(),
            }).optional(),
          })
          .optional(),
      }),
    )
    .mutation(async ({ input }) => {
      try {
        console.log("[AI.reply] Processing request:", input.text.substring(0, 50));
        
        const aiResponse = await governmentConnectAI.understand({
          text: input.text,
          channel: input.channel,
          conversationHistory: input.conversationHistory,
          context: input.context,
        });

      if (aiResponse.action === "create_request" && aiResponse.request_payload) {
        const countyId = input.context?.county_id || "CNT-047";
        const department = dataStore.departments.find(
          (d) => d.name === aiResponse.department && d.countyId === countyId,
        );

        if (department) {
          const caseNumber = dataStore.generateCaseNumber();
          const now = new Date();
          const citizenPhone = input.citizen?.phone || "unknown";

          const newRequest = {
            id: dataStore.generateId("REQ"),
            caseNumber,
            citizenId: input.citizen?.id,
            citizenPhone,
            channel: aiResponse.request_payload.channel,
            language: aiResponse.language,
            intent: aiResponse.intent,
            summary: aiResponse.request_payload.summary,
            description: input.text,
            category: aiResponse.request_payload.category,
            departmentId: department.id,
            countyId,
            wardId: undefined,
            locationText: aiResponse.entities.location,
            priority: aiResponse.priority,
            status: "open" as const,
            createdAt: now,
            updatedAt: now,
          };

          dataStore.requests.push(newRequest);

          dataStore.requestEvents.push({
            id: dataStore.generateId("EVT"),
            requestId: newRequest.id,
            actorId: undefined,
            actionType: "created",
            comment: "Request created via AI",
            createdAt: now,
          });

          aiResponse.response_text = aiResponse.response_text.replace("{{CASE_ID}}", caseNumber);
          console.log("[AI] Request created with case number:", caseNumber);

          if (citizenPhone && citizenPhone !== "unknown") {
            const lang = input.context?.preferred_language || aiResponse.language || "en";
            smsService
              .sendRequestCreated(
                citizenPhone,
                caseNumber,
                aiResponse.request_payload.category || aiResponse.request_payload.summary,
                lang,
                { userId: input.citizen?.id, requestId: newRequest.id },
              )
              .then((res) => {
                console.log(`[AI.reply] SMS request-created sent: success=${res.success} case=${caseNumber}`);
              })
              .catch((err) => {
                console.error(`[AI.reply] SMS request-created failed:`, err);
              });
          }

          return {
            ...aiResponse,
            case_number: caseNumber,
            request_id: newRequest.id,
          };
        }
      }

      console.log("[AI.reply] Success:", aiResponse.action);
      return aiResponse;
      } catch (error) {
        console.error("[AI.reply] Error:", error);
        throw new Error(`AI processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }),
});
