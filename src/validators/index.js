//Create validators to validate input data pass through the frontend 
import {body} from "express-validator"  
import { AvailableUserRole, AvailableTaskStatus, AvailableTaskPriority } from "../utils/constants.js"
//Validation method: Returns an array after validating input fields by validation methods and message
const userRegisterValidator=() => {
    return [
        body("email")     //req.body->email(frontend se jo ayai hai)
        .trim()       //eliminate extra space 
        .notEmpty()         //These are validations that I run on input fields along with message
        .withMessage("Email is required")   //Attach withMessage after validation method to show a message if a validation fails
      //  .bail()  agar aage ki eror ni chalani toh yhiu stop hojayega gar khali bheja toh  
        .isEmail()
        .withMessage("Please enter the valid email !!"),
        body("username")    //req.body->username 
        .trim()
        .notEmpty()
        .withMessage("Username is required")
        .isLowercase()
        .withMessage("Username must be in lowercase")
        .isLength({min:3,max:30})          //Min 3 chars in username
        .withMessage("Username must be 3 to 30 characters long")
        .matches(/^[a-z0-9_.-]+$/)
        .withMessage("Username can only contain lowercase letters, numbers, dot, underscore and hyphen"),
        body("password")      //req.body->password
        .trim()
        .notEmpty()
        .withMessage("Password is required")
        .isLength({min:8})
        .withMessage("Password must be atleast 8 characters long"),
        body("fullname")      //req.body->fullname 
        .optional()
        .trim()

    ]
}

const userLoginValidator=() => {          //email and password se login krega toh unpe rules bna doo jisse galat na dal paye 
    return [
        body("email")
        .notEmpty()
        .withMessage("Email is required")
        .isEmail()
        .withMessage("Email is not valid"),
        body("password")
        .notEmpty()
        .withMessage("Password is required")
    ]
}
//agar empty hui toh niche wlaa message chalega yrr 
const userChangeCurrentPasswordValidator=() => {       // when old password and newpassowrd is enetered by the user 
    return [
        body("oldPassword")
        .notEmpty()
        .withMessage("Old Password is required field"),
        body("newPassword")
        .notEmpty()
        .withMessage("New Password is required field")
        .isLength({min:8})
        .withMessage("New password must be atleast 8 characters long")
    ]
}

const userForgotPasswordValidator=()=>{     //when user forget password then email is entered by the user 
    return [
        body("email")
        .notEmpty()
        .withMessage("Email address is required field")
        .isEmail()
        .withMessage("Email is Invalid ")
    ]
}

const userResetForgotPasswordValidator=()=>{      //now user enter the new password 
    return [
        body("newPassword")
        .notEmpty()
        .withMessage("Password is required")
        .isLength({min:8})
        .withMessage("Password must be atleast 8 characters long")
    ]
}

const createProjectValidator=()=>{
    return [
        body("name")
          .trim()
          .notEmpty()
          .withMessage("Name is required")
          .isLength({max:100})
          .withMessage("Name must be at most 100 characters"),
        body("description")
          .optional({values:"null"})
          .trim()
          .isLength({max:1000})
          .withMessage("Description must be at most 1000 characters"),
    ];
};


const addMembertoProjectValidator=()=>{
     return [
        body("email")
          .trim()
          .notEmpty()
          .withMessage("email is required")
          .isEmail()
          .withMessage("email is invalid"),
        body("role")
           .notEmpty()
           .withMessage("Role is required")
           .isIn(AvailableUserRole)
           .withMessage("role is invalid"),
     ];
}

const updateMemberRoleValidator=()=>{
    return [
        body("newrole")
           .notEmpty()
           .withMessage("newrole is required")
           .isIn(AvailableUserRole)
           .withMessage(`newrole must be one of: ${AvailableUserRole.join(", ")}`),
    ];
}

const createTaskValidator=()=>{
    return [
        body("title")
          .trim()
          .notEmpty()
          .withMessage("Title is required")
          .isLength({max:200})
          .withMessage("Title must be at most 200 characters"),
        body("description")
          .optional({values:"null"})
          .trim()
          .isLength({max:2000})
          .withMessage("Description must be at most 2000 characters"),
        body("assignedTo")
          .optional({values:"falsy"})
          .isMongoId()
          .withMessage("assignedTo must be a valid user id"),
        body("status")
          .optional()
          .isIn(AvailableTaskStatus)
          .withMessage(`status must be one of: ${AvailableTaskStatus.join(", ")}`),
        body("priority")
          .optional()
          .isIn(AvailableTaskPriority)
          .withMessage(`priority must be one of: ${AvailableTaskPriority.join(", ")}`),
    ];
}

//update: every field optional, but if present it must be valid
const updateTaskValidator=()=>{
    return [
        body("title")
          .optional()
          .trim()
          .notEmpty()
          .withMessage("Title cannot be empty")
          .isLength({max:200})
          .withMessage("Title must be at most 200 characters"),
        ...createTaskValidator().slice(1),
    ];
}

const createSubtaskValidator=()=>{
    return [
        body("title")
          .trim()
          .notEmpty()
          .withMessage("Title is required")
          .isLength({max:200})
          .withMessage("Title must be at most 200 characters"),
    ];
}

const updateSubtaskValidator=()=>{
    return [
        body("title")
          .optional()
          .trim()
          .notEmpty()
          .withMessage("Title cannot be empty")
          .isLength({max:200})
          .withMessage("Title must be at most 200 characters"),
        body("isCompleted")
          .optional()
          .isBoolean({strict:true})
          .withMessage("isCompleted must be true or false"),
    ];
}

const noteValidator=()=>{
    return [
        body("content")
          .trim()
          .notEmpty()
          .withMessage("Content is required")
          .isLength({max:5000})
          .withMessage("Content must be at most 5000 characters"),
    ];
}

export {
    updateMemberRoleValidator,
    createTaskValidator,
    updateTaskValidator,
    createSubtaskValidator,
    updateSubtaskValidator,
    noteValidator,
    userRegisterValidator,
    userLoginValidator,
    userChangeCurrentPasswordValidator,
    userForgotPasswordValidator,
    userResetForgotPasswordValidator,
    createProjectValidator,
    addMembertoProjectValidator
}
//requesthit -> validator-> validator middleware(if error and throw eror) ->controller
