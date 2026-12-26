import { BlockDialog } from "./block-dialog";
import { ReportSheet } from "./report-sheet";

export type SafetyStep = "block" | "report";

type SafetyDialogProps = {
  step: SafetyStep | null;
  userId: number;
  name: string;
  roomId?: string;
  onClose: () => void;
  onBlocked: () => void;
};

/** Asks before blocking someone, or what to report them for. */
export function SafetyDialog({
  step,
  roomId,
  onBlocked,
  ...person
}: SafetyDialogProps) {
  if (step === null) return null;
  const blocked = () => {
    person.onClose();
    onBlocked();
  };
  return step === "block" ? (
    <BlockDialog {...person} onBlocked={blocked} />
  ) : (
    <ReportSheet {...person} roomId={roomId} onBlocked={blocked} />
  );
}
