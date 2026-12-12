from django.apps import AppConfig


class EfrontendConfig(AppConfig):
    name = "efrontend"

    def ready(self):
        from . import signals  # noqa: F401  (connects cache invalidation)
        from .text_fields import install
        install()  # long text keeps its spaces, tabs and blank lines
