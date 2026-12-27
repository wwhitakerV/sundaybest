import { getAppDatabase } from "@/core/storage/database/app-database";
import { wipeDeviceData } from "@/core/storage/device-wipe";
import { createFakeDatabase, type FakeDatabase } from "@tests/mocks/database";

jest.mock("@/core/storage/database/app-database", () => ({ getAppDatabase: jest.fn() }));

let db: FakeDatabase;

beforeEach(() => {
  db = createFakeDatabase();
  jest.mocked(getAppDatabase).mockResolvedValue(db);
});

describe("wipeDeviceData", () => {
  it("forgets the reader's recent sermon searches with everything else", async () => {
    await wipeDeviceData();

    expect(db.statements.map(({ sql }) => sql)).toContain("DELETE FROM recent_sermon_searches");
  });

  it("never reaches for the dropped plan_carries table", async () => {
    await wipeDeviceData();

    expect(db.statements.map(({ sql }) => sql)).not.toContain("DELETE FROM plan_carries");
  });

  it("empties the phone in one transaction", async () => {
    await wipeDeviceData();

    expect(db.transactions).toMatchObject({ started: 1, committed: 1 });
  });
});
