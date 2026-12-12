from unittest import mock

from django.core.cache import cache
from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

from company.models import Company
from efrontend import search
from efrontend.models import Brand, Category, Product


def _make_catalog(test):
    test.company = Company.objects.create(name='Eon Test', slug='eon-test')
    test.cat = Category.objects.create(name='Network Cameras', slug='network-cameras', company=test.company)
    test.brand = Brand.objects.create(name='Dahua', slug='dahua', company=test.company)
    common = dict(company=test.company, brand=test.brand, category=test.cat, price=100, stock=5)
    test.exact = Product.objects.create(name='DH-IPC-HFW2431S', slug='dh-ipc-hfw2431s', **common)
    test.longer = Product.objects.create(name='DH-IPC-HFW2431S Pro Kit', slug='dh-ipc-hfw2431s-pro', **common)
    test.other = Product.objects.create(name='Hikvision NVR 8 Channel', slug='nvr-8', company=test.company,
                                        brand_name='Hikvision', price=200, stock=5)
    test.hidden = Product.objects.create(name='DH-IPC-HFW2431S Old', slug='old', is_active=False, **common)


@override_settings(REST_FRAMEWORK={'DEFAULT_THROTTLE_RATES': {'search': '1000/minute'}})
class DatabaseSearchTests(APITestCase):
    """Without TYPESENSE_API_KEY the endpoint searches the database."""

    def setUp(self):
        cache.clear()
        _make_catalog(self)
        self.url = reverse('product-search')
        env = mock.patch.dict('os.environ', {'TYPESENSE_API_KEY': ''})
        env.start()
        self.addCleanup(env.stop)

    def test_exact_name_ranks_first_and_hidden_excluded(self):
        res = self.client.get(self.url, {'q': 'dh-ipc-hfw2431s'})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['engine'], 'database')
        names = [r['name'] for r in res.data['results']]
        self.assertEqual(names, ['DH-IPC-HFW2431S', 'DH-IPC-HFW2431S Pro Kit'])
        self.assertEqual(res.data['results'][0]['slug'], 'dh-ipc-hfw2431s')

    def test_every_word_must_match(self):
        res = self.client.get(self.url, {'q': 'hikvision 8 channel'})
        self.assertEqual([r['name'] for r in res.data['results']], ['Hikvision NVR 8 Channel'])
        res = self.client.get(self.url, {'q': 'hikvision camera-xyz'})
        self.assertEqual(res.data['found'], 0)

    def test_brand_and_empty_query(self):
        res = self.client.get(self.url, {'q': 'dahua'})
        self.assertEqual(res.data['found'], 2)
        res = self.client.get(self.url, {'q': '   '})
        self.assertEqual(res.data['results'], [])

    def test_limit_is_capped(self):
        res = self.client.get(self.url, {'q': 'dh', 'limit': 'abc'})
        self.assertEqual(res.status_code, 200)
        res = self.client.get(self.url, {'q': 'dh', 'limit': 1})
        self.assertEqual(len(res.data['results']), 1)
        self.assertEqual(res.data['found'], 2)


class TypesenseSearchTests(TestCase):
    def setUp(self):
        _make_catalog(self)
        env = mock.patch.dict('os.environ', {'TYPESENSE_API_KEY': 'test-key', 'TYPESENSE_HOST': 'ts'})
        env.start()
        self.addCleanup(env.stop)

    def test_document_shape(self):
        doc = search.product_document(self.exact)
        self.assertEqual(doc['id'], str(self.exact.id))
        self.assertEqual(doc['brand'], 'Dahua')
        self.assertEqual(doc['category'], 'Network Cameras')
        self.assertTrue(doc['visible'])
        self.assertFalse(search.product_document(self.hidden)['visible'])
        self.assertEqual(search.product_document(self.other)['brand'], 'Hikvision')

    @mock.patch('efrontend.search.requests.get')
    def test_typesense_query_is_exact_and_scoped(self, get):
        get.return_value.json.return_value = {
            'found': 1, 'search_time_ms': 1,
            'hits': [{'document': search.product_document(self.exact),
                      'highlights': [{'field': 'name', 'snippet': '<mark>DH-IPC-HFW2431S</mark>'}]}],
        }
        data = search.search_products('DH-IPC-HFW2431S', self.company)
        self.assertEqual(data['engine'], 'typesense')
        self.assertEqual(data['results'][0]['slug'], 'dh-ipc-hfw2431s')
        params = get.call_args.kwargs['params']
        self.assertEqual(params['drop_tokens_threshold'], 0)
        self.assertIn(str(self.company.id), params['filter_by'])
        self.assertIn('visible:=true', params['filter_by'])
        self.assertEqual(get.call_args.kwargs['headers']['X-TYPESENSE-API-KEY'], 'test-key')

    @mock.patch('efrontend.search.requests.get', side_effect=OSError('down'))
    def test_falls_back_to_database_when_server_down(self, _get):
        data = search.search_products('hikvision', self.company)
        self.assertEqual(data['engine'], 'database')
        self.assertEqual(data['found'], 1)

    def test_saving_product_upserts_and_delete_removes(self):
        with mock.patch('efrontend.search.index_products') as index, \
                mock.patch('efrontend.search.remove_product') as remove:
            with self.captureOnCommitCallbacks(execute=True):
                self.exact.name = 'DH-IPC-HFW2431S-V2'
                self.exact.save()
            self.assertEqual(index.call_args.args[0][0].name, 'DH-IPC-HFW2431S-V2')
            pk = self.other.pk
            with self.captureOnCommitCallbacks(execute=True):
                self.other.delete()
            remove.assert_called_once_with(pk)


class ContentVersionTests(TestCase):
    def setUp(self):
        from django.core.cache import cache
        from rest_framework.test import APIClient
        from account.models import MyUser
        from company.models import Company
        cache.clear()
        self.client = APIClient()
        self.company = Company.objects.create(name='Eon', slug='eon')
        self.admin = MyUser.objects.create_user(email='a@x.com', name='a', password='password123',
                                                role='company_admin', company=self.company)
        self.customer = MyUser.objects.create_user(email='c@x.com', name='c', password='password123',
                                                   role='customer', company=self.company)

    def version(self):
        r = self.client.get('/api/store/content-version/')
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r['Cache-Control'], 'no-store')
        return r.data['version']

    def test_changes_when_content_changes(self):
        from efrontend.models import Brand
        v1 = self.version()
        self.assertEqual(self.version(), v1)  # stable while nothing changes
        Brand.objects.create(company=self.company, name='Dahua', slug='dahua')  # any source
        v2 = self.version()
        self.assertNotEqual(v2, v1)
        # an admin's successful write to a content API starts a new version; failures and logs do not
        from django.http import HttpResponse
        from django.test import RequestFactory
        from efrontend.content_version import ContentVersionMiddleware
        def run(path, user, status=200, method='post'):
            request = getattr(RequestFactory(), method)(path)
            request.user = user
            ContentVersionMiddleware(lambda r: HttpResponse(status=status))(request)
        run('/api/admin/about-page/', self.admin)
        v_admin = self.version()
        self.assertNotEqual(v_admin, v2)
        run('/api/admin/about-page/', self.admin, status=400)
        run('/api/admin/activity/', self.admin)
        run('/api/admin/about-page/', self.customer)
        run('/api/admin/about-page/', self.admin, method='get')
        self.assertEqual(self.version(), v_admin)
        # a visitor's write (e.g. activity log) does not change it
        self.client.force_authenticate(self.customer)
        v3 = self.version()
        self.client.post('/api/admin/activity/', {'action': 'view', 'path': '/'}, format='json')
        self.assertEqual(self.version(), v3)


class TypedTextTests(TestCase):
    def test_long_text_is_kept_as_typed(self):
        from eadmin.serializers import AdminProductSerializer
        from efrontend.text_fields import TypedTextField
        field = AdminProductSerializer().fields['description']
        self.assertIsInstance(field, TypedTextField)
        typed = '\n\n\tIndented first line\r\nsecond   line with  spaces\n\n\n\nafter three blank lines\t \n\n'
        self.assertEqual(field.run_validation(typed),
                         '\tIndented first line\nsecond   line with  spaces\n\n\n\nafter three blank lines')
        # short one-line fields (names) are still trimmed
        self.assertEqual(AdminProductSerializer().fields['name'].run_validation('  Camera  '), 'Camera')


class SitemapTests(TestCase):
    def test_lists_catalog_and_admin_built_pages(self):
        from efrontend.models import HomePageContent
        company = Company.objects.create(name='Eon', slug='eon')
        brand = Brand.objects.create(company=company, name='Dahua', slug='dahua')
        cat = Category.objects.create(company=company, name='CCTV', slug='cctv')
        Product.objects.create(company=company, name='Cam', slug='cam-1', brand=brand, category=cat, price=1)
        Product.objects.create(company=company, name='Old', slug='old-1', brand=brand, category=cat, price=1, is_active=False)
        HomePageContent.objects.update_or_create(company=company, defaults={
            'services_nav_pages': [{'slug': 'value-added-distribution', 'title': 'VAD'}],
            'corporate_nav_pages': [{'slug': 'about-us', 'title': 'About'}, {'slug': 'career', 'title': 'Career'}],
            'services_items': [{'id': 'micro-repair', 'title': 'Repair'}],
        })
        cache.clear()
        xml = self.client.get('/api/store/sitemap.xml').content.decode()
        for path in ('/product/cam-1', '/category/cctv', '/brand/dahua', '/services/value-added-distribution',
                     '/corporate/career', '/service-center/micro-repair', '/about'):
            self.assertIn(f'{path}</loc>', xml)
        self.assertNotIn('/product/old-1', xml)
        self.assertNotIn('/corporate/about-us', xml)


class CorporateImageSaveTests(APITestCase):
    """An image uploaded in the admin's About editor must reach the public About page data."""

    def test_saved_about_images_are_public(self):
        from django.contrib.auth import get_user_model
        company = Company.objects.create(name='Eon', slug='eon')
        admin = get_user_model().objects.create_user(
            email='admin@test.local', name='Admin', password='x-Strong-1', company=company, is_admin=True, is_staff=True)
        self.client.force_authenticate(admin)
        pages = [{'slug': 'about-us', 'title': 'About Us', 'template': 'about', 'hero_image': '/media/uploads/hero.jpg',
                  'about_data': {'intro_image': '/media/uploads/front.jpg', 'intro_secondary_image': '/media/uploads/back.jpg'}}]
        res = self.client.put('/api/admin/home-content/', {'corporate_nav_pages': pages}, format='json')
        self.assertEqual(res.status_code, 200, res.content)
        cache.clear()
        public = self.client.get('/api/store/home-content/', HTTP_HOST='localhost').json()
        public = public[0] if isinstance(public, list) else public
        about = next(p for p in public['corporate_nav_pages'] if p['slug'] == 'about-us')
        self.assertEqual(about['about_data']['intro_image'], '/media/uploads/front.jpg')
        self.assertEqual(about['hero_image'], '/media/uploads/hero.jpg')
