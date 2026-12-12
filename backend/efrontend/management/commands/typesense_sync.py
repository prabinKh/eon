from django.core.management.base import BaseCommand, CommandError

from efrontend import search


class Command(BaseCommand):
    help = "Load every product into the Typesense search index (run once after installing Typesense)."

    def add_arguments(self, parser):
        parser.add_argument("--recreate", action="store_true",
                            help="Drop and rebuild the collection (use after changing the schema).")
        parser.add_argument("--if-enabled", action="store_true",
                            help="Exit quietly when TYPESENSE_API_KEY is not set or the server is down.")

    def handle(self, *args, **options):
        if not search.is_enabled():
            if options["if_enabled"]:
                self.stdout.write("Typesense not configured (TYPESENSE_API_KEY empty); skipping.")
                return
            raise CommandError("Set TYPESENSE_API_KEY (and TYPESENSE_HOST/PORT) first.")
        try:
            result = search.sync_all(recreate=options["recreate"])
        except Exception as exc:
            if options["if_enabled"]:
                self.stdout.write(f"Typesense sync skipped: {exc}")
                return
            raise CommandError(f"Typesense sync failed: {exc}")
        self.stdout.write(self.style.SUCCESS(
            f"Typesense: {result['imported']} of {result['total']} products indexed"
            f" into '{search.collection_name()}' ({result['failed']} failed)."
        ))
