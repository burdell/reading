import fs from "node:fs/promises";
import path from "node:path";
import * as yaml from "js-yaml";

const CACHE_DIR = ".cache/covers";
const BOOK_FILES = ["content/reading-log.yaml", "content/to-read.yaml"];

async function loadBooks(file) {
  const content = await fs.readFile(file, "utf8");
  return yaml.load(content) ?? [];
}

export async function downloadCovers() {
  await fs.mkdir(CACHE_DIR, { recursive: true });

  const books = (await Promise.all(BOOK_FILES.map(loadBooks))).flat();

  const isbns = books
    .flatMap((book) => [
      book.isbn,
      ...(book.readings?.map((r) => r.isbn) ?? []),
    ])
    .filter(Boolean)
    .map(String);

  const uniqueIsbns = [...new Set(isbns)];

  console.log(`Fetching covers for ${uniqueIsbns.length} books...`);

  const results = await Promise.allSettled(uniqueIsbns.map(downloadCover));

  const available = results.filter(
    (r) => r.status === "fulfilled" && r.value,
  ).length;
  console.log(`✓ ${available}/${uniqueIsbns.length} covers available`);
}

async function downloadCover(isbn) {
  if (!isbn) {
    return null;
  }

  const coverPath = path.join(CACHE_DIR, `${isbn}.jpg`);

  // Check if already cached
  try {
    await fs.access(coverPath);
    return coverPath;
  } catch {
    // Download from Open Library
    const url = `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg`;

    try {
      const response = await fetch(url);

      if (response.ok) {
        const buffer = await response.arrayBuffer();
        if (buffer.byteLength < 500) {
          console.log(`✗ Blank image detected for: ${isbn}`);
          return null;
        }

        await fs.writeFile(coverPath, Buffer.from(buffer));
        console.log(`✓ Downloaded cover for ${isbn}`);
        return coverPath;
      } else {
        return null;
      }
    } catch (error) {
      console.error(`✗ Error fetching ${isbn}:`, error.message);
      return null;
    }
  }
}
