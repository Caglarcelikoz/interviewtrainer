import type { Rating } from "~/shared/api";

/** In the order of the keys 1 to 4. */
export const RATINGS: { value: Rating; label: string; color: string }[] = [
  { value: "AGAIN", label: "Opnieuw", color: "var(--color-marker-red)" },
  { value: "HARD", label: "Twijfel", color: "var(--color-marker-amber)" },
  { value: "GOOD", label: "Goed", color: "var(--color-marker-green)" },
  { value: "EASY", label: "Makkelijk", color: "var(--color-marker-blue)" },
];

export const ratingOf = (value: Rating) => RATINGS.find((rating) => rating.value === value)!;
