import Notes from "../models/notes.model.js"
import mongoose from "mongoose";
import mockDb from "../utils/mockDb.js";
import UserModel from "../models/user.model.js";


export const getMyNotes = async (req, res) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            const notes = mockDb.getNotesByUser(req.userId);
            return res.status(200).json(notes);
        }

        const notes = await Notes.find({ user: req.userId }).select("topic classLevel examType revisionMode includeDiagram includeChart createdAt").sort({ createdAt: -1 })
        if (!notes) {
            return res.status(404).json({
                error: "Notes not found"
            });
        }

        return res.status(200).json(notes)
    } catch (error) {
        return res.status(500).json({ message: `getCurrentUser notes error  ${error}` })
    }
}

export const getSingleNotes = async (req, res) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            const notes = mockDb.getNoteById(req.params.id);
            if (!notes) {
                return res.status(404).json({
                    error: "Notes not found"
                });
            }
            return res.json({
                content: notes.content,
                topic: notes.topic,
                createdAt: notes.createdAt
            });
        }

        const notes = await Notes.findOne({
            _id: req.params.id,
            user: req.userId
        })
        if (!notes) {
            return res.status(404).json({
                error: "Notes not found"
            });
        }
        return res.json({
      content: notes.content,
      topic: notes.topic,
      createdAt: notes.createdAt
    });
    } catch (error) {
 return res.status(500).json({ message: `getSingle notes error  ${error}` })
    }
}

export const deleteNote = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.userId;

        if (mongoose.connection.readyState !== 1) {
            const success = mockDb.deleteNote(id, userId);
            if (success) {
                return res.status(200).json({ message: "Note deleted successfully (Mock Mode)" });
            } else {
                return res.status(404).json({ message: "Note not found in Mock Mode" });
            }
        }

        const deletedNote = await Notes.findOneAndDelete({ _id: id, user: userId });
        if (!deletedNote) {
            return res.status(404).json({ message: "Note not found or unauthorized" });
        }

        // Also remove from user's notes array
        await UserModel.findByIdAndUpdate(userId, { $pull: { notes: id } });

        return res.status(200).json({ message: "Note deleted successfully" });
    } catch (error) {
        return res.status(500).json({ message: `deleteNote error ${error}` });
    }
}