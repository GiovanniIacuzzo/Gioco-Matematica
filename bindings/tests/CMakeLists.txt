add_executable(ruscello-c-tests test_c_api.c)
set_target_properties(ruscello-c-tests PROPERTIES LINKER_LANGUAGE CXX)
target_link_libraries(ruscello-c-tests PRIVATE ruscello_c ruscello_options)
add_test(NAME c-api-contract COMMAND ruscello-c-tests)
