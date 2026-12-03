#include "face.hpp"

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
  function("faceFlux", &face_flux);
}
