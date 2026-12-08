#include "mac_grid.hpp"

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
            v.blocked[i] = wall(x, y - 1) || wall(x, y) || screen.blocks(x,y);
            v.active[i] = !v.blocked[i] && (liquid(x, y - 1) || liquid(x, y));
        }
    }
}
}
