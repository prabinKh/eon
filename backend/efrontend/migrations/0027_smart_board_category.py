"""Give smart boards their own category under "Monitors & Gaming" so they get a menu entry.

Safe to run on any database: a company without a "monitors-gaming" category is skipped,
an existing smart-board category is reused, and only products named "... Smart Board ..."
that are still filed under a monitors category are moved.
"""
from django.db import migrations

SLUG = 'monitors-gaming-smart-board'


def forwards(apps, schema_editor):
    Category = apps.get_model('efrontend', 'Category')
    Product = apps.get_model('efrontend', 'Product')
    for parent in Category.objects.filter(slug='monitors-gaming'):
        board = Category.objects.filter(company_id=parent.company_id, slug=SLUG).first()
        if board is None:
            board = Category.objects.create(
                company_id=parent.company_id, parent=parent, name='Smart Board', slug=SLUG,
                description='Interactive smart boards for classrooms and meeting rooms.',
                is_active=True, order=0,
            )
        Product.objects.filter(
            company_id=parent.company_id, name__icontains='smart board',
            category__slug__startswith='monitors-gaming-monitors',
        ).update(category=board)


def backwards(apps, schema_editor):
    Category = apps.get_model('efrontend', 'Category')
    Product = apps.get_model('efrontend', 'Product')
    for board in Category.objects.filter(slug=SLUG):
        monitors = Category.objects.filter(company_id=board.company_id, slug='monitors-gaming-monitors').first()
        Product.objects.filter(category=board).update(category=monitors)
        board.delete()


class Migration(migrations.Migration):
    dependencies = [('efrontend', '0026_brand_hero_text')]
    operations = [migrations.RunPython(forwards, backwards)]
