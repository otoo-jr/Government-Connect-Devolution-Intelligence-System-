import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "../create-context";
import { dataStore } from "../../data/store";

export const predictionsRouter = createTRPCRouter({
  revenue: publicProcedure
    .input(
      z.object({
        countyId: z.string(),
        forecastDays: z.number().default(7),
      }),
    )
    .mutation(({ input }) => {
      const historicalData = dataStore.revenueStats
        .filter((r) => r.countyId === input.countyId)
        .sort((a, b) => a.date.getTime() - b.date.getTime());

      const last30Days = historicalData.slice(-30);
      const avgDailyRevenue =
        last30Days.reduce((sum, r) => sum + r.amount, 0) / last30Days.length || 0;

      const forecast = [];
      const today = new Date();

      for (let i = 1; i <= input.forecastDays; i++) {
        const futureDate = new Date(today);
        futureDate.setDate(today.getDate() + i);

        const randomVariation = 0.85 + Math.random() * 0.3;
        const predictedAmount = Math.floor(avgDailyRevenue * randomVariation);

        forecast.push({
          date: futureDate.toISOString().split("T")[0],
          predicted_amount: predictedAmount,
        });
      }

      const anomalies = last30Days
        .filter((stat) => stat.amount < avgDailyRevenue * 0.6)
        .map((stat) => ({
          date: stat.date.toISOString().split("T")[0],
          amount: stat.amount,
          expected: Math.floor(avgDailyRevenue),
          deviation_percent: Math.floor(((avgDailyRevenue - stat.amount) / avgDailyRevenue) * 100),
        }));

      return {
        countyId: input.countyId,
        historical_avg_daily: Math.floor(avgDailyRevenue),
        forecast,
        anomalies: anomalies.slice(-5),
        summary: `Based on the last 30 days, average daily revenue is KES ${Math.floor(avgDailyRevenue).toLocaleString()}. Forecast for next ${input.forecastDays} days shows stable trend.`,
      };
    }),

  serviceBacklog: publicProcedure
    .input(
      z.object({
        countyId: z.string(),
      }),
    )
    .mutation(({ input }) => {
      const requests = dataStore.requests.filter((r) => r.countyId === input.countyId);

      const openRequests = requests.filter((r) => r.status === "open");

      const byDepartment: Record<
        string,
        { departmentName: string; open: number; avgAgeHours: number }
      > = {};

      for (const request of openRequests) {
        const dept = dataStore.departments.find((d) => d.id === request.departmentId);
        const deptName = dept?.name || "Unknown";

        if (!byDepartment[request.departmentId]) {
          byDepartment[request.departmentId] = {
            departmentName: deptName,
            open: 0,
            avgAgeHours: 0,
          };
        }

        byDepartment[request.departmentId].open++;
        const ageHours = (Date.now() - request.createdAt.getTime()) / (1000 * 60 * 60);
        byDepartment[request.departmentId].avgAgeHours += ageHours;
      }

      const atRisk = Object.values(byDepartment)
        .map((d) => ({
          department: d.departmentName,
          open_cases: d.open,
          avg_age_hours: Math.floor(d.avgAgeHours / d.open),
          risk_level: d.avgAgeHours / d.open > 72 ? "high" : d.avgAgeHours / d.open > 48 ? "medium" : "low",
        }))
        .filter((d) => d.risk_level === "high" || d.risk_level === "medium")
        .sort((a, b) => b.avg_age_hours - a.avg_age_hours);

      return {
        countyId: input.countyId,
        total_open: openRequests.length,
        at_risk_departments: atRisk,
        summary: `${openRequests.length} open cases. ${atRisk.filter((d) => d.risk_level === "high").length} departments at high risk of SLA breach.`,
      };
    }),

  security: publicProcedure
    .input(
      z.object({
        countyId: z.string(),
      }),
    )
    .mutation(({ input }) => {
      const incidents = dataStore.incidents.filter(
        (i) => i.countyId === input.countyId && i.type === "security",
      );

      const last30Days = new Date();
      last30Days.setDate(last30Days.getDate() - 30);

      const recentIncidents = incidents.filter((i) => i.date >= last30Days);

      const byWard: Record<string, { count: number; severity: number }> = {};

      for (const incident of recentIncidents) {
        if (!byWard[incident.wardId]) {
          byWard[incident.wardId] = { count: 0, severity: 0 };
        }
        byWard[incident.wardId].count++;
        byWard[incident.wardId].severity +=
          incident.severity === "high" ? 3 : incident.severity === "medium" ? 2 : 1;
      }

      const hotspots = Object.entries(byWard)
        .map(([wardId, data]) => {
          const ward = dataStore.wards.find((w) => w.id === wardId);
          const riskScore = Math.floor((data.count * data.severity) / 10);
          return {
            ward: ward?.name || wardId,
            incident_count: data.count,
            risk_score: Math.min(riskScore, 100),
            risk_level: riskScore > 15 ? "high" : riskScore > 8 ? "medium" : "low",
          };
        })
        .sort((a, b) => b.risk_score - a.risk_score)
        .slice(0, 10);

      return {
        countyId: input.countyId,
        period: "last_30_days",
        total_incidents: recentIncidents.length,
        hotspots,
        summary: `${recentIncidents.length} security incidents in the last 30 days. ${hotspots.filter((h) => h.risk_level === "high").length} high-risk wards identified.`,
      };
    }),
});
