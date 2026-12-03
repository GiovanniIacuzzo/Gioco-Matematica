#pragma once

namespace ruscello {
enum class BoundaryKind { wall, free_outflow, discharge, weir, gate };
enum class Side { west, east, north, south };
struct Boundary {
  BoundaryKind kind{BoundaryKind::wall};
  double discharge_m2_s{};
  double crest_m{};
  double opening_m{};
  double tailwater_m{};
  double coefficient{1.};
};

double outward_discharge(const Boundary &boundary, double depth_m, double bed_m,
                         double normal_velocity_m_s);
} // namespace ruscello
