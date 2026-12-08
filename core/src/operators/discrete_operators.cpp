#include "discrete_operators.hpp"
#include <algorithm>

namespace ruscello::detail {
Real divergence(const MacGrid& g, int x, int y) {
    return (g.u.value[g.u.index(x+1,y)] - g.u.value[g.u.index(x,y)]) / g.hx
         + (g.v.value[g.v.index(x,y+1)] - g.v.value[g.v.index(x,y)]) / g.hy;
}

void negativeLaplacian(const MacGrid& g, const std::vector<Real>& q,
                       std::vector<Real>& result) {
    const Real wx = 1 / (g.hx * g.hx);
    const Real wy = 1 / (g.hy * g.hy);
    std::fill(result.begin(), result.end(), 0);
    for (int y = 0; y < g.ny; ++y) {
        for (int x = 0; x < g.nx; ++x) {
            if (!g.liquid(x,y)) continue;
            const auto i = std::size_t(g.cell(x,y));
            const auto flux = [&](int a, int b, Real w) {
                if (g.wall(a,b)) return Real(0);
                return w * (q[i] - (g.liquid(a,b) ? q[std::size_t(g.cell(a,b))] : 0));
            };
            result[i] = flux(x-1,y,wx) + flux(x+1,y,wx)
                      + (g.screen.blocks(x,y) ? 0 : flux(x,y-1,wy))
                      + (g.screen.blocks(x,y+1) ? 0 : flux(x,y+1,wy));
        }
    }
}

void subtractGradient(MacGrid& g, Real dt) {
    const auto q = [&](int x, int y) {
        return g.liquid(x,y) ? g.pressure[std::size_t(g.cell(x,y))] : 0;
    };
    for (int y = 0; y < g.ny; ++y)
        for (int x = 1; x < g.nx; ++x)
            if (g.u.active[g.u.index(x,y)])
                g.u.value[g.u.index(x,y)] -= dt * (q(x,y) - q(x-1,y)) / g.hx;
    for (int y = 1; y < g.ny; ++y)
        for (int x = 0; x < g.nx; ++x)
            if (g.v.active[g.v.index(x,y)])
                g.v.value[g.v.index(x,y)] -= dt * (q(x,y) - q(x,y-1)) / g.hy;
}
}
