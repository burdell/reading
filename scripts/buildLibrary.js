import { existsSync } from "node:fs";

const coverUrl = (isbn) =>
  existsSync(`.cache/covers/${isbn}.jpg`)
    ? `/covers/${isbn}.jpg`
    : "/assets/default_cover.png";

export function buildLibrary({ readingLog, toRead, quests }) {
  const allBooks = readingLog
    .flatMap(({ readings, ...book }) =>
      readings.map((reading) => ({
        ...book,
        dateRead: reading.date,
        coverUrl: coverUrl(reading.isbn || book.isbn),
      })),
    )
    .sort(
      (firstBook, secondBook) =>
        new Date(secondBook.dateRead) - new Date(firstBook.dateRead),
    );

  const bucketedByYear = Object.groupBy(
    allBooks,
    (book) => book.dateRead.split("/")[0],
  );

  const sortedYears = Object.keys(bucketedByYear).sort((a, b) => b - a);

  return {
    readBooks: {
      allBooks,
      bucketedByYear,
      sortedYears,
      latestYear: sortedYears[0],
    },
    toReadBooks: toRead.map((book) => ({
      ...book,
      dateRead: null,
      coverUrl: coverUrl(book.isbn),
    })),
    quests,
  };
}
