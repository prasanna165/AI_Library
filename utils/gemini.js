const { GoogleGenerativeAI } = require("@google/generative-ai");

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

exports.generateBookSummary = async ({ title, description, authorName, genre }) => {
  try {
    if (!GEMINI_API_KEY) {
      console.log("⚠️ GEMINI_API_KEY missing, skipping summary");
      return { summary: "", moodTags: [], topicTags: [] };
    }

    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `
You are an AI assistant for a book library system.

Generate:
1) A short summary (3-5 lines)
2) moodTags (max 5)
3) topicTags (max 8)

Return ONLY JSON format like:
{
  "summary": "...",
  "moodTags": ["..."],
  "topicTags": ["..."]
}

Book details:
Title: ${title}
Author: ${authorName}
Genre: ${genre}
Description: ${description}
`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    // Clean code block if Gemini returns ```json
    const cleaned = text.replace(/```json|```/g, "").trim();

    const parsed = JSON.parse(cleaned);

    return {
      summary: parsed.summary || "",
      moodTags: parsed.moodTags || [],
      topicTags: parsed.topicTags || [],
    };
  } catch (error) {
    console.log("❌ Gemini summary error:", error.message);
    return { summary: "", moodTags: [], topicTags: [] };
  }
};