import { existsSync } from "node:fs";

const coverUrl = (isbn) =>
  existsSync(`.cache/covers/${isbn}.jpg`)
    ? `/covers/${isbn}.jpg`
    : "/assets/default_cover.png";

const isInWindow = (dateString, { from, to }) => {
  const date = new Date(dateString);
  return (!from || date >= new Date(from)) && (!to || date <= new Date(to));
};

export function buildLibrary({ readingLog, toRead, quests }) {
  const allReadings = readingLog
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
    allReadings,
    (book) => book.dateRead.split("/")[0],
  );

  const readingsByIsbn = Map.groupBy(allReadings, (b) => String(b.isbn));

  const allBooksByIsbn = {
    ...Object.groupBy(readingLog, (book) => String(book.isbn)),
    ...Object.groupBy(toRead, (book) => String(book.isbn)),
  };

  const questsWithBooks = quests.map((quest) => {
    const questBooks = quest.isbnList
      .map((isbn) => {
        const [book] = allBooksByIsbn[isbn];

        if (!book) {
          throw new Error(`ISBN ${isbn} has no book data.`);
        }

        const readings = readingsByIsbn.get(isbn);

        let isReadForQuest;

        if (!readings) {
          isReadForQuest = false;
        } else {
          isReadForQuest =
            quest.to || quest.from
              ? Boolean(readings.find((r) => isInWindow(r.dateRead, quest)))
              : readings.length > 0;
        }

        return {
          ...book,
          coverUrl: coverUrl(book.isbn),
          questDate: isReadForQuest ? (match?.dateRead ?? null) : null,
          isReadForQuest,
        };
      })
      .sort((book) => book.isReadForQuest);

    return {
      title: quest.title,
      description: quest.description,
      url: quest.url,
      books: questBooks,
    };
  });

  const sortedYears = Object.keys(bucketedByYear).sort((a, b) => b - a);

  return {
    readBooks: {
      allBooks: allReadings,
      bucketedByYear,
      sortedYears,
      latestYear: sortedYears[0],
    },
    quests: questsWithBooks,
  };
}
