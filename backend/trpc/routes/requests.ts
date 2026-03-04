import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "../create-context";
import { dataStore } from "../../data/store";
import { smsService } from "../../../lib/africas-talking";
import type { RequestIntent } from "../../types";

export const requestsRouter = createTRPCRouter({
  create: publicProcedure
    .input(
      z.object({
        citizenId: z.string().optional(),
        citizenPhone: z.string(),
        channel: z.enum(["web", "whatsapp", "voice", "app"]),
        language: z.enum(["en", "sw", "luo", "kikuyu", "kisii", "kalenjin", "meru", "luhya"]),
        intent: z.string(),
        summary: z.string(),
        description: z.string().optional(),
        category: z.string(),
        countyId: z.string(),
        wardId: z.string().optional(),
        locationText: z.string().optional(),
        priority: z.enum(["normal", "high", "emergency", "low", "urgent"]),
        entities: z.any().optional(),
      }),
    )
    .mutation(async ({ input }) => {
      console.log("[Requests.Create] Starting request creation:", JSON.stringify(input, null, 2));

      try {
        const intentToDepartment: Record<string, string> = {
          pay_parking: "Revenue",
          pay_market_fee: "Revenue",
          business_license: "Revenue",
          pay_water_bill: "Water & Sanitation",
          fire_certificate: "Public Works",
          building_permit: "Public Works",
          report_garbage: "Environment",
          noise_complaint: "Environment",
          report_street_light: "Public Works",
          report_road: "Public Works",
          report_water: "Water & Sanitation",
          health_service: "Health",
          bursary_scholarship: "Education",
          security_issue: "Security",
          emergency: "Security",
          corruption_report: "Security",
        };

        const departmentName = intentToDepartment[input.intent] || "Helpdesk";
        console.log(`[Requests.Create] Looking for department: ${departmentName} in county: ${input.countyId}`);

        let department = dataStore.departments.find(
          d => d.name === departmentName && d.countyId === input.countyId
        );

        if (!department) {
          console.warn(`[Requests.Create] Department ${departmentName} not found, using fallback`);
          department = dataStore.departments.find(d => d.countyId === input.countyId);
          
          if (!department) {
            console.error(`[Requests.Create] No departments found for county ${input.countyId}`);
            throw new Error(`No departments available for this county`);
          }
        }

        console.log(`[Requests.Create] Using department: ${department.name} (${department.id})`);

        const caseNumber = dataStore.generateCaseNumber();
        const now = new Date();

        const newRequest = {
          id: dataStore.generateId("REQ"),
          caseNumber,
          citizenId: input.citizenId,
          citizenPhone: input.citizenPhone,
          channel: input.channel,
          language: input.language,
          intent: input.intent as RequestIntent,
          summary: input.summary,
          description: input.description || input.summary,
          category: input.category,
          departmentId: department.id,
          countyId: input.countyId,
          wardId: input.wardId,
          locationText: input.locationText,
          priority: input.priority,
          status: "open" as const,
          createdAt: now,
          updatedAt: now,
        };

        dataStore.requests.push(newRequest);
        console.log(`[Requests.Create] Request created: ${newRequest.id} - ${caseNumber}`);

        dataStore.requestEvents.push({
          id: dataStore.generateId("EVT"),
          requestId: newRequest.id,
          actorId: input.citizenId,
          actionType: "created" as const,
          createdAt: now,
        });

        smsService
          .sendRequestCreated(
            input.citizenPhone,
            caseNumber,
            input.category || input.summary,
            input.language,
            { userId: input.citizenId, requestId: newRequest.id },
          )
          .then((res) => {
            console.log(`[Requests.Create] SMS notification sent: success=${res.success}`);
          })
          .catch((err) => {
            console.error(`[Requests.Create] SMS notification failed:`, err);
          });

        console.log(`[Requests.Create] Success! Returning request with case: ${caseNumber}`);
        return newRequest;
      } catch (error) {
        console.error("[Requests.Create] Error:", error);
        throw error;
      }
    }),

  getById: publicProcedure.input(z.object({ id: z.string() })).query(({ input }) => {
    const request = dataStore.requests.find((r) => r.id === input.id);
    if (!request) {
      throw new Error("Request not found");
    }
    return request;
  }),

  getByCaseNumber: publicProcedure
    .input(z.object({ caseNumber: z.string() }))
    .query(({ input }) => {
      const request = dataStore.requests.find(
        (r) => r.caseNumber.toLowerCase() === input.caseNumber.toLowerCase(),
      );
      if (!request) {
        throw new Error("Request not found");
      }
      return request;
    }),

  list: publicProcedure
    .input(
      z.object({
        citizenId: z.string().optional(),
        citizenPhone: z.string().optional(),
        countyId: z.string().optional(),
        status: z.string().optional(),
        limit: z.number().default(50),
        offset: z.number().default(0),
      }),
    )
    .query(({ input }) => {
      let filtered = [...dataStore.requests];

      if (input.citizenId) {
        filtered = filtered.filter((r) => r.citizenId === input.citizenId);
      }

      if (input.citizenPhone) {
        filtered = filtered.filter((r) => r.citizenPhone === input.citizenPhone);
      }

      if (input.countyId) {
        filtered = filtered.filter((r) => r.countyId === input.countyId);
      }

      if (input.status) {
        filtered = filtered.filter((r) => r.status === input.status);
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

  getEvents: publicProcedure.input(z.object({ requestId: z.string() })).query(({ input }) => {
    const events = dataStore.requestEvents.filter((e) => e.requestId === input.requestId);
    return events.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }),
});
