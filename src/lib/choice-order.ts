import { fisherYatesShuffle } from "@/lib/shuffle";

type ChoiceWithId = { id: string };

export function createChoiceOrder(
  choices: ChoiceWithId[],
  random: () => number = Math.random,
) {
  return fisherYatesShuffle(
    choices.map(({ id }) => id),
    random,
  );
}

export function applyChoiceOrder<T extends ChoiceWithId>(
  choices: T[],
  choiceOrder: string[],
) {
  if (!choiceOrder.length) return choices;
  const byId = new Map(choices.map((choice) => [choice.id, choice]));
  const ordered = choiceOrder.flatMap((id) => {
    const choice = byId.get(id);
    return choice ? [choice] : [];
  });
  const included = new Set(ordered.map(({ id }) => id));
  return [...ordered, ...choices.filter(({ id }) => !included.has(id))];
}
