#pragma once
#include "ruscello/config.hpp"
#include "../boundaries/moving_barrier.hpp"
#include <cstddef>
#include <vector>

namespace ruscello::detail {
struct Faces {
    int width, height;
    Real offsetX, offsetY;
    std::vector<Real> value, previous, weight;
    std::vector<unsigned char> blocked, active;

    Faces(int width, int height, Real offsetX, Real offsetY);
    std::size_t index(int x, int y) const { return std::size_t(y * width + x); }
};

struct MacGrid {
    int nx, ny;
    Real hx, hy;
    Faces u, v;
    std::vector<MovingBarrier> movingBarriers;
    std::vector<unsigned char> solid, wet;
    std::vector<Real> pressure, residual, direction, product;

    explicit MacGrid(const SimulationConfig& config);
    int cell(int x, int y) const;
    bool wall(int x, int y) const;
    bool liquid(int x, int y) const;
    bool barrierBlocks(int x, int y) const;
    bool barrierSeparates(Real ax, Real ay, Real bx, Real by) const;
    bool updateBarriers(Real time);
    void classifyFaces();
};
}
