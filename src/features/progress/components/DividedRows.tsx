import { Children, Fragment, type ReactNode } from "react";
import { View } from "react-native";

import { Divider } from "@/ui/atoms/Divider";

/** A section's rows, straight on the page, a divider between each. */
export function DividedRows({ children }: { children: ReactNode }) {
  return (
    <View>
      {Children.toArray(children).map((row, index) => (
        // `Children.toArray` has already keyed each row: the place is the Fragment's.
        <Fragment key={index}>
          {index > 0 && <Divider />}
          {row}
        </Fragment>
      ))}
    </View>
  );
}
