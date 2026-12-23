import { useLearningPreferencesStore } from "./preferences";

const { actions } = useLearningPreferencesStore.getState();
const reminderMinutes = () =>
  useLearningPreferencesStore.getState().reminderMinutes;

describe("reminder time", () => {
  beforeEach(() => {
    useLearningPreferencesStore.setState({ reminderMinutes: 20 * 60 + 45 });
  });

  it("changes the hour and keeps the minute", () => {
    actions.setReminderHour(7);
    expect(reminderMinutes()).toBe(7 * 60 + 45);
  });

  it("changes the minute and keeps the hour", () => {
    actions.setReminderMinute(5);
    expect(reminderMinutes()).toBe(20 * 60 + 5);
  });

  it("wraps values outside the clock", () => {
    actions.setReminderHour(25);
    actions.setReminderMinute(-1);
    expect(reminderMinutes()).toBe(1 * 60 + 59);
  });
});
