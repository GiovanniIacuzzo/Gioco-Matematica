add_executable(ruscello-core-tests test_contract.cpp)
target_link_libraries(ruscello-core-tests PRIVATE ruscello_core ruscello_options)
add_test(NAME core-contract COMMAND ruscello-core-tests)

add_executable(ruscello-numerical-tests test_numerical.cpp)
target_link_libraries(ruscello-numerical-tests PRIVATE ruscello_core ruscello_options)
add_test(NAME core-numerical COMMAND ruscello-numerical-tests)
