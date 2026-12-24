import type { Sentence } from "@ie307/contracts";

const MIN_BLOCK_LENGTH = 400;

export function splitBlocks(sentences: Sentence[]) {
  const blocks: Sentence[][] = [];
  let length = Infinity;
  for (const sentence of sentences) {
    if (length >= MIN_BLOCK_LENGTH) {
      blocks.push([]);
      length = 0;
    }
    blocks[blocks.length - 1].push(sentence);
    length += sentence.text.length + 1;
  }
  return blocks;
}
