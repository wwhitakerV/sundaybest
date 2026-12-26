import { useQuery } from "@tanstack/react-query";

import { useSundayBestApi } from "./ApiProvider";
import { discoverQueryOptions } from "./query-options";

/** New Plan's landing (ADR 0061): trending searches and popular sermons, warmed at launch. */
export function useDiscoverQuery() {
  const api = useSundayBestApi();
  return useQuery(discoverQueryOptions(api));
}
