import { trpcServer } from "@hono/trpc-server";
import { Hono } from "hono";
import { cors } from "hono/cors";

import { appRouter } from "./trpc/app-router";
import { createContext } from "./trpc/create-context";

const hasUsername = !!(process.env.AT_USERNAME || "").trim();
const hasApiKey = !!(process.env.AT_API_KEY || "").trim();
const hasSenderId = !!(process.env.AT_SENDER_ID || "").trim();
console.log(`[Hono Startup] SMS config: AT_USERNAME=${hasUsername} AT_API_KEY=${hasApiKey} AT_SENDER_ID=${hasSenderId}`);

const app = new Hono();

app.use("*", cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}));

app.use(
  "/trpc/*",
  trpcServer({
    endpoint: "/trpc",
    router: appRouter,
    createContext,
  }),
);

app.get("/", (c) => {
  return c.json({
    status: "ok",
    message: "Government Connect API is running",
    version: "1.0.0",
    features: [
      "AI-powered multilingual support (English, Kiswahili, Luo, Kikuyu)",
      "47 Kenyan counties support",
      "Service request management",
      "Analytics and predictive intelligence",
      "Multi-channel integration (Web, WhatsApp, Voice, Mobile)",
    ],
  });
});

app.get("/health", (c) => {
  return c.json({ status: "healthy", timestamp: new Date().toISOString() });
});

app.get("/health/sms", (c) => {
  const u = !!(process.env.AT_USERNAME || "").trim();
  const k = !!(process.env.AT_API_KEY || "").trim();
  const s = !!(process.env.AT_SENDER_ID || "").trim();
  return c.json({
    status: u && k ? "configured" : "missing_credentials",
    AT_USERNAME: u,
    AT_API_KEY: k,
    AT_SENDER_ID: s,
    timestamp: new Date().toISOString(),
  });
});

export default app;
