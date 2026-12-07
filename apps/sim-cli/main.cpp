#include "ruscello/simulation.hpp"
#include <iostream>
#include <string_view>
int main(int argc, char** argv) {
    if (argc != 2 || std::string_view(argv[1]) != "--status") {
        std::cerr << "Usage: ruscello-sim --status\nNo fluid solver is implemented yet.\n";
        return 2;
    }
    ruscello::Simulation sim;
    if (sim.reset({}) != ruscello::Status::ok) return 1;
    std::cout << "{\"version\":\"0.0.1-scaffold\",\"solverAvailable\":false,\"timeSeconds\":0}\n";
    return 0;
}
