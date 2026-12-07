import { ChevronDown, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

/** Query params understood by GET /user/all. Multi-value params are comma-separated. */
export type UserListParams = {
  page: number;
  limit: number;
  search: string;
  role: string;
  status: string;
  isOtpVerified: string;
};

export const ROLE_OPTIONS = [
  { label: "Super admin", value: "superAdmin" },
  { label: "Teacher", value: "teacher" },
  { label: "Assistant", value: "assistant" },
  { label: "Student", value: "student" },
  { label: "Parent", value: "parent" },
];

export const STATUS_OPTIONS = [
  { label: "Active", value: "in-progress" },
  { label: "Pending approval", value: "pending" },
  { label: "Blocked", value: "blocked" },
];

const PRESETS: { label: string; params: Partial<UserListParams> }[] = [
  { label: "Unverified students", params: { role: "student", isOtpVerified: "false" } },
  { label: "Waiting for approval", params: { role: "teacher,assistant", status: "pending" } },
];

const FILTER_KEYS = ["role", "status", "isOtpVerified"] as const;

type UsersFilterProps = {
  filter: Partial<UserListParams>;
  setFilter: React.Dispatch<React.SetStateAction<Partial<UserListParams>>>;
  /** Hidden on the per-role pages, where the role is fixed. */
  showRoleFilter?: boolean;
};

const splitCsv = (value?: string) => (value ? value.split(",").filter(Boolean) : []);

interface MultiFilterProps {
  label: string;
  allLabel: string;
  options: { label: string; value: string }[];
  value?: string;
  onChange: (value: string | undefined) => void;
}

/** Multi-select dropdown; "All" (nothing checked) means the param isn't sent. */
const MultiFilter = ({ label, allLabel, options, value, onChange }: MultiFilterProps) => {
  const selected = splitCsv(value);
  const summary =
    selected.length === 0
      ? allLabel
      : selected.length === 1
        ? options.find((o) => o.value === selected[0])?.label ?? selected[0]
        : `${label}: ${selected.length} selected`;

  const toggle = (optionValue: string, checked: boolean) => {
    const next = checked
      ? [...selected, optionValue]
      : selected.filter((v) => v !== optionValue);
    // Keep the options' order so the URL/query is stable.
    const ordered = options.map((o) => o.value).filter((v) => next.includes(v));
    onChange(ordered.length ? ordered.join(",") : undefined);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "w-full justify-between rounded-full font-normal md:w-auto",
            selected.length > 0 && "border-primary/50 text-primary",
          )}
        >
          {summary}
          <ChevronDown className="opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-52">
        <DropdownMenuItem onSelect={() => onChange(undefined)}>
          {allLabel}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {options.map((option) => (
          <DropdownMenuCheckboxItem
            key={option.value}
            checked={selected.includes(option.value)}
            onCheckedChange={(checked) => toggle(option.value, !!checked)}
            onSelect={(e) => e.preventDefault()}
          >
            {option.label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export const UsersFilter = ({ filter, setFilter, showRoleFilter = true }: UsersFilterProps) => {
  // Every filter change goes back to page 1.
  const update = (patch: Partial<UserListParams>) =>
    setFilter((prev) => ({ ...prev, ...patch, page: 1 }));

  const hasFilters = FILTER_KEYS.some((key) =>
    key === "role" ? showRoleFilter && !!filter.role : !!filter[key],
  );

  const clearFilters = () =>
    update({
      ...(showRoleFilter ? { role: undefined } : {}),
      status: undefined,
      isOtpVerified: undefined,
    });

  const isPresetActive = (params: Partial<UserListParams>) =>
    FILTER_KEYS.every((key) => (filter[key] || undefined) === (params[key] || undefined));

  return (
    <div className="flex flex-col gap-2 md:items-end">
      <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center md:justify-end">
        {showRoleFilter && (
          <MultiFilter
            label="Roles"
            allLabel="All roles"
            options={ROLE_OPTIONS}
            value={filter.role}
            onChange={(role) => update({ role })}
          />
        )}

        <MultiFilter
          label="Status"
          allLabel="All statuses"
          options={STATUS_OPTIONS}
          value={filter.status}
          onChange={(status) => update({ status })}
        />

        <div className="w-full md:w-fit">
          <Select
            value={filter.isOtpVerified || "all"}
            onValueChange={(value) =>
              update({ isOtpVerified: value === "all" ? undefined : value })
            }
          >
            <SelectTrigger className="w-full rounded-full md:w-auto">
              <SelectValue placeholder="Email verified" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Email: All</SelectItem>
              <SelectItem value="true">Verified</SelectItem>
              <SelectItem value="false">Not verified</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="relative w-full md:w-65">
          <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name or email"
            className="rounded-full pl-9 pr-3"
            value={filter.search || ""}
            onChange={(e) => update({ search: e.target.value })}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {showRoleFilter &&
          PRESETS.map((preset) => {
            const active = isPresetActive(preset.params);
            return (
              <Button
                key={preset.label}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                className="h-7 rounded-full text-xs"
                onClick={() =>
                  active
                    ? clearFilters()
                    : update({
                        role: undefined,
                        status: undefined,
                        isOtpVerified: undefined,
                        ...preset.params,
                      })
                }
              >
                {preset.label}
              </Button>
            );
          })}
        {hasFilters && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 rounded-full text-xs"
            onClick={clearFilters}
          >
            <X />
            Clear filters
          </Button>
        )}
      </div>
    </div>
  );
};
