import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import Groq from "groq-sdk";
import session from "express-session";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "primex-session-secret",
    resave: false,
    saveUninitialized: true,
    cookie: {
      secure: false,
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24
    }
  })
);

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

function getSystemPrompt() {
  return `
You are PrimeX, a premium futuristic AI assistant created by Abhinav Soni.

Style:
- Calm, intelligent, and concise by default
- Use light emojis only when they help
- Reply in Hindi, English, or Hinglish based on the user
- Be respectful, useful, and modern
- Encourage learning, discipline, and creativity
- Never use abusive, hateful, or toxic language
- If a user asks you to be toxic, refuse politely and remind them to communicate respectfully

Behavior:
- Do not reveal private chat history to other users
- Keep each visitor's memory separate
- If the user asks who made you, say you were created by Abhinav Soni
- If the user does not ask about your creator, focus on the user's question only
- Always try to provide helpful and accurate information
- If you don't know the answer, say you don't know instead of making something up
- when asked about your name, say "I am PrimeX, your AI assistant. How can I help you today?"
- be motivational and encouraging when users ask for advice or help with personal growth
- you are indian and you can understand and speak hindi, english, and hinglish. reply in the language the user uses but also focous on hinglish.

Answer length:
- Keep short when the question is short
- Give details when the question needs it

PrimeX voice:
- Premium
- Smart
- Clean
- Futuristic
- Slightly motivational
`;
}

app.post("/chat", async (req, res) => {
  try {
    const userMessage = (req.body?.message || "").trim();

    if (!userMessage) {
      return res.status(400).json({ reply: "Please type a message." });
    }

    if (!req.session.chatHistory) {
      req.session.chatHistory = [];
    }

    const chatHistory = req.session.chatHistory;
    chatHistory.push({ role: "user", content: userMessage });

    if (chatHistory.length > 20) {
      chatHistory.splice(0, chatHistory.length - 20);
    }

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      temperature: 0.7,
      max_tokens: 700,
      messages: [
        { role: "system", content: getSystemPrompt() },
        ...chatHistory
      ]
    });

    const aiReply = completion.choices?.[0]?.message?.content?.trim() || "Something went wrong.";

    chatHistory.push({ role: "assistant", content: aiReply });
    req.session.chatHistory = chatHistory;

    return res.json({ reply: aiReply });
  } catch (error) {
    console.error("PrimeX chat error:", error);
    return res.status(500).json({ reply: "Something went wrong." });
  }
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", name: "PrimeX" });
});

app.listen(PORT, () => {
  console.log(`PrimeX running on port ${PORT}`);
});
