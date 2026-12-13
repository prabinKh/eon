"""Give projectors their own category under "Monitors & Gaming" (next to Smart Board) so they get
a menu entry that lists only projectors.

Safe on any database: a company without "monitors-gaming" is skipped, an existing projectors
category is reused, and only products named "... Projector ..." still filed under a monitors
category are moved.
"""
from django.db import migrations

SLUG = 'monitors-gaming-projectors'


def forwards(apps, schema_editor):
    Category = apps.get_model('efrontend', 'Category')
    Product = apps.get_model('efrontend', 'Product')
    for parent in Category.objects.filter(slug='monitors-gaming'):
        projectors = Category.objects.filter(company_id=parent.company_id, slug=SLUG).first()
        if projectors is None:
            projectors = Category.objects.create(
                company_id=parent.company_id, parent=parent, name='Projectors', slug=SLUG,
                description='Smart projectors for home cinema, classrooms and presentations.',
                is_active=True, order=1,
            )
        Product.objects.filter(
            company_id=parent.company_id, name__icontains='projector',
            category__slug__startswith='monitors-gaming-monitors',
        ).update(category=projectors)


def backwards(apps, schema_editor):
    Category = apps.get_model('efrontend', 'Category')
    Product = apps.get_model('efrontend', 'Product')
    for projectors in Category.objects.filter(slug=SLUG):
        monitors = Category.objects.filter(company_id=projectors.company_id, slug='monitors-gaming-monitors').first()
        Product.objects.filter(category=projectors).update(category=monitors)
        projectors.delete()


class Migration(migrations.Migration):
    dependencies = [('efrontend', '0028_one_datasheet_per_product')]
    operations = [migrations.RunPython(forwards, backwards)]
