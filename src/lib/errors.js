export class AppError extends Error {
constructor(status, code, message) {
super(message);
this.status = status;
this.code = code;
    }
}
export const validation = (message) => new AppError(400, "VALIDATION", message);
export const notFound = (message = "Not found") => new AppError(404, "NOT_FOUND", message);
export const forbidden = (message = "Forbidden") => new AppError(403, "FORBIDDEN", message);
export const conflict =(code, message) => new AppError(409, code, message);
