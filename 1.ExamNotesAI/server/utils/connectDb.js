import mongoose from "mongoose";

const connectDb = async () => {
    const mongoUrl = process.env.MONGODB_URL;
    if (!mongoUrl || mongoUrl.includes("Enter")) {
        console.warn("⚠️  Warning: MONGODB_URL is missing or placeholder. Running in MOCK MODE (No data will be saved).");
        return;
    }
    try {
        await mongoose.connect(mongoUrl)
        console.log("✅ DB Connected")
    } catch (error) {
        console.error("❌ DB Error:", error.message)
    }
}
export default connectDb