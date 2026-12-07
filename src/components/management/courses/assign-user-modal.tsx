import { useState } from "react";
import { Check, Loader2, Search, UserX } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ModalWrapper } from "@/components/ui/custom/modal-wrapper";
import {
  useAddStudentMutation,
  useAssignTeacherMutation,
  useRemoveStudentMutation,
  useUnassignTeacherMutation,
  useGetAvailableTeachersQuery,
  useLazyGetAvailableStudentsQuery,
} from "@/redux/feature/course/courseApis";
import { useDebounce } from "@/hooks/useDebounce";
import { getUserName } from "./assistant-chips";
import { ErrorToast, SuccessToast, cn } from "@/lib/utils";
import MultipleSelector, { type Option } from "@/components/ui/multiple-selector";
import type { TCourse } from "@/types/course.type";
import type { TUser } from "@/types/user.type";
import type { TError } from "@/types/global.types";

export type AssignUserType =
  | "assign-teacher"
  | "add-student"
  | "remove-student";

interface AssignUserModalProps {
  course: TCourse;
  type: AssignUserType;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: React.ReactNode;
}

export const AssignUserModal = ({
  course,
  type,
  open,
  onOpenChange,
  trigger,
}: AssignUserModalProps) => {
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<Option[]>([]);

  // Mutations
  const [assignTeacher, { isLoading: isAssigningTeacher }] =
    useAssignTeacherMutation();
  const [addStudent, { isLoading: isAddingStudent }] = useAddStudentMutation();
  const [removeStudent, { isLoading: isRemovingStudent }] =
    useRemoveStudentMutation();

  const [unassignTeacher, { isLoading: isUnassigning }] =
    useUnassignTeacherMutation();
  const [confirmUnassign, setConfirmUnassign] = useState(false);

  const currentTeacher = course.teacherId ?? null;
  const currentTeacherName = currentTeacher ? getUserName(currentTeacher) : "";

  const [triggerStudentSearch] = useLazyGetAvailableStudentsQuery();

  // Teachers: only active, verified teachers (the current one is included and
  // marked "(Current)"). Search is debounced 300 ms.
  const isTeacherMode = type === "assign-teacher";
  const debouncedSearch = useDebounce(search, 300);
  const { data: usersData, isFetching: isLoadingUsers } =
    useGetAvailableTeachersQuery(
      { courseId: course._id, search: debouncedSearch, limit: 50 },
      { skip: !isTeacherMode || !open },
    );

  const toOption = (user: TUser): Option => {
    const name = getUserName(user);
    return { value: user._id, label: user.email ? `${name} (${user.email})` : name };
  };

  const handleSearch = async (value: string): Promise<Option[]> => {
    if (type === "remove-student") {
      const q = value.toLowerCase();
      return (course.students || [])
        .filter(
          (student) =>
            getUserName(student).toLowerCase().includes(q) ||
            (student.email ?? "").toLowerCase().includes(q),
        )
        .map(toOption);
    }

    // Add student: the server returns only active, verified students who are
    // not already enrolled.
    try {
      const res = await triggerStudentSearch({
        courseId: course._id,
        search: value,
        limit: 50,
      }).unwrap();
      const students: TUser[] = res?.data?.result ?? [];
      return students.map(toOption);
    } catch (err) {
      ErrorToast((err as TError)?.data?.message || "Failed to load students");
      return [];
    }
  };

  const users: TUser[] = usersData?.data?.result ?? [];

  const isLoading =
    isAssigningTeacher ||
    isUnassigning ||
    isAddingStudent ||
    isRemovingStudent;

  const getModalTitle = () => {
    switch (type) {
      case "assign-teacher":
        return "Assign Teacher";
      case "add-student":
        return "Add Student";
      case "remove-student":
        return "Remove Student";
      default:
        return "Manage Users";
    }
  };

  const getModalDescription = () => {
    switch (type) {
      case "assign-teacher":
        return "Select a teacher to assign to this course.";
      case "add-student":
        return "Select a student to add to this course.";
      case "remove-student":
        return "Select a student to remove from this course.";
      default:
        return "";
    }
  };

  const handleUnassign = async () => {
    try {
      await unassignTeacher(course._id).unwrap();
      // Tag invalidation refetches the list, so the Instructor column updates.
      SuccessToast("Teacher unassigned");
      setConfirmUnassign(false);
      setSelectedUser(null);
      onOpenChange(false);
    } catch (err) {
      const error = err as TError;
      ErrorToast(error?.data?.message || "Failed to unassign teacher");
    }
  };

  const handleConfirm = async () => {
    if (
      (type === "add-student" || type === "remove-student") &&
      selectedOptions.length === 0
    )
      return;
    if (
      type !== "add-student" &&
      type !== "remove-student" &&
      !selectedUser
    )
      return;

    try {
      let res;
      if (type === "assign-teacher") {
        res = await assignTeacher({
          id: course._id,
          data: { teacherId: selectedUser },
        }).unwrap();
      } else if (type === "add-student") {
        const studentIds = selectedOptions.map((opt) => opt.value);
        res = await addStudent({
          id: course._id,
          data: { studentIds },
        }).unwrap();
      } else if (type === "remove-student") {
        const studentIds = selectedOptions.map((opt) => opt.value);
        res = await removeStudent({
          id: course._id,
          data: { studentIds },
        }).unwrap();
      }

      if (res?.success) {
        SuccessToast(
          type === "assign-teacher"
            ? "Teacher assigned"
            : res.message || "Operation successful",
        );
        onOpenChange(false);
        setSelectedUser(null);
        setSelectedOptions([]);
        setSearch("");
      }
    } catch (err) {
      const error = err as TError;
      ErrorToast(error?.data?.message || "Operation failed");
    }
  };

  return (
    <ModalWrapper
      open={open}
      onOpenChange={onOpenChange}
      title={getModalTitle()}
      description={getModalDescription()}
      actionTrigger={trigger}
    >
      <div className="p-4 space-y-4">
        {type === "add-student" || type === "remove-student" ? (
          <MultipleSelector
            onSearch={handleSearch}
            triggerSearchOnFocus
            variant="list"
            value={selectedOptions}
            onChange={setSelectedOptions}
            placeholder={
              type === "add-student"
                ? "Search students..."
                : "Search enrolled students..."
            }
            inputProps={{ autoFocus: true }}
            loadingIndicator={
              <p className="py-2 text-center text-lg leading-10 text-muted-foreground">
                loading...
              </p>
            }
            emptyIndicator={
              <p className="w-full text-center text-lg leading-10 text-muted-foreground">
                {type === "add-student"
                  ? "No students available to add"
                  : "No enrolled students found"}
              </p>
            }
          />
        ) : (
          <>
            {type === "assign-teacher" && currentTeacher && (
              <div className="rounded-lg border bg-muted/20 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 text-sm text-muted-foreground">
                      Current instructor:
                    </span>
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={currentTeacher.image} alt={currentTeacherName} />
                      <AvatarFallback className="text-[10px]">
                        {currentTeacherName.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <span
                      className="truncate text-sm font-medium"
                      title={currentTeacherName}
                    >
                      {currentTeacherName}
                    </span>
                  </div>
                  {!confirmUnassign && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="shrink-0 border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      disabled={isLoading}
                      onClick={() => setConfirmUnassign(true)}
                    >
                      Unassign
                    </Button>
                  )}
                </div>
                {confirmUnassign && (
                  <div className="mt-3 flex flex-col gap-2 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm">
                      Remove {currentTeacherName} from this course? The course
                      will have no instructor.
                    </p>
                    <div className="flex shrink-0 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isUnassigning}
                        onClick={() => setConfirmUnassign(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={handleUnassign}
                        loading={isUnassigning}
                        loadingText="Removing..."
                      >
                        Confirm
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search teachers by name or email..."
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <ScrollArea className="h-75 border rounded-md p-2">
              {isLoadingUsers && users.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : users.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                  <UserX className="h-8 w-8 mb-2" />
                  <p>No teachers available</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {users.map((user: TUser) => {
                    const isSelected = selectedUser === user._id;
                    // For assign-teacher, disable if already assigned (optional, but maybe good UX)
                    const isCurrentTeacher =
                      type === "assign-teacher" &&
                      course.teacherId?._id === user._id;
                    const isDisabled = isCurrentTeacher;

                    return (
                      <div
                        key={user._id}
                        className={cn(
                          "flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors",
                          isSelected
                            ? "bg-primary/10 border-primary/20 border"
                            : "hover:bg-muted",
                          isDisabled && "opacity-50 cursor-not-allowed"
                        )}
                        onClick={() => {
                          if (!isDisabled) {
                            setSelectedUser(isSelected ? null : user._id);
                          }
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarImage src={user.image} alt={user.fullName} />
                            <AvatarFallback>
                              {user.fullName.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium leading-none">
                              {user.fullName}
                              {isCurrentTeacher && (
                                <span className="ml-2 text-xs text-muted-foreground">
                                  (Current)
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {user.email}
                            </p>
                          </div>
                        </div>
                        {isSelected && (
                          <Check className="h-4 w-4 text-primary" />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </>
        )}

        <div className="flex justify-end pt-2">
          <Button
            onClick={handleConfirm}
            disabled={
              type === "add-student" || type === "remove-student"
                ? selectedOptions.length === 0 || isLoading
                : !selectedUser ||
                  selectedUser === currentTeacher?._id ||
                  isLoading
            }
            loading={isAssigningTeacher || isAddingStudent || isRemovingStudent}
            loadingText="Confirming..."
          >
            {type === "assign-teacher"
              ? currentTeacher
                ? "Change teacher"
                : "Assign"
              : "Confirm"}
          </Button>
        </div>
      </div>
    </ModalWrapper>
  );
};
