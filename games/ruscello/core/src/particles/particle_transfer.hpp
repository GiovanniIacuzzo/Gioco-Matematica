#pragma once
#include "../grid/mac_grid.hpp"

namespace ruscello::detail {
struct Particle { Vec2 position, velocity; };
void deposit(MacGrid& grid, const std::vector<Particle>& particles, Vec2 impulse);
void transport(const MacGrid& grid, std::vector<Particle>& particles, Real dt);
}
