import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "../create-context";
import { dataStore } from "../../data/store";

export const anomalyDetectionRouter = createTRPCRouter({
  revenueAnomalies: publicProcedure
    .input(
      z.object({
        countyId: z.string(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        threshold: z.number().default(0.4),
      }),
    )
    .query(({ input }) => {
      const { countyId, threshold } = input;

      let revenueData = dataStore.revenueStats.filter((r) => r.countyId === countyId);

      if (input.startDate) {
        const start = new Date(input.startDate);
        revenueData = revenueData.filter((r) => r.date >= start);
      }

      if (input.endDate) {
        const end = new Date(input.endDate);
        revenueData = revenueData.filter((r) => r.date <= end);
      }

      revenueData.sort((a, b) => a.date.getTime() - b.date.getTime());

      const avgRevenue =
        revenueData.reduce((sum, r) => sum + r.amount, 0) / revenueData.length || 0;
      const stdDev = Math.sqrt(
        revenueData.reduce((sum, r) => sum + Math.pow(r.amount - avgRevenue, 2), 0) /
          revenueData.length || 0,
      );

      const anomalies = revenueData
        .map((stat) => {
          const zScore = Math.abs((stat.amount - avgRevenue) / (stdDev || 1));
          const deviationPercent = ((stat.amount - avgRevenue) / avgRevenue) * 100;
          const isAnomaly = zScore > 2 || Math.abs(deviationPercent) > threshold * 100;

          return {
            date: stat.date.toISOString().split("T")[0],
            amount: stat.amount,
            expected: Math.floor(avgRevenue),
            deviation_percent: Math.floor(deviationPercent),
            z_score: Math.round(zScore * 100) / 100,
            is_anomaly: isAnomaly,
            severity: zScore > 3 ? "critical" : zScore > 2.5 ? "high" : "medium",
            source: stat.source,
          };
        })
        .filter((a) => a.is_anomaly);

      const bySource: Record<string, number> = {};
      for (const anomaly of anomalies) {
        bySource[anomaly.source] = (bySource[anomaly.source] || 0) + 1;
      }

      return {
        countyId,
        period: {
          start: revenueData[0]?.date.toISOString().split("T")[0],
          end: revenueData[revenueData.length - 1]?.date.toISOString().split("T")[0],
        },
        statistics: {
          avg_revenue: Math.floor(avgRevenue),
          std_deviation: Math.floor(stdDev),
          total_records: revenueData.length,
        },
        anomalies: anomalies.slice(-30),
        anomaly_count: anomalies.length,
        by_source: bySource,
        summary: `Detected ${anomalies.length} revenue anomalies. Average revenue: KES ${Math.floor(avgRevenue).toLocaleString()}. ${anomalies.filter((a) => a.severity === "critical").length} critical anomalies require immediate attention.`,
      };
    }),

  requestBacklogAnomalies: publicProcedure
    .input(
      z.object({
        countyId: z.string(),
        slaHours: z.number().default(72),
      }),
    )
    .query(({ input }) => {
      const { countyId, slaHours } = input;

      const requests = dataStore.requests.filter((r) => r.countyId === countyId);
      const now = Date.now();

      const byDepartment: Record<
        string,
        {
          departmentName: string;
          total: number;
          open: number;
          breached: number;
          avgAgeHours: number;
          oldestCaseAge: number;
        }
      > = {};

      for (const request of requests) {
        const dept = dataStore.departments.find((d) => d.id === request.departmentId);
        const deptName = dept?.name || "Unknown";

        if (!byDepartment[request.departmentId]) {
          byDepartment[request.departmentId] = {
            departmentName: deptName,
            total: 0,
            open: 0,
            breached: 0,
            avgAgeHours: 0,
            oldestCaseAge: 0,
          };
        }

        const ageHours = (now - request.createdAt.getTime()) / (1000 * 60 * 60);
        byDepartment[request.departmentId].total++;
        byDepartment[request.departmentId].avgAgeHours += ageHours;

        if (request.status === "open" || request.status === "in_progress") {
          byDepartment[request.departmentId].open++;

          if (ageHours > slaHours) {
            byDepartment[request.departmentId].breached++;
          }

          if (ageHours > byDepartment[request.departmentId].oldestCaseAge) {
            byDepartment[request.departmentId].oldestCaseAge = ageHours;
          }
        }
      }

      const anomalies = Object.entries(byDepartment)
        .map(([deptId, data]) => {
          const breachRate = data.open > 0 ? (data.breached / data.open) * 100 : 0;
          const avgAge = data.total > 0 ? data.avgAgeHours / data.total : 0;

          return {
            department_id: deptId,
            department: data.departmentName,
            total_requests: data.total,
            open_requests: data.open,
            breached_sla: data.breached,
            breach_rate_percent: Math.floor(breachRate),
            avg_age_hours: Math.floor(avgAge),
            oldest_case_hours: Math.floor(data.oldestCaseAge),
            risk_level:
              breachRate > 50 || data.oldestCaseAge > slaHours * 3
                ? "critical"
                : breachRate > 30 || data.oldestCaseAge > slaHours * 2
                  ? "high"
                  : breachRate > 15
                    ? "medium"
                    : "low",
          };
        })
        .filter((d) => d.risk_level !== "low")
        .sort((a, b) => b.breach_rate_percent - a.breach_rate_percent);

      return {
        countyId,
        sla_hours: slaHours,
        total_requests: requests.length,
        departments_at_risk: anomalies.length,
        anomalies,
        summary: `${anomalies.filter((a) => a.risk_level === "critical").length} departments in critical state. ${anomalies.reduce((sum, a) => sum + a.breached_sla, 0)} requests have breached SLA across all departments.`,
      };
    }),

  securityHotspots: publicProcedure
    .input(
      z.object({
        countyId: z.string(),
        days: z.number().default(30),
        minIncidents: z.number().default(5),
      }),
    )
    .query(({ input }) => {
      const { countyId, days, minIncidents } = input;

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);

      const incidents = dataStore.incidents.filter(
        (i) => i.countyId === countyId && i.type === "security" && i.date >= cutoffDate,
      );

      const byWard: Record<
        string,
        {
          count: number;
          severityScore: number;
          types: Record<string, number>;
          trend: number[];
        }
      > = {};

      const weeklyBuckets = Math.ceil(days / 7);

      for (const incident of incidents) {
        if (!byWard[incident.wardId]) {
          byWard[incident.wardId] = {
            count: 0,
            severityScore: 0,
            types: {},
            trend: new Array(weeklyBuckets).fill(0),
          };
        }

        byWard[incident.wardId].count++;
        byWard[incident.wardId].severityScore +=
          incident.severity === "high" ? 3 : incident.severity === "medium" ? 2 : 1;

        const daysAgo = Math.floor((Date.now() - incident.date.getTime()) / (1000 * 60 * 60 * 24));
        const weekBucket = Math.floor(daysAgo / 7);
        if (weekBucket < weeklyBuckets) {
          byWard[incident.wardId].trend[weeklyBuckets - 1 - weekBucket]++;
        }

        byWard[incident.wardId].types[incident.description] =
          (byWard[incident.wardId].types[incident.description] || 0) + 1;
      }

      const hotspots = Object.entries(byWard)
        .filter(([_, data]) => data.count >= minIncidents)
        .map(([wardId, data]) => {
          const ward = dataStore.wards.find((w) => w.id === wardId);
          const riskScore = Math.floor((data.count * data.severityScore) / 10);

          const recentTrend = data.trend.slice(-2);
          const trendDirection =
            recentTrend[1] > recentTrend[0] * 1.2
              ? "increasing"
              : recentTrend[1] < recentTrend[0] * 0.8
                ? "decreasing"
                : "stable";

          const topIncidentType = Object.entries(data.types).sort(
            ([, a], [, b]) => (b as number) - (a as number),
          )[0];

          return {
            ward_id: wardId,
            ward: ward?.name || wardId,
            incident_count: data.count,
            severity_score: data.severityScore,
            risk_score: Math.min(riskScore, 100),
            risk_level: riskScore > 20 ? "critical" : riskScore > 12 ? "high" : "medium",
            trend: trendDirection,
            weekly_trend: data.trend,
            top_incident_type: topIncidentType ? topIncidentType[0] : "unknown",
            top_incident_count: topIncidentType ? topIncidentType[1] : 0,
          };
        })
        .sort((a, b) => b.risk_score - a.risk_score);

      return {
        countyId,
        period_days: days,
        total_incidents: incidents.length,
        hotspots_identified: hotspots.length,
        hotspots: hotspots.slice(0, 15),
        summary: `Identified ${hotspots.length} security hotspots with ${minIncidents}+ incidents in the last ${days} days. ${hotspots.filter((h) => h.risk_level === "critical").length} critical zones require immediate intervention. ${hotspots.filter((h) => h.trend === "increasing").length} areas show increasing incident trends.`,
      };
    }),

  crossCountyComparison: publicProcedure
    .input(
      z.object({
        metric: z.enum(["revenue", "service_backlog", "security"]),
        period: z.enum(["7d", "30d", "90d"]).default("30d"),
      }),
    )
    .query(({ input }) => {
      const { metric, period } = input;
      const days = period === "7d" ? 7 : period === "30d" ? 30 : 90;
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);

      const byCounty: Record<string, any> = {};

      if (metric === "revenue") {
        const revenueData = dataStore.revenueStats.filter((r) => r.date >= cutoffDate);

        for (const stat of revenueData) {
          if (!byCounty[stat.countyId]) {
            byCounty[stat.countyId] = { total: 0, count: 0 };
          }
          byCounty[stat.countyId].total += stat.amount;
          byCounty[stat.countyId].count++;
        }

        const avgRevenue =
          Object.values(byCounty).reduce((sum: number, c: any) => sum + c.total, 0) /
          Object.values(byCounty).reduce((sum: number, c: any) => sum + c.count, 0);

        return {
          metric,
          period,
          counties: Object.entries(byCounty).map(([countyId, data]: [string, any]) => {
            const county = dataStore.counties.find((c) => c.id === countyId);
            const deviation = ((data.total - avgRevenue * data.count) / (avgRevenue * data.count)) * 100;

            return {
              county_id: countyId,
              county_name: county?.name || countyId,
              total_revenue: data.total,
              avg_daily_revenue: Math.floor(data.total / data.count),
              deviation_from_average: Math.floor(deviation),
              is_anomaly: Math.abs(deviation) > 30,
            };
          }).sort((a, b) => b.total_revenue - a.total_revenue),
        };
      }

      return { metric, period, counties: [] };
    }),
});
