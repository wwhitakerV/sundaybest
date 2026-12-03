/**
 * The only file other layers may import from: this entity's public contract.
 * Deep imports such as `@/entities/scripture/ui/Thing` are blocked by lint.
 */
export { PassageCard } from "./ui/PassageCard";
export { PassageHeading } from "./ui/PassageHeading";
export { pickKeyVerse } from "./logic/key-verse";
export { quoteVerses, type HeldPassage } from "./logic/quote-verses";
export { BIBLE_BOOKS, OLD_TESTAMENT_BOOKS, bookLineShare } from "./logic/bible-books";
export { bookOfReference } from "./logic/book-of-reference";
export { BibleLines, type BibleMark } from "./ui/BibleLines";
export { TranslationPill } from "./ui/TranslationPill";
