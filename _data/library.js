import { readFileSync, readdirSync } from "node:fs";
import * as yaml from "js-yaml";
import { buildLibrary } from "../scripts/buildLibrary.js";

const load = (path) => yaml.load(readFileSync(path, "utf8"));

export default function () {
  const quests = readdirSync("content/quests")
    .filter((fileName) => fileName.endsWith(".yaml"))
    .map((fileName) => {
      const [quest] = load(`content/quests/${fileName}`);
      return { ...quest, url: `/quests/${fileName.replace(/\.yaml$/, "")}` };
    });

  return buildLibrary({
    readingLog: load("content/reading-log.yaml"),
    toRead: load("content/to-read.yaml"),
    quests,
  });
}
