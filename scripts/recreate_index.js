require("dotenv").config();
const { Pinecone } = require("@pinecone-database/pinecone");

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

async function recreateIndex() {
  const indexName = process.env.PINECONE_INDEX;
  if (!indexName) {
    console.error("PINECONE_INDEX not defined");
    return;
  }

  try {
    console.log(`Checking if index "${indexName}" exists...`);
    const indexes = await pinecone.listIndexes();
    const exists = indexes.indexes.some(idx => idx.name === indexName);

    if (exists) {
      console.log(`Deleting existing index "${indexName}"...`);
      await pinecone.deleteIndex(indexName);
      console.log("Waiting for deletion to settle...");
      await new Promise(resolve => setTimeout(resolve, 30000)); // Wait for deletion
    }

    console.log(`Creating new index "${indexName}" with 768 dimensions...`);
    await pinecone.createIndex({
      name: indexName,
      dimension: 3072, // Gemini embedding-001 seems to produce 3072
      metric: 'cosine',
      spec: {
        serverless: {
          cloud: 'aws',
          region: 'us-east-1'
        }
      }
    });

    console.log("Index creation initiated. It might take a minute to be ready.");
  } catch (error) {
    console.error("Error recreating index:", error);
  }
}

recreateIndex();
