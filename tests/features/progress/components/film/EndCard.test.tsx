import { makeMutable } from "react-native-reanimated";
import { render, screen } from "@tests/helpers/render";

import { EndCard } from "@/features/progress/components/film/EndCard";

describe("EndCard", () => {
  it("ends on the plan and its numbers, with no picks to list", async () => {
    await render(
      <EndCard
        end={{ title: "Rest", facts: "Seven days." }}
        start={0}
        time={makeMutable(0)}
        instant
        planetFoot={0}
        onDone={jest.fn()}
      />,
    );

    expect(screen.getByText("Seven days.")).toBeVisible();
    expect(screen.queryByTestId("film-end-kept")).toBeNull();
  });
});
