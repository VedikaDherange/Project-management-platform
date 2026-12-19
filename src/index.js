import dotenv from "dotenv"
dotenv.config();   //env file variable access

import app from "./app.js";    //app ko listen krna isme bss 

import connectDB from "./db/index.js";



const port=process.env.PORT || 5000;  //cant fetch from .env then 5000 (same as the Vite proxy default) 


//jab connect ho database se jab hi port listen kre hum yrr 
connectDB()
      .then(()=>{
        // Express 5 passes startup errors (EADDRINUSE, EACCES on Windows reserved ports) to this callback
        // and to the server 'error' event. Never report "listening" when the port could not be bound.
        const server=app.listen(port,(err)=>{
            if(err) return;
            console.log(`Server listening on port ${port}`);
        });
        server.on("error",(err)=>{
            const hint=err.code==="EADDRINUSE"
                ? `Port ${port} is already in use by another program. Stop it or set a different PORT in .env (and VITE_BACKEND_URL in frontend/.env to match).`
                : err.code==="EACCES"
                ? `Port ${port} is not permitted (reserved or blocked on this machine). Set a different PORT in .env (and VITE_BACKEND_URL in frontend/.env to match).`
                : err.message;
            console.error(`Server failed to start: ${hint}`);
            process.exit(1);
        });
      })
      .catch((err)=>{
        console.log("MongoDB connection error",err);
        process.exit(1);
      })