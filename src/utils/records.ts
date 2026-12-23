import { getCollection } from "astro:content";
import { developmentTopics } from "../data/engineering";

export async function getRecords() {
  const posts = (await getCollection("docs", ({ data }) => !data.draft)).sort(
    (a, b) =>
      (b.data.updatedAt?.getTime() ?? 0) - (a.data.updatedAt?.getTime() ?? 0),
  );

  return {
    development: posts.filter(({ id }) =>
      developmentTopics.some(({ directory }) => id.startsWith(directory + "/")),
    ),
    retrospectives: posts.filter(({ id }) => id.startsWith("retrospect/")),
  };
}
