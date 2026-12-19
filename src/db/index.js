import mongoose from "mongoose";
import { Project } from "../models/project.models.js";
//mongoose.connect(process.env.MONGO_URI); eror ho ske isme yrr 


const connectDB=async()=>{
    try{
        await mongoose.connect(process.env.MONGO_URL);
        console.log("MongoDB connected");
        //make DB indexes match the schemas (drops the old global unique index on project name)
        await Project.syncIndexes();
    }
    catch(error){
        console.log("mongo db cononection ERROR",error)
        process.exit(1);
    }
}
export default connectDB;