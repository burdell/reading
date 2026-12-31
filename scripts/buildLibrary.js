import { existsSync } from "node:fs";
import { questRules } from "./quest-rules.js";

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

const unreadComparators = {
  title: (firstBook, secondBook) =>
    firstBook.title.localeCompare(secondBook.title),
  // sort() is stable, so 0 keeps the order from isbnList
  list: () => 0,
};

// Read books first (newest to oldest), then unread books in the quest's order
const byQuestOrder = ({ title, unreadOrder = "title" }) => {
  const compareUnread = unreadComparators[unreadOrder];

  if (!compareUnread) {
    throw new Error(`Quest "${title}": unknown unreadOrder "${unreadOrder}".`);
  }

  return (firstBook, secondBook) => {
    if (firstBook.dateRead && secondBook.dateRead) {
      return byNewestRead(firstBook, secondBook);
    }

    if (firstBook.dateRead || secondBook.dateRead) {
      return firstBook.dateRead ? -1 : 1;
    }

    return compareUnread(firstBook, secondBook);
  };
};

const byOldestReading = (firstReading, secondReading) =>
  new Date(firstReading.date) - new Date(secondReading.date);

// Books in first-read order, then unread books in to-read order
const byFirstRead = (first, second) => {
  if (first.readings.length && second.readings.length) {
    return byOldestReading(first.readings[0], second.readings[0]);
  }

  return second.readings.length - first.readings.length;
};

const toRuleBooks = (allBooks, { title, rule }, today) => {
  if (!Object.hasOwn(questRules, rule)) {
    throw new Error(`Quest "${title}": unknown rule "${rule}".`);
  }

  const { includes, completedBy } = questRules[rule];

  return allBooks
    .map((book) => ({
      book,
      readings: (book.readings ?? []).toSorted(byOldestReading),
      today,
    }))
    .filter(includes)
    .sort(byFirstRead)
    .map((entry) => toBookCard(entry.book, completedBy(entry)));
};

export function buildLibrary({
  readingLog,
  toRead,
  quests,
  today = new Date(),
}) {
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

  const toQuestBooks = (quest) =>
    quest.rule
      ? toRuleBooks([...readingLog, ...toRead], quest, today)
      : quest.isbnList.map((isbn) => toQuestBook(isbn, quest));

  const questsWithBooks = quests.map((quest) => ({
    title: quest.title,
    description: quest.description,
    url: quest.url,
    books: toQuestBooks(quest).sort(byQuestOrder(quest)),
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
