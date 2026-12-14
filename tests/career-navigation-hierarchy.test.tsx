import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createNewHardcoreLife } from "../src/domain/characterGen.ts";
import { THAI_PROVINCES } from "../src/content/provinces.ts";
import { CareerHub } from "../src/ui/components/CareerHub.tsx";
import { SpecialCareerPanel } from "../src/ui/components/SpecialCareerPanel.tsx";

const noop = () => {};
const state = () =>
  createNewHardcoreLife({
    seed: "career-navigation",
    provinces: THAI_PROVINCES,
    startingAgeYears: 25,
  });

describe("career navigation hierarchy", () => {
  it("removes part-time and business from the top-level career menu", () => {
    const html = renderToStaticMarkup(
      <CareerHub
        state={state()}
        busy={false}
        onLife={noop}
        onRelation={noop}
        onEnroll={noop}
        onApplyJob={noop}
        onTakeGovExam={noop}
        onResign={noop}
        onCareerAction={noop}
      />,
    );
    expect(html).toContain("ค้นหาอาชีพ");
    expect(html).not.toContain("อาชีพเสริม");
    expect(html).not.toContain("ธุรกิจส่วนตัว");
  });

  it("starts special careers with three clear groups instead of every control", () => {
    const html = renderToStaticMarkup(
      <SpecialCareerPanel state={state()} busy={false} onLife={noop} />,
    );
    expect(html).toContain("กีฬา");
    expect(html).toContain("ดนตรี");
    expect(html).toContain("การแสดงและศิลปะ");
    expect(html).not.toContain("ทีมชาติไทย");
    expect(html).not.toContain("สมัครคัดตัว / ออดิชัน");
  });
});
