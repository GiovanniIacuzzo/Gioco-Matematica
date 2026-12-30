# Matematica in gioco

[Italiano](README.md) · **English**

[**Play in your browser**](https://giovanniiacuzzo.github.io/Gioco-Matematica/) · [15-minute lesson](#15-minute-lesson) · [Local setup](#local-setup) · [Report a problem](https://github.com/GiovanniIacuzzo/Gioco-Matematica/issues/new)

A marble rolls past the last star. Should you raise the whole ramp or change its slope?

**Matematica in gioco** (“Math at Play”) is a collection of three browser games about functions, interpolation and logical reasoning. Play solo, with family or in teams. Each attempt gives you a chance to make a prediction, test it and explain what you learned.

## Your first game

Open the games in a modern browser on a computer, tablet or phone. You need an internet connection the first time you play. No GitHub account or programming experience is required. **The game interface is in Italian.** This guide keeps the on-screen labels alongside their English meanings.

1. [Open the game](https://giovanniiacuzzo.github.io/Gioco-Matematica/) in a single tab. Enter a made-up team name, even if you are playing alone, and select **Inizia** (Start).
2. Select **Scegli il gioco** (Choose a game), then **Tutorial** under *Marble Star Challenge*. In *La prima rampa* (The first ramp), adjust the line and launch the marble.
3. Choose a level in **Esplora** (Explore). When your team is ready, select **Torneo a tempo** (Timed tournament). The clock starts when you confirm.

**For a lesson without internet access**, first open the game online on the device you plan to use. Let it load, then reload the page. Disconnect and try opening your chosen level in the same browser. Offline access depends on the browser retaining the game files. Avoid private browsing and bookmark the link.

## The games and the mathematics

### Marble Star Challenge

**Build a track from the graph of a function.** Collect stars and avoid obstacles. The marble can leave the track, so the path it follows may differ from the graph you draw.

For the line $y=mx+q$, increasing $q$ by one raises every point by one unit. Increasing $m$ by $0.1$ raises the track by $0.2$ at $x=2$ and by $0.8$ at $x=8$. If the first star is already within reach and the last one is too high, which change would you try?

### Curve Architect

**Choose the points the track must pass through.** These points are called *nodes*. Interpolation builds a curve through them. The challenge is to collect the stars while making each node count.

Given $n$ nodes with distinct horizontal coordinates, exactly one polynomial of degree at most $n-1$ passes through them all. Moving a node can change the graph far away. With **straight segments**, only adjacent segments change. A **natural cubic spline** joins cubic pieces while keeping the first two derivatives continuous.

*Keep the nodes fixed.* Compare all three methods in the third tutorial level, *Cambio di passo*. Which track oscillates most near the edges? Does adding a point always help?

### Scacco Tattico

**Solve a chess position.** Select a piece and its destination or drag it to the target square. Early combinations teach you to win material. In the last tournament puzzle, enter the opponent’s replies too, then select **Esegui piano** (Run plan).

The mathematics lies in reasoning by cases. To prove a forced mate in two, find a first move such that **for every** legal defence **there is** a reply that delivers mate. The reply can differ from one branch to another. The game asks you to enter one sequence. Can you explain the alternatives too?

## 15-minute lesson

For a final-year secondary school class, a single computer and projector will do. Open *La prima rampa* and ask students to work in pairs.

| Time | Activity |
|---|---|
| 0–3 min | Launch the marble. Ask each pair to find the first missed star and note whether the marble passes above or below it. |
| 3–8 min | One partner suggests changing $m$ or $q$. The other sketches the new line before the launch. Then swap roles. |
| 8–12 min | Test two suggestions on screen. Compare the height of the line with the height of the marble at the same horizontal position. |
| 12–15 min | Ask how to tilt the line while keeping it through $(x_0,y_0)$. Check the relation $q=y_0-mx_0$ together. |

## Team tournament

Before creating teams, open **Codice e durata** (Code and duration). Use the same code, such as `SFIDA`, and time limit on every device. The code selects the challenges. Each device keeps its own results.

| Time per game | Maximum playing time for all three games, excluding breaks |
|---|---|
| 5 min | 15 min |
| **8 min** (default) | **24 min** |
| 10 min | 30 min |

The `main` branch has **five challenges per game**. The [public demo](https://giovanniiacuzzo.github.io/Gioco-Matematica/) is updated separately. Before comparing teams, check **Come si gioca** (How to play) on each device to make sure the challenge counts match.

- One clock covers all five challenges in a game. You can switch challenges and retry. Closing the page does not pause the clock.
- Each challenge counts your best score, up to 100 points. Unattempted challenges count as zero. The final score out of 100 is the mean of all 15 scores, rounded to one decimal place. Practice scores are excluded.
- Submission is final. **Cambia squadra** (Switch team) and **Concludi sessione** (End session) also close an active game. [Tournament rules and checks in Italian](docs/torneo.md).

<details><summary><strong>Save, export and recover results</strong></summary>

The demo stores data in the browser. Before clearing site data or changing computers, use **Scarica risultato** (Download result) to save the team’s JSON file. For a spreadsheet, use **Gestisci postazione → Esporta punteggi** (Manage station → Export scores) on each device and collect the CSV files.

To restore a team on an available device, select **Gestisci postazione → Apri una sessione** (Manage station → Open a session) and choose the team JSON. The full browser archive uses a different format. If the page freezes, select **Ripristina → Ricarica la squadra attuale** (Recover → Reload current team). You may lose the attempt in progress.

When you run `npm run dev:game`, the local service also writes `results/<sessionId>.json` and keeps the previous revision in `results/.previous/`. The final score is in `result.score100`. Keep team data out of Git.

</details>

## Local setup

To play on another computer, just open [the demo](https://giovanniiacuzzo.github.io/Gioco-Matematica/). Follow the instructions below to run the code from `main`, edit the games or save results to disk.

### 1. Prepare your computer

These commands use the macOS or Linux terminal. On Windows, use [Ubuntu on WSL](https://learn.microsoft.com/en-us/windows/wsl/install) and run every step inside Ubuntu.

You will need [Git](https://git-scm.com/downloads), [Python 3](https://www.python.org/downloads/), [CMake](https://cmake.org/download/) 3.24 or later, a C++20 compiler, Make and [nvm](https://github.com/nvm-sh/nvm#installing-and-updating) to install the project's Node.js version. Reopen the terminal after installing nvm.

- **macOS** — Run `xcode-select --install` for Apple's command line tools, including Git, Make and Clang. Install CMake as well and check that `cmake --version` works in the terminal.
- **Ubuntu 24.04 / WSL** — Run `sudo apt update && sudo apt install -y git python3 cmake build-essential curl` for the base tools. Install nvm separately.

### 2. Get the project

```bash
cd "$HOME"
git clone https://github.com/GiovanniIacuzzo/Gioco-Matematica.git
cd Gioco-Matematica
```

Alternatively, [download the source ZIP](https://github.com/GiovanniIacuzzo/Gioco-Matematica/archive/refs/heads/main.zip). In that case, skip the three commands above, extract the archive and open a terminal in the folder containing `package.json`. The ZIP contains source code that needs building. Double-clicking `index.html` alone will not start the game.

### 3. Install the project tools

Run these commands once. Emscripten compiles Marble’s C++ engine to WebAssembly for the browser. If you already have `$HOME/emsdk`, skip the `git clone` line below.

```bash
nvm install
nvm use
npm ci
git clone --branch 4.0.10 --depth 1 https://github.com/emscripten-core/emsdk.git "$HOME/emsdk"
"$HOME/emsdk/emsdk" install 4.0.10
"$HOME/emsdk/emsdk" activate 4.0.10
```

### 4. Start the games

Run the following block from the project folder the first time and whenever you reopen the terminal. If you used Git, return to that folder with `cd "$HOME/Gioco-Matematica"`.

```bash
source "$HOME/emsdk/emsdk_env.sh"
nvm use
npm run doctor
npm run dev:game
```

Open [http://127.0.0.1:5173/](http://127.0.0.1:5173/) on the same computer. Leave the terminal open while playing. Press **Ctrl+C** in the terminal to stop the service.

**If startup fails**, check the output of `npm run doctor`. If `emcmake` is missing, check the path to `emsdk_env.sh`. If you are not running Node 24, run `nvm install` and `nvm use` in the project folder. If port 5173 is busy, stop the previous game server.

## About the author

I’m **Giovanni Giuseppe Iacuzzo**, a PhD student in Mathematical and Artificial Intelligence at Kore University of Enna, Italy. My work focuses on mathematical modelling and optimisation. I designed and developed *Matematica in gioco* for university outreach sessions with students in their final year of secondary school.

I wanted students looking at a formula to have a reason to ask, “What happens if I change this value?” When a marble misses a star by a fraction, the question comes naturally. My favourite moment is just before the second launch, when the team has to agree on what to change and why.

[GitHub](https://github.com/GiovanniIacuzzo) · [ORCID](https://orcid.org/0009-0006-9560-1563) · [giovanni.iacuzzo@unikore.it](mailto:giovanni.iacuzzo@unikore.it)

## Feedback and contributions

**Found a problem?** [Open a GitHub issue](https://github.com/GiovanniIacuzzo/Gioco-Matematica/issues/new) or [email me](mailto:giovanni.iacuzzo@unikore.it). Include the game, level, device, browser, steps to reproduce, what you expected and what happened. For tournaments, include the code and time limit. Remove student information from screenshots.

**Want to contribute a fix?** [Fork the repository](https://github.com/GiovanniIacuzzo/Gioco-Matematica/fork), clone your fork and create a branch with `git switch -c fix/short-description`. After setting up the tools, run these checks from the project root.

```bash
npm run build:wasm
npm test
npm run build
```

Push your branch to your fork and [open a pull request](https://github.com/GiovanniIacuzzo/Gioco-Matematica/compare) against `main`. Describe the problem, your change and how you tested it. For teaching-related changes, include what you observed during play.

### Code guide

| Area | Start here |
|---|---|
| Interface and shared services | [Menu and startup](apps/web/src/app/bootstrap.ts) · [Architecture](docs/architecture/repository.md) |
| Games | [Marble and physics engine](games/marble/README.md) · [Interpolation](games/interpolation/web/math.ts) · [Chess](games/chess/README.md) |
| Tournaments and deployment | [Rounds and scores](shared/cup.ts) · [Challenge selection](shared/sprint.ts) · [GitHub Pages](.github/workflows/torneo-pages.yml) |

## License

Copyright © 2026 Giovanni Giuseppe Iacuzzo.

The original code, documentation and artwork of *Matematica in gioco* are available under the [MIT License](LICENSE). You may use, modify and redistribute the project, including commercially. Keep the copyright notice and license text in copies or substantial portions you distribute.

[Third-party components](THIRD_PARTY_NOTICES.md) retain their respective licenses.

## Google sign-in edition

The Pages demo and Google sign-in builds are separate. See [local checks](docs/google.md) for the Google build. Export previous results before upgrading. Existing matches are not imported automatically.
