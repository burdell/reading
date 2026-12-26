export default {
  layout: "article.webc",
  tags: "posts",
  showDate: true,
  permalink: (data) => `/blog/${data.page.fileSlug}/`,
};
