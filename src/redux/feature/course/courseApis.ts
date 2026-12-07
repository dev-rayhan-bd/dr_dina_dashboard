import { baseApi } from "../../feature/baseApi";
import { tagTypes } from "../../tagTypes";
import { buildQueryParams } from "@/lib/utils";

const courseApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({

    getAllCourses: builder.query({
      query: (query) => {
        const params = buildQueryParams(query);
        return {
          url: "/courses/all",
          method: "GET",
          params: params,
        };
      },
      providesTags: [tagTypes.course],
    }),

    createCourse: builder.mutation({
      query: (data) => ({
        url: "/courses/create",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [tagTypes.course],
    }),

    updateCourse: builder.mutation({
      query: ({ id, data }) => ({
        url: `/courses/update-info/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: [tagTypes.course],
    }),

    assignTeacher: builder.mutation({
      query: ({ id, data }) => ({
        url: `/courses/assign-teacher/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: [tagTypes.course],
    }),

    // Picker sources. The server returns only active (in-progress + OTP
    // verified) users; assistants/students already on the course are excluded,
    // the current teacher is included.
    getAvailableTeachers: builder.query({
      query: ({ courseId, ...query }: { courseId: string; search?: string; page?: number; limit?: number }) => ({
        url: `/courses/available-teachers/${courseId}`,
        method: "GET",
        params: buildQueryParams(query),
      }),
      providesTags: [tagTypes.course, tagTypes.user],
    }),

    getAvailableAssistants: builder.query({
      query: ({ courseId, ...query }: { courseId: string; search?: string; page?: number; limit?: number }) => ({
        url: `/courses/available-assistants/${courseId}`,
        method: "GET",
        params: buildQueryParams(query),
      }),
      providesTags: [tagTypes.course, tagTypes.user],
    }),

    getAvailableStudents: builder.query({
      query: ({ courseId, ...query }: { courseId: string; search?: string; page?: number; limit?: number }) => ({
        url: `/courses/available-students/${courseId}`,
        method: "GET",
        params: buildQueryParams(query),
      }),
      providesTags: [tagTypes.course, tagTypes.user],
    }),

    // Removes the course's teacher (teacherId becomes null). No body.
    unassignTeacher: builder.mutation({
      query: (id: string) => ({
        url: `/courses/unassign-teacher/${id}`,
        method: "PATCH",
      }),
      invalidatesTags: [tagTypes.course],
    }),

    // Adds to the existing assistants (does not replace).
    // data: { assistantIds: string[] }
    assignAssistant: builder.mutation({
      query: ({ id, data }: { id: string; data: { assistantIds: string[] } }) => ({
        url: `/courses/assign-assistant/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: [tagTypes.course],
    }),

    // Removes a single assistant; others stay assigned.
    removeAssistant: builder.mutation({
      query: ({ id, assistantId }: { id: string; assistantId: string }) => ({
        url: `/courses/remove-assistant/${id}`,
        method: "PATCH",
        body: { assistantId },
      }),
      invalidatesTags: [tagTypes.course],
    }),

    addStudent: builder.mutation({
      query: ({ id, data }) => ({
        url: `/courses/add-students/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: [tagTypes.course],
    }),

    removeStudent: builder.mutation({
      query: ({ id, data }) => ({
        url: `/courses/remove-students/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: [tagTypes.course],
    }),

    deleteCourse: builder.mutation({
      query: (id) => ({
        url: `/courses/delete/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [tagTypes.course],
    }),

    getTabularReport: builder.query({
      query: (courseId) => ({
        url: `/report/tabular-report/${courseId}`,
        method: "GET",
      }),
      providesTags: [tagTypes.course],
    }),
    
  }),
});

export const {
  useCreateCourseMutation,
  useUpdateCourseMutation,
  useAssignTeacherMutation,
  useUnassignTeacherMutation,
  useAssignAssistantMutation,
  useRemoveAssistantMutation,
  useAddStudentMutation,
  useRemoveStudentMutation,
  useDeleteCourseMutation,
  useGetAllCoursesQuery,
  useGetTabularReportQuery,
  useGetAvailableTeachersQuery,
  useLazyGetAvailableTeachersQuery,
  useLazyGetAvailableAssistantsQuery,
  useLazyGetAvailableStudentsQuery,
} = courseApi;
