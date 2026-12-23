import { useOpenTappedReminders, useStudyReminders } from "@/lib/reminders";

type StudyRemindersProps = {
  signedIn: boolean;
};

/**
 * Schedules the study reminders and opens the screen of a tapped one. Kept
 * apart from the root layout, so a changed card does not render the layout.
 */
export function StudyReminders({ signedIn }: StudyRemindersProps) {
  useStudyReminders(signedIn);
  useOpenTappedReminders(signedIn);
  return null;
}
