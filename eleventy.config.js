import pluginWebc from "@11ty/eleventy-plugin-webc";
import * as yaml from "js-yaml";
import { DateTime } from "luxon";
import inflection from "inflection";

import { downloadCovers } from "./scripts/downloadCovers.js";

export default function (eleventyConfig) {
  eleventyConfig.on("eleventy.before", async () => {
    if (process.env.ELEVENTY_RUN_MODE === "build") {
      await downloadCovers();
    }
  });

  eleventyConfig.addPlugin(pluginWebc, {
    components: "_components/**/*.webc",
  });

  eleventyConfig.addDataExtension("yaml", (contents) => {
    return yaml.load(contents);
  });

  eleventyConfig.addFilter("formatDate", (dateObj) => {
    return DateTime.fromJSDate(new Date(dateObj)).toLocaleString({
      month: "short",
      day: "numeric",
    });
  });

  eleventyConfig.addFilter("pluralize", (string, count) => {
    return inflection.inflect(string, count);
  });

  eleventyConfig.addPassthroughCopy({
    "./_assets/favicon.ico": "/favicon.ico",
  });

  eleventyConfig.addPassthroughCopy({ "./_assets": "/assets" });

  eleventyConfig.addPassthroughCopy({ ".cache/covers": "/covers" });

  eleventyConfig.addFilter("formatPostDate", (date) =>
    DateTime.fromJSDate(date, { zone: "utc" }).toLocaleString(
      DateTime.DATE_MED,
    ),
  );

  eleventyConfig.addFilter("toLinks", (pages = []) =>
    pages.map((page) => ({ title: page.data.title, url: page.url })).reverse(),
  );

  eleventyConfig.addFilter(
    "urlForBook",
    (pages, isbn) =>
      pages?.find((p) => p.data.isbn && String(p.data.isbn) === String(isbn))
        ?.url,
  );

  return {
    dir: {
      input: ".",
      output: "_site",
      includes: "_includes",
    },
  };
}
