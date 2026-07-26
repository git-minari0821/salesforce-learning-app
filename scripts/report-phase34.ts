import "dotenv/config";
import { db } from "../src/lib/db";
import { getPhase34Report } from "../src/services/phase34-service";

getPhase34Report()
  .then((report) => console.log(JSON.stringify(report, null, 2)))
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "PHASE34_REPORT_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
