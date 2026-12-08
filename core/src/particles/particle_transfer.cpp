#include "particle_transfer.hpp"
#include <algorithm>
#include <cmath>

namespace ruscello::detail {
namespace {
template<class Visit>
void stencil(const MacGrid& g, const Faces& f, Vec2 p, Visit visit) {
    const Real x = p.x / g.hx - f.offsetX;
    const Real y = p.y / g.hy - f.offsetY;
    const int left = int(std::floor(x)), bottom = int(std::floor(y));
    for (int j = bottom; j <= bottom + 1; ++j)
        for (int i = left; i <= left + 1; ++i)
            if (i >= 0 && j >= 0 && i < f.width && j < f.height &&
                !g.screen.separates(p.x / g.hx, p.y / g.hy, i+f.offsetX, j+f.offsetY))
                visit(f.index(i,j), (1-std::abs(x-i)) * (1-std::abs(y-j)));
}

void scatter(const MacGrid& g, Faces& f, const std::vector<Particle>& particles,
             Real Vec2::*component, Real impulse) {
    std::fill(f.value.begin(), f.value.end(), 0);
    std::fill(f.weight.begin(), f.weight.end(), 0);
    for (const auto& p : particles) {
        stencil(g,f,p.position,[&](std::size_t i, Real w) {
            if (!f.active[i]) return;
            f.value[i] += w * (p.velocity.*component);
            f.weight[i] += w;
        });
    }
    for (std::size_t i = 0; i < f.value.size(); ++i) {
        f.previous[i] = f.weight[i] > 0 ? f.value[i] / f.weight[i] : 0;
        f.value[i] = f.active[i] ? f.previous[i] + impulse : 0;
    }
}

struct Sample { Real pic, flip; };
Sample gather(const MacGrid& g, const Faces& f, Vec2 p) {
    Real value = 0, delta = 0, weight = 0;
    stencil(g,f,p,[&](std::size_t i, Real w) {
        if (!f.active[i] && !f.blocked[i]) return;
        value += w * f.value[i];
        delta += w * (f.value[i] - f.previous[i]);
        weight += w;
    });
    return weight > 0 ? Sample{value/weight, delta/weight} : Sample{};
}
}

void deposit(MacGrid& g, const std::vector<Particle>& particles, Vec2 impulse) {
    scatter(g,g.u,particles,&Vec2::x,impulse.x);
    scatter(g,g.v,particles,&Vec2::y,impulse.y);
}

void transport(const MacGrid& g, std::vector<Particle>& particles, Real dt) {
    for (auto& p : particles) {
        const auto u = gather(g,g.u,p.position);
        const auto v = gather(g,g.v,p.position);
        p.velocity = {0.1*u.pic + 0.9*(p.velocity.x+u.flip),
                      0.1*v.pic + 0.9*(p.velocity.y+v.flip)};
        const Real x = p.position.x + dt*u.pic;
        const Real y = p.position.y + dt*v.pic;
        int col = int(std::floor(p.position.x/g.hx));
        const int row = int(std::floor(p.position.y/g.hy));
        const int targetCol = int(std::floor(x/g.hx));
        if (g.wall(targetCol,row)) {
            p.position.x = x < p.position.x ? (col + 1e-6)*g.hx : (col + 1 - 1e-6)*g.hx;
            p.velocity.x = 0;
        } else {
            p.position.x = x;
            col = targetCol;
        }
        const int targetRow = int(std::floor(y/g.hy));
        if (g.wall(col,targetRow) || (row != targetRow && g.screen.blocks(col,std::max(row,targetRow)))) {
            p.position.y = y < p.position.y ? (row + 1e-6)*g.hy : (row + 1 - 1e-6)*g.hy;
            p.velocity.y = 0;
        } else {
            p.position.y = y;
        }
    }
}
}
