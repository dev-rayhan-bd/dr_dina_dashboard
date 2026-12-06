import { CalendarDays, Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ModalWrapper } from "@/components/ui/custom/modal-wrapper";
import { formatDate } from "@/lib/utils";
import type { TCourse } from "@/types/course.type";
import type { TUser } from "@/types/user.type";
import { getUserName } from "./assistant-chips";

interface CourseViewModalProps {
  course: TCourse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const statusVariant = {
  Active: "success",
  Pending: "warning",
  Complete: "secondary",
} as const;

const PersonRow = ({ user }: { user: TUser }) => {
  const name = getUserName(user);
  return (
    <li className="flex items-center gap-3 p-3">
      <Avatar className="h-8 w-8">
        <AvatarImage src={user.image} alt={name} />
        <AvatarFallback>{name.charAt(0)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium" title={name}>
          {name}
        </p>
        {user.email && (
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        )}
      </div>
    </li>
  );
};

export const CourseViewModal = ({ course, open, onOpenChange }: CourseViewModalProps) => {
  const assistants = course.assistantIds ?? [];

  return (
    <ModalWrapper
      open={open}
      onOpenChange={onOpenChange}
      title="Course Details"
      description={`${course.className} – ${course.subjectName}`}
    >
      <div className="space-y-6 p-6">
        {/* Summary */}
        <div className="flex items-center gap-4">
          <Avatar className="h-14 w-14 rounded-lg">
            <AvatarImage src={course.image} alt={course.subjectName} className="object-cover" />
            <AvatarFallback className="rounded-lg text-lg">
              {course.subjectName.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 space-y-1">
            <p className="truncate text-base font-semibold">{course.subjectName}</p>
            <p className="truncate text-sm text-muted-foreground">
              Class: {course.className}
            </p>
            <Badge
              variant={statusVariant[course.status] ?? "default"}
              className="rounded-full px-3"
            >
              {course.status}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border p-3">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Users className="h-3.5 w-3.5" /> Enrolled
            </p>
            <p className="mt-1 text-sm font-medium">{course.totalEnrolled ?? 0}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5" /> Created At
            </p>
            <p className="mt-1 text-sm font-medium">{formatDate(course.createdAt)}</p>
          </div>
        </div>

        {/* Instructor */}
        <section className="space-y-2">
          <h4 className="text-sm font-medium">Instructor</h4>
          {course.teacherId ? (
            <ul className="rounded-lg border">
              <PersonRow user={course.teacherId} />
            </ul>
          ) : (
            <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
              No instructor
            </p>
          )}
        </section>

        {/* Assistants */}
        <section className="space-y-2">
          <h4 className="text-sm font-medium">Assistants ({assistants.length})</h4>
          {assistants.length > 0 ? (
            <ul className="divide-y rounded-lg border">
              {assistants.map((assistant) => (
                <PersonRow key={assistant._id} user={assistant} />
              ))}
            </ul>
          ) : (
            <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
              No assistant
            </p>
          )}
        </section>
      </div>
    </ModalWrapper>
  );
};
