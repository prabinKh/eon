from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Restore all pages, users, company settings, categories, brands, and eonproduct JSONs into the database."

    def add_arguments(self, parser):
        parser.add_argument(
            "--sync-pages",
            action="store_true",
            help="Also apply edits from pages/corporate/*.json and pages/services/*.json into HomePageContent",
        )
        parser.add_argument(
            "--from-eonproduct",
            action="store_true",
            help="Rebuild all products fresh from all_page_data_json/eonproduct/*.json",
        )
        parser.add_argument(
            "--download-media",
            action="store_true",
            help="Download external product images/docs locally during import",
        )
        parser.add_argument(
            "--keep-existing-company-active",
            action="store_true",
            help="Keep any currently active company active while importing the backup company",
        )

    def handle(self, *args, **options):
        import restore_all_page_data

        restore_all_page_data.restore_all(
            sync_pages=options["sync_pages"],
            from_eonproduct=options["from_eonproduct"],
            download_media=options["download_media"],
            keep_existing_company_active=options["keep_existing_company_active"],
        )
