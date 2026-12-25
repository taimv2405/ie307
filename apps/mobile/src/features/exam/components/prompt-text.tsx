import { Text } from "@/components/ui/text";

type PromptTextProps = {
  text: string;
  className?: string;
};

/**
 * Renders Japanese JLPT prompt text, highlighting target words inside 【...】
 * brackets with primary emphasis and underline just like real JLPT papers.
 */
export function PromptText({ text, className }: PromptTextProps) {
  const parts = text.split(/(【[^】]+】)/g);

  return (
    <Text className={className ?? "text-lg font-extrabold leading-7"}>
      {parts.map((part, index) => {
        if (part.startsWith("【") && part.endsWith("】")) {
          const inner = part.slice(1, -1);
          return (
            <Text
              key={`${index}-${inner}`}
              className="text-lg font-black text-primary underline"
            >
              {inner}
            </Text>
          );
        }
        return part;
      })}
    </Text>
  );
}
