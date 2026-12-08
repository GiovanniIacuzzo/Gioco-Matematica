# Indice dei file tracciati

## Raccolta e Marble Star Challenge

- `apps/web/src/app/bootstrap.ts`, `catalog.ts`, `session.ts` — menu, registro
  giochi e sessione condivisa.
- `games/marble/core/` — fisica C++20 standalone e API C.
- `games/marble/wasm/` — target ES module Wasm, separato da Ruscello.
- `games/marble/web/` — livelli, parser/campionatore, regole, wrapper Wasm,
  renderer e controlli specifici.
- `games/marble/tests/` — verifiche numeriche e percorsi nativi.
- `docs/game/marble-star-challenge.md` — modello, sintassi, soluzioni e limiti.
- `tests/integration/marble-wasm.mjs`, `tests/e2e/marble.mjs` — confronto
  core nativo/Wasm e partita browser.

La [revisione delle dipendenze](architecture/dependency-review.md) descrive i percorsi attivi.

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

- `apps/sim-cli/CMakeLists.txt`
- `apps/sim-cli/main.cpp`
- `apps/web/index.html`
- `apps/web/public/icons/stream-192.png`
- `apps/web/public/icons/stream-512.png`
- `apps/web/public/manifest.webmanifest`
- `apps/web/public/wasm/README.md`
- `apps/web/service-worker.mjs`
- `apps/web/src/app/main.ts`
- `apps/web/src/audio/audio.ts`
- `apps/web/src/game/campaign.ts`
- `apps/web/src/game/ids.ts`
- `apps/web/src/game/player.ts`
- `apps/web/src/game/session.ts`
- `apps/web/src/game/team-session.ts`
- `apps/web/src/input/commands.ts`
- `apps/web/src/persistence/preferences.ts`
- `apps/web/src/persistence/results.ts`
- `apps/web/src/persistence/team-store.ts`
- `apps/web/src/platform/offline.ts`
- `apps/web/src/rendering/artwork.ts`
- `apps/web/src/rendering/liquid.ts`
- `apps/web/src/rendering/renderer.ts`
- `apps/web/src/simulation/client.ts`
- `apps/web/src/simulation/physics.worker.ts`
- `apps/web/src/simulation/protocol.ts`
- `apps/web/src/ui/styles.css`
- `apps/web/src/ui/view.ts`
- `apps/web/vite.config.ts`

## assets

- `assets/licenses/README.md`
- `assets/manifests/assets.json`
- `assets/source/ui/README.md`
- `assets/source/ui/stream_icon.py`

## benchmarks

- `benchmarks/README.md`

## bindings

- `bindings/c/CMakeLists.txt`
- `bindings/c/include/ruscello_c.h`
- `bindings/c/src/ruscello_c.cpp`
- `bindings/tests/CMakeLists.txt`
- `bindings/tests/test_c_api.c`
- `bindings/typescript/engine.ts`
- `bindings/typescript/wasm-types.ts`
- `bindings/wasm/CMakeLists.txt`
- `bindings/wasm/README.md`
- `bindings/wasm/entry.cpp`

## cmake

- `cmake/CompilerOptions.cmake`

## content

- `content/levels/01-first-stream.json`
- `content/levels/02-stone-switchback.json`
- `content/levels/03-sliding-screen.json`
- `content/locales/it.json`
- `content/materials/water.json`

## core

- `core/CMakeLists.txt`
- `core/include/ruscello/config.hpp`
- `core/include/ruscello/simulation.hpp`
- `core/include/ruscello/types.hpp`
- `core/src/boundaries/README.md`
- `core/src/boundaries/moving_barrier.hpp`
- `core/src/fluid/simulation.cpp`
- `core/src/foundation/config.cpp`
- `core/src/grid/README.md`
- `core/src/grid/mac_grid.cpp`
- `core/src/grid/mac_grid.hpp`
- `core/src/linear/README.md`
- `core/src/linear/pressure_solver.cpp`
- `core/src/linear/pressure_solver.hpp`
- `core/src/operators/README.md`
- `core/src/operators/discrete_operators.cpp`
- `core/src/operators/discrete_operators.hpp`
- `core/src/particles/README.md`
- `core/src/particles/particle_transfer.cpp`
- `core/src/particles/particle_transfer.hpp`
- `core/tests/CMakeLists.txt`
- `core/tests/test_contract.cpp`
- `core/tests/test_numerical.cpp`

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

## schemas

- `schemas/level.schema.json`
- `schemas/session-result.schema.json`

## tests

- `tests/contracts/local-results.test.mjs`
- `tests/contracts/offline.test.mjs`
- `tests/contracts/results-service.test.mjs`
- `tests/contracts/scaffold.test.mjs`
- `tests/contracts/source-package.test.mjs`
- `tests/contracts/team-session.test.mjs`
- `tests/contracts/team-store.test.mjs`
- `tests/e2e/README.md`
- `tests/e2e/browser.mjs`
- `tests/e2e/production.mjs`
- `tests/fixtures/README.md`
- `tests/fixtures/vertical-routes.mjs`
- `tests/fixtures/session-v1.json` (synthetic only)
- `tests/integration/README.md`
- `tests/integration/level.mjs`

## tools

- `tools/build/copy_wasm.py`
- `tools/build/game.mjs`
- `tools/results/service.mjs`
- `tools/content/validate_content.py`
- `tools/package_source.py`
- `tools/requirements.txt`
