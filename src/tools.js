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

const sendEmailTool = tool(
  ({ email, text }) => {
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

export function createTools(vectorStore) {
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
