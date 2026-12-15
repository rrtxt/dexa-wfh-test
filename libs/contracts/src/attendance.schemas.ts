import { z } from 'zod'

export const createAttendanceSchema = z.object({
  image: z.file().min(1).max(5 * 1024 * 1024)
})
export type CreateAttendance = z.infer<typeof createAttendanceSchema>

