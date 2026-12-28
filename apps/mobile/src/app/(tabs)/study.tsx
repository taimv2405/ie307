import { WordBookButtons } from "@/features/cards/components/word-book-buttons";
import { StudyReadingsSection } from "@/features/readings/components/study-readings-section";
import { useReadings } from "@/features/readings/use-readings";
import { StudyScreen } from "@/features/study/study-screen";

export default function StudyTab() {
  const { data: readings } = useReadings();

  return (
    <StudyScreen
      wordBook={<WordBookButtons />}
      readingsCount={readings?.length ?? 0}
      renderReadings={(query) => <StudyReadingsSection query={query} />}
    />
  );
}
