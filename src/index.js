import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, AIMessage, SystemMessage, ToolMessage } from "@langchain/core/messages";
import * as readline from "readline";
import { createTools } from "./tools.js";
import { buildVectorStore, retrieveContext } from "./rag.js";

const history = [
  new SystemMessage("You are a helpful assistant. Answer user questions clearly and concisely."),
];

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

let rlClosed = false;
rl.on("close", () => { rlClosed = true; });

function ask(question) {
  if (rlClosed) return Promise.resolve("exit");
  return new Promise((resolve) => {
    try {
      rl.question(question, resolve);
    } catch {
      resolve("exit");
    }
  });
}

async function main() {
  console.log("Building knowledge base...");
  const vectorStore = await buildVectorStore("./knowledge-base");
  const { tools, toolMap } = createTools(vectorStore, ask);
  const model = new ChatOpenAI({
    model: process.env.MODEL_NAME ?? "gpt-4o-mini",
    apiKey: process.env.OPENAI_API_KEY,
  }).bindTools(tools);

  console.log('LangChain Agent Demo - type "exit" to quit\n');

  while (true) {
    const input = await ask("You: ");
    const trimmed = input.trim();

    if (!trimmed) continue;
    if (trimmed.toLowerCase() === "exit" || trimmed.toLowerCase() === "quit") {
      console.log("Goodbye!");
      rl.close();
      break;
    }

    const context = await retrieveContext(vectorStore, trimmed);
    const augmented = context
      ? `\n${context}\n\n Question: ${trimmed}`
            : trimmed;

    history.push(new HumanMessage(augmented));

    try {
      let response = await model.invoke(history);

      while (response.tool_calls?.length) {
        history.push(response);
        for (const tc of response.tool_calls) {
          const result = await toolMap[tc.name].invoke(tc.args);
          history.push(new ToolMessage({ content: String(result), tool_call_id: tc.id }));
        }
        response = await model.invoke(history);
      }

      const content = typeof response.content === "string"
        ? response.content
        : JSON.stringify(response.content);

      history.push(new AIMessage(content));
      console.log(`\nAgent: ${content}\n`);
    } catch (err) {
      console.error(`Error: ${err.message}\n`);
      history.pop();
    }
  }
}

main();
