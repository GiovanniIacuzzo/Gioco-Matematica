#pragma once
#include "ruscello/types.hpp"
#include <algorithm>
#include <cmath>

namespace ruscello::detail {
struct SlidingScreen {
    int row{0}, initial{0}, width{0}, travel{0}, left{0};
    Real interval{0};

    void update(Real time) {
        if (!width) return;
        const Real period = 2.0 * travel;
        const Real offset = std::fmod(std::floor(time / interval + 1e-10), period);
        left = initial + int(std::min(offset, period - offset));
    }

    bool blocks(int x, int y) const { return y == row && x >= left && x < left + width; }

    bool separates(Real ax, Real ay, Real bx, Real by) const {
        if (!width || (ay < row) == (by < row) || by == row) return false;
        const Real x = ax + (bx - ax) * (row - ay) / (by - ay);
        return x >= left && x < left + width;
    }
};
}
