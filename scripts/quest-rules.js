// A quest names one of these with `rule` in its YAML. Both functions get
// { book, readings, today }, with readings sorted oldest first:
//   includes:    is this book part of the quest?
//   completedBy: the reading that completes it, or undefined if unread here

const DEFAULT_REREAD_AFTER_YEARS = 5;

const getYear = (dateString) => Number(dateString.split("/")[0]);

const hasOverride = ({ book }) => book.rereadAfterYears != null;

// rereadAfterYears counts calendar years from the most recent reading
const isOverrideDue = ({ book, readings, today }) =>
  today.getFullYear() - getYear(readings.at(-1).date) >= book.rereadAfterYears;

// A reread only stays in the quest if the book earned five stars
const isOverrideDone = ({ book, readings }) =>
  book.rating === 5 &&
  readings.length > 1 &&
  getYear(readings.at(-1).date) - getYear(readings.at(-2).date) >=
    book.rereadAfterYears;

export const questRules = {
  // Unread: five-star books read once, at least DEFAULT_REREAD_AFTER_YEARS ago,
  // plus any book whose own rereadAfterYears is up, whatever its rating.
  // Read: rereads that are five stars now. Anything lower drops out.
  fiveStarReread: {
    includes: (entry) => {
      const { book, readings, today } = entry;

      if (readings.length === 0) {
        return false;
      }

      if (hasOverride(entry)) {
        return isOverrideDue(entry) || isOverrideDone(entry);
      }

      return (
        book.rating === 5 &&
        today.getFullYear() - getYear(readings[0].date) >=
          DEFAULT_REREAD_AFTER_YEARS
      );
    },
    completedBy: (entry) => {
      const { readings } = entry;
      const isUnread = hasOverride(entry)
        ? isOverrideDue(entry)
        : readings.length === 1;

      return isUnread ? undefined : readings.at(-1);
    },
  },
};
