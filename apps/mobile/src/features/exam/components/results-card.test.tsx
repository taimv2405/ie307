import type { ExamAttemptRecord } from "@ie307/contracts";
import {
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";

import i18n from "@/lib/i18n";

import { ResultsCard } from "./results-card";
import { ScorePanel } from "./score-panel";

const mockPush = jest.fn();

jest.mock("expo-router", () => ({
  router: { push: (target: unknown) => mockPush(target) },
}));
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);

function toAttempt(id: number, percentage: number): ExamAttemptRecord {
  return {
    id: String(id),
    paperId: null,
    paperTitle: `Paper ${id}`,
    level: "N5",
    mode: "paper",
    correct: percentage,
    total: 100,
    percentage,
    passed: percentage >= 60,
    durationSec: 60,
    completedAt: new Date(2026, 11, id).toISOString(),
  };
}

beforeEach(() => i18n.changeLanguage("en"));

describe("ResultsCard", () => {
  it("draws the latest scores from old to new and lists them from new to old", async () => {
    await render(
      <ResultsCard
        attempts={[72, 55, 80, 53, 10].map((percentage, index) =>
          toAttempt(20 - index, percentage),
        )}
      />,
    );
    const chart = screen.getByRole("img", {
      name: "Your last 4 scores, oldest first",
    });
    expect(
      within(chart)
        .getAllByText(/%$/)
        .map((label) => label.children.join("")),
    ).toEqual(["53%", "80%", "55%", "72%"]);
    expect(
      screen.getAllByText(/^Paper/).map((title) => title.children.join("")),
    ).toEqual(["Paper 20", "Paper 19", "Paper 18", "Paper 17"]);
    expect(screen.getAllByText("Passed")).toHaveLength(2);
    expect(screen.getAllByText("Not passed")).toHaveLength(2);

    await fireEvent.press(screen.getByText("See all 5 attempts"));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: "/exam-history",
      params: { level: "N5" },
    });
  });

  it("says what to do before the first attempt", async () => {
    await render(<ResultsCard attempts={[]} />);
    expect(screen.getByText(/^No attempts yet/)).toBeOnTheScreen();
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("ScorePanel", () => {
  it("shows no verdict before the first attempt", async () => {
    await render(<ScorePanel best={null} stats={[]} />);
    expect(screen.getByText("No score yet")).toBeOnTheScreen();
    expect(screen.queryByText("Not passed")).toBeNull();
  });

  it("passes at the pass mark", async () => {
    await render(<ScorePanel best={60} stats={[]} />);
    expect(screen.getByText("Passed")).toBeOnTheScreen();
  });
});
