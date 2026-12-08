#include "ruscello/simulation.hpp"
#include "../src/linear/pressure_solver.hpp"
#include "../src/operators/discrete_operators.hpp"
#include "../src/particles/particle_transfer.hpp"
#include <algorithm>
#include <cmath>
#include <iostream>

#define CHECK(expr) do { if (!(expr)) { std::cerr << "Failed: " #expr << '\n'; return 1; } } while (false)

int main() {
    using namespace ruscello;
    using namespace ruscello::detail;
    const auto operatorError = [](unsigned n) {
        const SimulationConfig c{1, 1, n, n, 1.0/120};
        MacGrid grid(c);
        std::fill(grid.wet.begin(),grid.wet.end(),1);
        std::vector<Real> values(grid.wet.size()), computed(values.size());
        for (int y = 0; y < grid.ny; ++y)
            for (int x = 0; x < grid.nx; ++x)
                values[std::size_t(grid.cell(x,y))] = std::sin((x+0.5)*grid.hx) * std::sin((y+0.5)*grid.hy);
        negativeLaplacian(grid,values,computed);
        Real error = 0;
        for (int y = 1; y < grid.ny-1; ++y)
            for (int x = 1; x < grid.nx-1; ++x) {
                const auto i = std::size_t(grid.cell(x,y));
                error = std::max(error,std::abs(computed[i]-2*values[i]));
            }
        return error;
    };
    const Real ratio = operatorError(32)/operatorError(64);
    CHECK(ratio > 3.8 && ratio < 4.2);
    std::cout << "Interior Laplacian refinement ratio: " << ratio << '\n';

    SimulationConfig config{8, 3, 32, 24, 1.0/120};
    MacGrid g(config);
    std::fill(g.wet.begin(),g.wet.end(),1);
    g.classifyFaces();
    for (int y = 0; y < g.ny; ++y)
        for (int x = 1; x < g.nx; ++x)
            g.u.value[g.u.index(x,y)] = 2*x*g.hx;
    for (int y = 1; y < g.ny; ++y)
        for (int x = 0; x < g.nx; ++x)
            g.v.value[g.v.index(x,y)] = -3*y*g.hy;
    CHECK(std::abs(divergence(g,4,4)+1) < 1e-12);
    Real post = 0;
    CHECK(project(g,config.fixed_dt_s,post));
    CHECK(post < 1e-5);
    std::cout << "Closed anisotropic projection max divergence: " << post << '\n';

    Simulation sim;
    CHECK(sim.reset(config) == Status::ok);
    CHECK(sim.seed(0,0,32,8) == Status::ok);
    const auto first = sim.marker(0);
    for (int i = 0; i < 60; ++i) CHECK(sim.advance(config.fixed_dt_s) == Status::ok);
    for (std::size_t i = 0; i < sim.markerCount(); ++i) {
        const auto p = sim.marker(i);
        const Real x = (Real((i/4)%32) + (i%2 ? 0.75 : 0.25))*g.hx;
        const Real y = (Real(i/128) + (i%4 >= 2 ? 0.75 : 0.25))*g.hy;
        CHECK(std::hypot(p.x-x,p.y-y) < 1e-7);
    }
    CHECK(sim.diagnostics().max_divergence_s_inv < 1e-7);
    std::cout << "Hydrostatic first marker displacement: "
              << std::hypot(sim.marker(0).x-first.x,sim.marker(0).y-first.y) << '\n';

    CHECK(sim.reset(config) == Status::ok);
    CHECK(sim.seed(0,0,8,16) == Status::ok);
    for (int x = 12; x < 20; ++x) CHECK(sim.setSolid(x,0,true) == Status::ok);
    const Bounds2 domain{{0,0},{8,3}};
    const auto initial = sim.area(domain);
    Real maxDivergence = 0;
    for (int step = 0; step < 300; ++step) {
        CHECK(sim.advance(config.fixed_dt_s) == Status::ok);
        CHECK(sim.area(domain) == initial);
        maxDivergence = std::max(maxDivergence,sim.diagnostics().max_divergence_s_inv);
        for (std::size_t i = 0; i < sim.markerCount(); ++i) {
            const auto p = sim.marker(i);
            CHECK(!g.wall(int(p.x/g.hx),int(p.y/g.hy)));
            CHECK(!sim.solids()[std::size_t(g.cell(int(p.x/g.hx),int(p.y/g.hy)))]);
        }
    }
    CHECK(sim.area({{2,0},{8,3}}) > initial/4);
    CHECK(maxDivergence < 1e-4);
    std::cout << "Dam release: area " << initial << ", max divergence " << maxDivergence << '\n';
    for (unsigned scale : {1u, 2u}) {
        SimulationConfig channel{8, 3, 32*scale, 24*scale, 1.0/(120*scale)};
        CHECK(sim.reset(channel) == Status::ok);
        // Same physical opening (0.125 m) represented by one or two cell rows.
        for (int y = int(scale); y < int(channel.ny); ++y)
            CHECK(sim.setSolid(int(8*scale),y,true) == Status::ok);
        CHECK(sim.seed(0,0,int(8*scale),int(16*scale)) == Status::ok);
        const auto initialArea = sim.area(domain);
        for (unsigned step = 0; step < 360*scale; ++step) {
            CHECK(sim.advance(channel.fixed_dt_s) == Status::ok);
            CHECK(sim.area(domain) == initialArea);
            for (std::size_t i = 0; i < sim.markerCount(); ++i) {
                const auto p = sim.marker(i);
                CHECK(p.x >= 0 && p.x < channel.width_m && p.y >= 0 && p.y < channel.height_m);
                const auto x = std::size_t(p.x / (channel.width_m/channel.nx));
                const auto y = std::size_t(p.y / (channel.height_m/channel.ny));
                CHECK(x < channel.nx && y < channel.ny);
                CHECK(!sim.solids()[y*channel.nx+x]);
            }
        }
        const auto received = sim.area({{2.25,0},{8,3}});
        CHECK(received > 0);
        const Real occupied = Real(std::count(sim.liquid().begin(),sim.liquid().end(),1))
                              * (channel.width_m/channel.nx) * (channel.height_m/channel.ny);
        std::cout << "Channel (" << scale << " cell rows): received " << received
                  << " m2, weighted total " << initialArea << " m2, occupied "
                  << occupied << " m2\n";
    }

    for (unsigned subdivision : {1u, 2u}) {
        auto obstacle = config;
        obstacle.fixed_dt_s /= subdivision;
        CHECK(sim.reset(obstacle) == Status::ok);
        for (int x = 10; x < 14; ++x)
            for (int y = 0; y < 5; ++y)
                CHECK(sim.setSolid(x,y,true) == Status::ok);
        CHECK(sim.seed(0,0,8,16) == Status::ok);
        const auto initialArea = sim.area(domain);
        for (unsigned step = 0; step < 360*subdivision; ++step) {
            CHECK(sim.advance(obstacle.fixed_dt_s) == Status::ok);
            CHECK(sim.area(domain) == initialArea);
            for (std::size_t i = 0; i < sim.markerCount(); ++i) {
                const auto p = sim.marker(i);
                CHECK(p.x >= 0 && p.x < config.width_m && p.y >= 0 && p.y < config.height_m);
                CHECK(!sim.solids()[std::size_t(p.y/g.hy)*config.nx + std::size_t(p.x/g.hx)]);
            }
        }
        const Real passed = sim.area({{3.5,0},{8,3}});
        CHECK(passed > 0);
        std::cout << "Obstacle (dt / " << subdivision << "): received "
                  << passed << " m2, weighted total " << initialArea << " m2\n";
    }

    {
        MacGrid plate({2,2,16,16,1.0/120});
        plate.movingBarriers = {{1,8,4,8,2,0,4,0.15}, {2,5,2,2,1,1,1,0.10}};
        std::fill(plate.wet.begin(),plate.wet.end(),1);
        plate.classifyFaces();
        std::vector<Particle> parcels{{{.82,1.001},{0,-1}}, {{1.02,1.16},{0,-1}}};
        deposit(plate,parcels,{0,-.08});
        Real deviation = 0;
        CHECK(project(plate,1.0/120,deviation));
        CHECK(deviation < 1e-6);
        for (int x=4; x<12; ++x) CHECK(plate.v.value[plate.v.index(x,8)] == 0);
        // Force a transport-stage approach from above. The boundary cannot be crossed.
        for (auto& v : plate.v.value) v = -1;
        transport(plate,parcels,1.0/120);
        CHECK(parcels.size() == 2);
        CHECK(parcels[0].position.y >= 1);
        CHECK(parcels[0].velocity.y == 0);
        CHECK(plate.updateBarriers(.30));
        plate.classifyFaces();
        CHECK(plate.movingBarriers[0].left == 6);
        CHECK(!plate.v.blocked[plate.v.index(4,8)]);
        CHECK(plate.v.blocked[plate.v.index(13,8)]);
        CHECK(plate.v.blocked[plate.v.index(2,5)]);
        CHECK(plate.v.blocked[plate.v.index(3,5)]);
        CHECK(plate.updateBarriers(.60));
        CHECK(plate.movingBarriers[0].left == 4);
    }

    auto extreme = config;
    extreme.fixed_dt_s = 0.1;
    extreme.gravity_m_s2 = {10000,0};
    CHECK(sim.reset(extreme) == Status::ok);
    CHECK(sim.seed(5,5,8,8) == Status::ok);
    const auto beforeRejectedStep = sim.marker(0);
    CHECK(sim.advance(0.1) == Status::transport_limit);
    CHECK(sim.diagnostics().time_s == 0);
    CHECK(sim.diagnostics().completed_steps == 0);
    CHECK(sim.marker(0).x == beforeRejectedStep.x && sim.marker(0).y == beforeRejectedStep.y);
    CHECK(sim.advance(0.001) == Status::ok);
    return 0;
}
