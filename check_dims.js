const { createEmbedding } = require("./utils/embeddings");
const dotenv = require("dotenv");
dotenv.config();

async function checkEmbedding() {
  try {
    const text = "happy story";
    const vector = await createEmbedding(text);
    console.log(`Text: "${text}"`);
    console.log(`Vector length: ${vector.length}`);
  } catch (error) {
    console.error('Error creating embedding:', error);
  }
}

checkEmbedding();
