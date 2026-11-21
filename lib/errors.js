/** An error that is safe to show to the client, with an HTTP status. */
export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (msg = "Invalid request", details) => new ApiError(400, msg, details);
export const unauthorized = (msg = "Please sign in to continue") => new ApiError(401, msg);
export const forbidden = (msg = "You don't have permission to do this") => new ApiError(403, msg);
export const notFound = (msg = "Not found") => new ApiError(404, msg);
export const conflict = (msg) => new ApiError(409, msg);
export const tooManyRequests = (msg = "Too many requests. Please wait a moment and try again.") =>
  new ApiError(429, msg);
