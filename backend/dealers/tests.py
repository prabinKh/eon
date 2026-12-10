import shutil
import tempfile

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APITestCase

from account.models import MyUser
from company.models import Company
from efrontend.models import Product

from .models import CustomerQuery, DealerProfile

PRIVATE = tempfile.mkdtemp()


@override_settings(PRIVATE_MEDIA_ROOT=PRIVATE,
                   CACHES={'default': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache'}})
class DealerSystemTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(PRIVATE, ignore_errors=True)

    def setUp(self):
        self.company = Company.objects.create(name='Eon', slug='eon')
        mk = lambda email, role, **kw: MyUser.objects.create_user(
            email=email, name=email.split('@')[0], password='password123', role=role,
            company=self.company, email_verified=True, **kw)
        self.admin = mk('admin@x.com', 'company_admin')
        self.customer = mk('cust@x.com', 'customer')

    def login(self, user):
        self.client.force_authenticate(user)

    def make_team(self, email, role):
        self.login(self.admin)
        r = self.client.post('/api/dealers/team/', {'name': email, 'email': email, 'password': 'secret123', 'role': role}, format='json')
        self.assertEqual(r.status_code, 201, r.data)
        return MyUser.objects.get(email=email)

    def make_dealer(self, email, sales):
        self.login(self.admin)
        r = self.client.post('/api/dealers/dealers/', {
            'business_name': f'{email} Traders', 'contact_name': 'Ram', 'email': email,
            'password': 'secret123', 'sales_person': str(sales.id) if sales else None}, format='json')
        self.assertEqual(r.status_code, 201, r.data)
        return DealerProfile.objects.get(user__email=email)

    def test_admin_creates_accounts_that_can_log_in(self):
        sales = self.make_team('sales1@gmail.com', 'sales')
        self.assertTrue(sales.check_password('secret123'))
        self.assertTrue(sales.email_verified)
        dealer = self.make_dealer('dealer1@gmail.com', sales)
        self.assertEqual(dealer.user.role, 'dealer')
        self.client.force_authenticate(None)
        r = self.client.post('/api/account/login/', {'email': 'dealer1@gmail.com', 'password': 'secret123'}, format='json')
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(r.data['user']['role'], 'dealer')

    def test_sales_person_sees_only_their_dealers(self):
        s1, s2 = self.make_team('s1@x.com', 'sales'), self.make_team('s2@x.com', 'sales')
        d1, d2 = self.make_dealer('d1@x.com', s1), self.make_dealer('d2@x.com', s2)
        self.login(s1)
        ids = [d['id'] for d in self.client.get('/api/dealers/dealers/').data]
        self.assertEqual(ids, [str(d1.id)])
        self.assertEqual(self.client.get(f'/api/dealers/dealers/{d2.id}/messages/').status_code, 404)
        # sales cannot create dealers or team members, nor open the admin API
        self.assertEqual(self.client.post('/api/dealers/dealers/', {'business_name': 'x'}, format='json').status_code, 403)
        self.assertEqual(self.client.get('/api/dealers/team/').status_code, 403)
        self.assertEqual(self.client.get('/api/admin/products/').status_code, 403)

    def test_conversation_and_private_files(self):
        s1 = self.make_team('s1@x.com', 'sales')
        d1, d2 = self.make_dealer('d1@x.com', s1), self.make_dealer('d2@x.com', None)
        self.login(d1.user)
        pdf = SimpleUploadedFile('price list.pdf', b'%PDF-1.4 test', content_type='application/pdf')
        r = self.client.post(f'/api/dealers/dealers/{d1.id}/messages/', {'text': 'Need 20 cameras', 'files': [pdf]}, format='multipart')
        self.assertEqual(r.status_code, 201, r.data)
        file_url = r.data['attachments'][0]['url']
        d1.refresh_from_db()
        self.assertEqual(d1.unread_for_staff, 1)
        # dealer cannot read another dealer's thread or files
        self.assertEqual(self.client.get(f'/api/dealers/dealers/{d2.id}/messages/').status_code, 404)
        bad = SimpleUploadedFile('run.exe', b'MZ', content_type='application/octet-stream')
        self.assertEqual(self.client.post(f'/api/dealers/dealers/{d1.id}/messages/', {'files': [bad]}, format='multipart').status_code, 400)
        # assigned sales person reads and replies; file downloads for them
        self.login(s1)
        self.assertEqual(len(self.client.get(f'/api/dealers/dealers/{d1.id}/messages/').data), 1)
        self.assertEqual(self.client.get(file_url).status_code, 200)
        self.client.post(f'/api/dealers/dealers/{d1.id}/read/')
        r = self.client.post(f'/api/dealers/dealers/{d1.id}/messages/', {'text': 'Sent quotation'}, format='multipart')
        self.assertEqual(r.data['sender_role'], 'sales')
        d1.refresh_from_db()
        self.assertEqual((d1.unread_for_staff, d1.unread_for_dealer), (0, 1))
        # outsiders cannot download the file
        self.login(self.customer)
        self.assertEqual(self.client.get(file_url).status_code, 404)
        self.client.force_authenticate(None)
        self.assertIn(self.client.get(file_url).status_code, (401, 403))

    def test_deactivated_dealer_loses_access(self):
        d1 = self.make_dealer('d1@x.com', None)
        self.login(self.admin)
        self.client.patch(f'/api/dealers/dealers/{d1.id}/', {'is_active': False}, format='json')
        d1.refresh_from_db()
        self.assertFalse(d1.user.is_active)

    def test_queries_from_guests_and_customers(self):
        support = self.make_team('help@x.com', 'support')
        self.client.force_authenticate(None)
        r = self.client.post('/api/dealers/queries/', {'name': 'Guest', 'email': 'g@x.com', 'message': 'Price of NVR?'}, format='json')
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(self.client.get('/api/dealers/queries/').status_code, 401)
        self.login(self.customer)
        self.client.post('/api/dealers/queries/', {'name': 'C', 'email': 'other@x.com', 'message': 'Do you install?'}, format='json')
        mine = self.client.get('/api/dealers/queries/').data
        self.assertEqual(len(mine), 1)
        self.assertEqual(mine[0]['email'], 'cust@x.com')  # always the account's own email
        # customer cannot change status or read the guest's enquiry
        guest_q = CustomerQuery.objects.get(email='g@x.com')
        self.assertEqual(self.client.get(f'/api/dealers/queries/{guest_q.id}/').status_code, 404)
        self.assertEqual(self.client.patch(f'/api/dealers/queries/{mine[0]["id"]}/', {'status': 'resolved'}, format='json').status_code, 403)
        # support sees everything and replies
        self.login(support)
        self.assertEqual(len(self.client.get('/api/dealers/queries/').data), 2)
        r = self.client.post(f'/api/dealers/queries/{guest_q.id}/reply/', {'text': 'NVR costs Rs 20,000'}, format='json')
        self.assertEqual(r.data['status'], 'open')
        self.assertEqual(len(r.data['replies']), 1)
        # support staff are not admins
        self.assertEqual(self.client.get('/api/dealers/dealers/').status_code, 403)
        self.assertEqual(self.client.get('/api/admin/orders/').status_code, 403)

    def test_stock_view_and_inactive_products_hidden(self):
        sales = self.make_team('s1@x.com', 'sales')
        Product.objects.create(company=self.company, name='Cam A', slug='cam-a', price=10, stock=0)
        Product.objects.create(company=self.company, name='Cam B', slug='cam-b', price=10, stock=3)
        Product.objects.create(company=self.company, name='Cam C', slug='cam-c', price=10, stock=50, is_active=False)
        self.login(sales)
        data = self.client.get('/api/dealers/stock/').data
        self.assertEqual(data['totals'], {'total': 2, 'in_stock': 0, 'low_stock': 1, 'out_of_stock': 1})
        self.login(self.customer)
        self.assertEqual(self.client.get('/api/dealers/stock/').status_code, 403)
        self.client.force_authenticate(None)
        slugs = {p['slug'] for p in self.client.get('/api/store/products/').data.get('results', [])} \
            if isinstance(self.client.get('/api/store/products/').data, dict) \
            else {p['slug'] for p in self.client.get('/api/store/products/').data}
        self.assertIn('cam-a', slugs)  # out of stock but active: still shown
        self.assertNotIn('cam-c', slugs)  # deactivated: hidden
        self.assertEqual(self.client.get('/api/store/products/cam-c/').status_code, 404)

    def test_portal_kind(self):
        sales = self.make_team('s1@x.com', 'sales')
        d1 = self.make_dealer('d1@x.com', sales)
        cases = [(None, 'guest'), (self.customer, 'customer'), (sales, 'sales'), (d1.user, 'dealer'), (self.admin, 'admin')]
        for user, kind in cases:
            self.client.force_authenticate(user)
            self.assertEqual(self.client.get('/api/dealers/me/').data['kind'], kind)
