#pragma once

namespace ruscello {
inline constexpr double gravity_m_s2 = 9.81;
inline constexpr double dry_depth_m = 1e-10;

struct Cell {
  double depth;   // m
  double normal;  // m²/s
  double tangent; // m²/s
  double bed;     // m
};

struct FaceFlux {
  double mass;
  double normal_left;
  double normal_right;
  double tangent;
};

FaceFlux face_flux(Cell left, Cell right, double open_fraction);
} // namespace ruscello
