import type { Sentence } from "@ie307/contracts";

import { Text } from "@/components/ui/text";

type ReadingTextProps = {
  sentences: Sentence[];
};

export function ReadingText({ sentences }: ReadingTextProps) {
  return (
    <Text className="text-lg leading-9">
      {sentences.map((sentence) => sentence.text).join(" ")}
    </Text>
  );
}
