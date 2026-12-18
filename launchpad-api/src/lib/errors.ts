export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}
export const notFound = () => new AppError(404, "Not found");
export const forbidden = () => new AppError(403, "Forbidden");
export const unauthorized = () => new AppError(401, "Not signed in");
