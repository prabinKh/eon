from django.test import TestCase
from efrontend.models import Product, Category, Brand
from .serializers import AdminProductSerializer
from decimal import Decimal
from company.models import Company as _Company

class AdminProductSerializerTest(TestCase):
    def setUp(self):
        self.company = _Company.objects.create(name="Eon Test", slug="eon-test")
        self.category = Category.objects.create(name="Laptops", slug="laptops")
        self.brand = Brand.objects.create(name="Apple", slug="apple")

    def test_serializer_with_ids(self):
        """Test that serializer accepts IDs for brand and category"""
        data = {
            "name": "MacBook Pro",
            "slug": "macbook-pro",
            "category": self.category.id,
            "brand": self.brand.id,
            "price": "1999.99",
            "image": "http://example.com/img.jpg",
            "description": "Powerful laptop"
        }
        serializer = AdminProductSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        product = serializer.save(company=self.company)
        self.assertEqual(product.category, self.category)
        self.assertEqual(product.brand, self.brand)

    def test_serializer_with_strings(self):
        """Test that serializer accepts names/slugs for brand and category"""
        data = {
            "name": "MacBook Air",
            "slug": "macbook-air",
            "category": "laptops", # slug
            "brand": "Apple",      # name
            "price": "999.99",
            "image": "http://example.com/img.jpg",
            "description": "Thin laptop"
        }
        serializer = AdminProductSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        product = serializer.save(company=self.company)
        self.assertEqual(product.category, self.category)
        self.assertEqual(product.brand, self.brand)

    def test_documents_and_datasheet(self):
        """PDF documents are saved; the Datasheet one feeds the datasheet button"""
        data = {
            "name": "Cam", "slug": "cam", "category": "laptops", "brand": "Apple", "price": "10",
            "description": "First paragraph.\n\nSecond paragraph.",
            "features": ["Night vision", "IP67"],
            "downloads": [
                {"name": "Cam datasheet", "url": "/media/products/docs/cam.pdf", "type": "Datasheet"},
                {"name": "Manual", "url": "https://example.com/manual.pdf", "type": "User Manual"},
                {"name": "", "url": "/media/products/docs/cert.pdf", "type": "weird"},
            ],
        }
        serializer = AdminProductSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        product = serializer.save(company=self.company)
        self.assertEqual(product.datasheet_url, "/media/products/docs/cam.pdf")
        self.assertEqual([d["type"] for d in product.downloads], ["Datasheet", "User Manual", "Other"])
        self.assertEqual(product.downloads[2]["name"], "cert.pdf")
        self.assertEqual(product.description, "First paragraph.\n\nSecond paragraph.")
        # bad links are refused
        s = AdminProductSerializer(product, data={"downloads": [{"name": "x", "url": "javascript:alert(1)"}]}, partial=True)
        self.assertFalse(s.is_valid())
        # several "Datasheet" documents (old imports) still save: the first stays, the rest are retyped by name
        s = AdminProductSerializer(product, data={"downloads": [
            {"name": "Main", "url": "/media/a.pdf", "type": "Datasheet"},
            {"name": "Cooler Brochure", "url": "/media/b.pdf", "type": "Datasheet"},
            {"name": "E-Waste Management", "url": "/media/c.pdf", "type": "Datasheet"}]}, partial=True)
        self.assertTrue(s.is_valid(), s.errors)
        saved = s.save()
        self.assertEqual([d["type"] for d in saved.downloads], ["Datasheet", "Brochure", "Other"])
        self.assertEqual(saved.datasheet_url, "/media/a.pdf")
        # removing the datasheet clears the button
        s = AdminProductSerializer(product, data={"downloads": []}, partial=True)
        self.assertTrue(s.is_valid(), s.errors)
        self.assertEqual(s.save().datasheet_url, "")

    def test_serializer_with_new_brand_name(self):
        """Test that serializer handles brand names that don't exist yet"""
        data = {
            "name": "New Phone",
            "slug": "new-phone",
            "category": "laptops",
            "brand": "NonExistentBrand",
            "price": "499.99",
            "image": "http://example.com/img.jpg",
            "description": "Unknown brand phone"
        }
        serializer = AdminProductSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        product = serializer.save(company=self.company)
        # A brand typed in the product form that doesn't exist yet is created
        self.assertIsNotNone(product.brand)
        self.assertEqual(product.brand.name, "NonExistentBrand")

    def test_price_max_digits(self):
        """Prices up to 10 digits in total (99,999,999.99) are accepted; larger ones are rejected"""
        data = {
            "name": "Luxury Yacht",
            "slug": "luxury-yacht",
            "category": self.category.id,
            "brand": self.brand.id,
            "price": "99999999.99", # 8 digits before decimal
            "image": "http://example.com/img.jpg",
            "description": "Very expensive"
        }
        serializer = AdminProductSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        
        # 11 digits does not fit the database column (max_digits=10)
        data["price"] = "123456789.99"
        serializer = AdminProductSerializer(data=data)
        self.assertFalse(serializer.is_valid())


from rest_framework.test import APITestCase
from rest_framework import status
from django.urls import reverse
from account.models import MyUser
from company.models import Company
from .models import StaffRole, POSSale, UserActivity

class AdminAPITests(APITestCase):
    def setUp(self):
        # Create a company
        self.company = Company.objects.create(name="Apex Corp", slug="apex-corp")
        
        # Create Admin user
        self.admin_user = MyUser.objects.create_user(
            email="admin@apex.com", 
            name="Apex Admin",
            password="adminpassword123",
            role="company_admin",
            company=self.company
        )
        self.admin_user.is_admin = True
        self.admin_user.save()

        # Create regular user (non-admin)
        self.regular_user = MyUser.objects.create_user(
            email="user@apex.com",
            name="Apex User",
            password="userpassword123",
            role="customer"
        )

        self.category = Category.objects.create(name="Gadgets", slug="gadgets")
        self.brand = Brand.objects.create(name="ApexBrand", slug="apexbrand")
        self.product = Product.objects.create(
            name="Apex Widget",
            slug="apex-widget",
            brand=self.brand,
            category=self.category,
            price=99.99,
            company=self.company,
            stock=100
        )

        self.stats_url = reverse('admin-stats')
        self.reports_url = reverse('admin-reports')

    def test_dashboard_stats_requires_admin(self):
        """Test that DashboardStatsView denies access to regular users and accepts admin users"""
        # Unauthenticated
        response = self.client.get(self.stats_url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

        # Authenticated as regular user
        self.client.force_authenticate(user=self.regular_user)
        response = self.client.get(self.stats_url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        # Authenticated as admin user
        self.client.force_authenticate(user=self.admin_user)
        response = self.client.get(self.stats_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('total_sales', response.data)
        self.assertIn('total_products', response.data)

    def test_admin_reports_endpoint(self):
        """Test ReportsView with different report types"""
        self.client.force_authenticate(user=self.admin_user)
        
        # Test default/sales report
        response = self.client.get(self.reports_url + '?type=sales')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # Test stock report
        response = self.client.get(self.reports_url + '?type=stock')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_pos_sales_list_is_admin_only(self):
        """POS sale history is visible to admins only"""
        pos_url = reverse('admin-pos-list')
        self.assertIn(self.client.get(pos_url).status_code, (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN))
        self.client.force_authenticate(user=self.regular_user)
        self.assertEqual(self.client.get(pos_url).status_code, status.HTTP_403_FORBIDDEN)
        self.client.force_authenticate(user=self.admin_user)
        self.assertEqual(self.client.get(pos_url).status_code, status.HTTP_200_OK)

    def test_service_ticket_public_create_admin_list(self):
        """Visitors can submit a service ticket from the website; only admins can list tickets"""
        url = reverse('admin-service-tickets-list')
        payload = {
            "category": "Laptop",
            "brand": "Dell",
            "model": "XPS",
            "description": "Broken hinge"
        }

        # Visitor (not signed in) can submit
        response = self.client.post(url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)

        # ...but can't attach it to someone else's account or change its workflow status
        response = self.client.post(url, {**payload, "user": str(self.admin_user.id), "status": "completed"}, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIsNone(response.data['user'])
        self.assertNotEqual(response.data['status'], 'completed')

        # Demo-data endpoint is admin-only
        seed = self.client.post(reverse('admin-service-tickets-seed-test-data'))
        self.assertIn(seed.status_code, (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN))

        # Signed-in customer's ticket is linked to them
        self.client.force_authenticate(user=self.regular_user)
        response = self.client.post(url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['category'], "Laptop")
        self.assertEqual(str(response.data['user']), str(self.regular_user.id))

        # Listing everyone's tickets is admin-only
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.client.force_authenticate(user=self.admin_user)
        self.assertEqual(self.client.get(url).status_code, status.HTTP_200_OK)


class AdminBrandImageFieldTests(TestCase):
    """Brand logo and banner image only accept site paths or http(s) links."""

    def setUp(self):
        self.brand = Brand.objects.create(name="Acer", slug="acer")

    def _validate(self, **fields):
        from .serializers import AdminBrandSerializer
        return AdminBrandSerializer(self.brand, data=fields, partial=True)

    def test_accepts_uploaded_path_and_https(self):
        for value in ("/media/uploads/banner.jpg", "https://cdn.example.com/b.png", ""):
            s = self._validate(banner_image=value)
            self.assertTrue(s.is_valid(), (value, s.errors))
        s = self._validate(banner_image="/media/uploads/banner.jpg")
        s.is_valid()
        s.save()
        self.brand.refresh_from_db()
        self.assertEqual(self.brand.banner_image, "/media/uploads/banner.jpg")

    def test_rejects_script_and_data_urls(self):
        for field in ("banner_image", "logo"):
            for value in ("javascript:alert(1)", "data:text/html,<script>x</script>", "vbscript:x"):
                s = self._validate(**{field: value})
                self.assertFalse(s.is_valid(), (field, value))

    def test_banner_images_list_is_validated_and_saved_in_order(self):
        images = ["/media/uploads/one.jpg", "https://cdn.example.com/two.jpg"]
        s = self._validate(banner_images=images)
        self.assertTrue(s.is_valid(), s.errors)
        s.save()
        self.brand.refresh_from_db()
        self.assertEqual(self.brand.banner_images, images)
        # the single banner field follows the first slide
        self.assertEqual(self.brand.banner_image, images[0])

        self.assertFalse(self._validate(banner_images=["/ok.jpg", "javascript:alert(1)"]).is_valid())
        self.assertFalse(self._validate(banner_images="/one.jpg").is_valid())
        self.assertFalse(self._validate(banner_images=[f"/media/{i}.jpg" for i in range(11)]).is_valid())

    def test_clearing_banner_images_clears_banner(self):
        self.brand.banner_images = ["/media/uploads/one.jpg"]
        self.brand.save()
        s = self._validate(banner_images=[], banner_image="")
        self.assertTrue(s.is_valid(), s.errors)
        s.save()
        self.brand.refresh_from_db()
        self.assertEqual(self.brand.banner_images, [])
        self.assertEqual(self.brand.banner_image, "")

    def test_public_brand_api_returns_banner(self):
        self.brand.banner_image = "/media/uploads/banner.jpg"
        self.brand.save()
        from efrontend.serializers import BrandSerializer
        self.assertEqual(BrandSerializer(self.brand).data["banner_image"], "/media/uploads/banner.jpg")
        # a lone banner_image becomes the first (and only) slide
        self.assertEqual(BrandSerializer(self.brand).data["banner_images"], ["/media/uploads/banner.jpg"])
