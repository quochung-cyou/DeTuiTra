import { useSyncExternalStore } from "react";
import { canVibrate, isHapticsOn, isSoundOn, setHapticsOn, setSoundOn, subscribeFeedback } from "@/utils/feedback";

/** Persisted sound / haptics preferences (profile sheet switches). */
export function useFeedbackSettings() {
  const sound = useSyncExternalStore(subscribeFeedback, isSoundOn, () => true);
  const haptics = useSyncExternalStore(subscribeFeedback, isHapticsOn, () => true);
  return { sound, haptics, setSound: setSoundOn, setHaptics: setHapticsOn, canVibrate: canVibrate() };
}
