import { useCallback } from "react";
import { useStore } from "react-redux";
import type { RootState } from "@/redux/store";
import type { TCourse } from "@/types/course.type";
import type { TError } from "@/types/global.types";

export const DUPLICATE_SUBJECT_MESSAGE = "This subject already exists in this class.";

/** trim, collapse inner whitespace, lower-case — mirrors the backend's comparison. */
export const normalizeCourseField = (value: string) =>
  value.trim().replace(/\s+/g, " ").toLowerCase();

export const isDuplicateCourseError = (err: unknown) =>
  (err as TError)?.status === 409;

/**
 * Returns a checker that looks for another course with the same Class +
 * Subject among every course-list page currently in the RTK Query cache.
 * The cache may hold only some pages, so this is just a fast first check —
 * the server's 409 is the source of truth.
 */
export const useFindDuplicateCourse = () => {
  const store = useStore<RootState>();

  return useCallback(
    (className: string, subjectName: string, excludeId?: string) => {
      const cls = normalizeCourseField(className);
      const subject = normalizeCourseField(subjectName);
      const queries = store.getState().baseApi.queries;

      for (const entry of Object.values(queries)) {
        if (entry?.endpointName !== "getAllCourses" || entry.status !== "fulfilled") {
          continue;
        }
        const courses = (entry.data as { data?: { result?: TCourse[] } })?.data?.result ?? [];
        const match = courses.find(
          (c) =>
            c._id !== excludeId &&
            normalizeCourseField(c.className ?? "") === cls &&
            normalizeCourseField(c.subjectName ?? "") === subject,
        );
        if (match) return match;
      }
      return undefined;
    },
    [store],
  );
};
