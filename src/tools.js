import { tool } from "@langchain/core/tools";
import { z } from "zod";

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

export const tools = [getCurrentTimeTool, sendEmailTool];
export const toolMap = Object.fromEntries(tools.map((t) => [t.name, t]));
