import ast
from pathlib import Path
import unittest
import numpy as np

tree=ast.parse(Path(__file__).with_name('analyze-ending-audio.py').read_text())
function=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='match')
ns={'np':np,'sr':48000}
exec(compile(ast.Module(body=[function],type_ignores=[]),'actual-analysis-match','exec'),ns)

class MatchTests(unittest.TestCase):
    def test_signal_surrounded_by_silence(self):
        ns['template']=np.random.default_rng(3).normal(size=4000)
        x=np.concatenate((np.zeros(12345),ns['template']*.2,np.zeros(50000)))
        result=ns['match'](x)
        self.assertEqual(result['start_sample'],12345)
        self.assertAlmostEqual(result['normalized_correlation'],1)
        self.assertAlmostEqual(result['fitted_gain'],.2)
    def test_zero_signal_is_not_a_match(self):
        ns['template']=np.ones(40)
        self.assertIsNone(ns['match'](np.zeros(10000)))
    def test_missing_template_not_perfect_match(self):
        rng=np.random.default_rng(8)
        ns['template']=rng.normal(size=1000)
        result=ns['match'](rng.normal(size=4000))
        self.assertLess(result['normalized_correlation'],.2)

unittest.main()
