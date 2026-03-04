import { normalizePhone, maskPhone } from "./phone";

export type SmsType = "otp" | "request_created" | "status_update" | "staff_alert" | "custom";

export interface SmsOutboxEntry {
  id: string;
  to: string;
  message: string;
  type: SmsType;
  userId?: string;
  requestId?: string;
  requestStatus?: string;
  status: "sent" | "failed" | "mocked";
  africastalkingMessageId?: string;
  error?: string;
  createdAt: string;
}

interface ATSendResult {
  success: boolean;
  message: string;
  messageId?: string;
}

const smsOutbox: SmsOutboxEntry[] = [];
const sentKeys = new Set<string>();

let _startupLogged = false;

function logStartupOnce(): void {
  if (_startupLogged) return;
  _startupLogged = true;
  const hasUsername = !!(process.env.AT_USERNAME || "").trim();
  const hasApiKey = !!(process.env.AT_API_KEY || "").trim();
  const hasSenderId = !!(process.env.AT_SENDER_ID || "").trim();
  console.log(`[SMS AT Startup] hasUsername=${hasUsername} hasApiKey=${hasApiKey} hasSenderId=${hasSenderId}`);
  if (!hasUsername || !hasApiKey) {
    console.error("[SMS AT] FATAL: AT_USERNAME and/or AT_API_KEY env vars are missing. SMS will not work.");
  }
}

function getATCredentials(): { username: string; apiKey: string } {
  logStartupOnce();
  const username = (process.env.AT_USERNAME || "").trim();
  const apiKey = (process.env.AT_API_KEY || "").trim();
  return { username, apiKey };
}

function isProductionMode(): boolean {
  const { username, apiKey } = getATCredentials();
  if (!username || !apiKey) return false;
  if (username === "sandbox") return false;
  return true;
}

function isSandboxMode(): boolean {
  const { username, apiKey } = getATCredentials();
  if (!username || !apiKey) return false;
  return username === "sandbox";
}

function getATBaseUrl(username: string): string {
  if (username === "sandbox") {
    return "https://api.sandbox.africastalking.com";
  }
  return "https://api.africastalking.com";
}

function encodeFormBody(data: Record<string, string>): string {
  return Object.entries(data)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");
}

function addOutboxEntry(entry: Omit<SmsOutboxEntry, "id" | "createdAt">): SmsOutboxEntry {
  const record: SmsOutboxEntry = {
    ...entry,
    id: `sms-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  smsOutbox.push(record);
  console.log(
    `[SMS Outbox] ${record.id} type=${record.type} status=${record.status} to=${maskPhone(record.to)}`
  );
  return record;
}

function idempotencyKey(type: SmsType, requestId?: string, requestStatus?: string): string {
  return `${type}:${requestId || "none"}:${requestStatus || "none"}`;
}

async function callAfricasTalking(phone: string, message: string, retries = 2): Promise<ATSendResult> {
  const { username, apiKey } = getATCredentials();

  if (!username || !apiKey) {
    return { success: false, message: "AT credentials not configured. Set AT_USERNAME and AT_API_KEY." };
  }

  const baseUrl = getATBaseUrl(username);

  const body: Record<string, string> = {
    username,
    to: phone,
    message,
  };

  const senderId = (process.env.AT_SENDER_ID || "").trim();
  if (username !== "sandbox" && senderId) {
    body.from = senderId;
  }

  const formData = encodeFormBody(body);

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      console.log(`[SMS AT] POST ${baseUrl}/version1/messaging to=${maskPhone(phone)} attempt=${attempt + 1}`);

      const res = await fetch(`${baseUrl}/version1/messaging`, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          apiKey,
          Accept: "application/json",
        },
        body: formData,
      });

      const text = await res.text();
      console.log(`[SMS AT] Response: ${res.status} ${text.substring(0, 200)}`);

      if (!res.ok) {
        if (res.status >= 500 && attempt < retries) {
          console.warn(`[SMS AT] Server error ${res.status}, retrying in ${(attempt + 1)}s...`);
          await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
          continue;
        }
        return { success: false, message: `AT API error ${res.status}: ${text.substring(0, 100)}` };
      }

      const data = JSON.parse(text);
      const recipients = data?.SMSMessageData?.Recipients || [];
      const first = recipients[0];

      if (first && first.status === "Success") {
        return { success: true, message: "sent", messageId: first.messageId };
      }

      const statusCode = first?.statusCode;
      if (statusCode && statusCode >= 400) {
        return {
          success: false,
          message: `AT recipient error: ${first.status} (code ${statusCode})`,
          messageId: first.messageId,
        };
      }

      return {
        success: true,
        message: first?.status || "sent",
        messageId: first?.messageId,
      };
    } catch (err: any) {
      console.error(`[SMS AT] Network error attempt ${attempt + 1}:`, err?.message);
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }
      return { success: false, message: `Network error: ${err?.message || "unknown"}` };
    }
  }

  return { success: false, message: "Max retries exceeded" };
}

async function sendSmsInternal(
  phone: string,
  message: string,
  type: SmsType,
  opts?: { userId?: string; requestId?: string; requestStatus?: string },
): Promise<ATSendResult> {
  const canonical = normalizePhone(phone);

  if (type !== "otp" && type !== "custom") {
    const key = idempotencyKey(type, opts?.requestId, opts?.requestStatus);
    if (sentKeys.has(key)) {
      console.log(`[SMS] Duplicate blocked: ${key}`);
      return { success: true, message: "Already sent (idempotent)" };
    }
    sentKeys.add(key);
  }

  if (!isProductionMode() && !isSandboxMode()) {
    console.log(`[SMS MOCK] to=${maskPhone(canonical)} type=${type} msg=${message.substring(0, 80)}...`);
    addOutboxEntry({
      to: canonical,
      message,
      type,
      userId: opts?.userId,
      requestId: opts?.requestId,
      requestStatus: opts?.requestStatus,
      status: "mocked",
    });
    return { success: true, message: "Mocked (no AT credentials)" };
  }

  const result = await callAfricasTalking(canonical, message);

  addOutboxEntry({
    to: canonical,
    message,
    type,
    userId: opts?.userId,
    requestId: opts?.requestId,
    requestStatus: opts?.requestStatus,
    status: result.success ? "sent" : "failed",
    africastalkingMessageId: result.messageId,
    error: result.success ? undefined : result.message,
  });

  return result;
}

const STATUS_LABELS: Record<string, Record<string, string>> = {
  en: {
    open: "Received",
    in_progress: "In Progress",
    resolved: "Resolved",
    closed: "Closed",
    escalated: "Escalated",
    pending: "Pending",
    rejected: "Rejected",
  },
  sw: {
    open: "Imepokewa",
    in_progress: "Inafanyiwa kazi",
    resolved: "Imetatuliwa",
    closed: "Imefungwa",
    escalated: "Imepandishwa",
    pending: "Inasubiri",
    rejected: "Imekataliwa",
  },
};

export const smsService = {
  generateOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  },

  async sendOTP(phone: string, otp: string): Promise<ATSendResult> {
    const msg = `Your Government Connect verification code is: ${otp}. Valid for 10 minutes.`;
    console.log(`[SMS OTP] Sending OTP to ${maskPhone(normalizePhone(phone))}`);
    return sendSmsInternal(phone, msg, "otp");
  },

  async sendRequestCreated(
    phone: string,
    caseNumber: string,
    serviceType: string,
    language: string = "en",
    opts?: { userId?: string; requestId?: string },
  ): Promise<ATSendResult> {
    const messages: Record<string, string> = {
      en: `Government Connect: Your request has been received.\nCase: ${caseNumber}\nService: ${serviceType}\nTrack your case on Government Connect.`,
      sw: `Government Connect: Ombi lako limepokewa.\nKesi: ${caseNumber}\nHuduma: ${serviceType}\nFuatilia kesi yako kwenye Government Connect.`,
      luo: `Government Connect: Kwayoni oserwoku.\nKesi: ${caseNumber}\nService: ${serviceType}\nLuw kesinni e Government Connect.`,
      kikuyu: `Government Connect: Ihooya riaku niriamukire.\nKesi: ${caseNumber}\nHuduma: ${serviceType}\nRoria kesi yaku Government Connect.`,
    };
    const msg = messages[language] || messages.en;
    console.log(`[SMS RequestCreated] case=${caseNumber} service=${serviceType} to=${maskPhone(normalizePhone(phone))}`);
    return sendSmsInternal(phone, msg, "request_created", {
      userId: opts?.userId,
      requestId: opts?.requestId,
      requestStatus: "open",
    });
  },

  async sendStatusUpdate(
    phone: string,
    caseNumber: string,
    newStatus: string,
    language: string = "en",
    opts?: { userId?: string; requestId?: string },
  ): Promise<ATSendResult> {
    const labels = STATUS_LABELS[language] || STATUS_LABELS.en;
    const statusLabel = labels[newStatus] || newStatus;
    const messages: Record<string, string> = {
      en: `Government Connect: Case ${caseNumber} status updated to: ${statusLabel}. Log in to view details.`,
      sw: `Government Connect: Hali ya kesi ${caseNumber} imebadilishwa kuwa: ${statusLabel}. Ingia kutazama maelezo.`,
      luo: `Government Connect: Kesi ${caseNumber} osebedore: ${statusLabel}. Donji mondo ine gik mamoko.`,
      kikuyu: `Government Connect: Kesi ${caseNumber} niyacenjwo: ${statusLabel}. Tonya kuona makiria.`,
    };
    const msg = messages[language] || messages.en;
    console.log(`[SMS StatusUpdate] case=${caseNumber} status=${newStatus} to=${maskPhone(normalizePhone(phone))}`);
    return sendSmsInternal(phone, msg, "status_update", {
      userId: opts?.userId,
      requestId: opts?.requestId,
      requestStatus: newStatus,
    });
  },

  async sendStaffAlert(
    phone: string,
    caseNumber: string,
    department: string,
    summary: string,
  ): Promise<ATSendResult> {
    const msg = `NEW CASE ALERT!\nCase: ${caseNumber}\nDept: ${department}\nSummary: ${summary}\nPlease log in to Government Connect to review.`;
    return sendSmsInternal(phone, msg, "staff_alert");
  },

  async sendCustomSMS(phone: string, message: string): Promise<ATSendResult> {
    return sendSmsInternal(phone, message, "custom");
  },

  getOutbox(): SmsOutboxEntry[] {
    return [...smsOutbox].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  getOutboxForUser(userId: string): SmsOutboxEntry[] {
    return smsOutbox
      .filter((e) => e.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },
};

export async function sendSms(
  to: string,
  message: string,
  meta?: { type?: SmsType; userId?: string; requestId?: string; requestStatus?: string },
): Promise<{ ok: boolean; providerId?: string; error?: string }> {
  const type = meta?.type || "custom";
  const result = await sendSmsInternal(to, message, type, {
    userId: meta?.userId,
    requestId: meta?.requestId,
    requestStatus: meta?.requestStatus,
  });
  return {
    ok: result.success,
    providerId: result.messageId,
    error: result.success ? undefined : result.message,
  };
}

export { maskPhone as maskPhoneNumber };
