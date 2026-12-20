import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createNewHardcoreLife } from "../src/domain/characterGen.ts";
import { THAI_PROVINCES } from "../src/content/provinces.ts";
import { ensureCelebrity, CELEBRITY_MANAGERS } from "../src/domain/celebrity.ts";
import { PeopleHub } from "../src/ui/components/PeopleHub.tsx";

const noop = () => {};
const render = (fame: number, manager = false, busy = false) => {
  const state = createNewHardcoreLife({
    seed: "celebrity-people",
    provinces: THAI_PROVINCES,
    startingAgeYears: 25,
  });
  state.player.specialFame = { "career.singer": fame };
  if (manager) ensureCelebrity(state).manager = {...CELEBRITY_MANAGERS[0], affinity: 65, hiredMonth: state.simulationMonth};
  return renderToStaticMarkup(
    <PeopleHub state={state} busy={busy} onAction={noop} onLife={noop} />,
  );
};

describe("celebrity menu under people", () => {
  it("stays hidden for ordinary players", () =>
    expect(render(9)).not.toContain("ชีวิตคนดัง"));
  it("appears after fame reaches ten percent", () =>
    expect(render(10)).toContain("ชีวิตคนดัง"));
});

describe("low fame manager exit", () => {
  it("exposes termination without unlocking celebrity actions", () => {
    const html = render(0, true);
    expect(html).toContain("เลิกจ้างผู้จัดการ");
    expect(html).not.toContain("ชีวิตคนดัง");
    expect(html).not.toContain(">จ้างผู้จัดการ</button>");
  });
  it("hides termination without a manager or at normal celebrity access", () => {
    expect(render(0)).not.toContain("เลิกจ้างผู้จัดการ");
    expect(render(10, true)).not.toContain("เลิกจ้างผู้จัดการ");
  });
  it("disables termination while busy", () => {
    expect(render(0, true, true)).toMatch(/<button[^>]*disabled[^>]*>เลิกจ้างผู้จัดการ<\/button>/);
  });
});
