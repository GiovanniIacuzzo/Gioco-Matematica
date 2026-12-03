#pragma once

#include "boundary.hpp"

#include <array>
#include <cstddef>
#include <vector>

namespace ruscello {
struct Water {
  double h{};
  double hu{};
  double hv{};
};

struct GridSpec {
  std::size_t cols{};
  std::size_t rows{};
  double dx{};
  double dy{};
  double manning{};
  bool periodic_x{};
  bool periodic_y{};
};

class Grid {
public:
  Grid(GridSpec spec, std::vector<double> bed, std::vector<Water> initial);
  void set_boundary(Side side, Boundary boundary);
  void set_face_opening(std::size_t cell, bool east, double fraction);
  double step(double upper_dt_s, double cfl = .35);
  void advance_to(double target_s);
  [[nodiscard]] double time() const { return time_s_; }
  [[nodiscard]] double volume() const;
  [[nodiscard]] double boundary_volume() const { return boundary_volume_m3_; }
  [[nodiscard]] const std::vector<Water> &water() const { return water_; }

private:
  struct Slope {
    double surface{};
    double u{};
    double v{};
  };

  void slopes(const std::vector<Water> &water, bool east);
  double derivative(const std::vector<Water> &water);
  double boundary_rate(std::size_t cell, Water w, bool east, bool lower, bool accumulate);
  void friction(std::vector<Water> &water, double dt) const;
  double stable_dt(const std::vector<Water> &water, double cfl) const;
  GridSpec spec_;
  std::array<Boundary, 4> boundaries_{};
  std::vector<double> bed_, east_, south_;
  std::vector<Water> water_, initial_stage_, stage_, rhs_;
  std::vector<Slope> slopes_;
  double time_s_{};
  double boundary_volume_m3_{};
};
} // namespace ruscello
