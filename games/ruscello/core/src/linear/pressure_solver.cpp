#include "pressure_solver.hpp"
#include "../operators/discrete_operators.hpp"
#include <algorithm>
#include <cmath>
#include <numeric>

namespace ruscello::detail {
namespace {
Real dot(const std::vector<Real>& a, const std::vector<Real>& b) {
    return std::inner_product(a.begin(), a.end(), b.begin(), Real(0));
}
}

bool project(MacGrid& g, Real dt, Real& maxDivergence) {
    auto& q = g.pressure;
    auto& r = g.residual;
    auto& d = g.direction;
    auto& ad = g.product;
    const auto rhs = [&](std::size_t i) {
        return g.wet[i] ? -divergence(g, int(i) % g.nx, int(i) / g.nx) / dt : 0;
    };
    std::fill(q.begin(), q.end(), 0);
    for (std::size_t i = 0; i < q.size(); ++i) r[i] = d[i] = rhs(i);
    Real norm = dot(r,r);
    if (!std::isfinite(norm)) return false;
    const Real tolerance = std::max(Real(1e-16), Real(1e-16) * norm);
    for (int iteration = 0; norm > tolerance && iteration < 600; ++iteration) {
        negativeLaplacian(g, d, ad);
        const Real curvature = dot(d,ad);
        if (!(curvature > 0) || !std::isfinite(curvature)) return false;
        const Real alpha = norm / curvature;
        for (std::size_t i = 0; i < q.size(); ++i) {
            q[i] += alpha * d[i];
            r[i] -= alpha * ad[i];
        }
        const Real next = dot(r,r);
        if (!std::isfinite(next)) return false;
        for (std::size_t i = 0; i < q.size(); ++i) d[i] = r[i] + (next / norm) * d[i];
        norm = next;
    }
    negativeLaplacian(g, q, ad);
    for (std::size_t i = 0; i < q.size(); ++i) r[i] = rhs(i) - ad[i];
    if (!(dot(r,r) <= tolerance)) return false;

    subtractGradient(g, dt);
    maxDivergence = 0;
    for (int y = 0; y < g.ny; ++y)
        for (int x = 0; x < g.nx; ++x)
            if (g.liquid(x,y))
                maxDivergence = std::max(maxDivergence, std::abs(divergence(g,x,y)));
    return true;
}
}
