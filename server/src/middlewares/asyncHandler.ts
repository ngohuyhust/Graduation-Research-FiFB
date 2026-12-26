import type { NextFunction, Request, Response } from "express";

type AsyncHandler = (req: Request, res: Response) => Promise<unknown>;

export function asyncHandler(handler: AsyncHandler) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };
}
