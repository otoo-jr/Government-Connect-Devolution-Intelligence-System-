import { createTRPCRouter } from "./create-context";
import { aiRouter } from "./routes/ai";
import { requestsRouter } from "./routes/requests";
import { anomalyDetectionRouter } from "./routes/anomaly-detection";
import { adminRouter } from "./routes/admin";
import { countiesRouter } from "./routes/counties";
import { analyticsRouter } from "./routes/analytics";
import { predictionsRouter } from "./routes/predictions";
import { smsRouter } from "./routes/sms";

export const appRouter = createTRPCRouter({
  ai: aiRouter,
  requests: requestsRouter,
  admin: adminRouter,
  counties: countiesRouter,
  analytics: analyticsRouter,
  predictions: predictionsRouter,
  anomalyDetection: anomalyDetectionRouter,
  sms: smsRouter,
});

export type AppRouter = typeof appRouter;
