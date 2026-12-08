add_executable(ruscello_wasm entry.cpp)
target_link_libraries(ruscello_wasm PRIVATE ruscello_c)
set_target_properties(ruscello_wasm PROPERTIES OUTPUT_NAME "ruscello" SUFFIX ".js")
target_link_options(ruscello_wasm PRIVATE
  "--no-entry" "-fexceptions"
  "-sMODULARIZE=1" "-sEXPORT_ES6=1" "-sENVIRONMENT=web,worker,node"
  "-sALLOW_MEMORY_GROWTH=1"
  "-sEXPORTED_RUNTIME_METHODS=['HEAPU8','HEAPU32','HEAPF32']"
  "-sEXPORTED_FUNCTIONS=['_malloc','_free','_ruscello_api_version','_ruscello_create','_ruscello_destroy','_ruscello_reset','_ruscello_advance','_ruscello_time_seconds','_ruscello_solver_available','_ruscello_set_solid','_ruscello_seed','_ruscello_solids','_ruscello_liquid','_ruscello_area','_ruscello_max_divergence','_ruscello_marker_count','_ruscello_copy_markers','_ruscello_set_moving_barrier','_ruscello_moving_barrier_count','_ruscello_copy_moving_barriers','_ruscello_rms_speed','_ruscello_max_speed','_ruscello_set_diggable','_ruscello_excavate','_ruscello_geometry_revision']"
)
