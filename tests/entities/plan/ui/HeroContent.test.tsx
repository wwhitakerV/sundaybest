import { render, screen, fireEvent } from "@tests/helpers/render";
import { lucideIcons } from "@tests/helpers/host-elements";

import { Plus } from "lucide-react-native";

import { lightTheme } from "@/theme/tokens";
import { HeroContent, type HeroContentProps, type HeroPlan } from "@/entities/plan/ui/HeroContent";

const TEST_IDS = {
  content: "a-hero-content",
  status: "a-hero-status",
  title: "a-hero-title",
  continueButton: "a-hero-continue",
  today: "a-hero-today",
  progress: "a-hero-progress",
};

async function renderContent({
  plan,
  ...overrides
}: Partial<Omit<HeroContentProps, "plan">> & { plan?: Partial<HeroPlan> } = {}) {
  const props: HeroContentProps = {
    plan: {
      title: "Today I Choose to Be a Blessing",
      church: "VOUS Church",
      words: {
        status: "IN PROGRESS · DAY 2 OF 6",
        action: "Continue Day 2",
        today: "Today: Grace is received · 9 min",
      },
      totalDays: 6,
      completedDayCount: 1,
      ...plan,
    },
    light: true,
    onContinue: () => undefined,
    testIDs: TEST_IDS,
    ...overrides,
  };
  return render(<HeroContent {...props} />);
}

describe("HeroContent", () => {
  it("says where the plan stands, its title, and its church", async () => {
    await renderContent();

    expect(screen.getByTestId("a-hero-status")).toHaveTextContent("IN PROGRESS · DAY 2 OF 6");
    expect(screen.getByRole("header", { name: "Today I Choose to Be a Blessing" })).toBeVisible();
    expect(screen.getByText("VOUS Church")).toBeVisible();
  });

  it("puts Continue under the title and church, right above what today holds", async () => {
    await renderContent();

    const order = screen.getAllByText(/./).map((text) => text.props.children as unknown);
    expect(order.indexOf("Continue Day 2")).toBeGreaterThan(order.indexOf("VOUS Church"));
    expect(order.indexOf("Continue Day 2")).toBe(
      order.indexOf("Today: Grace is received · 9 min") - 1,
    );
  });

  it("leaves the church out when there isn't one", async () => {
    await renderContent({ plan: { church: null } });

    expect(screen.queryByText("VOUS Church")).toBeNull();
  });

  it("sets its words on a soft shadow, dark behind white type", async () => {
    await renderContent({ light: true });

    expect(screen.getByTestId("a-hero-status")).toHaveStyle({
      textShadowColor: lightTheme.colors.inkHaloOnDark,
      textShadowRadius: 12,
    });
  });

  it("…and light behind black type", async () => {
    await renderContent({ light: false });

    expect(screen.getByTestId("a-hero-title")).toHaveStyle({
      color: lightTheme.colors.inkOnLight,
      textShadowColor: lightTheme.colors.inkHaloOnLight,
    });
  });

  it("continues with the plan", async () => {
    const onContinue = jest.fn();
    await renderContent({ onContinue });

    await fireEvent.press(screen.getByTestId("a-hero-continue"));

    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("a-hero-continue")).toHaveAccessibleName("Continue Day 2");
  });

  it("lets Continue go while it's handed over elsewhere", async () => {
    await renderContent({ continueHandOver: { shown: false, onLayout: () => undefined } });

    expect(screen.getByTestId("a-hero-continue-slot")).toHaveProp("pointerEvents", "none");
  });

  it("reports where Continue sits", async () => {
    const onContinueLayout = jest.fn();
    await renderContent({ continueHandOver: { shown: true, onLayout: onContinueLayout } });

    await fireEvent(screen.getByTestId("a-hero-continue-slot"), "layout", {
      nativeEvent: { layout: { x: 0, y: 320, width: 200, height: 44 } },
    });

    expect(onContinueLayout).toHaveBeenCalledTimes(1);
  });

  it("says what today holds, and how far through the plan is", async () => {
    // The day-by-day line is off by default; this is a hero that shows it.
    await renderContent({ showProgress: true });

    expect(screen.getByTestId("a-hero-today")).toHaveTextContent(
      "Today: Grace is received · 9 min",
    );
    expect(screen.getByLabelText("1 of 6 days done")).toBeVisible();
    expect(screen.getByTestId("a-hero-progress")).toBeOnTheScreen();
  });

  it("takes its placement from the hero", async () => {
    await renderContent({ style: { marginTop: 32 } });

    expect(screen.getByTestId("a-hero-content")).toHaveStyle({ marginTop: 32 });
  });

  it("gives the title a touch more room under where the plan stands", async () => {
    await renderContent();

    // 2pt on top of the 6pt between the status, title, and church.
    expect(screen.getByTestId("a-hero-status")).toHaveStyle({ marginBottom: 2 });
  });

  it("sets Continue apart from the plan's name", async () => {
    await renderContent();

    expect(screen.getByTestId("a-hero-continue-slot")).toHaveStyle({ marginTop: 24 });
  });

  it("keeps what today holds close under Continue, as its caption", async () => {
    await renderContent();

    expect(screen.getByTestId("a-hero-continue-slot")).toHaveStyle({ marginBottom: 10 });
  });

  it("sets the day-by-day line well apart, a thing of its own", async () => {
    // The day-by-day line is off by default; this is a hero that shows it.
    await renderContent({ showProgress: true });

    expect(screen.getByTestId("a-hero-today")).toHaveStyle({ marginBottom: 28 });
  });

  it("leaves the day-by-day line out unless asked for it", async () => {
    await renderContent();

    expect(screen.queryByTestId("a-hero-progress")).toBeNull();
  });

  it("can leave the day-by-day line out, for a page that shows the days itself", async () => {
    await renderContent({ showProgress: false });

    expect(screen.queryByTestId("a-hero-progress")).toBeNull();
    expect(screen.queryByLabelText("1 of 6 days done")).toBeNull();
  });

  it("then ends on what today holds, without the room the line would've had", async () => {
    await renderContent({ showProgress: false });

    expect(screen.getByTestId("a-hero-today")).not.toHaveStyle({ marginBottom: 28 });
  });

  it("greys Continue out, with a lock, while the next day isn't open yet", async () => {
    await renderContent({
      plan: {
        words: {
          status: "IN PROGRESS · DAY 3 OF 6",
          action: "Day 3 tomorrow",
          today: "Today: Grace is received · 9 min",
          waiting: true,
        },
      },
    });

    const button = screen.getByTestId("a-hero-continue");
    expect(button).toHaveAccessibleName("Day 3 tomorrow");
    // Opaque and grey — plainly there, plainly not ready — never the hero's white or black.
    expect(button).toHaveStyle({ backgroundColor: lightTheme.colors.waitingFill, borderWidth: 0 });
    expect(screen.getByText("Day 3 tomorrow")).toHaveStyle({ color: lightTheme.colors.waitingInk });
    expect(lucideIcons("lock")).toHaveLength(1);
  });

  it("leads its action with an open book, as a way into the day", async () => {
    await renderContent();

    expect(lucideIcons("book-open")).toHaveLength(1);
  });

  it("takes another icon for an action that isn't a day — Add a sermon's plus", async () => {
    await renderContent({ actionIcon: Plus });

    expect(lucideIcons("plus")).toHaveLength(1);
    expect(lucideIcons("book-open")).toHaveLength(0);
  });

  it("leaves out the church line when there's no church", async () => {
    await renderContent({ plan: { church: null } });

    expect(screen.queryByText("VOUS Church")).toBeNull();
  });
});
