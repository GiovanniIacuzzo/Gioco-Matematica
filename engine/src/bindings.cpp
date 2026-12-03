#include "face.hpp"
#include "grid.hpp"

#include <emscripten/bind.h>

using namespace emscripten;
using namespace ruscello;

EMSCRIPTEN_BINDINGS(hydraulic_face) {
  value_object<Cell>("Cell")
      .field("depth", &Cell::depth)
      .field("normal", &Cell::normal)
      .field("tangent", &Cell::tangent)
      .field("bed", &Cell::bed);
  value_object<FaceFlux>("FaceFlux")
      .field("mass", &FaceFlux::mass)
      .field("normalLeft", &FaceFlux::normal_left)
      .field("normalRight", &FaceFlux::normal_right)
      .field("tangent", &FaceFlux::tangent);
  value_object<Water>("Water")
      .field("h", &Water::h)
      .field("hu", &Water::hu)
      .field("hv", &Water::hv);
  value_object<GridSpec>("GridSpec")
      .field("cols", &GridSpec::cols)
      .field("rows", &GridSpec::rows)
      .field("dx", &GridSpec::dx)
      .field("dy", &GridSpec::dy)
      .field("manning", &GridSpec::manning)
      .field("periodicX", &GridSpec::periodic_x)
      .field("periodicY", &GridSpec::periodic_y);
  register_vector<double>("Bed");
  register_vector<Water>("WaterState");
  enum_<Side>("Side")
      .value("west", Side::west)
      .value("east", Side::east)
      .value("north", Side::north)
      .value("south", Side::south);
  enum_<BoundaryKind>("BoundaryKind")
      .value("wall", BoundaryKind::wall)
      .value("freeOutflow", BoundaryKind::free_outflow)
      .value("discharge", BoundaryKind::discharge)
      .value("weir", BoundaryKind::weir)
      .value("gate", BoundaryKind::gate);
  value_object<Boundary>("Boundary")
      .field("kind", &Boundary::kind)
      .field("dischargeM2s", &Boundary::discharge_m2_s)
      .field("crestM", &Boundary::crest_m)
      .field("openingM", &Boundary::opening_m)
      .field("tailwaterM", &Boundary::tailwater_m)
      .field("coefficient", &Boundary::coefficient);
  class_<Grid>("Grid")
      .constructor<GridSpec, std::vector<double>, std::vector<Water>>()
      .function("advanceTo", &Grid::advance_to)
      .function("volume", &Grid::volume)
      .function("time", &Grid::time)
      .function("setFaceOpening", &Grid::set_face_opening)
      .function("setBoundary", &Grid::set_boundary)
      .function("boundaryVolume", &Grid::boundary_volume);
  function("faceFlux", &face_flux);
}
