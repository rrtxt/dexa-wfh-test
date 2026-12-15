import { applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { z } from 'zod';

const ERRORS: Record<number, { description: string; example: string | string[] }> = {
  400: { description: 'Invalid input (one message per invalid field)', example: ['email: Invalid email address'] },
  401: { description: 'Missing, invalid or expired token', example: 'Unauthorized' },
  403: { description: 'Signed in, but not allowed for this role', example: 'Forbidden' },
  404: { description: 'Not found', example: 'Employee not found' },
  409: { description: 'Conflicts with existing data', example: 'NIP or email already exists' },
  413: { description: 'Photo is larger than 5 MB', example: 'File too large' },
  503: { description: 'A backend service is unavailable', example: 'Service unavailable' },
};

// Each response documents its own status code as a fixed value, e.g. `statusCode: 404` on the 404 response.
const errorSchemaFor = (status: number) =>
  z.object({
    statusCode: z.literal(status),
    message: z.union([z.string(), z.array(z.string())]).meta({
      description: 'One message, or one per invalid field on validation errors',
      example: ERRORS[status]?.example,
    }),
    error: z.string().optional(),
  });

/** Documents the error responses a route can return. */
export const ApiErrors = (...statuses: number[]) =>
  applyDecorators(
    ...statuses.map((status) =>
      ApiResponse({ status, description: ERRORS[status]?.description, standardSchema: errorSchemaFor(status) }),
    ),
  );
