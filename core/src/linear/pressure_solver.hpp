#pragma once
#include "../grid/mac_grid.hpp"

namespace ruscello::detail {
bool project(MacGrid& grid, Real dt, Real& maxDivergence);
}
