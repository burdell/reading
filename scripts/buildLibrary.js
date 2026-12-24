import { existsSync } from "node:fs";

const coverUrl = (isbn) =>
  existsSync(`.cache/covers/${isbn}.jpg`)
    ? `/covers/${isbn}.jpg`
    : "/assets/default_cover.png";

// dateRead is the reading that matters in this list; null means unread here
const toBookCard = ({ readings, ...book }, reading) => ({
  ...book,
  dateRead: reading?.date ?? null,
  coverUrl: coverUrl(reading?.isbn || book.isbn),
});

const isInWindow = (dateString, { from, to }) => {
  const date = new Date(dateString);
  return (!from || date >= new Date(from)) && (!to || date <= new Date(to));
};

const byNewestRead = (firstBook, secondBook) =>
  new Date(secondBook.dateRead) - new Date(firstBook.dateRead);

// Read books first (newest to oldest), then unread books by title
const byQuestOrder = (firstBook, secondBook) => {
  if (firstBook.dateRead && secondBook.dateRead) {
    return byNewestRead(firstBook, secondBook);
  }

  if (firstBook.dateRead || secondBook.dateRead) {
    return firstBook.dateRead ? -1 : 1;
  }

  return firstBook.title.localeCompare(secondBook.title);
};

export function buildLibrary({ readingLog, toRead, quests }) {
  const allReadings = readingLog
    .flatMap((book) =>
      book.readings.map((reading) => toBookCard(book, reading)),
    )
    .sort(byNewestRead);

  const bucketedByYear = Object.groupBy(
    allReadings,
    (book) => book.dateRead.split("/")[0],
  );

  const sortedYears = Object.keys(bucketedByYear).sort(
    (firstYear, secondYear) => secondYear - firstYear,
  );

  const readingsByIsbn = Map.groupBy(allReadings, (book) => String(book.isbn));

  const booksByIsbn = new Map(
    [...readingLog, ...toRead].map((book) => [String(book.isbn), book]),
  );

  const toQuestBook = (rawIsbn, quest) => {
    const isbn = String(rawIsbn);
    const book = booksByIsbn.get(isbn);

    if (!book) {
      throw new Error(`Quest "${quest.title}": ISBN ${isbn} has no book data.`);
    }

    const match = readingsByIsbn
      .get(isbn)
      ?.find((reading) => isInWindow(reading.dateRead, quest));

    return match ?? toBookCard(book);
  };

  const questsWithBooks = quests.map((quest) => ({
    title: quest.title,
    description: quest.description,
    url: quest.url,
    books: quest.isbnList
      .map((isbn) => toQuestBook(isbn, quest))
      .sort(byQuestOrder),
  }));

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
