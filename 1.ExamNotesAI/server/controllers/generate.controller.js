import Notes from "../models/notes.model.js"
import UserModel from "../models/user.model.js"
import { generateGeminiResponse } from "../services/gemini.services.js"
import { buildPrompt } from "../utils/promptBuilder.js"
import mongoose from "mongoose";
import mockDb from "../utils/mockDb.js";

export const generateNotes = async (req, res) => {
    try {
        const {
            topic,
            classLevel,
            examType,
            revisionMode = false,
            includeDiagram = false,
            includeChart = false
        } = req.body;
        if (!topic) {
            return res.status(400).json({ message: "Topic is required" })
        }

        // Mock Mode: Return dummy notes if MongoDB is not connected
        if (mongoose.connection.readyState !== 1) {
            console.warn("⚠️  Running in Mock Mode. Generating dummy notes.");
            const mockAiResponse = {
                topic: topic,
                subTopics: {
                    "⭐⭐⭐": ["Introduction to " + topic, "Core principles of " + topic],
                    "⭐⭐": ["Related concepts", "Historical context"],
                    "⭐": ["Future outlook"]
                },
                notes: `
# Mock Notes for ${topic}
This is a **mock AI response** because the server is running in Development Mode without a database or API key connection.

## Key Concepts
- Concept A: Detailed explanation of ${topic}.
- Concept B: How ${topic} relates to ${examType}.

## Revision Summary
${revisionMode ? "Quick recap of the most important formulas and dates." : "Detailed theoretical overview."}
                `,
                revisionPoints: [
                    "Point 1: Key formula/date for " + topic,
                    "Point 2: Important definition to remember.",
                    "Point 3: Common exam pitfall."
                ],
                questions: {
                    short: ["Define " + topic + "?", "List two properties of " + topic + "."],
                    long: ["Explain the process of " + topic + " in detail with examples.", "Analyze the impact of " + topic + " on modern society."],
                    diagram: "Draw and label a diagram illustrating " + topic + "."
                },
                diagram: includeDiagram ? { data: "graph TD\nA["+topic+"] --> B(Concept 1)\nA --> C(Concept 2)" } : null,
                charts: includeChart ? [{ type: "bar", data: [{name: "A", value: 10}, {name: "B", value: 20}] }] : []
            };

            const noteId = "mock_note_" + Date.now();
            const mockNote = {
                _id: noteId,
                user: req.userId,
                topic,
                classLevel,
                examType,
                revisionMode,
                includeDiagram,
                includeChart,
                content: mockAiResponse, // Store as object so History doesn't break
                createdAt: new Date()
            };

            mockDb.addNote(mockNote);
            const updatedUser = mockDb.updateUserCredits(req.userId, 40);

            return res.status(200).json({
                data: mockAiResponse,
                noteId: noteId,
                creditsLeft: updatedUser ? updatedUser.credits : 40
            });
        }

        const user = await UserModel.findById(req.userId)
        if (!user) {
            return res.status(400).json({ message: "user is not found" })
        }

        if (user.credits < 10) {
            user.isCreditAvailable = false
            await user.save()
            return res.status(403).json({
                message: "Insufficient credits"
            });
        }

        const prompt = buildPrompt({
            topic,
            classLevel,
            examType,
            revisionMode,
            includeDiagram,
            includeChart
        })

        // Handle missing Gemini API Key gracefully
        let aiResponse;
        try {
            aiResponse = await generateGeminiResponse(prompt)
        } catch (apiError) {
             console.warn("⚠️  Gemini API error. Falling back to mock notes.");
             aiResponse = `# ${topic} (Mock Response)\nAI Service is currently unavailable. Please check your GEMINI_API_KEY.`;
        }

        const notes = await Notes.create({
            user: user._id,
            topic,
            classLevel,
            examType,
            revisionMode,
            includeDiagram,
            includeChart,
            content: aiResponse
        })

        user.credits -= 10;
        if (user.credits <= 0) user.isCreditAvailable = false;

        if (!Array.isArray(user.notes)) {
            user.notes = [];
        }

        user.notes.push(notes._id);

        await user.save();

        return res.status(200).json({
            data: aiResponse,
      noteId: notes._id,
      creditsLeft: user.credits
        })

    } catch (error) {
        console.error(error);
    res.status(500).json({
      error: "AI generation failed",
      message: error.message
    });

    }
}
