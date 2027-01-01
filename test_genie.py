import io,json,unittest
from genie import prepare,verify,request
class Contract(unittest.TestCase):
    def test_mock(self):
        for app in ('RouteLens','ArborLink','WattPlan'):
            p,f=prepare(dict(app=app,facts=['Annual estimate 45 kWh']),'en')
            def mock(req,timeout):
                self.assertEqual(req.full_url,'https://example.invalid/api/queries')
                self.assertEqual(req.get_method(),'POST')
                self.assertEqual(json.loads(req.data),p)
                self.assertEqual(req.get_header('Authorization'),'Bearer mock')
                return io.BytesIO(b'{"response":"[F1] Estimate 45 kWh"}')
            self.assertEqual(verify(request(p,'https://example.invalid','mock',mock),f)[0]['source'],f['F1'])
    def test_reject(self):
        for bad in ['[F7] claim','no citation','[F1] 100','',{}]:
            with self.assertRaises(ValueError):verify(bad,{'F1':'50'})
        for url in ['http://example.invalid','https://user@example.invalid','https://example.invalid/path']:
            with self.assertRaises(ValueError):request({},url,'mock')
if __name__=='__main__':unittest.main()

