import { useState } from "react";
import { MoreHorizontal, Trash2, UserPlus, UserMinus, ShieldCheck, Shield, Edit, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmationModal } from "@/components/ui/custom/confirmation-modal";
import { useDeleteCourseMutation } from "@/redux/feature/course/courseApis";
import { ErrorToast, SuccessToast } from "@/lib/utils";
import type { TCourse } from "@/types/course.type";
import type { TError } from "@/types/global.types";

import { EditCourseModal } from "./edit-course-modal";
import { AssignUserModal, type AssignUserType } from "./assign-user-modal";
import { ManageAssistantsModal } from "./manage-assistants-modal";
import { CourseViewModal } from "./course-view-modal";

interface CourseActionProps {
  course: TCourse;
}

export const CourseAction = ({ course }: CourseActionProps) => {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [assignType, setAssignType] = useState<AssignUserType | null>(null);
  const [isAssistantsOpen, setIsAssistantsOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [deleteCourse, { isLoading: isDeleting }] = useDeleteCourseMutation();

  const handleDelete = async () => {
    try {
      await deleteCourse(course._id).unwrap();
      // The list refetches via tag invalidation; Courses.tsx steps back a
      // page if this was the last row on it.
      SuccessToast("Course deleted");
      setIsConfirmOpen(false);
    } catch (err) {
      const error = err as TError;
      ErrorToast(error?.data?.message || "Failed to delete course");
    }
  };

  const enrolled = course.totalEnrolled ?? 0;

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        className="h-8 w-8 p-0"
        title="View course"
        onClick={() => setIsViewOpen(true)}
      >
        <span className="sr-only">View course</span>
        <Eye />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Open menu</span>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
          <EditCourseModal
            course={course}
            trigger={
              <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                <Edit />
                Edit
              </DropdownMenuItem>
            }
          />
          <DropdownMenuSeparator />
          
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={() => setAssignType("assign-teacher")}
          >
            <ShieldCheck />
            Assign Teacher
          </DropdownMenuItem>
          
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={() => setIsAssistantsOpen(true)}
          >
            <Shield />
            Manage Assistants
          </DropdownMenuItem>
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={() => setAssignType("add-student")}
          >
            <UserPlus />
            Add Student
          </DropdownMenuItem>
          
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={() => setAssignType("remove-student")}
          >
            <UserMinus />
            Remove Student
          </DropdownMenuItem>
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem
            variant="destructive"
            className="cursor-pointer"
            onClick={() => setIsConfirmOpen(true)}
          >
            <Trash2 />
            Delete course
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmationModal
        open={isConfirmOpen}
        onOpenChange={(open) => !isDeleting && setIsConfirmOpen(open)}
        onConfirm={handleDelete}
        trigger={null}
        title={`Delete "${course.className} – ${course.subjectName}"?`}
        description={
          <>
            <span className="block">
              This permanently deletes the course and all of its classes,
              assessments, submissions, attendance and announcements. This
              cannot be undone.
            </span>
            {enrolled > 0 && (
              <span className="mt-2 block font-medium text-destructive">
                {enrolled} enrolled {enrolled === 1 ? "student" : "students"}{" "}
                will lose access.
              </span>
            )}
          </>
        }
        confirmButtonText="Delete"
        confirmLoadingText="Deleting..."
        confirmVariant="destructive"
        isLoading={isDeleting}
      />

      <ManageAssistantsModal
        course={course}
        open={isAssistantsOpen}
        onOpenChange={setIsAssistantsOpen}
      />

      {assignType && (
        <AssignUserModal
          course={course}
          type={assignType}
          open={!!assignType}
          onOpenChange={(open) => !open && setAssignType(null)}
        />
      )}

      <CourseViewModal
        course={course}
        open={isViewOpen}
        onOpenChange={setIsViewOpen}
      />
    </div>
  );
};
