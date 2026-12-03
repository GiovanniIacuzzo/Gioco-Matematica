import { spawnSync } from "node:child_process";

for (const [command, args] of [
  ["cmake", ["-S", "engine", "-B", "build/native", "-DCMAKE_BUILD_TYPE=Release"]],
  ["cmake", ["--build", "build/native", "--config", "Release"]],
  ["ctest", ["--test-dir", "build/native", "-C", "Release", "--output-on-failure"]]
]) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}
