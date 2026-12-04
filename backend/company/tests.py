from types import SimpleNamespace
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from django.contrib.auth import get_user_model
from company.admin import CompanyAdmin
from company.models import Company
from efrontend.models import Product, Category, Order

User = get_user_model()


class SingleCompanyTestCase(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="admin1",
            email="admin1@test.com",
            password="pwd",
            name="Admin 1",
            is_staff=True,
            is_admin=True,
            role="company_admin",
        )
        self.company = Company.objects.create(
            name="Eon Technology",
            owner=self.user,
            slug="eon-technology",
            domain_name="localhost",
        )
        self.category = Category.objects.create(name="Tech", slug="tech", company=self.company)
        self.p1 = Product.objects.create(
            name="Product 1",
            slug="p1",
            company=self.company,
            category=self.category,
            price=10,
            image="http://img",
        )
        self.p2 = Product.objects.create(
            name="Product 2",
            slug="p2",
            company=self.company,
            category=self.category,
            price=20,
            image="http://img",
        )

    def test_current_company_and_products_list(self):
        """Test that localhost returns the single company and its products."""
        comp_res = self.client.get("/api/store/current-company/", HTTP_HOST="localhost:3000")
        self.assertEqual(comp_res.status_code, status.HTTP_200_OK)
        self.assertEqual(comp_res.data["name"], "Eon Technology")

        prod_res = self.client.get("/api/store/products/", HTTP_HOST="localhost:3000")
        self.assertEqual(prod_res.status_code, status.HTTP_200_OK)
        data = prod_res.data.get("results", prod_res.data) if isinstance(prod_res.data, dict) else prod_res.data
        self.assertEqual(len(data), 2)

    def test_multi_vendor_company_creation_disabled(self):
        """Test that creating additional companies is blocked in single-company mode."""
        self.client.force_authenticate(user=self.user)
        res = self.client.post("/api/companies/", {"name": "Second Vendor", "slug": "second-vendor"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_single_company_checkout(self):
        """Test checkout creates an order attached to the single company."""
        payload = {
            "orderId": "TEST-ORDER-1",
            "customerName": "Test Customer",
            "customerEmail": "customer@example.com",
            "shipping": {"address": "123 Main", "city": "Kathmandu", "phone": "9800000000"},
            "items": [
                {"productId": str(self.p1.id), "quantity": 1, "price": 10},
                {"productId": str(self.p2.id), "quantity": 2, "price": 20},
            ],
        }
        response = self.client.post("/api/store/orders/create/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        orders = Order.objects.all()
        self.assertEqual(orders.count(), 1)
        order = orders.first()
        self.assertEqual(order.company, self.company)
        self.assertEqual(order.subtotal, 50)
        self.assertEqual(order.items.count(), 2)

    def test_company_admin_credentials_are_created_from_form_data(self):
        """The admin save hook should create the company owner from form-cleaned credentials."""
        admin = CompanyAdmin(Company, None)
        request = SimpleNamespace(user=self.user)
        obj = Company(name="Build Co", slug="build-co", domain_name=None)
        form = SimpleNamespace(cleaned_data={
            "admin_name": "Store Admin",
            "admin_email": "storeadmin@example.com",
            "admin_password": "StoreSecret123!",
        })

        admin.save_model(request, obj, form, False)

        user = User.objects.get(email="storeadmin@example.com")
        self.assertTrue(user.check_password("StoreSecret123!"))
        self.assertEqual(user.company, obj)
        self.assertEqual(obj.owner, user)
