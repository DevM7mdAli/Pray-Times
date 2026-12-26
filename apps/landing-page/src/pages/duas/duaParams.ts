import type { DuaGroup, DuaInfo } from "@pray-times/core";

const DUA_PARAM = "dua";

export function duaLink({ id }: Pick<DuaInfo, "id">): string {
  return `?${DUA_PARAM}=${id}`;
}

export type DuaView = {
  info: DuaInfo;
  previous: DuaInfo | undefined;
  next: DuaInfo | undefined;
};

/** The dua an address asks for, with its neighbours. An unknown one opens the contents. */
export function duaFrom(groups: readonly DuaGroup[], params: URLSearchParams): DuaView | undefined {
  const duas = groups.flatMap((group) => group.duas);
  const index = duas.findIndex(({ id }) => id === params.get(DUA_PARAM));
  const info = duas[index];
  if (!info) return undefined;
  return { info, previous: duas[index - 1], next: duas[index + 1] };
}
