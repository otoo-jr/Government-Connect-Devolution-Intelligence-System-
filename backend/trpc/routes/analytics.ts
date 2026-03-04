import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "../create-context";
import { dataStore } from "../../data/store";

export const analyticsRouter = createTRPCRouter({
  overview: publicProcedure
    .input(
      z.object({
        countyId: z.string(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      }),
    )
    .query(({ input }) => {
      const startDate = input.startDate ? new Date(input.startDate) : undefined;
      const endDate = input.endDate ? new Date(input.endDate) : undefined;

      let requests = dataStore.requests.filter((r) => r.countyId === input.countyId);

      if (startDate) {
        requests = requests.filter((r) => r.createdAt >= startDate);
      }
      if (endDate) {
        requests = requests.filter((r) => r.createdAt <= endDate);
      }

      const byDepartment: Record<string, { total: number; open: number; departmentName: string }> =
        {};

      for (const request of requests) {
        const dept = dataStore.departments.find((d) => d.id === request.departmentId);
        const deptName = dept?.name || "Unknown";

        if (!byDepartment[request.departmentId]) {
          byDepartment[request.departmentId] = { total: 0, open: 0, departmentName: deptName };
        }

        byDepartment[request.departmentId].total++;
        if (request.status === "open") {
          byDepartment[request.departmentId].open++;
        }
      }

      const byWard: Record<string, Record<string, number>> = {};

      for (const request of requests) {
        if (request.wardId) {
          if (!byWard[request.wardId]) {
            byWard[request.wardId] = {};
          }
          const intent = request.intent;
          byWard[request.wardId][intent] = (byWard[request.wardId][intent] || 0) + 1;
        }
      }

      const byWardTopIssues = Object.entries(byWard).map(([wardId, issues]) => {
        const ward = dataStore.wards.find((w) => w.id === wardId);
        const sortedIssues = Object.entries(issues).sort((a, b) => b[1] - a[1]);
        return {
          ward: ward?.name || wardId,
          top_issue: sortedIssues[0]?.[0] || "none",
          count: sortedIssues[0]?.[1] || 0,
        };
      });

      let revenueStats = dataStore.revenueStats.filter((r) => r.countyId === input.countyId);

      if (startDate) {
        revenueStats = revenueStats.filter((r) => r.date >= startDate);
      }
      if (endDate) {
        revenueStats = revenueStats.filter((r) => r.date <= endDate);
      }

      const revenueBySource: Record<string, number> = {};
      let totalRevenue = 0;

      for (const stat of revenueStats) {
        revenueBySource[stat.source] = (revenueBySource[stat.source] || 0) + stat.amount;
        totalRevenue += stat.amount;
      }

      let incidents = dataStore.incidents.filter((i) => i.countyId === input.countyId);

      if (startDate) {
        incidents = incidents.filter((i) => i.date >= startDate);
      }
      if (endDate) {
        incidents = incidents.filter((i) => i.date <= endDate);
      }

      const securityIncidentsByWard: Record<string, number> = {};

      for (const incident of incidents) {
        if (incident.type === "security") {
          securityIncidentsByWard[incident.wardId] =
            (securityIncidentsByWard[incident.wardId] || 0) + 1;
        }
      }

      const highRiskWards = Object.entries(securityIncidentsByWard)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([wardId, count]) => {
          const ward = dataStore.wards.find((w) => w.id === wardId);
          return {
            ward: ward?.name || wardId,
            incidents: count,
          };
        });

      return {
        countyId: input.countyId,
        time_range: {
          start: startDate?.toISOString() || "N/A",
          end: endDate?.toISOString() || "N/A",
        },
        requests: {
          total: requests.length,
          open: requests.filter((r) => r.status === "open").length,
          in_progress: requests.filter((r) => r.status === "in_progress").length,
          resolved: requests.filter((r) => r.status === "resolved").length,
          by_department: Object.values(byDepartment).map((d) => ({
            department: d.departmentName,
            total: d.total,
            open: d.open,
          })),
          by_ward_top_issues: byWardTopIssues,
        },
        revenue: {
          total: totalRevenue,
          by_source: Object.entries(revenueBySource).map(([source, amount]) => ({
            source,
            amount,
          })),
        },
        security: {
          total_incidents: incidents.filter((i) => i.type === "security").length,
          high_risk_wards: highRiskWards,
        },
      };
    }),
});
