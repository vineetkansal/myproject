import UserModel from "../models/user.model.js"
import mongoose from "mongoose";
import mockDb from "../utils/mockDb.js";

export const getCurrentUser = async (req,res) => {
    try {
        const userId = req.userId
        
        if (mongoose.connection.readyState !== 1) {
            const user = mockDb.getUser(userId);
            if (!user) {
                // If not in memory but token is valid, create it
                const newUser = { _id: userId, name: "Guest User", email: "guest@example.com", credits: 50 };
                mockDb.addUser(newUser);
                return res.status(200).json(newUser);
            }
            return res.status(200).json(user);
        }

        const user = await UserModel.findById(userId)
    } catch (error) {
         return res.status(500).json({message:`getCurrentUser error  ${error}`})
        
    }
}