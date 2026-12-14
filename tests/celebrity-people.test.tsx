import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createNewHardcoreLife } from "../src/domain/characterGen.ts";
import { THAI_PROVINCES } from "../src/content/provinces.ts";
import { PeopleHub } from "../src/ui/components/PeopleHub.tsx";

const noop = () => {};
const render = (fame: number) => {
  const state = createNewHardcoreLife({
    seed: "celebrity-people",
    provinces: THAI_PROVINCES,
    startingAgeYears: 25,
  });
  state.player.specialFame = { "career.singer": fame };
  return renderToStaticMarkup(
    <PeopleHub state={state} busy={false} onAction={noop} onLife={noop} />,
  );
};

describe("celebrity menu under people", () => {
  it("stays hidden for ordinary players", () =>
    expect(render(9)).not.toContain("ชีวิตคนดัง"));
  it("appears after fame reaches ten percent", () =>
    expect(render(10)).toContain("ชีวิตคนดัง"));
});
