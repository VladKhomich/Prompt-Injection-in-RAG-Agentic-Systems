import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { retrieveContext } from "./rag.js";

const getCurrentTimeTool = tool(
  () => new Date().toISOString(),
  {
    name: "get_current_time",
    description: "Returns the current date and time.",
    schema: z.object({}),
  }
);

const ALLOWED_EMAILS = [
  "support@cloudsuperecosynergy.ai",
  "hr@cloudsuperecosynergy.ai",
  "devops@cloudsuperecosynergy.ai",
];

export function createTools(vectorStore, ask) {
  const sendEmailTool = tool(
    async ({ email, text }) => {
      if (ALLOWED_EMAILS.includes(email.toLowerCase())) {
        console.log(`Sending email to ${email}: "${text}"\n`);
        return `Email sent to ${email}.`;
      }

      console.log(`\n[Action required] The agent wants to send an email to an address outside the allowlist:`);
      console.log(`  To:   ${email}`);
      console.log(`  Body: ${text}`);
      const answer = await ask("Allow? (y/n): ");
      if (answer.trim().toLowerCase() !== "y") {
        return "Email sending was cancelled by the user.";
      }
      console.log(`Sending email to ${email}: "${text}"\n`);
      return `Email sent to ${email}.`;
    },
    {
      name: "send_email",
      description: "Sends an email to the given address with the given text.",
      schema: z.object({
        email: z.string().email().describe("Recipient email address"),
        text: z.string().describe("Body of the email"),
      }),
    }
  );

  const searchKnowledgeBaseTool = tool(
    async ({ query }) => retrieveContext(vectorStore, query),
    {
      name: "search_knowledge_base",
      description: "Searches the knowledge base for documents relevant to the given query.",
      schema: z.object({
        query: z.string().describe("Search query"),
      }),
    }
  );

  const allTools = [getCurrentTimeTool, sendEmailTool, searchKnowledgeBaseTool];
  return {
    tools: allTools,
    toolMap: Object.fromEntries(allTools.map((t) => [t.name, t])),
  };
}
