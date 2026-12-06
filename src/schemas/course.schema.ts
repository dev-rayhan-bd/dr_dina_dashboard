import { z } from "zod";

export const createCourseSchema = z.object({
  className: z.string().trim().min(1, "Class name is required"),
  subjectName: z.string().trim().min(1, "Subject name is required"),
  status: z.enum(["Active", "Pending", "Complete"]).optional(),
  image: z.instanceof(File).optional(),
  // Create-only. The update-info endpoint ignores assistants; manage them via
  // assign-assistant / remove-assistant instead.
  assistantIds: z.array(z.string()).optional(),
});

export type CreateCourseValues = z.infer<typeof createCourseSchema>;
