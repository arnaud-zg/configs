// How this repository releases the package: `pnpm release` opens the release PR, then publishes.
import { commitsVersioning, presets } from "@shiplane/changesets";
import { gitSourceControl } from "@shiplane/git";
import { gitHubActionsCiPipeline, gitHubCodeHost } from "@shiplane/github";
import { npmPackageRegistry } from "@shiplane/npm";
import { defineRelease, publishedPackage, releaseFlow } from "shiplane";

export default defineRelease({
  flow: releaseFlow({
    sourceControl: gitSourceControl(),
    codeHost: gitHubCodeHost(),
    ciPipeline: gitHubActionsCiPipeline(),
    versioning: commitsVersioning({ thanks: presets.none }),
  }),
  // The package is the repository root, tagged `v<version>` as before.
  units: ["."],
  tag: "single",
  modules: [publishedPackage({ packageRegistry: npmPackageRegistry() })],
});
