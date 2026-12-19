import test from "node:test";
import { fileURLToPath } from "node:url";
import { assertConsumerPin } from "../shared/dust-wave-platform/packages/test-core/src/consumer-pin.js";

const root = fileURLToPath(new URL("../", import.meta.url));
test("uses the recorded immutable Platform commit and package versions", () => {
  assertConsumerPin({
    root,
    expectedCommit: "abdff82bf5fea872cd8e249a5ca01e8e12b6cc56",
    packages: {
      "design-core": "0.3.1",
      "media-core": "0.7.1",
      "worker-core": "0.23.0",
      "test-core": "0.9.0",
      "admin-shell": "0.24.0",
      "site-shell": "0.10.1",
    },
    lockfiles: [
      {
        path: "package-lock.json",
        packages: {
          "shared/dust-wave-platform/packages/admin-shell": "0.24.0",
          "shared/dust-wave-platform/packages/worker-core": "0.23.0",
          "shared/dust-wave-platform/packages/site-shell": "0.10.1",
          "shared/dust-wave-platform/packages/test-core": "0.9.0",
        },
      },
    ],
  });
});
