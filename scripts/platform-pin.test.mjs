import test from "node:test";
import { fileURLToPath } from "node:url";
import { assertConsumerPin } from "../shared/dust-wave-platform/packages/test-core/src/consumer-pin.js";

const root = fileURLToPath(new URL("../", import.meta.url));
test("uses the recorded immutable Platform commit and package versions", () => {
  assertConsumerPin({
    root,
    expectedCommit: "d8fdb413a260dc63e1158dffd100caad18ecc63a",
    packages: {
      "design-core": "0.4.0",
      "media-core": "0.7.1",
      "worker-core": "0.28.0",
      "test-core": "0.9.0",
      "admin-shell": "0.34.0",
      "site-shell": "0.11.0",
    },
    lockfiles: [
      {
        path: "package-lock.json",
        packages: {
          "shared/dust-wave-platform/packages/admin-shell": "0.34.0",
          "shared/dust-wave-platform/packages/worker-core": "0.28.0",
          "shared/dust-wave-platform/packages/site-shell": "0.11.0",
          "shared/dust-wave-platform/packages/test-core": "0.9.0",
        },
      },
    ],
  });
});
