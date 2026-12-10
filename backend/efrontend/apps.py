from django.apps import AppConfig


class EfrontendConfig(AppConfig):
    name = "efrontend"

    def ready(self):
        from . import signals  # noqa: F401  (connects cache invalidation)
