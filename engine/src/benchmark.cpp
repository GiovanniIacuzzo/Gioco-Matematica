#include "grid.hpp"

#include <chrono>
#include <cmath>
#include <iomanip>
#include <iostream>

using ruscello::Grid;
using ruscello::Water;

int main() {
  constexpr std::size_t cols = 128, rows = 64, steps = 400;
  constexpr double dx = 4. / cols, dy = 2. / rows;
  std::vector<double> bed(cols * rows);
  std::vector<Water> water(cols * rows);
  for (std::size_t i = 0; i < bed.size(); ++i) {
    const double x = (i % cols + .5) * dx, y = (i / cols + .5) * dy;
    bed[i] = .08 * std::pow(y - 1., 2);
    water[i] = {.15 + .35 * std::exp(-std::pow(x - .5, 2) / .2) - bed[i], 0., 0.};
  }
  Grid simulation({cols, rows, dx, dy, .025}, bed, water);
  const auto initial_volume = simulation.volume();
  simulation.advance_to(.2);
  const auto begin = std::chrono::steady_clock::now();
  for (std::size_t i = 0; i < steps; ++i)
    simulation.step(.025);
  const double wall_s =
      std::chrono::duration<double>(std::chrono::steady_clock::now() - begin).count();
  std::cout << std::fixed << std::setprecision(3) << "Griglia " << cols << " × " << rows
            << " · " << 1000 * wall_s / steps << " ms/passo · " << steps / wall_s
            << " passi/s · " << steps * cols * rows / wall_s << " celle/s\n"
            << std::scientific << "Residuo di massa " << simulation.volume() - initial_volume
            << " m³\n";
}
