import { useMutation, useQueryClient } from "@tanstack/react-query";
import { scheduleCustomNotification } from "../api/customNotificationsApi";
import type { ScheduleNotificationPayload } from "../types/customNotification";

export function useScheduleNotificationMutation(id: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ScheduleNotificationPayload) =>
      scheduleCustomNotification(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pulse-custom-notifications"] });
      queryClient.invalidateQueries({ queryKey: ["pulse-custom-notification-detail", id] });
    },
  });
}
