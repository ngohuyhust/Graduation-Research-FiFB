import { ConflictException } from "@nestjs/common";
import { ExecutionContextHost } from "@nestjs/core/helpers/execution-context-host";
import { ApiExceptionFilter } from "../src/common/api-exception.filter";

test("ConflictException returns 409 with CONFLICT and preserves the message", () => {
  const response = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const host = new ExecutionContextHost([{}, response]);
  const message = "Duplicate operation ID";

  new ApiExceptionFilter().catch(new ConflictException(message), host);

  expect(response.status).toHaveBeenCalledWith(409);
  expect(response.json).toHaveBeenCalledWith({
    success: false,
    error: { code: "CONFLICT", message, details: null },
  });
});
