"""CMS admin check (ADR-0014) over verified loopback REST/PostgreSQL. No cloud input."""
import unittest
import test_backend as backend
from test_backend import sql, quote

class CmsTests(unittest.TestCase):
    setUpClass = backend.BackendTests.__dict__['setUpClass']
    setUp = backend.BackendTests.setUp
    tearDown = backend.BackendTests.tearDown
    request = backend.BackendTests.request

    def access(self, token=None):
        code, result = self.request('rpc/cms_access', {}, token)
        return code, result

    def test_only_rows_the_owner_adds_make_an_admin(self):
        self.assertEqual(self.access(self.token_a), (200, {'status': 'ok', 'admin': False}))
        sql('insert into pickleup_private.content_admins(user_id,note) values(' + quote(self.a) + ',' + quote('test') + ');')
        self.assertEqual(self.access(self.token_a), (200, {'status': 'ok', 'admin': True}))
        self.assertEqual(self.access(self.token_b), (200, {'status': 'ok', 'admin': False}))

    def test_anonymous_and_direct_access_are_refused(self):
        code, result = self.access()
        self.assertIn(code, (401, 403))
        self.assertEqual(result['code'], '42501')
        # The private schema is not exposed over REST at all; the public schema has no such table.
        for token in (None, self.token_a):
            code, _ = self.request('content_admins', token=token)
            self.assertIn(code, (401, 403, 404))

if __name__ == '__main__':
    unittest.main()
