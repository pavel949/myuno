"""Coverage/concurrency contract for the unchanged property-search scenario matrix."""
import asyncio
import importlib.util
from pathlib import Path
import sys
import unittest

module_path = Path(__file__).with_name('unified-property-search-ui.py')
spec = importlib.util.spec_from_file_location('unified_property_search_ui', module_path)
module = importlib.util.module_from_spec(spec)
original_argv = sys.argv[:]
try:
    sys.argv = [str(module_path), '/tmp/browser/unified-property-search-matrix-contract']
    spec.loader.exec_module(module)
finally:
    sys.argv = original_argv


class MatrixContract(unittest.IsolatedAsyncioTestCase):
    async def test_all_original_cases_run_once_in_order_with_two_context_limit(self):
        active, peak = 0, 0
        seen = []
        async def run(language, width):
            nonlocal active, peak
            active += 1
            peak = max(peak, active)
            seen.append((language, width))
            try:
                await asyncio.sleep(0.001)
                return (language, width)
            finally:
                active -= 1
        expected = [(language, width) for language in ['ru', 'en'] for width in [375, 390, 430, 1280]]
        self.assertEqual(await module.run_matrix(run), expected)
        self.assertCountEqual(seen, expected)
        self.assertEqual(len(seen), 8)
        self.assertEqual(peak, 2)
        self.assertEqual(active, 0)

    async def test_case_failure_is_propagated(self):
        async def run(language, width):
            if language == 'ru' and width == 390:
                raise RuntimeError('Synthetic case failure')
            await asyncio.sleep(0)
            return (language, width)
        with self.assertRaisesRegex(RuntimeError, 'Synthetic case failure'):
            await module.run_matrix(run)


if __name__ == '__main__':
    unittest.main()
