import mongoose from "mongoose";
import { ApiError } from "../utils/api-error.js";

const ID_PARAMS = ["projectId", "taskId", "subTaskId", "noteId", "userId"];

// Registers a param guard on a router so a malformed id in the URL gives a
// clean 400 instead of a Mongoose CastError (500).
export const registerObjectIdParams = (router) => {
  for (const name of ID_PARAMS) {
    router.param(name, (req, res, next, value) => {
      if (!mongoose.isValidObjectId(value) || String(value).length !== 24) {
        return next(new ApiError(400, `Invalid ${name}`));
      }
      next();
    });
  }
  return router;
};
