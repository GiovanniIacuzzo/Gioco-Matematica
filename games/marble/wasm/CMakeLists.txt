add_executable(marble_wasm entry.cpp)
target_link_libraries(marble_wasm PRIVATE marble_core)
set_target_properties(marble_wasm PROPERTIES OUTPUT_NAME "marble" SUFFIX ".js")
target_link_options(marble_wasm PRIVATE
  "--no-entry" "-fexceptions" "-sMODULARIZE=1" "-sEXPORT_ES6=1" "-sENVIRONMENT=web,worker,node"
  "-sALLOW_MEMORY_GROWTH=1" "-sEXPORTED_RUNTIME_METHODS=['HEAPF64','HEAPU8']"
  "-sEXPORTED_FUNCTIONS=['_malloc','_free','_marble_create','_marble_destroy','_marble_step','_marble_state','_marble_relocate']")
