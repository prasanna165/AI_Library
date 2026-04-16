const mongoose = require("mongoose");
const { Pinecone } = require("@pinecone-database/pinecone");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const dotenv = require("dotenv");
dotenv.config();

async function testAll() {
  console.log("Starting SSL connectivity tests (WITHOUT BYPASS)...");
  
  // 1. Test Pinecone
  try {
    console.log("Testing Pinecone...");
    const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
    const index = pinecone.index(process.env.PINECONE_INDEX);
    await index.describeIndexStats();
    console.log("✅ Pinecone: OK");
  } catch (err) {
    console.error("❌ Pinecone Error:", err.message);
  }

  // 2. Test Gemini (just a fetch, 404 is fine, SSL error is what we look for)
  try {
    console.log("Testing Gemini...");
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    await model.generateContent("test");
    console.log("✅ Gemini: OK");
  } catch (err) {
    console.error("❌ Gemini Error:", err.message);
  }

  // 3. Test MongoDB
  try {
    console.log("Testing MongoDB...");
    await mongoose.connect(process.env.MONGO_URI, { tls: true });
    console.log("✅ MongoDB: OK");
  } catch (err) {
    console.error("❌ MongoDB Error:", err.message);
  }

  process.exit(0);
}

testAll();
