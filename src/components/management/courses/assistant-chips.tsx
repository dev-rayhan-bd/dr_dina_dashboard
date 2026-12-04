import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { TUser } from "@/types/user.type";

interface AssistantChipsProps {
  assistants?: TUser[];
  max?: number;
}

export const getUserName = (user: Partial<TUser>) =>
  user.fullName ||
  [user.firstName, user.lastName].filter(Boolean).join(" ") ||
  user.email ||
  "Unknown";

export const AssistantChips = ({ assistants = [], max = 3 }: AssistantChipsProps) => {
  if (assistants.length === 0) {
    return <span className="text-sm text-muted-foreground">No assistant</span>;
  }

  const visible = assistants.slice(0, max);
  const hidden = assistants.slice(max);

  return (
    <div className="flex flex-wrap items-center gap-1.5 max-w-80">
      {visible.map((assistant) => {
        const name = getUserName(assistant);
        return (
          <span
            key={assistant._id}
            className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 py-0.5 pl-0.5 pr-2.5"
          >
            <Avatar className="h-5 w-5">
              <AvatarImage src={assistant.image} alt={name} />
              <AvatarFallback className="text-[10px]">
                {name.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs font-medium text-foreground">{name}</span>
          </span>
        );
      })}
      {hidden.length > 0 && (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex cursor-default items-center rounded-full border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
              +{hidden.length}
            </span>
          </TooltipTrigger>
          <TooltipContent>
            {hidden.map((a) => getUserName(a)).join(", ")}
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
};
