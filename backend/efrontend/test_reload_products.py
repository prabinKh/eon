from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase

from company.models import Company
from efrontend.models import Brand, Category, Order, OrderItem, Product, Review, Wishlist


class ReloadProductsTests(TestCase):
    def test_reload_keeps_customer_data_and_full_urls(self):
        company = Company.objects.create(pk=1, name='Eon Technology Pvt. Ltd.', slug='eon-technology')
        # an admin-renamed category that must not be overwritten
        Category.objects.create(company=company, name='Monitors & Gaming (edited)', slug='monitors-gaming')
        brand = Brand.objects.create(company=company, name='Ant Esports', slug='ant-esports')
        cat = Category.objects.create(company=company, name='Old', slug='old-cat')
        old = Product.objects.create(company=company, name='Old projector', slug='ant-esports-atprj0014',
                                     brand=brand, category=cat, price=1, description='edited in admin')
        Product.objects.create(company=company, name='Gone', slug='not-in-json', brand=brand, category=cat, price=1)
        user = get_user_model().objects.create_user(email='c@t.local', name='C', password='x-Strong-1')
        Review.objects.create(company=company, product=old, user=user, rating=5, comment='Great')
        Wishlist.objects.create(company=company, product=old, user=user)
        order = Order.objects.create(uid='u', order_id='O-1', company=company, full_name='C', email='c@t.local',
                                     phone='1', address='a', city='k', country='NP', total_amount=1)
        line = OrderItem.objects.create(order=order, product=old, name='Old projector', price=1)

        with self.assertRaises(Exception):
            call_command('reload_products')  # refuses without --confirm
        call_command('reload_products', '--confirm', verbosity=0)

        self.assertEqual(Product.objects.count(), 267)
        self.assertFalse(Product.objects.filter(slug='not-in-json').exists())
        new = Product.objects.get(slug='ant-esports-atprj0014')
        self.assertIn('Projector', new.name)
        self.assertEqual(new.category.slug, 'monitors-gaming-projectors')
        self.assertEqual(new.category.parent.slug, 'monitors-gaming')
        self.assertEqual(Product.objects.get(slug='dahua-dhi-lph65-sc410-s2').category.slug, 'monitors-gaming-smart-board')
        self.assertEqual(Category.objects.get(slug='monitors-gaming').name, 'Monitors & Gaming (edited)')
        self.assertFalse(Product.objects.filter(image__startswith='/media/products/').exists())
        self.assertTrue(all(u.startswith('http') for u in new.gallery))
        self.assertEqual(Review.objects.get().product_id, new.pk)
        self.assertEqual(Wishlist.objects.get().product_id, new.pk)
        line.refresh_from_db()
        self.assertEqual(line.product_id, new.pk)
