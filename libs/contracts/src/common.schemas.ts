import { z } from 'zod'


/** An ISO 8601 timestamp, as JSON serializes a Date. */
export const dateTimeString = z.string().meta({ format: 'date-time', example: '2026-12-15T04:40:39.162Z' })

export const pageOf = <T extends z.ZodType>(item: T, id: string) =>
  z.object({
    items: z.array(item),
    total: z.number().int(),
    page: z.number().int(),
    limit: z.number().int(),
  }).meta({ id })

export interface Page<T> { items: T[]; total: number; page: number; limit: number }

export const messageSchema = z.object({ message: z.string() }).meta({ id: 'Message' })
