import { isStudyDayCacheable } from "@/core/api/study-cacheable";

const passage = (cacheAllowed: boolean) => ({ cacheAllowed });

describe("isStudyDayCacheable", () => {
  it("keeps a day on the phone when every passage it reads may be kept", () => {
    expect(
      isStudyDayCacheable({ scripture: passage(true), scriptures: [passage(true), passage(true)] }),
    ).toBe(true);
  });

  it("never keeps a day when one of its passages may not be kept", () => {
    expect(
      isStudyDayCacheable({ scripture: passage(true), scriptures: [passage(true), passage(false)] }),
    ).toBe(false);
  });

  it("never keeps a day whose own passage may not be kept, whatever the list says", () => {
    expect(isStudyDayCacheable({ scripture: passage(false), scriptures: [passage(true)] })).toBe(
      false,
    );
  });
});
