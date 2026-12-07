import MultipleSelector, { type Option } from "@/components/ui/multiple-selector";
import { ErrorToast } from "@/lib/utils";
import type { TError } from "@/types/global.types";
import type { TUser } from "@/types/user.type";
import { getUserName } from "./assistant-chips";

export const userToOption = (user: TUser): Option => {
  const name = getUserName(user);
  return { value: user._id, label: user.email ? `${name} (${user.email})` : name };
};

/**
 * Wraps a paged user-list fetch into a MultipleSelector search function.
 * Errors are shown with the server's message.
 */
export const makeUserSearch =
  (
    fetchPage: (search: string) => Promise<{ data?: { result?: TUser[] } }>,
    errorFallback: string,
  ) =>
  async (search: string): Promise<Option[]> => {
    try {
      const res = await fetchPage(search);
      return (res?.data?.result ?? []).map(userToOption);
    } catch (err) {
      ErrorToast((err as TError)?.data?.message || errorFallback);
      return [];
    }
  };

interface UserPickerProps {
  value: Option[];
  onChange: (value: Option[]) => void;
  onSearch: (search: string) => Promise<Option[]>;
  placeholder: string;
  emptyText: string;
  single?: boolean;
  disabled?: boolean;
}

/** Server-searched user picker (300 ms debounce, loads on focus). */
export const UserPicker = ({
  value,
  onChange,
  onSearch,
  placeholder,
  emptyText,
  single,
  disabled,
}: UserPickerProps) => (
  <MultipleSelector
    value={value}
    onChange={onChange}
    onSearch={onSearch}
    triggerSearchOnFocus
    delay={300}
    maxSelected={single ? 1 : undefined}
    disabled={disabled}
    placeholder={placeholder}
    hidePlaceholderWhenSelected
    loadingIndicator={
      <p className="w-full py-2 text-center text-sm text-muted-foreground">Loading...</p>
    }
    emptyIndicator={
      <p className="w-full py-2 text-center text-sm text-muted-foreground">{emptyText}</p>
    }
  />
);
