#pragma once
#include "ruscello/config.hpp"
#include <memory>
#include <span>

namespace ruscello {
struct Diagnostics {
    Real time_s{0.0};
    std::uint64_t completed_steps{0};
    bool solver_available{false};
    Real max_divergence_s_inv{0.0};
    Real rms_speed_m_s{0.0}, max_speed_m_s{0.0};
};

struct MovingBarrierState {
    std::uint32_t id{0};
    std::int32_t row{0}, left{0}, width{0};
};

class Simulation final {
public:
    Simulation() noexcept;
    ~Simulation();
    [[nodiscard]] Status reset(const SimulationConfig& config) noexcept;
    [[nodiscard]] Status setSolid(int col, int row, bool solid) noexcept;
    [[nodiscard]] Status setDiggable(int col, int row) noexcept;
    [[nodiscard]] Status excavate(std::span<const std::uint32_t> cells) noexcept;
    [[nodiscard]] std::uint32_t geometryRevision() const noexcept;
    [[nodiscard]] Status setMovingBarrier(std::uint32_t id, int row, int left, int width,
                                          int travel, Real interval, int phaseSteps) noexcept;
    [[nodiscard]] std::size_t movingBarrierCount() const noexcept;
    [[nodiscard]] MovingBarrierState movingBarrier(std::size_t index) const noexcept;
    [[nodiscard]] Status seed(int left, int bottom, int right, int top) noexcept;
    [[nodiscard]] Status advance(Real requested_dt_s) noexcept;
    [[nodiscard]] const Diagnostics& diagnostics() const noexcept { return diagnostics_; }
    [[nodiscard]] std::span<const unsigned char> solids() const noexcept;
    [[nodiscard]] std::span<const unsigned char> liquid() const noexcept;
    [[nodiscard]] Real area(Bounds2 bounds) const noexcept;
    [[nodiscard]] Vec2 marker(std::size_t i) const noexcept;
    [[nodiscard]] std::size_t markerCount() const noexcept;

private:
    struct State;
    std::unique_ptr<State> state_;
    Diagnostics diagnostics_{};
};
}
