import fs from "fs";
import path from "path";
import arg from "arg";
import chalk from "chalk";
import { getPuzzleInput } from "./utils.js";

// Be polite to the AoC servers: wait between requests
const REQUEST_DELAY_MS = 1000;
const UNLOCK_MESSAGE =
  "Please don't repeatedly request this endpoint before it unlocks!";

const args = arg({
  "--year": String,
  "-y": "--year",
  "--day": String,
  "-d": "--day",
});

const challengesDir = path.join(process.cwd(), "src/challenges");

const hasInput = (dir) => {
  const inputFile = path.join(dir, "input.txt");
  return (
    fs.existsSync(inputFile) &&
    !fs.readFileSync(inputFile, "utf8").includes(UNLOCK_MESSAGE)
  );
};

const listDirs = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

const days = listDirs(challengesDir)
  .filter((year) => !args["--year"] || year === args["--year"])
  .flatMap((year) =>
    listDirs(path.join(challengesDir, year))
      .filter((dayDir) => /^day-\d{2}$/.test(dayDir))
      .map((dayDir) => ({
        year,
        day: parseInt(dayDir.slice(4), 10),
        dir: path.join(challengesDir, year, dayDir),
      }))
  )
  .filter(({ day }) => !args["--day"] || day === parseInt(args["--day"], 10));

const missing = days.filter(({ dir }) => !hasInput(dir));

console.log(
  `Found ${days.length} day(s), ${days.length - missing.length} already have input, ${missing.length} to download.`
);

let failed = 0;

for (const [i, { year, day }] of missing.entries()) {
  if (i > 0) {
    await new Promise((resolve) => setTimeout(resolve, REQUEST_DELAY_MS));
  }

  const label = `${year} day ${String(day).padStart(2, "0")}`;
  const data = await getPuzzleInput(year, day);

  if (data === undefined) {
    failed++;
    console.log(chalk.red(`✗ ${label}`));
  } else {
    console.log(chalk.green(`✓ ${label}`));
  }
}

if (failed > 0) {
  console.log(
    chalk.red(
      `${failed} download(s) failed. Check SESSION_TOKEN in .env is valid.`
    )
  );
  process.exitCode = 1;
}
