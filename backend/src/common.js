import Anthropic from "@anthropic-ai/sdk";

// Reads ANTHROPIC_API_KEY from the Lambda environment variables.
export const client = new Anthropic();
export const MODEL = process.env.MODEL || "claude-haiku-5-5";

// Comma-separated list of sites allowed to call this function, e.g.
// "https://d1d74cmrfcz80z.cloudfront.net,https://bayanatcx.com". "*" allows any site.
const ALLOWED = (process.env.ALLOWED_ORIGINS || "*").split(",").map((s) => s.trim()).filter(Boolean);

function corsHeaders(origin) {
  const allow = ALLOWED.includes("*") ? "*" : ALLOWED.includes(origin) ? origin : ALLOWED[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json",
    Vary: "Origin"
  };
}

export function respond(event, status, body) {
  const origin = event?.headers?.origin || event?.headers?.Origin || "";
  return { statusCode: status, headers: corsHeaders(origin), body: JSON.stringify(body) };
}

export function method(event) {
  return event?.requestContext?.http?.method || event?.httpMethod || "POST";
}

export function parseBody(event) {
  if (!event?.body) return {};
  const raw = event.isBase64Encoded ? Buffer.from(event.body, "base64").toString("utf8") : event.body;
  try { return JSON.parse(raw); } catch { return null; }
}

export function textOf(response) {
  return response.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
}

export function apiErrorStatus(error) {
  if (error instanceof Anthropic.RateLimitError) return [429, "The assistant is busy. Please try again in a minute."];
  if (error instanceof Anthropic.AuthenticationError) return [500, "The assistant is not configured correctly."];
  if (error instanceof Anthropic.APIError) return [502, "The assistant is unavailable right now."];
  return [500, "Something went wrong."];
}
