"""
Django settings for fixitall_backend project.
"""
import os
import dj_database_url
from datetime import timedelta
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

# Ensure SECRET_KEY is never empty to avoid ImproperlyConfigured error
_INSECURE_DEV_KEY = "django-insecure-fallback-key-for-dev-only"
SECRET_KEY = os.getenv("DJANGO_SECRET_KEY") or os.getenv("SECRET_KEY") or _INSECURE_DEV_KEY
# DJANGO_DEBUG wins when set; otherwise debug is on for local development and off in production (NODE_ENV=production)
_debug_env = os.getenv("DJANGO_DEBUG")
DEBUG = _debug_env.lower() == "true" if _debug_env is not None else os.getenv("NODE_ENV") != "production"
if not DEBUG and SECRET_KEY == _INSECURE_DEV_KEY:
    from django.core.exceptions import ImproperlyConfigured
    raise ImproperlyConfigured("Set DJANGO_SECRET_KEY: the development fallback key must not be used in production.")
ALLOWED_HOSTS = os.getenv("DJANGO_ALLOWED_HOSTS", "*").split(",")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3300")

# Database configuration using DATABASE_URL or individual Postgres variables
env_db_url = os.getenv("DATABASE_URL", "").strip()
db_host = os.getenv("POSTGRES_HOST", "db").strip()
db_port = os.getenv("POSTGRES_PORT", "5432").strip()
db_name = os.getenv("POSTGRES_DB", "algoflow").strip()
db_user = os.getenv("POSTGRES_USER", "algoflow_user").strip()
db_password = os.getenv("POSTGRES_PASSWORD", "admin").strip()

if env_db_url and "${" not in env_db_url:
    try:
        parsed_db = dj_database_url.parse(env_db_url, conn_max_age=600)
        if not parsed_db or not parsed_db.get("NAME"):
            raise ValueError("Malformed parsed database configuration")
        DATABASES = {"default": parsed_db}
    except Exception:
        # Fallback to direct Postgres configuration if url parsing fails due to special characters in password
        DATABASES = {
            "default": {
                "ENGINE": "django.db.backends.postgresql",
                "NAME": db_name,
                "USER": db_user,
                "PASSWORD": db_password,
                "HOST": db_host,
                "PORT": db_port,
            }
        }
else:
    # If no DATABASE_URL or it has unresolved placeholders, check for individual Postgres env variables, otherwise fallback to SQLite
    if os.getenv("POSTGRES_DB") or db_password != "admin":
        DATABASES = {
            "default": {
                "ENGINE": "django.db.backends.postgresql",
                "NAME": db_name,
                "USER": db_user,
                "PASSWORD": db_password,
                "HOST": db_host,
                "PORT": db_port,
            }
        }
    else:
        DATABASES = {
            "default": {
                "ENGINE": "django.db.backends.sqlite3",
                "NAME": BASE_DIR / "db.sqlite3",
            }
        }

INSTALLED_APPS = [
    "jazzmin",
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "corsheaders",
    "account",
    "eadmin",
    "efrontend",
    "chatapp",
    "dealers",
    "company",
    "videos",
]

MIN_VIDEO_DURATION_SECONDS = 0.5
MAX_VIDEO_DURATION_SECONDS = 300.0
FRAME_EXTRACTION_COUNT = 30

MIDDLEWARE = [
    "django.middleware.gzip.GZipMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "account.middleware.TenantMiddleware",
    "efrontend.content_version.ContentVersionMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "fixitall_backend.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "fixitall_backend.wsgi.application"
ASGI_APPLICATION = "fixitall_backend.asgi.application"

AUTH_USER_MODEL = "account.MyUser"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedStaticFilesStorage"},
}
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"
# Files shared between dealers and sales people; never served directly, only through a permission check
PRIVATE_MEDIA_ROOT = Path(os.getenv("PRIVATE_MEDIA_ROOT", BASE_DIR / "private_media"))
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Cache shared by every worker process, so admin edits (which clear the cache)
# are visible to all workers at once. Set REDIS_URL to use Redis instead.
_redis_url = os.getenv("REDIS_URL", "").strip()
if _redis_url:
    CACHES = {"default": {"BACKEND": "django.core.cache.backends.redis.RedisCache", "LOCATION": _redis_url}}
else:
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.filebased.FileBasedCache",
            "LOCATION": str(BASE_DIR / ".cache"),
            "OPTIONS": {"MAX_ENTRIES": 2000},
        }
    }

# The storefront calls the API on the same origin (through the Node/nginx proxy),
# so cross-origin access is only opened up for local development or listed origins.
_cors_origins = [o.strip().rstrip("/") for o in os.getenv("CORS_ALLOWED_ORIGINS", "").split(",") if o.strip()]
CORS_ALLOW_ALL_ORIGINS = DEBUG and not _cors_origins
CORS_ALLOWED_ORIGINS = _cors_origins
CORS_ALLOW_CREDENTIALS = True
CORS_EXPOSE_HEADERS = ["Content-Type", "X-CSRFToken"]

CSRF_TRUSTED_ORIGINS = [
    "http://localhost:3300",
    "http://127.0.0.1:3300",
    "http://localhost:8081",
    "http://127.0.0.1:8081",
    "https://*.run.app",
    "https://*.asia-east1.run.app",
]

frontend_origin = FRONTEND_URL.rstrip("/")
if frontend_origin and frontend_origin not in CSRF_TRUSTED_ORIGINS:
    CSRF_TRUSTED_ORIGINS.append(frontend_origin)

# Dynamically add allowed hosts to trusted origins
for host in ALLOWED_HOSTS:
    if host and host != "*":
        if not host.startswith("."):
            CSRF_TRUSTED_ORIGINS.append(f"https://{host}")
            CSRF_TRUSTED_ORIGINS.append(f"http://{host}")
        else:
            CSRF_TRUSTED_ORIGINS.append(f"https://*{host}")
            CSRF_TRUSTED_ORIGINS.append(f"http://*{host}")
            CSRF_TRUSTED_ORIGINS.append(f"http://*{host}:3300")

SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
CSRF_COOKIE_HTTPONLY = False
CSRF_COOKIE_SAMESITE = "Lax"
# Turn on once the site is served over HTTPS (COOKIE_SECURE=True in the server .env)
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "False").lower() == "true"
CSRF_COOKIE_SECURE = COOKIE_SECURE
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
SESSION_COOKIE_SECURE = COOKIE_SECURE

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "account.authentication.CookieJWTAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.AllowAny",
    ],
    "DEFAULT_RENDERER_CLASSES": [
        "rest_framework.renderers.JSONRenderer",
    ] + (["rest_framework.renderers.BrowsableAPIRenderer"] if DEBUG else []),
    "DEFAULT_PARSER_CLASSES": [
        "rest_framework.parsers.JSONParser",
        "rest_framework.parsers.MultiPartParser",
        "rest_framework.parsers.FormParser",
    ],
    # Per-IP limits for endpoints that can be abused (used via throttle_scope on views)
    "DEFAULT_THROTTLE_RATES": {
        "auth": os.getenv("THROTTLE_AUTH", "10/minute"),
        "password_reset": os.getenv("THROTTLE_PASSWORD_RESET", "5/hour"),
        "uploads": os.getenv("THROTTLE_UPLOADS", "30/hour"),
        "public_forms": os.getenv("THROTTLE_PUBLIC_FORMS", "20/hour"),
        "ai": os.getenv("THROTTLE_AI", "20/hour"),
        "search": os.getenv("THROTTLE_SEARCH", "120/minute"),
        "chat": os.getenv("THROTTLE_CHAT", "120/hour"),
        "activity": os.getenv("THROTTLE_ACTIVITY", "600/hour"),
    },
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=30),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=1),
    "ROTATE_REFRESH_TOKENS": False,
    "BLACKLIST_AFTER_ROTATION": False,
    "UPDATE_LAST_LOGIN": True,
    "ALGORITHM": "HS256",
    "SIGNING_KEY": SECRET_KEY,
    "AUTH_HEADER_TYPES": ("Bearer",),
    "USER_ID_FIELD": "id",
    "USER_ID_CLAIM": "user_id",
}

CELERY_BROKER_URL = os.getenv("CELERY_BROKER_URL", "redis://localhost:6379/0")
CELERY_RESULT_BACKEND = os.getenv("CELERY_RESULT_BACKEND", "redis://localhost:6379/0")
CELERY_ACCEPT_CONTENT = ["json"]
CELERY_TASK_SERIALIZER = "json"
CELERY_RESULT_SERIALIZER = "json"
CELERY_TIMEZONE = "UTC"
CELERY_TASK_ALWAYS_EAGER = False

EMAIL_BACKEND = os.getenv("EMAIL_BACKEND", "django.core.mail.backends.console.EmailBackend")
DEFAULT_FROM_EMAIL = os.getenv("DEFAULT_FROM_EMAIL", "noreply@fixitall.local")

# django-jazzmin settings configuration
JAZZMIN_SETTINGS = {
    "site_title": "Eon Technology Admin",
    "site_header": "Eon Technology",
    "site_brand": "Eon Technology",
    "welcome_sign": "Welcome to Eon Technology Admin",
    "copyright": "Eon Technology Pvt. Ltd.",
    "search_model": ["account.MyUser"],
    "show_sidebar": True,
    "navigation_expanded": True,
    "order_with_respect_to": ["company", "account", "eadmin", "chatapp"],
    "icons": {
        "auth": "fas fa-users-cog",
        "auth.Group": "fas fa-users",
        "account.MyUser": "fas fa-user-tie",
        "company.Company": "fas fa-building",
        "eadmin.Product": "fas fa-cubes",
        "eadmin.Category": "fas fa-tags",
        "chatapp.ChatSession": "fas fa-comments",
        "chatapp.ChatMessage": "fas fa-comment-alt",
    },
    "default_icon_parents": "fas fa-chevron-circle-right",
    "default_icon_children": "fas fa-circle",
    "show_ui_builder": True,
    "changeform_format": "horizontal_tabs",
}

JAZZMIN_UI_TWEAKS = {
    "navbar_small_text": False,
    "footer_small_text": False,
    "body_small_text": False,
    "brand_small_text": False,
    "brand_colour": "navbar-indigo navbar-dark",
    "accent": "accent-primary",
    "navbar": "navbar-indigo navbar-dark",
    "no_navbar_border": False,
    "navbar_fixed": True,
    "layout_boxed": False,
    "footer_fixed": False,
    "sidebar_fixed": True,
    "sidebar": "sidebar-dark-indigo",
    "sidebar_nav_small_text": False,
    "sidebar_disable_expand": False,
    "sidebar_nav_child_indent": True,
    "sidebar_nav_compact_style": False,
    "sidebar_nav_legacy_style": False,
    "sidebar_nav_flat_style": False,
    "theme": "flatly",
    "dark_mode_theme": "darkly",
    "button_classes": {
        "primary": "btn-primary",
        "secondary": "btn-secondary",
        "info": "btn-info",
        "warning": "btn-warning",
        "danger": "btn-danger",
        "success": "btn-success"
    }
}

# Chat messages may be edited or deleted by their sender for this many minutes
CHAT_EDIT_WINDOW_MINUTES = int(os.getenv("CHAT_EDIT_WINDOW_MINUTES", "15"))
