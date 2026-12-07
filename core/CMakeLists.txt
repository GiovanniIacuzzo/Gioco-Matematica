add_library(ruscello_core STATIC
  src/foundation/config.cpp
  src/fluid/simulation.cpp
  src/geometry/terrain.cpp
  src/grid/mac_grid.cpp
  src/operators/discrete_operators.cpp
  src/particles/particle_transfer.cpp
  src/free_surface/surface_reconstruction.cpp
  src/boundaries/boundary_conditions.cpp
  src/linear/pressure_solver.cpp
  src/time/time_stepper.cpp
  src/measurements/region_measurements.cpp
  src/diagnostics/numerical_diagnostics.cpp
)
target_include_directories(ruscello_core PUBLIC include)
target_link_libraries(ruscello_core PRIVATE ruscello_options)
if(RUSCELLO_ENABLE_EIGEN)
  target_link_libraries(ruscello_core PRIVATE Eigen3::Eigen)
endif()
