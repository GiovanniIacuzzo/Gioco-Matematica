add_executable(ruscello-core-tests test_contract.cpp)
target_link_libraries(ruscello-core-tests PRIVATE ruscello_core ruscello_options)
add_test(NAME core-contract COMMAND ruscello-core-tests)
