# Indice dei sorgenti

Per le responsabilità dei moduli consulta [la struttura della raccolta](architecture/repository.md).

## .github

- `.github/workflows/playable.yml`

## Radice

- `.gitignore`
- `.nvmrc`
- `AGENTS.md`
- `CHANGELOG.md`
- `CMakeLists.txt`
- `CMakePresets.json`
- `LICENSE_POLICY.md`
- `README.md`
- `THIRD_PARTY_NOTICES.md`
- `package-lock.json`
- `package.json`
- `tsconfig.json`

## apps

- `apps/web/index.html`
- `apps/web/public/icons/stream-192.png`
- `apps/web/public/icons/stream-512.png`
- `apps/web/public/manifest.webmanifest`
- `apps/web/public/wasm/README.md`
- `apps/web/service-worker.mjs`
- `apps/web/src/app/bootstrap.ts`
- `apps/web/src/app/collection.css`
- `apps/web/vite.config.ts`

## assets

- `assets/licenses/README.md`
- `assets/manifests/assets.json`
- `assets/source/ui/README.md`
- `assets/source/ui/stream_icon.py`

## benchmarks

- `benchmarks/README.md`

## cmake

- `cmake/CompilerOptions.cmake`

## docs

- `docs/DELIVERY_CHECKS.md`
- `docs/FILE_INDEX.md`
- `docs/IMPLEMENTATION_PLAN.md`
- `docs/PROGRESS.md`
- `docs/ROADMAP.md`
- `docs/STATUS.md`
- `docs/architecture/decisions/0001-core-and-web.md`
- `docs/architecture/dependencies.md`
- `docs/architecture/dependency-review.md`
- `docs/architecture/protocol.md`
- `docs/architecture/references.md`
- `docs/architecture/repository.md`
- `docs/art/style-guide.md`
- `docs/development/build.md`
- `docs/development/school-demo.md`
- `docs/education/reveal.md`
- `docs/game/design.md`
- `docs/game/marble-star-challenge.md`
- `docs/mathematics/boundary_conditions.md`
- `docs/mathematics/discretization.md`
- `docs/mathematics/excavation.md`
- `docs/mathematics/limitations.md`
- `docs/mathematics/linear_solvers.md`
- `docs/mathematics/model.md`
- `docs/mathematics/references.bib`
- `docs/mathematics/sliding-screen.md`
- `docs/mathematics/time_integration.md`
- `docs/mathematics/verification.md`
- `docs/verification/strategy.md`

## games/marble

- `games/marble/CMakeLists.txt`
- `games/marble/README.md`
- `games/marble/core/CMakeLists.txt`
- `games/marble/core/include/marble/marble.hpp`
- `games/marble/core/include/marble/marble_c.h`
- `games/marble/core/src/marble.cpp`
- `games/marble/core/src/marble_c.cpp`
- `games/marble/tests/CMakeLists.txt`
- `games/marble/tests/marble-functions.test.mjs`
- `games/marble/tests/test_marble.cpp`
- `games/marble/wasm/CMakeLists.txt`
- `games/marble/wasm/entry.cpp`
- `games/marble/web/engine.ts`
- `games/marble/web/functions.ts`
- `games/marble/web/levels.ts`
- `games/marble/web/main.ts`
- `games/marble/web/marble.css`
- `games/marble/web/rules.ts`

## games/ruscello

- `games/ruscello/CMakeLists.txt`
- `games/ruscello/README.md`
- `games/ruscello/bindings/c/CMakeLists.txt`
- `games/ruscello/bindings/c/include/ruscello_c.h`
- `games/ruscello/bindings/c/src/ruscello_c.cpp`
- `games/ruscello/bindings/tests/CMakeLists.txt`
- `games/ruscello/bindings/tests/test_c_api.c`
- `games/ruscello/bindings/typescript/engine.ts`
- `games/ruscello/bindings/typescript/wasm-types.ts`
- `games/ruscello/bindings/wasm/CMakeLists.txt`
- `games/ruscello/bindings/wasm/README.md`
- `games/ruscello/bindings/wasm/entry.cpp`
- `games/ruscello/content/levels/01-first-stream.json`
- `games/ruscello/content/levels/02-stone-switchback.json`
- `games/ruscello/content/levels/03-sliding-screen.json`
- `games/ruscello/content/locales/it.json`
- `games/ruscello/content/materials/water.json`
- `games/ruscello/core/CMakeLists.txt`
- `games/ruscello/core/include/ruscello/config.hpp`
- `games/ruscello/core/include/ruscello/simulation.hpp`
- `games/ruscello/core/include/ruscello/types.hpp`
- `games/ruscello/core/src/boundaries/README.md`
- `games/ruscello/core/src/boundaries/moving_barrier.hpp`
- `games/ruscello/core/src/fluid/simulation.cpp`
- `games/ruscello/core/src/foundation/config.cpp`
- `games/ruscello/core/src/grid/README.md`
- `games/ruscello/core/src/grid/mac_grid.cpp`
- `games/ruscello/core/src/grid/mac_grid.hpp`
- `games/ruscello/core/src/linear/README.md`
- `games/ruscello/core/src/linear/pressure_solver.cpp`
- `games/ruscello/core/src/linear/pressure_solver.hpp`
- `games/ruscello/core/src/operators/README.md`
- `games/ruscello/core/src/operators/discrete_operators.cpp`
- `games/ruscello/core/src/operators/discrete_operators.hpp`
- `games/ruscello/core/src/particles/README.md`
- `games/ruscello/core/src/particles/particle_transfer.cpp`
- `games/ruscello/core/src/particles/particle_transfer.hpp`
- `games/ruscello/core/tests/CMakeLists.txt`
- `games/ruscello/core/tests/test_contract.cpp`
- `games/ruscello/core/tests/test_numerical.cpp`
- `games/ruscello/schemas/level.schema.json`
- `games/ruscello/schemas/session-result.schema.json`
- `games/ruscello/sim-cli/CMakeLists.txt`
- `games/ruscello/sim-cli/main.cpp`
- `games/ruscello/tests/local-results.test.mjs`
- `games/ruscello/tests/scaffold.test.mjs`
- `games/ruscello/tests/team-session.test.mjs`
- `games/ruscello/tests/team-store.test.mjs`
- `games/ruscello/web/audio/audio.ts`
- `games/ruscello/web/game/campaign.ts`
- `games/ruscello/web/game/ids.ts`
- `games/ruscello/web/game/player.ts`
- `games/ruscello/web/game/session.ts`
- `games/ruscello/web/game/team-session.ts`
- `games/ruscello/web/input/commands.ts`
- `games/ruscello/web/main.ts`
- `games/ruscello/web/persistence/preferences.ts`
- `games/ruscello/web/persistence/results.ts`
- `games/ruscello/web/persistence/team-store.ts`
- `games/ruscello/web/rendering/artwork.ts`
- `games/ruscello/web/rendering/liquid.ts`
- `games/ruscello/web/rendering/renderer.ts`
- `games/ruscello/web/simulation/client.ts`
- `games/ruscello/web/simulation/physics.worker.ts`
- `games/ruscello/web/simulation/protocol.ts`
- `games/ruscello/web/ui/styles.css`
- `games/ruscello/web/ui/view.ts`

## shared

- `shared/catalog.ts`
- `shared/offline.ts`
- `shared/session.ts`

## tests

- `tests/contracts/collection-session.test.mjs`
- `tests/contracts/module-boundaries.test.mjs`
- `tests/contracts/offline.test.mjs`
- `tests/contracts/results-service.test.mjs`
- `tests/contracts/source-package.test.mjs`
- `tests/e2e/README.md`
- `tests/e2e/browser.mjs`
- `tests/e2e/marble.mjs`
- `tests/e2e/production.mjs`
- `tests/fixtures/README.md`
- `tests/fixtures/session-v1.json`
- `tests/fixtures/vertical-routes.mjs`
- `tests/integration/README.md`
- `tests/integration/level.mjs`
- `tests/integration/marble-wasm.mjs`

## tools

- `tools/build/copy_marble_wasm.py`
- `tools/build/copy_wasm.py`
- `tools/build/game.mjs`
- `tools/content/validate_content.py`
- `tools/package_source.py`
- `tools/requirements.txt`
- `tools/results/service.mjs`
