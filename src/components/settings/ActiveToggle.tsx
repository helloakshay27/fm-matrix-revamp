import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ActiveToggleProps {
  active: boolean;
  /** Resolve to persist; reject to roll the switch back. */
  onToggle: (next: boolean) => Promise<void>;
  disabled?: boolean;
  /** Used in the success and failure toasts. */
  label: string;
}

/**
 * Enable / discard for one catalogue row.
 *
 * `active` is the only lever a client has for varying a product's structure,
 * and until now it rendered as a read-only badge on all three access-control
 * lists - a row could be created but never switched off from the interface.
 *
 * Optimistic, with a rollback when the request fails, so the switch never
 * shows a state the server does not hold.
 */
export const ActiveToggle = ({
  active,
  onToggle,
  disabled,
  label,
}: ActiveToggleProps) => {
  const [value, setValue] = useState(active);
  const [saving, setSaving] = useState(false);

  // Keep in step when the list refetches underneath us.
  React.useEffect(() => setValue(active), [active]);

  const handleChange = async (next: boolean) => {
    setValue(next);
    setSaving(true);
    try {
      await onToggle(next);
      toast.success(`${label} ${next ? "enabled" : "discarded"}`);
    } catch (error) {
      setValue(!next);
      toast.error(
        `Could not ${next ? "enable" : "discard"} ${label}`,
        {
          description:
            error instanceof Error ? error.message : "Please try again",
        }
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Switch
        checked={value}
        disabled={disabled || saving}
        onCheckedChange={handleChange}
        aria-label={`${label} enabled`}
      />
      <span
        className={cn(
          "text-[11.5px] font-medium",
          value ? "text-[#12a150]" : "text-[#8a8a80]"
        )}
      >
        {value ? "Enabled" : "Discarded"}
      </span>
      {saving && <Loader2 className="h-3 w-3 animate-spin text-[#8a8a80]" />}
    </div>
  );
};

export default ActiveToggle;
