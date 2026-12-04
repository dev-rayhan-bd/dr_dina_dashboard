
import type { TUser } from "./user.type";

export type TCourse = {
  _id: string;
  className: string;
  subjectName: string;
  image?: string;
  status: "Active" | "Pending" | "Complete";
  teacherId?: TUser | null;
  // All assigned assistants (populated by GET /courses/all). The backend also
  // sends a legacy single `assistantId` field — intentionally not typed here so
  // new code can't depend on it.
  assistantIds: TUser[];
  students: TUser[];
  totalEnrolled: number;
  createdAt: string;
  updatedAt: string;
};
