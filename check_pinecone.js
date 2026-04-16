const { Pinecone } = require("@pinecone-database/pinecone");
const dotenv = require("dotenv");
dotenv.config();

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

async function checkIndex() {
  try {
    const indexName = process.env.PINECONE_INDEX;
    console.log(`Checking index: ${indexName}`);
    if (!indexName) {
      console.error("PINECONE_INDEX is not defined in .env");
      return;
    }
    const index = pinecone.index(indexName);
    const stats = await index.describeIndexStats();
    console.log('Index Stats:', JSON.stringify(stats, null, 2));
  } catch (error) {
    console.error('Error checking Pinecone:', error);
  }
}

checkIndex();
