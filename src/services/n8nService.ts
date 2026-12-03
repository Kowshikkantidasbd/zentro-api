import crypto from "crypto";
import { env } from "../config/env.js";
import { getDocument, listCollection, upsertDocument } from "../config/database.js";

export type N8nEventType =
  | "order.created"
  | "order.status_updated"
  | "chat.message"
  | "return.created"
  | "test.ping";

export interface N8nEventToggles {
  orderCreated: boolean;
  orderStatusUpdated: boolean;
  chatMessage: boolean;
  returnCreated: boolean;
}

export interface N8nInternalSettings {
  enabled: boolean;
  webhookUrl: string;
  secret: string;
  events: N8nEventToggles;
  updatedAt: string | null;
  source: string;
}

export interface N8nPublicConfig {
  enabled: boolean;
  webhookUrl: string;
  hasSecret: boolean;
  events: N8nEventToggles;
  updatedAt: string | null;
  source: string;
}

export interface N8nDeliveryResult {
  delivered: boolean;
  skipped?: boolean;
  deliveryId: string;
  event: N8nEventType;
  statusCode: number | null;
  latencyMs: number;
  error?: string;
}

const DEFAULT_EVENTS: N8nEventToggles = {
  orderCreated: true,
  orderStatusUpdated: true,
  chatMessage: true,
  returnCreated: true
};

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isEventEnabled(event: N8nEventType, toggles: N8nEventToggles): boolean {
  switch (event) {
    case "order.created":
      return toggles.orderCreated;
    case "order.status_updated":
      return toggles.orderStatusUpdated;
    case "chat.message":
      return toggles.chatMessage;
    case "return.created":
      return toggles.returnCreated;
    case "test.ping":
      return true;
  }
}

export async function getEffectiveN8nSettings(): Promise<N8nInternalSettings> {
  const { data, source } = await getDocument("config", "n8n_settings");
  const envUrl = env.N8N_WEBHOOK_URL || "";
  const envSecret = env.N8N_WEBHOOK_SECRET || "";

  const dbUrl = typeof data?.webhookUrl === "string" ? data.webhookUrl.trim() : "";
  const webhookUrl = dbUrl || envUrl;
  const dbSecret = typeof data?.secret === "string" ? data.secret : "";
  const secret = dbSecret || envSecret;

  const events: N8nEventToggles = {
    orderCreated: data?.events?.orderCreated ?? DEFAULT_EVENTS.orderCreated,
    orderStatusUpdated: data?.events?.orderStatusUpdated ?? DEFAULT_EVENTS.orderStatusUpdated,
    chatMessage: data?.events?.chatMessage ?? DEFAULT_EVENTS.chatMessage,
    returnCreated: data?.events?.returnCreated ?? DEFAULT_EVENTS.returnCreated
  };

  const enabled =
    typeof data?.enabled === "boolean"
      ? data.enabled
      : Boolean(webhookUrl);

  return {
    enabled,
    webhookUrl,
    secret,
    events,
    updatedAt: typeof data?.updatedAt === "string" ? data.updatedAt : null,
    source: data ? source : envUrl ? "env" : "default"
  };
}

export async function getPublicN8nConfig(): Promise<N8nPublicConfig> {
  const settings = await getEffectiveN8nSettings();
  return {
    enabled: settings.enabled,
    webhookUrl: settings.webhookUrl,
    hasSecret: Boolean(settings.secret),
    events: settings.events,
    updatedAt: settings.updatedAt,
    source: settings.source
  };
}

export async function updateN8nConfig(input: {
  enabled?: boolean;
  webhookUrl?: string;
  secret?: string;
  clearSecret?: boolean;
  events?: Partial<N8nEventToggles>;
}): Promise<N8nPublicConfig> {
  const current = await getEffectiveN8nSettings();
  const nextUrl =
    typeof input.webhookUrl === "string" ? input.webhookUrl.trim() : current.webhookUrl;

  if (nextUrl && !isValidHttpUrl(nextUrl)) {
    throw new Error("n8n Webhook URL must start with http:// or https://");
  }

  let nextSecret = current.secret;
  if (input.clearSecret) {
    nextSecret = "";
  } else if (typeof input.secret === "string" && input.secret.trim()) {
    nextSecret = input.secret.trim();
  }

  const nextEvents: N8nEventToggles = {
    orderCreated: input.events?.orderCreated ?? current.events.orderCreated,
    orderStatusUpdated: input.events?.orderStatusUpdated ?? current.events.orderStatusUpdated,
    chatMessage: input.events?.chatMessage ?? current.events.chatMessage,
    returnCreated: input.events?.returnCreated ?? current.events.returnCreated
  };

  const nextEnabled =
    typeof input.enabled === "boolean" ? input.enabled : current.enabled;

  const updatedAt = new Date().toISOString();
  await upsertDocument("config", "n8n_settings", {
    enabled: nextEnabled,
    webhookUrl: nextUrl,
    secret: nextSecret,
    events: nextEvents,
    updatedAt
  });

  return {
    enabled: nextEnabled,
    webhookUrl: nextUrl,
    hasSecret: Boolean(nextSecret),
    events: nextEvents,
    updatedAt,
    source: "database"
  };
}

export async function getN8nDeliveryLogs(limit = 25) {
  const { docs } = await listCollection("n8n_delivery_logs", Math.min(Math.max(limit, 1), 100));
  return [...docs].sort((a, b) =>
    String(b.timestamp || "").localeCompare(String(a.timestamp || ""))
  );
}

/**
 * Dispatches a signed JSON event payload to the configured n8n webhook URL.
 * Never throws so storefront flows (checkout, chat, returns) remain resilient.
 */
export async function dispatchN8nEvent(
  event: N8nEventType,
  payload: Record<string, unknown>,
  options: { force?: boolean; overrideUrl?: string } = {}
): Promise<N8nDeliveryResult> {
  const deliveryId = `n8n_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
  const start = Date.now();

  try {
    const settings = await getEffectiveN8nSettings();
    const targetUrl = (options.overrideUrl || settings.webhookUrl || "").trim();

    if (!targetUrl || !isValidHttpUrl(targetUrl)) {
      return {
        delivered: false,
        skipped: true,
        deliveryId,
        event,
        statusCode: null,
        latencyMs: 0,
        error: "n8n webhook URL is not configured"
      };
    }

    if (!options.force) {
      if (!settings.enabled || !isEventEnabled(event, settings.events)) {
        return {
          delivered: false,
          skipped: true,
          deliveryId,
          event,
          statusCode: null,
          latencyMs: 0,
          error: "n8n automation or event trigger is disabled"
        };
      }
    }

    const timestamp = new Date().toISOString();
    const bodyString = JSON.stringify({
      event,
      deliveryId,
      timestamp,
      source: "zentro-api",
      data: payload
    });

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-Zentro-Event": event,
      "X-Zentro-Delivery": deliveryId
    };

    if (settings.secret) {
      const signature = crypto
        .createHmac("sha256", settings.secret)
        .update(bodyString)
        .digest("hex");
      headers["X-N8N-Secret"] = settings.secret;
      headers["X-Zentro-Signature"] = `sha256=${signature}`;
    }

    const response = await fetch(targetUrl, {
      method: "POST",
      headers,
      body: bodyString,
      signal: AbortSignal.timeout(5000)
    });

    const latencyMs = Date.now() - start;
    const delivered = response.ok;
    const errorMsg = delivered ? undefined : `HTTP ${response.status} ${response.statusText}`;

    void upsertDocument("n8n_delivery_logs", deliveryId, {
      id: deliveryId,
      event,
      status: delivered ? "delivered" : "failed",
      statusCode: response.status,
      latencyMs,
      error: errorMsg || null,
      timestamp
    }).catch(() => {});

    return {
      delivered,
      deliveryId,
      event,
      statusCode: response.status,
      latencyMs,
      ...(errorMsg ? { error: errorMsg } : {})
    };
  } catch (err: any) {
    const latencyMs = Date.now() - start;
    const message = err?.message || "n8n webhook delivery failed";

    void upsertDocument("n8n_delivery_logs", deliveryId, {
      id: deliveryId,
      event,
      status: "failed",
      statusCode: null,
      latencyMs,
      error: message,
      timestamp: new Date().toISOString()
    }).catch(() => {});

    return {
      delivered: false,
      deliveryId,
      event,
      statusCode: null,
      latencyMs,
      error: message
    };
  }
}

export async function verifyInboundN8nSecret(providedSecret?: string): Promise<boolean> {
  const settings = await getEffectiveN8nSettings();
  const expected = settings.secret || env.N8N_WEBHOOK_SECRET || "";
  if (!expected || !providedSecret) return false;

  const expectedHash = crypto.createHash("sha256").update(expected).digest();
  const providedHash = crypto.createHash("sha256").update(String(providedSecret)).digest();
  return crypto.timingSafeEqual(expectedHash, providedHash);
}
