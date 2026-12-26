import test from "node:test";
import { fileURLToPath } from "node:url";
import { assertConsumerPin } from "../shared/dust-wave-platform/packages/test-core/src/consumer-pin.js";

const root = fileURLToPath(new URL("../", import.meta.url));
test("uses the recorded immutable Platform commit and package versions", () => {
  assertConsumerPin({
    root,
    expectedCommit: "77a4158af5990b30915a1561403800d47c891979",
    packages: {
      "design-core": "0.4.0",
      "media-core": "0.7.1",
      "worker-core": "0.24.0",
      "test-core": "0.9.0",
      "admin-shell": "0.27.0",
      "site-shell": "0.11.0",
    },
    lockfiles: [
      {
        path: "package-lock.json",
        packages: {
          "shared/dust-wave-platform/packages/admin-shell": "0.27.0",
          "shared/dust-wave-platform/packages/worker-core": "0.24.0",
          "shared/dust-wave-platform/packages/site-shell": "0.11.0",
          "shared/dust-wave-platform/packages/test-core": "0.9.0",
        },
      },
    ],
  });
});
