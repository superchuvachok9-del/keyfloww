import unittest


class DevlinkRunnerSmokeTests(unittest.TestCase):
    def test_python_unittest_runner_executes_tests(self):
        self.assertEqual(2 + 2, 4)

    def test_runner_uses_standard_library_test_framework(self):
        self.assertTrue(issubclass(DevlinkRunnerSmokeTests, unittest.TestCase))


if __name__ == "__main__":
    unittest.main()
