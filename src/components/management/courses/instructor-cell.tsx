import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { TUser } from "@/types/user.type";
import { getUserName } from "./assistant-chips";

interface InstructorCellProps {
  teacher?: TUser | null;
}

export const InstructorCell = ({ teacher }: InstructorCellProps) => {
  if (!teacher) {
    return <span className="text-sm text-muted-foreground">No instructor</span>;
  }

  const name = getUserName(teacher);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex max-w-44 items-center gap-1.5 rounded-full border bg-muted/40 py-0.5 pl-0.5 pr-2.5">
          <Avatar className="h-5 w-5">
            <AvatarImage src={teacher.image} alt={name} />
            <AvatarFallback className="text-[10px]">{name.charAt(0)}</AvatarFallback>
          </Avatar>
          <span className="truncate text-xs font-medium text-foreground">{name}</span>
        </span>
      </TooltipTrigger>
      <TooltipContent>{name}</TooltipContent>
    </Tooltip>
  );
};
