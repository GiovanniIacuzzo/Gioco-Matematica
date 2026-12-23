#pragma once
#include <cstdint>
#include <cstddef>
#include <vector>

namespace marble {
struct Vec2 { double x{}, y{}; };
struct Segment { Vec2 a,b; };
struct State { Vec2 position, velocity; double time{}; bool running{true}; bool lost{}; std::vector<bool> stars; };
struct Config { double width{10}, height{10}, radius{0.16}; Vec2 gravity{0,-9.81}; double restitution{0.5}, friction{0.04}; double fixedDt{1.0/240.0}; };
class Simulation {
 public:
  Simulation(Config config, Vec2 start, std::vector<Segment> curves, std::vector<Vec2> stars, std::vector<Segment> hazards={}, Vec2 initialVelocity={});
  bool step(std::uint32_t count=1);
  bool relocate(Vec2 point, Vec2 velocity);
  const State& state() const { return state_; }
 private:
  void integrate(double dt);
  Config config_; State state_; std::vector<Segment> curves_, hazards_; std::vector<Vec2> starPositions_; double quietTime_{};
  std::vector<Segment> collisionSegments_;
  std::vector<std::vector<std::uint32_t>> segmentBins_;
  std::vector<std::uint32_t> binMarks_;
  std::uint32_t markGeneration_{};
};
}
