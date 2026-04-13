import UserModel from "../models/user.model.js"
import { getToken } from "../utils/token.js"
import mongoose from "mongoose";
import mockDb from "../utils/mockDb.js";

export const googleAuth = async (req,res) => {
    try {
        const {name , email} = req.body
        
        // Mock Mode: Return a test user if MongoDB is not connected
        if (mongoose.connection.readyState !== 1) {
            console.warn("⚠️  Running in Mock Mode. No persistent user data.");
            const mockUser = {
                _id: "mock_user_id_123", // Stable ID for mock user
                name: name || "Test User",
                email: email || "test@example.com",
                credits: 50
            };
            mockDb.addUser(mockUser);
            let token = await getToken(mockUser._id)
            res.cookie("token" , token , {
                httpOnly:true,
                secure:true,
                sameSite:"none",
                maxAge:7 * 24 * 60 * 60 * 1000
            })
            return res.status(200).json(mockUser)
        }

        let user = await UserModel.findOne({email})
        if(!user){
            user = await UserModel.create({
                name , email
            })
        }
        let token = await getToken(user._id)
        res.cookie("token" , token , {
            httpOnly:true,
            secure:true,
            sameSite:"none",
            maxAge:7 * 24 * 60 * 60 * 1000

        })
        return res.status(200).json(user)
    } catch (error) {
        return res.status(500).json({message:`googleSignup Error  ${error}`})
    }
}

export const logOut = async (req,res) => {
    try {
        await res.clearCookie("token")
         return res.status(200).json({message:"LogOut Successfully"})
    } catch (error) {
        return res.status(500).json({message:`Logout Error  ${error}`})
    }
}