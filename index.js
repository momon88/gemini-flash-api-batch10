console.log(">>> index.js started <<<");

const express = require("express");
const dotenv = require("dotenv");
const multer = require("multer");
const fs = require("fs");
const { GoogleGenerativeAI } = require("@google/generative-ai");

dotenv.config();
const app = express();
app.use(express.json());

// Init Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

// Multer setup
const upload = multer({ dest: "uploads/" });

// Server
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 Gemini API server running at http://localhost:${PORT}`);
});

// ========== TEXT GENERATION ==========
app.post("/generate-text", async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ error: "Prompt is required" });

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    res.json({ output: response.text() });
  } catch (error) {
    console.error("Error generating text:", error);
    res.status(500).json({ error: error.message });
  }
});

// Helper: convert image file to base64
const imageToGenerativePart = (filePath, mimeType) => ({
  inlineData: {
    data: fs.readFileSync(filePath).toString("base64"),
    mimeType,
  },
});

// ========== IMAGE + PROMPT GENERATION ==========
app.post("/generate-from-image", upload.single("image"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Image file is required" });

  const prompt = req.body.prompt || "Describe the image";
  const image = imageToGenerativePart(req.file.path, req.file.mimetype);

  try {
    const result = await model.generateContent([prompt, image]);
    const response = await result.response;
    res.json({ output: response.text() });
  } catch (error) {
    console.error("Error generating from image:", error);
    res.status(500).json({ error: error.message });
  } finally {
    fs.unlinkSync(req.file.path); // hapus file
  }
});

// ========== DOCUMENT GENERATION ==========
app.post("/generate-from-document", upload.single("document"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Document file is required" });

  const filePath = req.file.path;
  const buffer = fs.readFileSync(filePath);
  const base64Data = buffer.toString("base64");
  const mimeType = req.file.mimetype;

  try {
    const documentPart = {
      inlineData: {
        data: base64Data,
        mimeType: mimeType,
      },
    };

    const result = await model.generateContent([
      "Analyse this document",
      documentPart,
    ]);

    const response = await result.response;
    res.json({ output: response.text() });
  } catch (error) {
    console.error("Error generating from document:", error);
    res.status(500).json({ error: error.message });
  } finally {
    fs.unlinkSync(filePath); // hapus file
  }
});

app.post('/generate-from-audio', upload.single('audio'), async(req, res) => {
    const audioBuffer = fs.readFileSync(req.file.path);
    const base64audio = audioBuffer.toString('base64');
    const audioPart = {
        inlineData: {
            data: base64audio,
            mimeType: req.file.mimetype
        }
    };
    try {
        const result = await model.generateContent([
      'Transcribe or analyze the following audio', audioPart]);
    const response = await result.response;
    res.json({ output: response.text()});
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    fs.unlinkSync(req.file.path); 
    }
})
