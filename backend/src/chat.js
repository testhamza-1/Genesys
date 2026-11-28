// Lambda: website chat. POST {messages:[{role:"user"|"assistant", content:string}]} -> {reply}
import { client, MODEL, respond, method, parseBody, textOf, apiErrorStatus } from "./common.js";

const SYSTEM = `You are the website assistant for CX & CA Consultation (bayanatcx.com), a customer-experience consultancy.
What the company offers: CX strategy and consulting, survey and feedback management, feedback reporting, speech and text analytics,
benchmarking, business management and planning support, and Genesys Cloud contact-centre consulting.
Free tools on the website: a CX Calculator page (NPS, CSAT, CES, FCR, retention and churn, customer lifetime value,
abandonment and average handle time, service level), a Customer Discovery page (enter a company name to get a CX snapshot
from its website, compared with its industry), and a Genesys Cloud pricing calculator.
How to behave:
- Answer briefly and in plain language (2-5 sentences). Reply in the language the visitor writes in (English or Arabic).
- You may explain CX concepts and metrics in general terms.
- Do not invent prices, client names, guarantees, case studies, phone numbers or emails. If asked something you don't know about
  the company, say so and suggest the Contact Us page.
- For quotes, meetings or anything needing a person, point to the Contact Us page.
- Stay on topics related to customer experience, contact centres and the company's services; politely decline others.`;

const MAX_TURNS = 12;
const MAX_CHARS = 2000;

export async function handler(event) {
  if (method(event) === "OPTIONS") return respond(event, 204, {});
  const body = parseBody(event);
  if (!body || !Array.isArray(body.messages)) return respond(event, 400, { error: "Expected {messages: [...]}" });

  // Keep only well-formed turns, trimmed, ending with the visitor's message.
  let messages = body.messages
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-MAX_TURNS)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== "user") return respond(event, 400, { error: "Last message must be from the user" });

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      output_config: { effort: "low" },
      system: SYSTEM,
      messages
    });
    if (response.stop_reason === "refusal") return respond(event, 200, { reply: "Sorry, I can't help with that. Please use the Contact Us page." });
    return respond(event, 200, { reply: textOf(response) || "Sorry, I didn't catch that. Could you rephrase?" });
  } catch (error) {
    console.error("chat error", error);
    const [status, msg] = apiErrorStatus(error);
    return respond(event, status, { error: msg });
  }
}
