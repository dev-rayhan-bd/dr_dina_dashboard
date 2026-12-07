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

const URL_KEYS = ["search", "page", "role", "status", "isOtpVerified"] as const;

const Users = () => {
  // No filter = every user. Filters live in the URL so a refresh keeps them.
  const initialFilters = useInitialUrlFilters(URL_KEYS);
  const {
    data,
    meta,
    isLoading,
    isError,
    filter,
    setFilter,
    setPage,
  } = useSmartFetchHook<UserListParams, TUser>(useGetAllUsersQuery, {}, initialFilters);
  useSyncFiltersToUrl(filter, URL_KEYS);

  return (
    <PageLayout>
      <div className="flex flex-col md:flex-row md:justify-between gap-2">
        <PageHeader
          title="User Management"
          description="User all Platform Users"
          length={meta?.total || 0}
        />

        <UsersFilter filter={filter} setFilter={setFilter} />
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

export default Users;
