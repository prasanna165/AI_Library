const { Pinecone } = require("@pinecone-database/pinecone");

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

// Helper to get index lazily to ensure env vars are loaded
const getIndex = () => {
  const indexName = process.env.PINECONE_INDEX?.trim();
  if (!indexName) {
    throw new Error("PINECONE_INDEX is not defined in environment variables");
  }
  return pinecone.index(indexName);
};




async function upsertBookEmbedding({ pineconeId, vector, metadata }) {
  console.log("DEBUG: upsertBookEmbedding start", {
    pineconeId,
    vectorLength: vector?.length,
    metadata,
  });

  if (!pineconeId) throw new Error("pineconeId is missing");
  if (!vector || vector.length === 0)
    throw new Error("Cannot upsert empty vector to Pinecone");

  try {
    const index = getIndex();
    await index.upsert({
      records: [
        {
          id: pineconeId,
          values: vector,
          metadata: metadata || {},
        },
      ],
    });
    console.log("DEBUG: upsertBookEmbedding success");
  } catch (error) {
    console.error("DEBUG: Pinecone upsert error details:", error);
    throw error;
  }
}

async function queryBooks(vector, topK = 5, filter = {}) {
  if (!vector || vector.length === 0)
    throw new Error("queryBooks: vector is empty");

  try {
    const index = getIndex();
    const result = await index.query({
      vector,
      topK,
      includeMetadata: true,
      filter,
    });

    return result.matches || [];
  } catch (error) {
    console.error("DEBUG: Pinecone query error details:", error);
    throw error;
  }
}

module.exports = { upsertBookEmbedding, queryBooks };
