# Imported products had every document typed "Datasheet", which made every admin save fail
# ("Only one document can be the datasheet."). Keep the first datasheet, retype the rest by name.
from django.db import migrations


def fix(apps, schema_editor):
    from efrontend.documents import keep_one_datasheet

    Product = apps.get_model("efrontend", "Product")
    for product in Product.objects.exclude(downloads=[]).only("id", "downloads").iterator():
        docs = product.downloads if isinstance(product.downloads, list) else []
        if sum(1 for d in docs if isinstance(d, dict) and d.get("type") == "Datasheet") > 1:
            Product.objects.filter(pk=product.pk).update(downloads=keep_one_datasheet(docs))


class Migration(migrations.Migration):
    dependencies = [("efrontend", "0027_smart_board_category")]
    operations = [migrations.RunPython(fix, migrations.RunPython.noop)]
