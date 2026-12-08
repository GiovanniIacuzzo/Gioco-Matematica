#include "ruscello/simulation.hpp"
#include <chrono>
#include <algorithm>
#include <vector>
#include <iomanip>
#include <iostream>
#include <string_view>

int main(int argc, char** argv) {
    using namespace ruscello;
    using Clock = std::chrono::steady_clock;
    const auto flag = argc == 2 ? std::string_view(argv[1]) : "";
    if (flag == "--status") {
        Simulation simulation;
        const auto status = simulation.reset({});
        if (status != Status::ok) return 1;
        std::cout << "{\"solverAvailable\":true,\"timeSeconds\":0}\n";
        return 0;
    }
    const bool live = flag == "--live";
    const bool campaign = flag == "--campaign" || live;
    if (flag != "--scenario" && flag != "--trace" && !campaign) {
        std::cerr << "Usage: ruscello-sim --status | (--scenario | --trace | --campaign | --live) < scenario.txt\n";
        return 2;
    }
    SimulationConfig config;
    int solids, diggable, steps, regions;
    if (!(std::cin >> config.width_m >> config.height_m >> config.nx >> config.ny
          >> config.fixed_dt_s >> solids >> diggable >> steps >> regions) ||
        solids < 0 || diggable < 0 || steps < 0 || regions < 0) { std::cerr << "Invalid scenario header\n"; return 2; }
    Simulation sim;
    if (sim.reset(config) != Status::ok) { std::cerr << "Invalid domain\n"; return 2; }
    for (int i = 0; i < solids; ++i) {
        int x, y;
        if (!(std::cin >> x >> y) || sim.setSolid(x,y,true) != Status::ok) { std::cerr << "Invalid fixed cell " << i << '\n'; return 2; }
    }
    for (int i = 0; i < diggable; ++i) {
        int x, y;
        if (!(std::cin >> x >> y) || sim.setDiggable(x,y) != Status::ok) { std::cerr << "Invalid soil cell " << i << '\n'; return 2; }
    }
    int left, bottom, right, top;
    if (!(std::cin >> left >> bottom >> right >> top) ||
        sim.seed(left,bottom,right,top) != Status::ok) { std::cerr << "Invalid initial water\n"; return 2; }
    const Real initialArea = sim.area({{0,0},{config.width_m,config.height_m}});
    if (campaign) {
        int barrierCount;
        if (!(std::cin >> barrierCount) || barrierCount < 0 || barrierCount > 8) return 2;
        for (int i = 0; i < barrierCount; ++i) {
            std::uint32_t id;
            int row, x, width, travel, phaseSteps;
            Real interval;
            if (!(std::cin >> id >> row >> x >> width >> travel >> interval >> phaseSteps) ||
                sim.setMovingBarrier(id,row,x,width,travel,interval,phaseSteps) != Status::ok) return 2;
        }
    }
    int editStep = -1;
    std::vector<std::uint32_t> edits;
    if (live) {
        std::size_t count;
        if (!(std::cin >> editStep >> count) || editStep < 0 || count > std::size_t(config.nx)*config.ny)
            return 2;
        for (std::size_t i = 0; i < count; ++i) {
            std::uint32_t cell;
            if (!(std::cin >> cell) || cell >= std::size_t(config.nx)*config.ny) return 2;
            edits.push_back(cell);
        }
    }
    std::vector<Bounds2> bounds(static_cast<std::size_t>(regions));
    for (auto& b : bounds)
        if (!(std::cin >> b.min.x >> b.min.y >> b.max.x >> b.max.y)) return 2;
    std::vector<Real> peaks(bounds.size());
    std::vector<std::vector<Real>> trace;
    std::vector<Real> areas(bounds.size());
    Real physicsMs = 0;
    Real maxDivergence = 0;
    for (int i = 0; i < steps; ++i) {
        if (i == editStep && sim.excavate(edits) != Status::ok) return 1;
        const auto start = Clock::now();
        if (const auto status = sim.advance(config.fixed_dt_s); status != Status::ok) {
            std::cerr << "Step " << i << " failed (" << int(status) << ")\n";
            return 1;
        }
        physicsMs += std::chrono::duration<Real,std::milli>(Clock::now()-start).count();
        maxDivergence = std::max(maxDivergence,sim.diagnostics().max_divergence_s_inv);
        for (std::size_t j = 0; j < bounds.size(); ++j) {
            areas[j] = sim.area(bounds[j]);
            peaks[j] = std::max(peaks[j],areas[j]);
        }
        if (campaign) {
            auto row = areas;
            row.push_back(sim.diagnostics().rms_speed_m_s);
            row.push_back(sim.diagnostics().max_speed_m_s);
            for (std::size_t j=0; j<sim.movingBarrierCount(); ++j) {
                const auto barrier = sim.movingBarrier(j);
                row.push_back(Real(barrier.id));
                row.push_back(Real(barrier.row));
                row.push_back(Real(barrier.left));
                row.push_back(Real(barrier.width));
            }
            trace.push_back(std::move(row));
            for (std::size_t j = 0; j < sim.markerCount(); ++j) {
                const auto p = sim.marker(j);
                if (!(p.x >= 0 && p.x < config.width_m && p.y >= 0 && p.y < config.height_m) ||
                    sim.solids()[std::size_t(p.y/config.height_m*config.ny)*config.nx +
                                 std::size_t(p.x/config.width_m*config.nx)]) {
                    std::cerr << "Marker in solid or outside domain at step " << i << '\n';
                    return 1;
                }
            }
        }
        if (flag == "--trace") trace.push_back(areas);
    }
    std::cout << std::setprecision(16) << "{\"initialArea\":" << initialArea
              << ",\"markerCount\":" << sim.markerCount()
              << ",\"physicsMs\":" << physicsMs
              << ",\"timeSeconds\":" << sim.diagnostics().time_s
              << ",\"maxDivergence\":" << maxDivergence << ",\"peakAreas\":[";
    for (std::size_t i = 0; i < peaks.size(); ++i)
        std::cout << (i ? "," : "") << peaks[i];
    std::cout << "]";
    if (flag == "--trace" || campaign) {
        std::cout << ",\"trace\":[";
        for (std::size_t i = 0; i < trace.size(); ++i) {
            std::cout << (i ? ",[" : "[");
            for (std::size_t j = 0; j < trace[i].size(); ++j)
                std::cout << (j ? "," : "") << trace[i][j];
            std::cout << "]";
        }
        std::cout << "]";
    }
    std::cout << "}\n";
}
