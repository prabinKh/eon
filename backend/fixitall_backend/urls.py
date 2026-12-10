from django.contrib import admin
from django.urls import path, include, re_path
from django.views.static import serve
from django.conf import settings
from django.conf.urls.static import static
from .admin_site import fixitall_admin

urlpatterns = [
    path('django-admin/', fixitall_admin.urls),
    path('api/account/', include('account.urls')),
    path('api/store/', include('efrontend.urls')),
    path('api/admin/', include('eadmin.urls')),
    path('api/chat/', include('chatapp.urls')),
    path('api/dealers/', include('dealers.urls')),
    path('api/companies/', include('company.urls')),
    path('api/videos/', include('videos.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
else:
    # Public uploads (product/brand images). Private dealer files live outside MEDIA_ROOT and are never served here.
    urlpatterns += [re_path(r'^media/(?P<path>.*)$', serve, {'document_root': settings.MEDIA_ROOT})]
