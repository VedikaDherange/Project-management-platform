//isme saara express ka code daal dege so no mixing 
import express from "express";
const app=express();
import cors from "cors";

//basic configuration
app.use(express.json({limit:"16kb"}));
app.use(express.urlencoded({extended:true,limit:"16kb"}))
app.use(express.static("public"))


//Express 5 leaves req.body undefined when no body is sent; default it so destructuring never crashes
app.use((req,res,next)=>{ req.body ??= {}; next(); });

import cookieParser from "cookie-parser";
app.use(cookieParser())


//cors ka configurtion
//only origins listed in CORS_ORIGIN (comma separated) plus the local Vite dev server
const allowedOrigins = [
  "http://localhost:5173",
  ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",").map((url) => url.trim()) : []),
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
import healthcheckrouter from "./routes/heathcheck.route.js";

import authRouter from "./routes/auth.routes.js";
 
import projectRouter from "./routes/project.routes.js";

import taskRouter from "./routes/task.routes.js";

import noteRouter from "./routes/notes.routes.js";

app.use("/api/v1/auth",authRouter);   //ye path aur add krdena url mei 

app.use("/api/v1/healthcheck",healthcheckrouter);
 /*Client request bhejta hai → Express app request receive karta hai → app.use() ke through request correct router ko forward hoti hai → Router URL aur HTTP method match karta hai → Controller execute hota hai → Agar zarurat ho to database se interact karta hai → Controller response banata hai → Express browser ko JSON response bhej deta hai.*/
app.use("/api/v1/projects",projectRouter);  //projectrouter import kiya hai humne yrr 

app.use("/api/v1/tasks", taskRouter);

app.use("/api/v1/notes",noteRouter);

app.get("/",(req,res)=>{
    res.json({message:"Project Management Platform API",docs:"/api/v1/healthcheck"});
});

//must stay LAST: unknown routes -> JSON 404, every error -> one JSON shape
import { notFoundHandler, errorHandler } from "./middleware/error.middleware.js";
app.use(notFoundHandler);
app.use(errorHandler);

export default app;