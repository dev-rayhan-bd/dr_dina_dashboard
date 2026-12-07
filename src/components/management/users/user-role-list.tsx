import PageLayout from "@/components/common/page-layout";
import { usersColumns } from "@/components/management/users/users-columns";
import {
  UsersFilter,
  type UserListParams,
} from "@/components/management/users/users-filter";
import { DataTable } from "@/components/ui/custom/data-table";
import PageHeader from "@/components/ui/custom/page-header";
import useSmartFetchHook from "@/hooks/useSmartFetchHook";
import { useInitialUrlFilters, useSyncFiltersToUrl } from "@/hooks/useUrlFilters";
import { useGetAllUsersQuery } from "@/redux/feature/user/userApis";
import type { TUser } from "@/types/user.type";
import { useMemo } from "react";

interface UserRoleListProps {
  role: string;
  title: string;
  description: string;
}

// Role is fixed per page, so it isn't a URL filter here.
const URL_KEYS = ["search", "page", "status", "isOtpVerified"] as const;

export const UserRoleList = ({ role, title, description }: UserRoleListProps) => {
  const initialFilters = useInitialUrlFilters(URL_KEYS);
  const fixed = useMemo(() => ({ role }), [role]);
  const {
    data,
    meta,
    isLoading,
    isError,
    filter,
    setFilter,
    setPage,
  } = useSmartFetchHook<UserListParams, TUser>(useGetAllUsersQuery, fixed, initialFilters);
  useSyncFiltersToUrl(filter, URL_KEYS);

  return (
    <PageLayout>
      <div className="flex flex-col md:flex-row md:justify-between gap-2">
        <PageHeader
          title={title}
          description={description}
          length={meta?.total || 0}
        />

        <UsersFilter filter={filter} setFilter={setFilter} showRoleFilter={false} />
      </div>

      <DataTable
        columns={usersColumns}
        data={data || []}
        meta={meta}
        onPageChange={setPage}
        isLoading={isLoading}
        isError={isError}
      />
    </PageLayout>
  );
};
