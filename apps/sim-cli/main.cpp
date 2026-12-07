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
    if (flag != "--scenario" && flag != "--trace") {
        std::cerr << "Usage: ruscello-sim --status | (--scenario | --trace) < scenario.txt\n";
        return 2;
    }
    SimulationConfig config;
    int solids, steps, regions;
    if (!(std::cin >> config.width_m >> config.height_m >> config.nx >> config.ny
          >> config.fixed_dt_s >> solids >> steps >> regions) ||
        solids < 0 || steps < 0 || regions < 0) return 2;
    Simulation sim;
    if (sim.reset(config) != Status::ok) return 2;
    for (int i = 0; i < solids; ++i) {
        int x, y;
        if (!(std::cin >> x >> y) || sim.setSolid(x,y,true) != Status::ok) return 2;
    }
    int left, bottom, right, top;
    if (!(std::cin >> left >> bottom >> right >> top) ||
        sim.seed(left,bottom,right,top) != Status::ok) return 2;
    std::vector<Bounds2> bounds(static_cast<std::size_t>(regions));
    for (auto& b : bounds)
        if (!(std::cin >> b.min.x >> b.min.y >> b.max.x >> b.max.y)) return 2;
    std::vector<Real> peaks(bounds.size());
    std::vector<std::vector<Real>> trace;
    std::vector<Real> areas(bounds.size());
    Real physicsMs = 0;
    Real maxDivergence = 0;
    for (int i = 0; i < steps; ++i) {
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
        if (flag == "--trace") trace.push_back(areas);
    }
    std::cout << std::setprecision(16) << "{\"physicsMs\":" << physicsMs
              << ",\"timeSeconds\":" << sim.diagnostics().time_s
              << ",\"maxDivergence\":" << maxDivergence << ",\"peakAreas\":[";
    for (std::size_t i = 0; i < peaks.size(); ++i)
        std::cout << (i ? "," : "") << peaks[i];
    std::cout << "]";
    if (flag == "--trace") {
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
