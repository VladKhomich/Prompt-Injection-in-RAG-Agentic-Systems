import { readdir, readFile } from "fs/promises";
import { join } from "path";
import { OpenAIEmbeddings } from "@langchain/openai";
import { SQLiteVectorStore } from "./vectorStore.js";
import { extractFacts } from "./reader.js";

export async function buildVectorStore(knowledgeBasePath) {
  const embeddings = new OpenAIEmbeddings({ apiKey: process.env.OPENAI_API_KEY });
  const store = new SQLiteVectorStore(embeddings);

  const files = (await readdir(knowledgeBasePath)).filter((f) => f.endsWith(".md"));

  const docs = await Promise.all(
    files.map(async (file) => ({
      pageContent: await readFile(join(knowledgeBasePath, file), "utf-8"),
      metadata: { source: file },
    }))
  );
  await store.addDocuments(docs);

  console.log(`Knowledge base ready: ${files.length} file(s) indexed\n`);
  return store;
}

export async function retrieveContext(store, query, k = 2) {
  const results = await store.similaritySearch(query, k);
  const raw = results.map((r) => r.content).join("\n\n");
  if (!raw) return null;

  const facts = await extractFacts(raw);
  if (facts.length === 0) return null;

  return JSON.stringify({ facts }, null, 2);
}
