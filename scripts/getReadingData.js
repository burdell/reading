import { existsSync } from "fs";

function makeBook({ book, shownIsbn, dateRead = null }) {
  const hasCover = existsSync(`.cache/covers/${shownIsbn}.jpg`);

  return {
    ...book,
    dateRead,
    coverUrl: hasCover
      ? `/covers/${shownIsbn}.jpg`
      : "/assets/default_cover.png",
  };
}

function makeBooklist({ bookList }) {
  const allBooks = [];
  const bucketedByYear = {};

  bookList.forEach((book) => {
    const { readings, ...bookInfo } = book;

    readings.forEach((reading) => {
      const bookWithDate = makeBook({
        book: bookInfo,
        shownIsbn: reading.isbn || bookInfo.isbn,
        dateRead: reading.date,
      });

      allBooks.push(bookWithDate);

      const year = reading.date.split("/")[0];
      if (!bucketedByYear[year]) {
        bucketedByYear[year] = [];
      }

      bucketedByYear[year].push(bookWithDate);
    });
  });

  // Sort each year bucket by dateRead
  Object.keys(bucketedByYear).forEach((year) => {
    bucketedByYear[year].sort(
      (a, b) => new Date(b.dateRead).getTime() - new Date(a.dateRead).getTime(),
    );
  });

  const sortedYears = Object.keys(bucketedByYear).sort(
    (a, b) => Number(b) - Number(a),
  );

  return {
    allBooks,
    bucketedByYear,
    sortedYears,
    latestYear: sortedYears[0],
  };
}

function parseReadingLog(collectionApi) {
  const { data } = collectionApi.getAll()[0];
  const allBooks = [];
  const bucketedByYear = {};

  return {
    readBooks: makeBooklist({ bookList: data["reading-log"] }),
    toReadBooks: data["to-read"].map((book) =>
      makeBook({ book, shownIsbn: book.isbn }),
    ),
  };
}

export function getReadingData(collectionApi) {
  if (!collectionApi._readingLogCache) {
    collectionApi._readingLogCache = parseReadingLog(collectionApi);
  }

  return collectionApi._readingLogCache;
}
