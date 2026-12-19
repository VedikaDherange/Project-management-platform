import mongoose,{Schema} from "mongoose";

const projectSchema=new Schema({
     name:{       //name of the project 
        type:String,          
        required:true,
        trim:true,
        maxlength:100
     },
     description:{         //project ke baarei mei basic details  
        type:String,
        trim:true,
        maxlength:1000
     },
     createdBy:{      //kiss user ne create kra project , user->project
        type:Schema.Types.ObjectId,
        ref:"User",
        required:true
     }
},{timestamps:true})

//same user cannot own two projects with the same name (but different users can)
projectSchema.index({createdBy:1,name:1},{unique:true});

export const Project=mongoose.model("Project",projectSchema); 