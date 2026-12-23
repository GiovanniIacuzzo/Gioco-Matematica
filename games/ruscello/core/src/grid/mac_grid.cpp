#include "mac_grid.hpp"
#include <algorithm>

namespace ruscello::detail {
Faces::Faces(int w, int h, Real ox, Real oy)
    : width(w), height(h), offsetX(ox), offsetY(oy),
      value(std::size_t(w * h)), previous(value.size()), weight(value.size()),
      blocked(value.size()), active(value.size()) {}

MacGrid::MacGrid(const SimulationConfig& c)
    : nx(int(c.nx)), ny(int(c.ny)), hx(c.width_m / nx), hy(c.height_m / ny),
      u(nx + 1, ny, 0, 0.5), v(nx, ny + 1, 0.5, 0),
      solid(std::size_t(nx * ny)), wet(solid.size()), pressure(solid.size()),
      residual(solid.size()), direction(solid.size()), product(solid.size()) {}

int MacGrid::cell(int x, int y) const {
    return x >= 0 && y >= 0 && x < nx && y < ny ? y * nx + x : -1;
}

bool MacGrid::wall(int x, int y) const {
    const int i = cell(x, y);
    return i < 0 || solid[std::size_t(i)] != 0;
}

bool MacGrid::liquid(int x, int y) const {
    const int i = cell(x, y);
    return i >= 0 && wet[std::size_t(i)] != 0;
}

bool MacGrid::barrierBlocks(int x, int y) const {
    return std::any_of(movingBarriers.begin(),movingBarriers.end(),
                       [=](const auto& barrier) { return barrier.blocks(x,y); });
}

bool MacGrid::barrierSeparates(Real ax, Real ay, Real bx, Real by) const {
    return std::any_of(movingBarriers.begin(),movingBarriers.end(),
                       [=](const auto& barrier) { return barrier.separates(ax,ay,bx,by); });
}

bool MacGrid::updateBarriers(Real time) {
    bool changed = false;
    for (auto& barrier : movingBarriers) {
        const int before = barrier.left;
        barrier.update(time);
        changed |= before != barrier.left;
    }
    return changed;
}

void MacGrid::classifyFaces() {
    for (int y = 0; y < ny; ++y) {
        for (int x = 0; x <= nx; ++x) {
            const auto i = u.index(x, y);
            u.blocked[i] = wall(x - 1, y) || wall(x, y);
            u.active[i] = !u.blocked[i] && (liquid(x - 1, y) || liquid(x, y));
        }
    }
    for (int y = 0; y <= ny; ++y) {
        for (int x = 0; x < nx; ++x) {
            const auto i = v.index(x, y);
            v.blocked[i] = wall(x, y - 1) || wall(x, y) || barrierBlocks(x,y);
            v.active[i] = !v.blocked[i] && (liquid(x, y - 1) || liquid(x, y));
        }
    }
}
}
