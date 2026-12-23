#pragma once
#include "ruscello/types.hpp"
#include <algorithm>
#include <cmath>
#include <cstdint>

namespace ruscello::detail {

// Prescribed, zero-thickness horizontal barrier. It slides tangentially
// along a MAC v-face row with a deterministic triangular-wave trajectory.
struct MovingBarrier {
    std::uint32_t id{0};
    int row{0}, initial{0}, width{0}, travel{0}, phaseSteps{0}, left{0};
    Real interval{0};

    void update(Real time) {
        if (!width) return;
        const int period = 2 * travel;
        const auto step = static_cast<long long>(std::floor(time / interval + 1e-10));
        const int phase = int((step + phaseSteps) % period);
        const int offset = std::min(phase, period - phase);
        left = initial + offset;
    }

    bool blocks(int x, int y) const {
        return y == row && x >= left && x < left + width;
    }

    bool separates(Real ax, Real ay, Real bx, Real by) const {
        if (!width || (ay < row) == (by < row) || by == row) return false;
        const Real x = ax + (bx - ax) * (row - ay) / (by - ay);
        return x >= left && x < left + width;
    }
};

} // namespace ruscello::detail
