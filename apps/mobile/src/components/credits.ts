// Work by others that the app uses. CC BY asks for the
// artist, the license and a note that the work was changed; DiceBear redrew
// each of these as parts that can be combined.

export type Credit = {
  work: string;
  artist: string;
  license: string;
  url: string;
};

const CC_BY = "CC BY 4.0";
const FREE_USE = "Free for personal and commercial use";

const dicebear = (
  style: string,
  work: string,
  artist: string,
  license = CC_BY,
): Credit => ({
  work,
  artist,
  license,
  url: `https://www.dicebear.com/styles/${style}/`,
});

export const CREDITS: readonly Credit[] = [
  {
    work: "DiceBear, 50 styles",
    artist: "DiceBear, Lisa Wischofsky, Zoish, Pablo Stanley",
    license: "CC0 1.0",
    url: "https://www.dicebear.com/licenses/",
  },
  dicebear("adventurer", "Adventurer, Adventurer Neutral", "Lisa Wischofsky"),
  dicebear("avataaars", "Avataaars", "Pablo Stanley", FREE_USE),
  dicebear("big-ears", "Face Generator (Big Ears)", "The Visual Team"),
  dicebear("big-smile", "Custom Avatar (Big Smile)", "Ashley Seo"),
  dicebear("bottts", "Bottts", "Pablo Stanley", FREE_USE),
  dicebear("croodles", "Croodles - Doodle your face", "vijay verma"),
  dicebear("dylan", "Dylan! The Avatar Generator", "Natalia Spivak"),
  dicebear("fun-emoji", "Fun Emoji Set", "Davis Uche"),
  dicebear("glyphs", "Abstract Avatars (Glyphs)", "Matt Houser"),
  dicebear("icons", "Bootstrap Icons", "The Bootstrap Authors", "MIT"),
  dicebear("micah", "Avatar Illustration System", "Micah Lanier"),
  dicebear("miniavs", "Miniavs - Free Avatar Creator", "Webpixels"),
  dicebear("personas", "Personas by Draftbit", "Draftbit"),
  dicebear("toon-head", "ToonHead", "Johan Melin"),
  {
    work: "Fluent Emoji",
    artist: "Microsoft",
    license: "MIT",
    url: "https://github.com/microsoft/fluentui-emoji",
  },
  {
    work: "Noto Emoji",
    artist: "Google",
    license: CC_BY,
    url: "https://googlefonts.github.io/noto-emoji-animation/",
  },
  {
    work: "Shippori Mincho",
    artist: "The Shippori Mincho Project Authors",
    license: "SIL Open Font License 1.1",
    url: "https://github.com/fontdasu/ShipporiMincho",
  },
  {
    work: "Yuji Syuku",
    artist: "The Yuji Project Authors",
    license: "SIL Open Font License 1.1",
    url: "https://github.com/Kinutafontfactory/Yuji",
  },
  {
    work: "Yusei Magic",
    artist: "The Yusei Magic Project Authors",
    license: "SIL Open Font License 1.1",
    url: "https://github.com/tanukifont/YuseiMagic",
  },
  {
    work: "Dela Gothic One",
    artist: "The Dela Gothic Project Authors",
    license: "SIL Open Font License 1.1",
    url: "https://github.com/syakuzen/DelaGothic",
  },
  {
    work: "DotGothic16",
    artist: "The DotGothic16 Project Authors",
    license: "SIL Open Font License 1.1",
    url: "https://github.com/fontworks-fonts/DotGothic16",
  },
  {
    work: "JMdict",
    artist: "Electronic Dictionary Research and Development Group",
    license: "CC BY-SA 4.0",
    url: "https://www.edrdg.org/jmdict/j_jmdict.html",
  },
  {
    work: "JLPT word lists",
    artist: "Jonathan Waller (tanos.co.uk), Jamie Sinclair",
    license: "MIT",
    url: "https://github.com/jamsinclair/open-anki-jlpt-decks",
  },
  {
    work: "KanjiVG",
    artist: "Ulrich Apel",
    license: "CC BY-SA 3.0",
    url: "https://kanjivg.tagaini.net",
  },
  {
    work: "Natural Earth",
    artist: "Natural Earth",
    license: "Public domain",
    url: "https://www.naturalearthdata.com",
  },
  {
    work: "D-FINE",
    artist: "The D-FINE Authors",
    license: "Apache License 2.0",
    url: "https://huggingface.co/onnx-community/dfine_s_obj365-ONNX",
  },
  {
    work: "Lucian UX/UI Prompt",
    artist: "Seokwoooo",
    license: "MIT",
    url: "https://lucianlabs.dev/uxui-prompt/",
  },
];
