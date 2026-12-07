import { useState, useEffect, useMemo } from "react";
import { Plus, Upload, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { ModalWrapper } from "@/components/ui/custom/modal-wrapper";
import { useCreateCourseMutation } from "@/redux/feature/course/courseApis";
import { useLazyGetAllUsersQuery } from "@/redux/feature/user/userApis";
import { type Option } from "@/components/ui/multiple-selector";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UserPicker, makeUserSearch } from "./user-picker";
import {
  DUPLICATE_SUBJECT_MESSAGE,
  isDuplicateCourseError,
  useFindDuplicateCourse,
} from "./course-duplicate";
import { ErrorToast, SuccessToast } from "@/lib/utils";
import type { TError } from "@/types/global.types";
import {
  createCourseSchema,
  type CreateCourseValues,
} from "@/schemas/course.schema";

export const CreateCourseModal = () => {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [createCourse, { isLoading }] = useCreateCourseMutation();
  const findDuplicate = useFindDuplicateCourse();

  const form = useForm<CreateCourseValues>({
    resolver: zodResolver(createCourseSchema),
    defaultValues: {
      className: "",
      subjectName: "",
    },
  });

  // There's no courseId yet, so pick from all active (approved, not blocked)
  // and OTP-verified users of the role.
  const [teacher, setTeacher] = useState<Option[]>([]);
  const [assistants, setAssistants] = useState<Option[]>([]);
  const [fetchUsers] = useLazyGetAllUsersQuery();

  const searchTeachers = useMemo(
    () =>
      makeUserSearch(
        (search) =>
          fetchUsers({ role: "teacher", status: "in-progress", isOtpVerified: true, search, limit: 50 }).unwrap(),
        "Failed to load teachers",
      ),
    [fetchUsers],
  );
  const searchAssistants = useMemo(
    () =>
      makeUserSearch(
        (search) =>
          fetchUsers({ role: "assistant", status: "in-progress", isOtpVerified: true, search, limit: 50 }).unwrap(),
        "Failed to load assistants",
      ),
    [fetchUsers],
  );

  const resetForm = () => {
    form.reset();
    setPreview(null);
    setTeacher([]);
    setAssistants([]);
  };

  // Clean up preview URL when component unmounts or preview changes
  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  const onSubmit = async (values: CreateCourseValues) => {
    const className = values.className.trim();
    const subjectName = values.subjectName.trim();

    if (findDuplicate(className, subjectName)) {
      form.setError("subjectName", { message: DUPLICATE_SUBJECT_MESSAGE });
      return;
    }

    const data = new FormData();

    // Construct the body object
    const body: Record<string, unknown> = { className, subjectName };
    if (values.status) body.status = values.status;
    if (teacher[0]) body.teacherId = teacher[0].value;
    if (assistants.length) body.assistantIds = assistants.map((a) => a.value);
    data.append("body", JSON.stringify(body));

    // Append image if exists
    if (values.image) {
      data.append("image", values.image);
    }

    try {
      const res = await createCourse(data).unwrap();
      if (res.success) {
        SuccessToast(res.message || "Course created successfully");
        setOpen(false);
        resetForm();
      }
    } catch (err) {
      if (isDuplicateCourseError(err)) {
        form.setError("subjectName", { message: DUPLICATE_SUBJECT_MESSAGE });
        return;
      }
      const error = err as TError;
      ErrorToast(error?.data?.message || "Failed to create course");
    }
  };

  return (
    <ModalWrapper
      open={open}
      onOpenChange={setOpen}
      title="Create New Course"
      description="Add a new course to the system. Fill in the details below."
      actionTrigger={
        <Button className="rounded-full">
          <Plus />
          Create Course
        </Button>
      }
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="p-6 space-y-4">
          <FormField
            control={form.control}
            name="className"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Class Name <span className="text-red-500">*</span>
                </FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Grade 9" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="subjectName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Subject Name <span className="text-red-500">*</span>
                </FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Physics" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Status</FormLabel>
                <Select onValueChange={field.onChange} value={field.value ?? ""}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Default (set by server)" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Complete">Complete</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormItem>
            <FormLabel>Teacher</FormLabel>
            <UserPicker
              single
              value={teacher}
              onChange={setTeacher}
              onSearch={searchTeachers}
              placeholder="Select a teacher (optional)"
              emptyText="No teachers available"
            />
          </FormItem>

          <FormItem>
            <FormLabel>Assistants</FormLabel>
            <UserPicker
              value={assistants}
              onChange={setAssistants}
              onSearch={searchAssistants}
              placeholder="Select assistants (optional)"
              emptyText="No assistants available"
            />
          </FormItem>

          <FormField
            control={form.control}
            name="image"
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            render={({ field: { value, onChange, ...fieldProps } }) => (
              <FormItem>
                <FormLabel>Course Image</FormLabel>
                <FormControl>
                  <div className="space-y-4">
                    {!preview ? (
                      <div className="flex items-center justify-center w-full">
                        <label
                          htmlFor="image-upload"
                          className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors border-muted-foreground/25"
                        >
                          <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            <Upload className="w-8 h-8 mb-2 text-muted-foreground" />
                            <p className="mb-1 text-sm text-muted-foreground">
                              <span className="font-semibold">
                                Click to upload
                              </span>{" "}
                              or drag and drop
                            </p>
                            <p className="text-xs text-muted-foreground">
                              PNG, JPG or GIF (MAX. 2MB)
                            </p>
                          </div>
                          <Input
                            {...fieldProps}
                            id="image-upload"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(event) => {
                              const file =
                                event.target.files && event.target.files[0];
                              if (file) {
                                onChange(file);
                                const url = URL.createObjectURL(file);
                                setPreview(url);
                              }
                            }}
                          />
                        </label>
                      </div>
                    ) : (
                      <div className="relative w-full h-48 rounded-lg overflow-hidden border border-border group">
                        <img
                          src={preview}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="rounded-full"
                            onClick={() => {
                              setPreview(null);
                              onChange(undefined);
                            }}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex justify-end pt-4">
            <Button type="submit" loading={isLoading} loadingText="Creating...">
              Create Course
            </Button>
          </div>
        </form>
      </Form>
    </ModalWrapper>
  );
};
