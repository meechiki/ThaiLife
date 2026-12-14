import { describe, it, expect } from "vitest";
import { createNewHardcoreLife } from "../src/domain/characterGen.ts";
import { THAI_PROVINCES } from "../src/content/provinces.ts";
import {
  familyLifeAction,
  advanceFamilyLife,
  canDate,
  ageFertility,
} from "../src/domain/familyLife.ts";

const life = (seed: string) =>
  createNewHardcoreLife({
    seed,
    provinces: THAI_PROVINCES,
    startingAgeYears: 25,
  });

describe("family life", () => {
  it("dating preferences and adult matches persist", () => {
    const s = life("family-life");
    expect(familyLifeAction(s, "DATING_PREF", "FEMALE").ok).toBe(true);
    expect(familyLifeAction(s, "DATING_APP").ok).toBe(true);
    const r = s.social.relationships.find((x) =>
      x.personId.startsWith("dating-"),
    )!;
    expect(r.gender).toBe("FEMALE");
    expect(canDate(s, r)).toBe(true);
    expect(familyLifeAction(s, "DATING_APP").ok).toBe(false);
  });

  it.each(["PARTNER", "SPOUSE"] as const)("allows adult Tinder swipes with an existing %s", (relation) => {
    const s = life("dating-with-" + relation);
    s.social.relationships.push({personId:"existing-partner",name:"คู่รัก",relation,gender:"MALE",ageMonths:300,alive:true,affinity:90,memories:[],health:90});
    expect(familyLifeAction(s,"DATING_APP","PASS|0").ok).toBe(true);
    expect(familyLifeAction(s,"DATING_APP","LIKE|1").ok).toBe(true);
    expect(s.social.relationships.find(r=>r.personId==="existing-partner")?.relation).toBe(relation);
    expect(familyLifeAction(s,"DATING_APP","LIKE|1").ok).toBe(false);
    s.player.birthMonth=s.simulationMonth-215;
    expect(familyLifeAction(s,"DATING_APP","PASS|2").ok).toBe(false);
  });

  it("birth is a persistent child not an immediate reward", () => {
    const s = life("birth");
    s.player.pregnancy = {
      partnerId: "partner",
      dueMonth: s.simulationMonth + 9,
      carrier: "PLAYER",
    };
    advanceFamilyLife(s);
    expect(
      s.social.relationships.filter((r) => r.relation === "CHILD"),
    ).toHaveLength(0);
    s.simulationMonth += 9;
    advanceFamilyLife(s);
    expect(
      s.social.relationships.filter((r) => r.relation === "CHILD"),
    ).toHaveLength(1);
    expect(s.player.pregnancy).toBeUndefined();
  });

  it("uses the agreed age-based fertility curve", () => {
    expect([18, 20, 25, 30, 35, 40, 45, 46, 49, 50].map(ageFertility)).toEqual([
      0.18, 0.2, 0.18, 0.14, 0.09, 0.04, 0.01, 0.005, 0.001, 0,
    ]);
  });

  it("allows repeat consensual intimacy without farming rewards", () => {
    const s = life("repeat-intimacy");
    s.player.identity.gender = "FEMALE";
    s.social.relationships.push({
      personId: "adult-partner",
      name: "คู่รัก",
      relation: "PARTNER",
      gender: "MALE",
      ageMonths: 300,
      alive: true,
      affinity: 100,
      memories: [],
      health: 90,
    });
    const happiness = s.player.stats.primary.happiness.base;
    for (let i = 0; i < 12; i++) {
      const result = familyLifeAction(s, "INTIMACY", "adult-partner|BOTH");
      expect(result.ok).toBe(true);
      s.revision++;
    }
    expect(
      s.player.stats.primary.happiness.base - happiness,
    ).toBeLessThanOrEqual(2);
    expect(
      s.triggeredUniqueEvents.filter((x) =>
        x.startsWith("intimacy-reward:adult-partner:"),
      ),
    ).toHaveLength(1);
  });

  it("supports naming a baby and selecting school without duplicate child records", () => {
    const s = life("child-controls");
    s.social.relationships.push({
      personId: "child-1",
      name: "เด็กน้อย",
      relation: "CHILD",
      gender: "FEMALE",
      ageMonths: 0,
      alive: true,
      affinity: 80,
      memories: [],
      health: 90,
    });
    expect(familyLifeAction(s, "CHILD_NAME", "child-1|น้องฟ้า").ok).toBe(true);
    const child = s.social.relationships.find((r) => r.personId === "child-1")!;
    expect(child.name).toBe("น้องฟ้า");
    child.ageMonths = 48;
    expect(familyLifeAction(s, "CHILD_SCHOOL", "child-1|PRIVATE").ok).toBe(
      true,
    );
    expect(child.educationStage).toBe("PRIVATE");
    expect(
      s.social.relationships.filter((r) => r.personId === "child-1"),
    ).toHaveLength(1);
  });
});
