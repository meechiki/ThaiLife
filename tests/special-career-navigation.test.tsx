import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createNewHardcoreLife } from "../src/domain/characterGen.ts";
import { THAI_PROVINCES } from "../src/content/provinces.ts";
import {
  specialAction,
  activeSpecialOffers,
} from "../src/domain/specialCareers.ts";
import { ContextPanel } from "../src/ui/components/ContextPanel.tsx";
import { ensureContextPeople } from "../src/domain/lifeContext.ts";
import {
  SpecialCareerPanel,
  SpecialCurrentCareer,
} from "../src/ui/components/SpecialCareerPanel.tsx";
const make = () => {
  const s = createNewHardcoreLife({
    seed: "career-ui",
    provinces: THAI_PROVINCES,
    startingAgeYears: 22,
  });
  s.player.skills["skill.judo"] = { xp: 10000, level: 100 };
  const id = "career.athlete_judo";
  s.player.specialSkills = Object.fromEntries(
    Array.from({ length: 5 }, (_, i) => [id + ":" + i, 100]),
  );
  expect(specialAction(s, "SPECIAL_AUDITION", id).ok).toBe(true);
  const o = activeSpecialOffers(s)[0];
  expect(o).toBeDefined();
  expect(specialAction(s, "SPECIAL_SIGN", o.id).ok).toBe(true);
  return s;
};
describe("special career navigation", () => {
  it("shows only the current career menu and one practice action", () => {
    const state = make();
    const html = renderToStaticMarkup(
      <SpecialCurrentCareer
        state={state}
        busy={false}
        onLife={() => {}}
        view={null}
        onView={() => {}}
        onResign={() => {}}
      />,
    );
    expect(html).toContain("นักกีฬายูโด");
    expect(html).toContain("ทีมชาติไทย");
    expect(html.match(/>ฝึกซ้อม</g)).toHaveLength(1);
    expect(html).not.toContain("สมัครคัดตัว / ออดิชัน");
    expect(html).not.toContain("ตั้งใจทำงาน");
  });
  it("separates browsing and the contract page", () => {
    const state = make();
    const browse = renderToStaticMarkup(
      <SpecialCareerPanel state={state} busy={false} onLife={() => {}} />,
    );
    expect(browse).toContain("เลือกสายก่อน");
    expect(browse).not.toContain("สัญญาเหลือ");
    const contract = renderToStaticMarkup(
      <SpecialCurrentCareer
        state={state}
        busy={false}
        onLife={() => {}}
        view="contract"
        onView={() => {}}
        onResign={() => {}}
      />,
    );
    expect(contract).toContain("ยุติสัญญา");
    expect(contract).not.toContain("ฝึกซ้อม");
  });
});
it("combines the coach and team in one menu and roster, with the coach first", () => {
  const state = make();
  ensureContextPeople(state);
  const dashboard = renderToStaticMarkup(
    <SpecialCurrentCareer
      state={state}
      busy={false}
      onLife={() => {}}
      view={null}
      onView={() => {}}
      onResign={() => {}}
    />,
  );
  expect(dashboard.match(/>คนในสโมสร</g)).toHaveLength(1);
  expect(dashboard).not.toContain(">ผู้ฝึกสอน</strong>");
  expect(dashboard).not.toContain(">เพื่อนร่วมทีม</strong>");
  const html = renderToStaticMarkup(
    <ContextPanel
      state={state}
      school={false}
      busy={false}
      initialView="club-roster"
      directWorkView
      onLife={() => {}}
      onRelation={() => {}}
      onResign={() => {}}
    />,
  );
  const context =
    "work:" +
    state.player.employment!.careerId +
    ":" +
    state.player.employment!.startedMonth;
  const roster = state.social.relationships.filter(
    (r) => r.contextId === context,
  );
  const coach = roster.find((r) => r.contextRole === "BOSS")!;
  const teammates = roster.filter((r) => r.contextRole === "COWORKER");
  expect(html).toContain("ผู้ฝึกสอน");
  expect(html).toContain("เพื่อนร่วมทีม");
  expect(html).not.toContain("หัวหน้างาน");
  for (const member of teammates) {
    expect(html).toContain(member.name);
    expect(html.indexOf(coach.name)).toBeLessThan(html.indexOf(member.name));
  }
});
