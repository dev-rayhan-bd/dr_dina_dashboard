import { useMemo, useState, type ReactNode } from "react";
import { Trash2, UserPlus, Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ModalWrapper } from "@/components/ui/custom/modal-wrapper";
import { ConfirmationModal } from "@/components/ui/custom/confirmation-modal";
import MultipleSelector, { type Option } from "@/components/ui/multiple-selector";
import { Spinner } from "@/components/ui/spinner";
import {
  useAssignAssistantMutation,
  useRemoveAssistantMutation,
  useLazyGetAvailableAssistantsQuery,
} from "@/redux/feature/course/courseApis";
import { ErrorToast, SuccessToast } from "@/lib/utils";
import type { TCourse } from "@/types/course.type";
import type { TUser } from "@/types/user.type";
import type { TError } from "@/types/global.types";
import { getUserName } from "./assistant-chips";

interface ManageAssistantsModalProps {
  course: TCourse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: ReactNode;
}

export const ManageAssistantsModal = ({
  course,
  open,
  onOpenChange,
  trigger,
}: ManageAssistantsModalProps) => {
  const [selected, setSelected] = useState<Option[]>([]);
  const [pendingRemoval, setPendingRemoval] = useState<TUser | null>(null);

  const [assignAssistant, { isLoading: isAdding }] = useAssignAssistantMutation();
  const [removeAssistant, { isLoading: isRemoving }] = useRemoveAssistantMutation();
  const isBusy = isAdding || isRemoving;

  // Assistants come from the course row, which is refetched (tag invalidation)
  // after every add/remove, so this list stays in sync with the table.
  const assistants = useMemo(() => course.assistantIds ?? [], [course.assistantIds]);

  // The server returns only active, verified assistants not already on this
  // course. Searched server-side (MultipleSelector debounces 300 ms) and
  // re-queried on every focus, so the list is fresh after each add/remove.
  const [triggerSearch] = useLazyGetAvailableAssistantsQuery();

  const searchAssistants = async (value: string): Promise<Option[]> => {
    try {
      const res = await triggerSearch({
        courseId: course._id,
        search: value,
        limit: 50,
      }).unwrap();
      const users: TUser[] = res?.data?.result ?? [];
      const assigned = new Set(assistants.map((a) => a._id));
      return users
        .filter((u) => !assigned.has(u._id))
        .map((u) => ({
          value: u._id,
          label: u.email ? `${getUserName(u)} (${u.email})` : getUserName(u),
        }));
    } catch (err) {
      ErrorToast((err as TError)?.data?.message || "Failed to load assistants");
      return [];
    }
  };

  const handleOpenChange = (next: boolean) => {
    if (isBusy) return;
    if (!next) {
      setSelected([]);
      setPendingRemoval(null);
    }
    onOpenChange(next);
  };

  const handleAdd = async () => {
    if (selected.length === 0) return;
    try {
      const res = await assignAssistant({
        id: course._id,
        data: { assistantIds: selected.map((o) => o.value) },
      }).unwrap();
      SuccessToast(res?.message || "Assistants added successfully");
      setSelected([]);
    } catch (err) {
      ErrorToast((err as TError)?.data?.message || "Failed to add assistants");
    }
  };

  const handleRemove = async () => {
    if (!pendingRemoval) return;
    try {
      const res = await removeAssistant({
        id: course._id,
        assistantId: pendingRemoval._id,
      }).unwrap();
      SuccessToast(res?.message || "Assistant removed successfully");
      setPendingRemoval(null);
    } catch (err) {
      ErrorToast((err as TError)?.data?.message || "Failed to remove assistant");
    }
  };

  return (
    <>
      <ModalWrapper
        open={open}
        onOpenChange={handleOpenChange}
        title="Manage Assistants"
        description={`${course.className} - ${course.subjectName}`}
        actionTrigger={trigger}
      >
        <div className="p-6 space-y-6">
          {/* Current assistants */}
          <section className="space-y-2">
            <h4 className="text-sm font-medium">
              Current assistants ({assistants.length})
            </h4>
            {assistants.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-6 text-muted-foreground">
                <Users className="mb-2 h-6 w-6" />
                <p className="text-sm">No assistant assigned yet</p>
              </div>
            ) : (
              <ul className="divide-y rounded-lg border">
                {assistants.map((assistant) => {
                  const name = getUserName(assistant);
                  const removingThis =
                    isRemoving && pendingRemoval?._id === assistant._id;
                  return (
                    <li
                      key={assistant._id}
                      className="flex items-center justify-between gap-3 p-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={assistant.image} alt={name} />
                          <AvatarFallback>{name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{name}</p>
                          {assistant.email && (
                            <p className="truncate text-xs text-muted-foreground">
                              {assistant.email}
                            </p>
                          )}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-600"
                        disabled={isBusy}
                        onClick={() => setPendingRemoval(assistant)}
                      >
                        {removingThis ? <Spinner /> : <Trash2 />}
                        Remove
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Add assistants */}
          <section className="space-y-2">
            <h4 className="text-sm font-medium">Add assistants</h4>
            <MultipleSelector
              onSearch={searchAssistants}
              triggerSearchOnFocus
              delay={300}
              value={selected}
              onChange={setSelected}
              disabled={isBusy}
              placeholder="Search assistants by name or email..."
              hidePlaceholderWhenSelected
              loadingIndicator={
                <p className="w-full py-2 text-center text-sm text-muted-foreground">
                  Loading...
                </p>
              }
              emptyIndicator={
                <p className="w-full py-2 text-center text-sm text-muted-foreground">
                  No assistants available
                </p>
              }
            />
            <div className="flex justify-end">
              <Button
                type="button"
                onClick={handleAdd}
                disabled={selected.length === 0 || isBusy}
                loading={isAdding}
                loadingText="Saving..."
              >
                <UserPlus />
                Save
              </Button>
            </div>
          </section>
        </div>
      </ModalWrapper>

      <ConfirmationModal
        open={!!pendingRemoval}
        onOpenChange={(next) => !next && !isRemoving && setPendingRemoval(null)}
        onConfirm={handleRemove}
        trigger={null}
        title="Remove Assistant"
        description={`Remove "${pendingRemoval ? getUserName(pendingRemoval) : ""}" from this course? Other assistants will stay assigned.`}
        confirmButtonText="Remove"
        confirmLoadingText="Removing..."
        isLoading={isRemoving}
      />
    </>
  );
};
