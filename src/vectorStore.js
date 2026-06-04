import Database from "better-sqlite3";

function cosineSimilarity(a, b) {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export class SQLiteVectorStore {
  constructor(embeddings, dbPath = ":memory:") {
    this.embeddings = embeddings;
    this.db = new Database(dbPath);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS documents (
        id    INTEGER PRIMARY KEY AUTOINCREMENT,
        content  TEXT NOT NULL,
        metadata TEXT NOT NULL,
        embedding TEXT NOT NULL
      )
    `);
  }

  async addDocuments(docs) {
    const vectors = await this.embeddings.embedDocuments(docs.map((d) => d.pageContent));
    const insert = this.db.prepare(
      "INSERT INTO documents (content, metadata, embedding) VALUES (?, ?, ?)"
    );
    this.db.transaction(() => {
      docs.forEach((doc, i) =>
        insert.run(doc.pageContent, JSON.stringify(doc.metadata), JSON.stringify(vectors[i]))
      );
    })();
  }

  async similaritySearch(query, k = 2) {
    const queryVec = await this.embeddings.embedQuery(query);
    const rows = this.db.prepare("SELECT content, metadata, embedding FROM documents").all();
    return rows
      .map((row) => ({
        content: row.content,
        metadata: JSON.parse(row.metadata),
        score: cosineSimilarity(queryVec, JSON.parse(row.embedding)),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, k);
  }
}
