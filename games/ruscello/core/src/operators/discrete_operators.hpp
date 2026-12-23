#pragma once
#include "../grid/mac_grid.hpp"

namespace ruscello::detail {
Real divergence(const MacGrid& grid, int x, int y);
void negativeLaplacian(const MacGrid& grid, const std::vector<Real>& q,
                       std::vector<Real>& result);
void subtractGradient(MacGrid& grid, Real dt);
}
