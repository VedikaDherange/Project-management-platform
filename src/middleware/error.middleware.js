import mongoose from "mongoose";
import { ApiError } from "../utils/api-error.js";

// Unknown route -> JSON 404 (instead of Express' default HTML page)
export const notFoundHandler = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

// Central error handler: every error leaves the API as the same JSON shape
// { statusCode, data: null, message, success: false, errors: [...] }
// Stack traces are logged on the server, never sent to the client.
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  let statusCode = 500;
  let message = "Internal server error";
  let errors = [];

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = Array.isArray(err.data) ? err.data : [];
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 422;
    message = "Received data is not valid";
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err?.code === 11000) {
    statusCode = 409;
    message = "A record with the same unique value already exists";
  } else if (err?.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token has expired";
  } else if (err?.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid token";
  } else if (err?.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Malformed JSON in request body";
  } else if (err?.type === "entity.too.large") {
    statusCode = 413;
    message = "Request body is too large";
  } else if (err?.message === "Not allowed by CORS") {
    statusCode = 403;
    message = "Origin is not allowed by CORS";
  }

  if (statusCode >= 500) console.error(err);

  res.status(statusCode).json({
    statusCode,
    data: null,
    message,
    success: false,
    errors,
  });
};
